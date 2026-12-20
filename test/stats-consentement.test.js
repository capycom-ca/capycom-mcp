// Page de consentement au thème de capycom.ca (lien vers la page de la clé) et en-têtes de statistiques
// X-Capycom-Outil / X-Capycom-Client envoyés à l'API Capycom (contrat avec le site).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerServeur, obtenirJetons, enregistrerClient, pkce, rpc, appelOutil, REDIRECTION, CLE_VALIDE, BASE } from './aide.js';
import { nomClientCourt, entetesStats } from '../src/capycom.js';
import { nomClientStats } from '../src/oauth.js';
import { sceller } from '../src/crypto.js';
import { creerBrouillon } from '../serveur-modeles/creation.mjs';
import { pdfDePages } from './fixtures.js';

/** Branche un espion sur les appels à l'API : renvoie la liste { nom, entetes } (noms d'en-têtes en minuscules). */
function espionner(s) {
  const appels = [];
  const orig = s.mock.fetch;
  const espion = (u, i = {}) => {
    if (String(u).startsWith(s.env.CAPYCOM_API_BASE + '/')) {
      const h = new Headers(i.headers || {});
      appels.push({ nom: String(u).slice(s.env.CAPYCOM_API_BASE.length + 1), entetes: Object.fromEntries(h.entries()) });
    }
    return orig(u, i);
  };
  s.mock.fetch = espion;
  s.fetch = espion;
  return appels;
}

async function pageAutorisation(s, lang) {
  const client_id = await enregistrerClient(s);
  const { challenge } = await pkce();
  const q = new URLSearchParams({ response_type: 'code', client_id, redirect_uri: REDIRECTION, code_challenge: challenge, code_challenge_method: 'S256', state: 'x', lang });
  return s.appeler('/authorize?' + q);
}

test('page de consentement : explication et lien bien visible vers la page de la clé (nouvel onglet), FR et EN', async () => {
  const s = creerServeur();
  const r = await pageAutorisation(s, 'fr');
  const csp = r.headers.get('content-security-policy');
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /img-src https:\/\/capycom\.ca;/, 'seule origine ajoutée : le logo de capycom.ca');
  assert.doesNotMatch(csp, /font-src|script-src|connect-src/);
  const h = await r.text();
  assert.match(h, /<a class="btn btn-plein lien-cle" href="https:\/\/capycom\.test\/compte\/cle-api" target="_blank" rel="noopener noreferrer">/);
  assert.match(h, /Mon profil/);
  assert.match(h, /Clé API \/ MCP/);
  assert.match(h, /Générer/);
  assert.match(h, /ne s'affiche qu'une fois/);
  assert.match(h, /src="https:\/\/capycom\.ca\/static\/img\/logo\.svg"/);
  assert.match(h, /--marine:#14233f/);
  assert.doesNotMatch(h, /<script|personal_information/i);
  assert.doesNotMatch(h, /<link /i, 'aucune feuille ni police externe');
  const en = await (await pageAutorisation(s, 'en')).text();
  assert.match(en, /lang="en"/);
  assert.match(en, /href="https:\/\/capycom\.test\/compte\/cle-api" target="_blank"/);
  assert.match(en, /How to get your key/);
  assert.match(en, /My profile/);
  assert.match(en, /shown only once/);
});

test('lien de la clé : toujours à la racine du site, même quand l\'API vise version-test', async () => {
  const s = creerServeur({ CAPYCOM_API_BASE: 'https://capycom.ca/version-test/api/1.1/wf' });
  const h = await (await pageAutorisation(s, 'fr')).text();
  assert.match(h, /href="https:\/\/capycom\.ca\/compte\/cle-api"/);
});

test('page de consentement avec erreur : message en alerte, lien toujours présent', async () => {
  const s = creerServeur();
  const h0 = await (await pageAutorisation(s, 'fr')).text();
  const req = /name="req" value="([^"]+)"/.exec(h0)[1];
  const r = await s.appeler('/authorize', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ req, cle: 'mauvaise-cle-0123456789', decision: 'oui', lang: 'fr' }) });
  assert.equal(r.status, 400);
  const h = await r.text();
  assert.match(h, /class="erreur" id="cle-erreur" role="alert"/);
  assert.match(h, /compte\/cle-api/);
});

test('connexion OAuth : la vérification de la clé envoie X-Capycom-Outil: oauth_connexion et le nom du client', async () => {
  const s = creerServeur();
  const appels = espionner(s);
  await obtenirJetons(s);
  const v = appels.filter((a) => a.nom === 'api_lister_courriers');
  assert.equal(v.length, 1);
  assert.equal(v[0].entetes['x-capycom-outil'], 'oauth_connexion');
  assert.equal(v[0].entetes['x-capycom-client'], 'Claude');
  // Aucun autre en-tête que le type de contenu et les deux en-têtes de statistiques.
  assert.deepEqual(Object.keys(v[0].entetes).sort(), ['content-type', 'x-capycom-client', 'x-capycom-outil']);
});

test('appels d\'outils : nom de l\'outil et nom du client (porté par le jeton chiffré) à chaque appel de l\'API', async () => {
  const s = creerServeur();
  const t = await obtenirJetons(s);
  const appels = espionner(s);
  await appelOutil(s, t.access_token, 'capycom_estimate_price', { nombre_feuilles: 2 });
  await appelOutil(s, t.access_token, 'capycom_list_mail', {});
  await appelOutil(s, t.access_token, 'estimer_prix', { nombre_feuilles: 1 }); // ancien nom : on envoie le nom actuel
  assert.deepEqual(appels.map((a) => [a.nom, a.entetes['x-capycom-outil'], a.entetes['x-capycom-client']]), [
    ['api_estimer_prix', 'capycom_estimate_price', 'Claude'],
    ['api_lister_courriers', 'capycom_list_mail', 'Claude'],
    ['api_estimer_prix', 'capycom_estimate_price', 'Claude']
  ]);
  assert.ok(!t.access_token.includes('Claude'), 'le nom du client est chiffré dans le jeton');
  // Le nom suit le jeton rafraîchi.
  const rt = await (await s.appeler('/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh_token, client_id: t.client_id }) })).json();
  appels.length = 0;
  await appelOutil(s, rt.access_token, 'capycom_list_mail', {});
  assert.equal(appels[0].entetes['x-capycom-client'], 'Claude');
});

test('clé d\'API directe (sans OAuth) : client vide, outil renseigné', async () => {
  const s = creerServeur();
  const appels = espionner(s);
  await rpc(s, 'capy_' + 'a'.repeat(40), 'tools/call', { name: 'capycom_estimate_price', arguments: { nombre_feuilles: 1 } });
  assert.equal(appels[0].entetes['x-capycom-outil'], 'capycom_estimate_price');
  assert.equal(appels[0].entetes['x-capycom-client'], '');
});

test('ancien jeton sans nom de client : déduit du client_id, sans appel réseau', async () => {
  const s = creerServeur();
  const appels = espionner(s);
  const at = await sceller(s.env.TOKEN_SECRET, 'at', { k: CLE_VALIDE, cid: 'https://chatgpt.com/oauth/client.json', exp: s.horloge.now() + 600 });
  await appelOutil(s, at, 'capycom_list_mail', {});
  assert.equal(appels.length, 1);
  assert.equal(appels[0].entetes['x-capycom-client'], 'ChatGPT');
});

test('nom court du client : 64 caractères au plus, [A-Za-z0-9 _.-], repli sur le domaine de retour', () => {
  assert.equal(nomClientCourt('Café <IA> "test"'), 'Cafe IA test');
  assert.equal(nomClientCourt('x'.repeat(100)).length, 64);
  assert.equal(nomClientCourt(null), '');
  assert.match(nomClientCourt('Mon assistant ✨ v1.2_b-c'), /^[A-Za-z0-9 _.-]*$/);
  assert.equal(nomClientStats('Claude', 'https://claude.ai/api/mcp/auth_callback'), 'Claude');
  assert.equal(nomClientStats('Application', 'https://outil.exemple.ca/cb'), 'outil.exemple.ca');
  assert.equal(nomClientStats('', 'http://localhost:3333/callback'), 'localhost');
  assert.deepEqual(entetesStats({ outil: 'capycom_list_mail', client: 'ChatGPT' }), { 'x-capycom-outil': 'capycom_list_mail', 'x-capycom-client': 'ChatGPT' });
  assert.deepEqual(entetesStats({}), { 'x-capycom-outil': '', 'x-capycom-client': '' });
});

test('brouillon depuis un modèle : le Worker transmet outil et client au moteur, le moteur les envoie à l\'API', async () => {
  // Côté Worker : la demande au moteur porte creation.outil et creation.client.
  const s = creerServeur({ MOTEUR_URL: 'https://moteur.test', MOTEUR_SECRET: 'secret-moteur-' + 'z'.repeat(30) });
  const t = await obtenirJetons(s);
  let demande = null;
  const orig = s.fetch;
  s.fetch = async (u, i) => {
    if (String(u).startsWith('https://moteur.test/')) { demande = JSON.parse(i.body); return new Response(JSON.stringify({ statut: 'erreur', erreur: 'essai' }), { status: 200 }); }
    return orig(u, i);
  };
  const reponses = { exp_nom: 'T', exp_ligne: '1 rue A', exp_ville: 'Ottawa', exp_prov: 'Ontario', exp_cp: 'K1A 0B1', dest_nom: 'F', dest_ligne: '2 rue B', dest_ville: 'Ottawa', dest_prov: 'Ontario', dest_cp: 'K1A 0B1', date_lettre: '2026-10-26', service: 'Internet' };
  await appelOutil(s, t.access_token, 'capycom_create_draft', { modele: 'resiliation', reponses, langue: 'fr', adresses_confirmees: true });
  if (demande && demande.creation) {
    assert.equal(demande.creation.outil, 'capycom_create_draft');
    assert.equal(demande.creation.client, 'Claude');
  } else {
    assert.fail('la demande de création devait partir au moteur');
  }

  // Côté moteur : l'appel à l'API porte les deux en-têtes.
  const vus = [];
  const octets = await pdfDePages(1);
  await creerBrouillon({ api_base: 'https://capycom.test/version-test/api/1.1/wf', cle: CLE_VALIDE, outil: 'capycom_create_draft', client: 'Claude', nom_fichier: 'x.pdf', champs: {} }, octets, {
    autorisees: ['https://capycom.test/'],
    fetchApi: async (u, i) => { vus.push(new Headers(i.headers)); return new Response(JSON.stringify({ response: { statut: 'ok' } }), { status: 200 }); }
  });
  assert.equal(vus[0].get('x-capycom-outil'), 'capycom_create_draft');
  assert.equal(vus[0].get('x-capycom-client'), 'Claude');
});
