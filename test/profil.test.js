import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerServeur, obtenirJetons, pkce, rpc, appelOutil, CLE_VALIDE } from './aide.js';
import { estChampNas, estClientRestreint } from '../src/profil.js';

const CID_CHATGPT = 'https://chatgpt.com/oauth/AbC123/client.json';
const RU_CHATGPT = 'https://chatgpt.com/connector/oauth/AbC123';

// Jetons OAuth pour le client ChatGPT (document CIMD inaccessible : repli de oauth.js).
async function jetonsChatGPT(s) {
  s.mock.fetch = ((orig) => async (u, i) => (String(u) === CID_CHATGPT ? new Response('blocked', { status: 403 }) : orig(u, i)))(s.mock.fetch);
  const appeler = (u, i) => import('../src/index.js').then((m) => m.traiterRequete(new Request('https://mcp.test' + u, i), s.env, { fetch: s.mock.fetch, maintenant: s.horloge.now }));
  const { verifier, challenge } = await pkce();
  const q = new URLSearchParams({ response_type: 'code', client_id: CID_CHATGPT, redirect_uri: RU_CHATGPT, code_challenge: challenge, code_challenge_method: 'S256', state: 'e' });
  const page = await (await appeler('/authorize?' + q)).text();
  const req = /name="req" value="([^"]+)"/.exec(page)[1];
  const post = await appeler('/authorize', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ req, cle: CLE_VALIDE, decision: 'oui', lang: 'fr' }) });
  const code = new URL(post.headers.get('location')).searchParams.get('code');
  const tok = await appeler('/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: RU_CHATGPT, client_id: CID_CHATGPT }) });
  return (await tok.json()).access_token;
}

const INTERDIT = /insurance|\bSIN\b|\bNAS\b|RC66|rc66|assurance sociale/i;

test('profil ChatGPT : aucun identifiant gouvernemental dans les outils, instructions et prompts', async () => {
  const s = creerServeur();
  const at = await jetonsChatGPT(s);
  const outils = (await rpc(s, at, 'tools/list')).corps.result.tools;
  assert.equal(outils.length, 12);
  assert.doesNotMatch(JSON.stringify(outils), INTERDIT);
  const init = (await rpc(s, at, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } })).corps.result;
  assert.doesNotMatch(init.instructions, INTERDIT);
  const prompts = (await rpc(s, at, 'prompts/list')).corps.result.prompts;
  assert.ok(!prompts.some((p) => p.name === 'rc66'));
  for (const p of prompts) {
    const r = (await rpc(s, at, 'prompts/get', { name: p.name, arguments: { langue: 'en' } })).corps.result;
    assert.doesNotMatch(JSON.stringify(r), INTERDIT, p.name);
  }
});

test('profil ChatGPT : RC66 absent, champs NAS retirés de la contestation de crédit', async () => {
  const s = creerServeur();
  const at = await jetonsChatGPT(s);
  const liste = JSON.parse((await appelOutil(s, at, 'capycom_list_templates', { langue: 'en' })).content[0].text);
  assert.deepEqual(liste.modeles.map((m) => m.id).sort(), ['credit', 'resiliation']);
  const rc = await appelOutil(s, at, 'capycom_describe_template', { modele: 'rc66', langue: 'en' });
  assert.equal(rc.isError, true);
  for (const langue of ['en', 'fr']) {
    const d = JSON.parse((await appelOutil(s, at, 'capycom_describe_template', { modele: 'credit', langue })).content[0].text);
    const champs = d.questions.flatMap((q) => q.champs);
    assert.ok(champs.length > 5);
    assert.ok(!champs.some((c) => c.type === 'nas'));
    assert.doesNotMatch(JSON.stringify(d), /insurance number|\bSIN\b|\bNAS\b|assurance sociale|_nas\b/i, langue);
  }
});

test('profil complet inchangé pour un client autre que ChatGPT (Claude, DCR)', async () => {
  const s = creerServeur();
  const t = await obtenirJetons(s);
  for (const jeton of [t.access_token]) {
    const outils = JSON.stringify((await rpc(s, jeton, 'tools/list')).corps.result.tools);
    assert.match(outils, /RC66/);
    const liste = JSON.parse((await appelOutil(s, jeton, 'capycom_list_templates', { langue: 'en' })).content[0].text);
    assert.ok(liste.modeles.some((m) => m.id === 'rc66'));
    const d = JSON.parse((await appelOutil(s, jeton, 'capycom_describe_template', { modele: 'credit', langue: 'en' })).content[0].text);
    assert.ok(d.questions.flatMap((q) => q.champs).some((c) => c.type === 'nas'));
  }
});

test('ChatGPT grand public : client CIMD connu même si son document est inaccessible, profil restreint', async () => {
  const s = creerServeur();
  const cid = 'https://chatgpt.com/oauth/client.json';
  const ru = 'https://chatgpt.com/connector_platform_oauth_redirect';
  s.mock.fetch = ((orig) => async (u, i) => (String(u) === cid ? new Response('blocked', { status: 403 }) : orig(u, i)))(s.mock.fetch);
  const appeler = (u, i) => import('../src/index.js').then((m) => m.traiterRequete(new Request('https://mcp.test' + u, i), s.env, { fetch: s.mock.fetch, maintenant: s.horloge.now }));
  const { verifier, challenge } = await pkce();
  const q = (r) => new URLSearchParams({ response_type: 'code', client_id: cid, redirect_uri: r, code_challenge: challenge, code_challenge_method: 'S256', state: 'e' });
  assert.equal((await appeler('/authorize?' + q('https://chatgpt.com/autre'))).status, 400);
  const page = await (await appeler('/authorize?' + q(ru))).text();
  assert.match(page, /ChatGPT/);
  const req = /name="req" value="([^"]+)"/.exec(page)[1];
  const post = await appeler('/authorize', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ req, cle: CLE_VALIDE, decision: 'oui', lang: 'fr' }) });
  const code = new URL(post.headers.get('location')).searchParams.get('code');
  const at = (await (await appeler('/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: ru, client_id: cid }) })).json()).access_token;
  assert.doesNotMatch(JSON.stringify((await rpc(s, at, 'tools/list')).corps.result.tools), INTERDIT);
});

test('profil : reconnaissance du client et des champs NAS', () => {
  assert.equal(estClientRestreint(CID_CHATGPT), true);
  assert.equal(estClientRestreint('https://claude.ai/oauth/mcp-oauth-client-metadata'), false);
  assert.equal(estClientRestreint(null), false);
  assert.equal(estChampNas('credit', 'cr_nas'), true);
  assert.equal(estChampNas('credit', 'cr_anc_nas'), true);
  assert.equal(estChampNas('credit', 'cr_s_nas'), true);
  assert.equal(estChampNas('credit', 'cr_nom'), false);
});

test('Meta Muse : client CIMD accepté avec sa seule adresse de retour, profil complet', async () => {
  const s = creerServeur();
  const cid = 'https://platform.muse.ai/oauth/client-metadata.json';
  const ru = 'https://platform.muse.ai/oauth/credential-test/callback';
  const doc = { client_id: cid, client_name: 'Muse', redirect_uris: [ru], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' };
  s.mock.fetch = ((orig) => async (u, i) => (String(u) === cid ? new Response(JSON.stringify(doc), { status: 200, headers: { 'content-type': 'application/json' } }) : orig(u, i)))(s.mock.fetch);
  const appeler = (u, i) => import('../src/index.js').then((m) => m.traiterRequete(new Request('https://mcp.test' + u, i), s.env, { fetch: s.mock.fetch, maintenant: s.horloge.now }));
  const { verifier, challenge } = await pkce();
  const q = (r) => new URLSearchParams({ response_type: 'code', client_id: cid, redirect_uri: r, code_challenge: challenge, code_challenge_method: 'S256', state: 'e', scope: 'courrier', prompt: 'login', login_hint: 'demo@capycom.ca' });
  assert.equal((await appeler('/authorize?' + q('https://platform.muse.ai/autre/callback'))).status, 400);
  const page = await (await appeler('/authorize?' + q(ru))).text();
  assert.match(page, /Muse/);
  const req = /name="req" value="([^"]+)"/.exec(page)[1];
  const post = await appeler('/authorize', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ req, cle: CLE_VALIDE, decision: 'oui', lang: 'en' }) });
  const loc = new URL(post.headers.get('location'));
  assert.equal(loc.origin + loc.pathname, ru);
  const at = (await (await appeler('/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code: loc.searchParams.get('code'), code_verifier: verifier, redirect_uri: ru, client_id: cid }) })).json()).access_token;
  assert.ok(at);
  assert.match(JSON.stringify((await rpc(s, at, 'tools/list')).corps.result.tools), /RC66/);
});

test('Meta Muse : repli si platform.muse.ai refuse le téléchargement du document', async () => {
  const s = creerServeur();
  const cid = 'https://platform.muse.ai/oauth/client-metadata.json';
  s.mock.fetch = ((orig) => async (u, i) => (String(u) === cid ? new Response('blocked', { status: 403 }) : orig(u, i)))(s.mock.fetch);
  const { challenge } = await pkce();
  const q = (r) => '/authorize?' + new URLSearchParams({ response_type: 'code', client_id: cid, redirect_uri: r, code_challenge: challenge, code_challenge_method: 'S256', state: 'e' });
  const ok = await s.appeler(q('https://platform.muse.ai/oauth/credential-test/callback'));
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /Muse/);
  assert.equal((await s.appeler(q('https://platform.muse.ai/oauth/autre'))).status, 400);
});
