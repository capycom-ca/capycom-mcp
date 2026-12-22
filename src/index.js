// Point d'entrée du Worker mcp.capycom.ca : découverte OAuth, OAuth, et endpoint MCP.
// Aucun journal, aucun stockage : voir README.md.

import { lireConfig } from './config.js';
import { json, metadonneesRessource, metadonneesServeur, enregistrer, autoriser, jeton, identiteDepuisJeton } from './oauth.js';
import { appliquerProfil } from './profil.js';
import { repondreMcp, INFO } from './mcp.js';
import { appliquerInvite } from './invite.js';

/**
 * Carte du serveur (proposition SEP-2127 « MCP Server Cards », statut Final ; schéma détaillé encore expérimental).
 * Sert à la découverte par les annuaires (Smithery la lit en secours). Volontairement sans liste d'outils, comme la SEP.
 */
export function carteServeur(cfg) {
  return {
    serverInfo: { name: INFO.name, title: INFO.title, version: INFO.version },
    description: INFO.description,
    websiteUrl: INFO.websiteUrl,
    repository: 'https://github.com/capycom-ca/capycom-mcp',
    remotes: [{ type: 'streamable-http', url: `${cfg.base}/mcp` }],
    authentication: {
      required: true,
      schemes: ['oauth2', 'bearer'],
      oauth2: { resource_metadata: `${cfg.base}/.well-known/oauth-protected-resource` },
      bearer: { description: 'Capycom API key (capy_...) from capycom.ca, My account, My profile, API key / MCP (https://capycom.ca/compte/cle-api)' }
    },
    capabilities: { tools: {}, prompts: {} }
  };
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, mcp-protocol-version, mcp-session-id, accept',
  'access-control-allow-methods': 'GET, POST, OPTIONS, DELETE',
  'access-control-expose-headers': 'www-authenticate, mcp-session-id'
};

function avecCors(reponse) {
  const r = new Response(reponse.body, reponse);
  for (const [k, v] of Object.entries(CORS)) r.headers.set(k, v);
  return r;
}

export async function traiterRequete(request, env, extra = {}) {
  const cfg = lireConfig(env, request, extra);
  const url = new URL(request.url);
  const chemin = url.pathname.replace(/\/+$/, '') || '/';

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'access-control-max-age': '86400' } });

  if (chemin === '/health') {
    return json({ ok: true, api_base: cfg.apiBase, version_test: cfg.versionTest, secret_configured: !!cfg.secret && cfg.secret.length >= 32 });
  }
  if (chemin === '/' ) {
    return json({ name: 'Capycom MCP', mcp: `${cfg.base}/mcp`, documentation: 'https://github.com/capycom-ca/capycom-mcp', website: INFO.websiteUrl, server_card: `${cfg.base}/mcp/server-card` });
  }
  if (chemin === '/mcp/server-card' || chemin === '/.well-known/mcp/server-card.json') {
    return json(carteServeur(cfg), 200, { 'cache-control': 'public, max-age=300' });
  }
  // Vérification de domaine d'OpenAI : le jeton exact, en texte brut. Absent tant que OPENAI_APPS_CHALLENGE est vide.
  if (chemin === '/.well-known/openai-apps-challenge') {
    if (!cfg.defiOpenai) return json({ error: 'not_found' }, 404);
    return new Response(cfg.defiOpenai, { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  // Vérification du serveur par Meta Muse : /.well-known/muse-challenge/{jeton} renvoie « muse-challenge={jeton} ».
  // Seul le jeton configuré dans MUSE_CHALLENGE répond ; tout autre chemin donne 404.
  if (chemin.startsWith('/.well-known/muse-challenge/')) {
    const jeton = chemin.slice('/.well-known/muse-challenge/'.length);
    if (!cfg.defiMuse || jeton !== cfg.defiMuse) return json({ error: 'not_found' }, 404);
    return new Response(`muse-challenge=${cfg.defiMuse}`, { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  // Revendication de la fiche Glama : JSON public à /mcp/.well-known/glama.json (connecteur) et /.well-known/glama.json (domaine).
  // Seulement si GLAMA_CLAIM est configuré ; sinon 404.
  if (chemin === '/mcp/.well-known/glama.json' || chemin === '/.well-known/glama.json') {
    if (!cfg.revendicationGlama) return json({ error: 'not_found' }, 404);
    return json({ $schema: 'https://glama.ai/mcp/schemas/connector.json', claim: cfg.revendicationGlama }, 200, { 'cache-control': 'no-store' });
  }
  if (chemin === '/.well-known/oauth-protected-resource' || chemin === '/.well-known/oauth-protected-resource/mcp') {
    return json(metadonneesRessource(cfg), 200, { 'cache-control': 'public, max-age=300' });
  }
  if (chemin === '/.well-known/oauth-authorization-server' || chemin === '/.well-known/oauth-authorization-server/mcp') {
    return json(metadonneesServeur(cfg), 200, { 'cache-control': 'public, max-age=300' });
  }

  const besoinSecret = ['/register', '/authorize', '/token', '/mcp'].includes(chemin);
  if (besoinSecret && (!cfg.secret || cfg.secret.length < 32)) {
    return json({ error: 'server_error', error_description: 'TOKEN_SECRET is not configured on this server' }, 500);
  }

  if (chemin === '/register') {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
    return enregistrer(request, cfg);
  }
  if (chemin === '/authorize') return autoriser(request, cfg);
  if (chemin === '/token') return jeton(request, cfg);

  if (chemin === '/mcp') {
    // GET (flux serveur) et DELETE (session) ne sont pas utilisés : mode sans session.
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
    const identite = await identiteDepuisJeton(request, cfg);
    const cle = identite ? identite.cle : null;
    if (!cle) {
      const present = /^Bearer\s/i.test(request.headers.get('authorization') || '');
      const rm = `${cfg.base}/.well-known/oauth-protected-resource`;
      const h = `Bearer${present ? ' error="invalid_token",' : ''} resource_metadata="${rm}", scope="courrier"`;
      return json({ error: present ? 'invalid_token' : 'unauthorized', error_description: 'Authentication required' }, 401, { 'www-authenticate': h });
    }
    // client : nom court du client IA, envoyé à l'API dans X-Capycom-Client (statistiques du site).
    return repondreMcp(request, { ...appliquerInvite(appliquerProfil(cfg, identite.cid), cle), client: identite.client || '' }, cle);
  }
  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(request, env) {
    try {
      return avecCors(await traiterRequete(request, env));
    } catch {
      // Jamais de détail ni de contenu dans les erreurs.
      return avecCors(json({ error: 'server_error' }, 500));
    }
  }
};
