// Client de l'API Capycom v1 (backends Bubble). Voir Connecteurs/api/README.md.
// Aucune règle métier ici : prix, quotas et contrôles restent dans l'API.
// Rien n'est journalisé : ni le contenu des lettres, ni les clés.

/**
 * Nom court d'un client IA pour l'en-tête X-Capycom-Client : 64 caractères au plus, parmi [A-Za-z0-9 _.-].
 * Les accents sont retirés (« Café » devient « Cafe ») ; tout autre caractère est supprimé. Chaîne vide si rien ne reste.
 */
export function nomClientCourt(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 _.-]/g, '')
    .replace(/\s+/g, ' ').trim()
    .slice(0, 64).trim();
}

/**
 * En-têtes de statistiques envoyés à chaque appel de l'API (contrat avec le site) : nom de l'outil MCP appelé
 * (cfg.outil, « oauth_connexion » pendant la connexion) et nom court du client IA (cfg.client, vide si inconnu).
 * Aucun autre contenu.
 */
export function entetesStats(cfg) {
  return {
    'x-capycom-outil': String(cfg.outil || '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 64),
    'x-capycom-client': nomClientCourt(cfg.client)
  };
}

/** Un seul prix pour le client : la part de l'enveloppe, des timbres et des feuilles n'est pas montrée (comme sur le site). */
const DETAIL_PRIX = ['enveloppe', 'montant_enveloppe', 'montant_feuilles', 'nombre_timbres', 'montant_timbres'];
export function prixUnique(rep) {
  const r = { ...rep };
  for (const k of DETAIL_PRIX) delete r[k];
  return r;
}

function arrondir2(v) {
  return typeof v === 'number' ? Math.round(v * 100) / 100 : v;
}

async function appeler(cfg, nom, corps) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), 28000);
  let r;
  try {
    r = await cfg.fetch(`${cfg.apiBase}/${nom}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...entetesStats(cfg) },
      body: JSON.stringify(corps),
      signal: ctrl.signal
    });
  } catch (e) {
    return { statut: 'erreur', erreur: 'api_indisponible', message: 'The Capycom API did not answer.', message_fr: "L'API Capycom ne répond pas." };
  } finally {
    clearTimeout(minuteur);
  }
  const texte = await r.text();
  let json = null;
  try { json = JSON.parse(texte); } catch { /* réponse non JSON */ }
  if (!r.ok || !json) {
    // Une erreur de lecture du PDF côté Bubble arrive en HTTP 400 avec une trace technique : on ne la relaie jamais.
    if (nom === 'api_creer_courrier' && r.status === 400 && /pdf|encrypt/i.test(texte)) {
      return {
        statut: 'erreur', erreur: 'pdf_invalide',
        message: 'The PDF cannot be used (it is protected by a password or encrypted, or it is unreadable). Export an unprotected copy and try again.',
        message_fr: "Le PDF est inutilisable (protégé par un mot de passe, chiffré ou illisible). Exportez une copie sans protection et réessayez."
      };
    }
    return {
      statut: 'erreur', erreur: 'api_http_' + r.status,
      message: `The Capycom API refused the request (HTTP ${r.status}).`,
      message_fr: `L'API Capycom a refusé la requête (HTTP ${r.status}).`
    };
  }
  const rep = json.response && typeof json.response === 'object' ? json.response : {};
  const sortie = {};
  for (const [k, v] of Object.entries(rep)) sortie[k] = /(montant|total)/.test(k) ? arrondir2(v) : v;
  if (!sortie.statut) sortie.statut = 'ok';
  return prixUnique(sortie);
}

export function estimerPrix(cfg, { nombre_feuilles, couleur, recommande, manuscrit, nombre_mots, texte }) {
  const corps = { nombre_feuilles, couleur: !!couleur };
  if (recommande) corps.recommande = true;
  if (manuscrit) {
    corps.manuscrit = true;
    if (texte) corps.texte = texte; else if (nombre_mots != null) corps.nombre_mots = nombre_mots;
  }
  return appeler(cfg, 'api_estimer_prix', corps);
}

/** Envoi groupé : une lettre par destinataire, validé par l'équipe Capycom puis payé en une fois. */
export function creerLot(cfg, cle, champs) {
  return appeler(cfg, 'api_creer_lot', { cle, ...champs });
}

export function statutLot(cfg, cle, id_lot) {
  return appeler(cfg, 'api_statut_lot', { cle, id_lot });
}

export function annulerLot(cfg, cle, id_lot) {
  return appeler(cfg, 'api_annuler_lot', { cle, id_lot });
}

/** Accès sans compte : capycom.ca vérifie le test anti-robot et renvoie une clé d'invité (« capyi_ »). */
export function creerInvite(cfg, turnstile, langue) {
  return appeler(cfg, 'api_creer_invite', { turnstile, langue });
}

export async function creerCourrier(cfg, cle, champs) {
  const rep = await appeler(cfg, 'api_creer_courrier', { cle, ...champs });
  return choisirLien(cfg, rep);
}

export async function statutCourrier(cfg, cle, id_courrier) {
  const r = choisirLien(cfg, await appeler(cfg, 'api_statut_courrier', { cle, id_courrier }));
  for (const k of ['destinataire_adresse', 'expediteur_adresse']) if (k in r) r[k] = adresseOutil(r[k]);
  // Le lien de paiement ne sert qu'à un brouillon.
  if (r.lien_paiement && r.lien_suivi) delete r.lien_paiement;
  return sansVides(r);
}

/** Adresse de l'API (« ligne ») au format des outils (« adresse »), champs vides retirés. */
function adresseOutil(a) {
  if (!a) return '';
  const { ligne, ...reste } = a;
  return sansVides({ ...reste, adresse: ligne });
}

function sansVides(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined));
}

export function annulerBrouillon(cfg, cle, id_courrier) {
  return appeler(cfg, 'api_annuler_brouillon', { cle, id_courrier });
}

/** L'API renvoie cinq emplacements fixes courrier_N_*. On les met en tableau. */
export async function listerCourriers(cfg, cle) {
  const rep = await appeler(cfg, 'api_lister_courriers', { cle });
  if (rep.statut !== 'ok') return rep;
  const parN = {};
  const reste = {};
  for (const [k, v] of Object.entries(rep)) {
    const m = /^courrier_(\d+)_(.+)$/.exec(k);
    if (m) (parN[m[1]] ||= {})[m[2]] = v; else reste[k] = v;
  }
  const courriers = Object.keys(parN).map(Number).sort((a, b) => a - b)
    .map((n) => parN[n])
    .filter((c) => c.id && String(c.id).length > 0)
    .map(sansVides);
  return { ...reste, courriers };
}

/** Garde un seul lien de paiement : celui du test quand l'API visée est version-test. */
function choisirLien(cfg, rep) {
  if (rep.statut !== 'ok') return rep;
  const { lien_paiement, lien_paiement_test, ...autres } = rep;
  const lien = cfg.versionTest ? (lien_paiement_test || lien_paiement) : (lien_paiement || lien_paiement_test);
  return lien ? { ...autres, lien_paiement: lien } : autres;
}
