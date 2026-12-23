// « Continuer sans compte » : bouton absent sans clé de site, accès limité avec, aucun effet sur les autres connexions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerServeur, enregistrerClient, obtenirJetons, pkce, rpc, appelOutil, REDIRECTION, EXP, DEST } from './aide.js';
import { CLE_INVITE } from './mock-bubble.js';
import { OUTILS } from '../src/tools.js';

const SITE = '1x00000000000000000000AA';
const formulaire = (o) => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });

async function ouvrirPage(s) {
  const client_id = await enregistrerClient(s);
  const { verifier, challenge } = await pkce();
  const q = new URLSearchParams({ response_type: 'code', client_id, redirect_uri: REDIRECTION, code_challenge: challenge, code_challenge_method: 'S256', state: 'e' });
  const page = await s.appeler('/authorize?' + q);
  const html = await page.text();
  return { page, html, client_id, verifier, req: /name="req" value="([^"]+)"/.exec(html)[1] };
}
async function jetonInvite(s) {
  const p = await ouvrirPage(s);
  const post = await s.appeler('/authorize', formulaire({ req: p.req, lang: 'fr', decision: 'invite', 'cf-turnstile-response': 'test-reussi' }));
  assert.equal(post.status, 302);
  const code = new URL(post.headers.get('location')).searchParams.get('code');
  const tok = await s.appeler('/token', formulaire({ grant_type: 'authorization_code', code, code_verifier: p.verifier, redirect_uri: REDIRECTION, client_id: p.client_id }));
  return tok.json();
}

test('sans clé de site : ni bouton, ni script, et la demande est refusée', async () => {
  const s = creerServeur();
  const p = await ouvrirPage(s);
  assert.doesNotMatch(p.html, /invite|script|turnstile/i);
  assert.doesNotMatch(p.page.headers.get('content-security-policy'), /cloudflare/);
  assert.equal(p.page.headers.get('referrer-policy'), 'no-referrer');
  const r = await s.appeler('/authorize', formulaire({ req: p.req, lang: 'fr', decision: 'invite', 'cf-turnstile-response': 'test-reussi' }));
  assert.equal(r.status, 400);
  assert.ok(!s.mock.appels.some((a) => a.nom === 'api_creer_invite'));
});

test('avec clé de site : bouton affiché, clé d\'API toujours possible', async () => {
  const s = creerServeur({ TURNSTILE_SITE_KEY: SITE });
  const p = await ouvrirPage(s);
  assert.match(p.html, /data-sitekey="1x00000000000000000000AA" data-action="invite"/);
  assert.match(p.page.headers.get('content-security-policy'), /default-src 'none'.*script-src https:\/\/challenges\.cloudflare\.com; frame-src https:\/\/challenges\.cloudflare\.com$/);
  const j = await obtenirJetons(s);
  const l = await rpc(s, j.access_token, 'tools/list', {});
  assert.deepEqual(l.corps.result.tools, JSON.parse(JSON.stringify(OUTILS)));
});

test('test anti-robot absent, raté, ou accès fermé : message et aucun code', async () => {
  const s = creerServeur({ TURNSTILE_SITE_KEY: SITE });
  const p = await ouvrirPage(s);
  for (const extra of [{}, { 'cf-turnstile-response': 'rate' }]) {
    const r = await s.appeler('/authorize', formulaire({ req: p.req, lang: 'fr', decision: 'invite', ...extra }));
    assert.equal(r.status, 400);
    assert.match(await r.text(), /test anti-robot n&#39;a pas réussi/);
  }
  s.mock.etat.invitesFermes = true;
  const r = await s.appeler('/authorize', formulaire({ req: p.req, lang: 'en', decision: 'invite', 'cf-turnstile-response': 'test-reussi' }));
  assert.equal(r.status, 502);
  assert.match(await r.text(), /not available right now/);
});

test('invité : pas d\'envoi groupé, pas de RC66 ni de NAS, brouillon avec lien', async () => {
  const s = creerServeur({ TURNSTILE_SITE_KEY: SITE });
  const j = await jetonInvite(s);
  const { corps } = await rpc(s, j.access_token, 'tools/list', {});
  const noms = corps.result.tools.map((o) => o.name);
  assert.ok(noms.includes('capycom_create_draft') && !noms.some((n) => n.includes('bulk')));
  assert.doesNotMatch(JSON.stringify(corps.result), /RC66|social insurance/);
  const init = await rpc(s, j.access_token, 'initialize', { protocolVersion: '2025-06-18' });
  assert.match(init.corps.result.instructions, /3 drafts per 24 hours/);
  assert.doesNotMatch(init.corps.result.instructions, /bulk|RC66|account holder/);
  const lot = await rpc(s, j.access_token, 'tools/call', { name: 'capycom_create_bulk_mailing', arguments: {} });
  assert.equal(lot.corps.error.code, -32602);
  assert.ok(!s.mock.appels.some((a) => a.nom === 'api_creer_lot'));
  const r = await appelOutil(s, j.access_token, 'capycom_create_draft', { expediteur: EXP, destinataire: { ...DEST, province: 'ON' }, texte: 'Bonjour, ceci est une lettre.', langue: 'fr', adresses_confirmees: true, courriel: ' marie@exemple.ca ' });
  assert.ok(!r.isError, JSON.stringify(r));
  assert.match(JSON.stringify(r), /Aucun compte n'est nécessaire/);
  assert.equal(s.mock.etat.derniers.api_creer_courrier.cle, CLE_INVITE);
  assert.equal(s.mock.etat.derniers.api_creer_courrier.courriel, 'marie@exemple.ca');
  const rt = await s.appeler('/token', formulaire({ grant_type: 'refresh_token', refresh_token: j.refresh_token }));
  assert.equal(rt.status, 200);
});

test('courriel : demandé à l\'invité seulement, refusé s\'il manque ou est invalide', async () => {
  const s = creerServeur({ TURNSTILE_SITE_KEY: SITE });
  const lettre = { expediteur: EXP, destinataire: { ...DEST, province: 'ON' }, texte: 'Bonjour.', langue: 'fr', adresses_confirmees: true };
  const invite = (await jetonInvite(s)).access_token;
  const outil = async (jeton) => (await rpc(s, jeton, 'tools/list', {})).corps.result.tools.find((o) => o.name === 'capycom_create_draft').inputSchema;
  const si = await outil(invite);
  assert.ok(si.required.includes('courriel') && /never guess/.test(si.properties.courriel.description));
  for (const extra of [{}, { courriel: '' }, { courriel: 'marie' }, { courriel: 'a b@c.ca' }, { courriel: 'a@b' }]) {
    const r = await appelOutil(s, invite, 'capycom_create_draft', { ...lettre, ...extra });
    assert.ok(r.isError && /courriel/.test(JSON.stringify(r)), JSON.stringify(extra));
  }
  assert.ok(!s.mock.appels.some((a) => a.nom === 'api_creer_courrier'));
  // Compte (Claude, Muse, clé d'API) : ni champ dans l'outil, ni champ accepté, ni champ transmis.
  const compte = (await obtenirJetons(s)).access_token;
  assert.ok(!('courriel' in (await outil(compte)).properties));
  assert.ok((await appelOutil(s, compte, 'capycom_create_draft', { ...lettre, courriel: 'marie@exemple.ca' })).isError);
  assert.ok(!(await appelOutil(s, compte, 'capycom_create_draft', lettre)).isError);
  assert.ok(!('courriel' in s.mock.etat.derniers.api_creer_courrier));
});

test('une clé d\'invité ne se colle pas et ne sert pas de jeton direct', async () => {
  const s = creerServeur({ TURNSTILE_SITE_KEY: SITE });
  const p = await ouvrirPage(s);
  const r = await s.appeler('/authorize', formulaire({ req: p.req, lang: 'fr', decision: 'oui', cle: CLE_INVITE }));
  assert.equal(r.status, 400);
  assert.equal((await rpc(s, CLE_INVITE, 'tools/list', {})).status, 401);
});
