// Compatibilité avec d'autres clients que Claude : ChatGPT (redirections, RFC 9207), clients sans OAuth (clé d'API
// directe en en-tête), vérification de domaine d'OpenAI, carte du serveur et server.json du registre officiel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerServeur, pkce, rpc, BASE, CLE_VALIDE } from './aide.js';
import { INFO } from '../src/mcp.js';

const CLE_FORMAT_CAPYCOM = 'capy_' + 'a1b2c3d4e5'.repeat(4);

async function consentir(s, redirection) {
  const r = await s.appeler('/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'ChatGPT', redirect_uris: [redirection] }) });
  assert.equal(r.status, 201, 'DCR accepté pour ' + redirection);
  const client_id = (await r.json()).client_id;
  const { challenge } = await pkce();
  const q = new URLSearchParams({ response_type: 'code', client_id, redirect_uri: redirection, code_challenge: challenge, code_challenge_method: 'S256', state: 'e1', resource: `${BASE}/mcp`, scope: 'courrier offline_access' });
  const page = await (await s.appeler('/authorize?' + q)).text();
  const req = /name="req" value="([^"]+)"/.exec(page)[1];
  const post = await s.appeler('/authorize', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ req, cle: CLE_VALIDE, decision: 'oui', lang: 'en' }) });
  return new URL(post.headers.get('location'));
}

test('ChatGPT : adresses de retour stable et par connecteur acceptées, iss renvoyé (RFC 9207)', async () => {
  const s = creerServeur();
  for (const ru of ['https://chatgpt.com/connector_platform_oauth_redirect', 'https://chatgpt.com/connector/oauth/abc_123-XYZ']) {
    const loc = await consentir(s, ru);
    assert.equal(loc.origin + loc.pathname, ru);
    assert.ok(loc.searchParams.get('code'));
    assert.equal(loc.searchParams.get('iss'), BASE);
    assert.equal(loc.searchParams.get('state'), 'e1');
  }
  const meta = await (await s.appeler('/.well-known/oauth-authorization-server')).json();
  assert.equal(meta.authorization_response_iss_parameter_supported, true);
  assert.equal(meta.issuer, BASE);
  assert.ok(meta.scopes_supported.includes('offline_access'));
});

test('ChatGPT : un identifiant de rappel hors format ou un autre chemin restent refusés', async () => {
  const s = creerServeur();
  for (const ru of ['https://chatgpt.com/connector/oauth/a/b', 'https://chatgpt.com/connector/oauth/', 'https://chatgpt.com.evil.test/connector_platform_oauth_redirect', 'https://chatgpt.com/autre']) {
    const r = await s.appeler('/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'X', redirect_uris: [ru] }) });
    assert.equal(r.status, 400, ru);
  }
});

test('clé d\'API Capycom directe en Bearer : acceptée à son format exact, transmise à Capycom', async () => {
  const s = creerServeur();
  const liste = await rpc(s, CLE_FORMAT_CAPYCOM, 'tools/list');
  assert.equal(liste.status, 200);
  // Le faux Capycom ne connaît pas cette clé : la réponse vient bien de l'outil (cle_invalide), pas d'un 401.
  const r = await rpc(s, CLE_FORMAT_CAPYCOM, 'tools/call', { name: 'capycom_list_mail', arguments: {} });
  assert.equal(r.status, 200);
  assert.equal(r.corps.result.isError, true);
  assert.match(JSON.stringify(r.corps.result), /cle_invalide|key/i);
});

test('jeton quelconque ou clé hors format : toujours 401 (le rafraîchissement OAuth reste déclenché)', async () => {
  const s = creerServeur();
  for (const j of ['nimportequoi', 'capy_TROPCOURT', 'capy_' + 'A'.repeat(40), CLE_VALIDE]) {
    const r = await rpc(s, j, 'tools/list');
    assert.equal(r.status, 401, j);
    assert.match(r.brut.headers.get('www-authenticate'), /resource_metadata=/);
  }
});

test('vérification Muse : 404 sans jeton ou mauvais jeton, texte brut exact avec le bon', async () => {
  const s = creerServeur();
  assert.equal((await s.appeler('/.well-known/muse-challenge/abc')).status, 404);
  const s2 = creerServeur({ MUSE_CHALLENGE: ' abc123 ' });
  assert.equal((await s2.appeler('/.well-known/muse-challenge/autre')).status, 404);
  assert.equal((await s2.appeler('/.well-known/muse-challenge/')).status, 404);
  const r = await s2.appeler('/.well-known/muse-challenge/abc123');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /^text\/plain/);
  assert.equal(await r.text(), 'muse-challenge=abc123');
});

test('vérification de domaine OpenAI : 404 sans jeton, texte brut exact avec jeton', async () => {
  const s = creerServeur();
  assert.equal((await s.appeler('/.well-known/openai-apps-challenge')).status, 404);
  const s2 = creerServeur({ OPENAI_APPS_CHALLENGE: '  jeton-de-defi-123  ' });
  const r = await s2.appeler('/.well-known/openai-apps-challenge');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /^text\/plain/);
  assert.equal(await r.text(), 'jeton-de-defi-123');
});

test('carte du serveur : deux adresses, sans authentification, sans liste d\'outils', async () => {
  const s = creerServeur();
  for (const p of ['/mcp/server-card', '/.well-known/mcp/server-card.json']) {
    const r = await s.appeler(p);
    assert.equal(r.status, 200, p);
    const c = await r.json();
    assert.equal(c.serverInfo.name, 'capycom');
    assert.equal(c.remotes[0].url, `${BASE}/mcp`);
    assert.equal(c.tools, undefined);
  }
});

test('initialize : serverInfo avec description et site', async () => {
  const s = creerServeur();
  const r = await rpc(s, CLE_FORMAT_CAPYCOM, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 't', version: '1' } });
  assert.equal(r.corps.result.serverInfo.websiteUrl, 'https://capycom.ca/ia');
  assert.ok(r.corps.result.serverInfo.description.length > 20);
  assert.match(r.corps.result.instructions, /official forms/);
});

test('server.json (registre officiel) : cohérent avec le serveur, description de 100 caractères au plus', () => {
  const sj = JSON.parse(readFileSync(new URL('../server.json', import.meta.url), 'utf8'));
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(sj.description.length <= 100, `description : ${sj.description.length} caractères`);
  assert.equal(sj.version, pkg.version);
  assert.equal(sj.version, INFO.version);
  assert.equal(sj.remotes[0].type, 'streamable-http');
  assert.equal(sj.remotes[0].url, 'https://mcp.capycom.ca/mcp');
});

test('revendication Glama : 404 sans jeton, JSON exact aux deux adresses avec le jeton', async () => {
  const s = creerServeur();
  assert.equal((await s.appeler('/mcp/.well-known/glama.json')).status, 404);
  const s2 = creerServeur({ GLAMA_CLAIM: ' glama_claim_abc ' });
  for (const chemin of ['/mcp/.well-known/glama.json', '/.well-known/glama.json']) {
    const r = await s2.appeler(chemin);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /application\/json/);
    assert.deepEqual(await r.json(), { $schema: 'https://glama.ai/mcp/schemas/connector.json', claim: 'glama_claim_abc' });
  }
});
