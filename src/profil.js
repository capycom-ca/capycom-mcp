// Profil « sans identifiant gouvernemental » : appliqué aux connexions OAuth de ChatGPT (décision d'Adel, 2026-12-10).
// Les règles des plugins ChatGPT interdisent de demander un identifiant gouvernemental (NAS, SSN...).
// Pour ce client : pas de RC66 ni de formulaire de l'ARC, pas de champ de type « nas » (contestation de crédit), et aucune mention du NAS.
// Claude, les clés d'API et les autres clients gardent tout.

import { DEFS, modelesActifs, FORMULAIRES_ARC } from './modeles-commun.js';

// RC66 et les formulaires de l'ARC demandent tous le NAS : ils ne sont pas proposés à ce client.
export const MODELES_EXCLUS = ['rc66', ...FORMULAIRES_ARC];

export function estClientRestreint(cid) {
  return typeof cid === 'string' && /^https:\/\/chatgpt\.com\//.test(cid);
}

/** Renvoie une copie de cfg avec le profil restreint appliqué (modèles filtrés, drapeau restreint). */
export function appliquerProfil(cfg, cid) {
  return estClientRestreint(cid) ? restreindre(cfg) : cfg;
}

/** Profil sans identifiant gouvernemental, quel que soit le client (ChatGPT et accès sans compte). */
export function restreindre(cfg) {
  const restants = modelesActifs({ MODELES_ACTIFS: cfg.modelesActifs }).filter((m) => !MODELES_EXCLUS.includes(m));
  return { ...cfg, restreint: true, modelesActifs: (restants.length ? restants : ['resiliation']).join(',') };
}

export const CONF_RESTREINT = {
  en: 'The answers may contain personal data (name, address, account details). They pass through this server only to produce the PDF, they are never stored or logged, and the Capycom connector never pays.',
  fr: 'Les réponses peuvent contenir des données personnelles (nom, adresse, détails de compte). Elles passent par ce serveur seulement pour produire le PDF, ne sont jamais conservées ni journalisées, et le connecteur Capycom ne paie jamais.'
};

// Remplacements de texte dans les définitions d'outils et les instructions.
const REMPLACEMENTS = [
  ['The answers may contain very sensitive personal data (social insurance number, children, status in Canada). They pass through this server only to produce the PDF, they are never stored or logged, and the Capycom connector never pays.', CONF_RESTREINT.en],
  [', the CRA Canada child benefits application (RC66) or a credit report dispute', ' or a credit report dispute'],
  ['(cancellation letters, CRA forms such as RC66, credit report disputes)', '(cancellation letters, credit report disputes)'],
  ['(official forms such as the CRA form RC66, credit report disputes, cancellation letters)', '(credit report disputes, cancellation letters)']
];

export function texteRestreint(s) {
  let t = String(s);
  for (const [a, b] of REMPLACEMENTS) t = t.split(a).join(b);
  return t;
}

export function versionRestreinte(obj) {
  return JSON.parse(texteRestreint(JSON.stringify(obj)));
}

// Champs retirés en plus de ceux de type « nas » : la case « Mon NAS est erroné » de la contestation de crédit.
const CHAMPS_EXCLUS = { credit: ['cr_s_nas'] };

/** Identifiants des champs de type « nas » d'un modèle ({n} des champs répétés devient un nombre). */
const NAS = {};
function trouverNas(o, out) {
  if (Array.isArray(o)) { o.forEach((x) => trouverNas(x, out)); return; }
  if (o && typeof o === 'object') {
    if (o.type === 'nas' && typeof o.id === 'string') out.push(new RegExp('^' + o.id.replace(/\{n\}/g, '\\d+') + '$'));
    Object.values(o).forEach((x) => trouverNas(x, out));
  }
}
/** Vrai si le champ demande ou désigne un identifiant gouvernemental (refusé dans le profil restreint). */
export function estChampNas(modele, idChamp) {
  if (!NAS[modele]) { NAS[modele] = []; if (DEFS[modele]) trouverNas(DEFS[modele], NAS[modele]); }
  return (CHAMPS_EXCLUS[modele] || []).includes(idChamp) || NAS[modele].some((re) => re.test(idChamp));
}

const REMPLACEMENTS_DESCRIPTION = [
  ['date of birth, SIN, phone', 'date of birth, phone'],
  ['date de naissance, NAS, téléphone', 'date de naissance, téléphone'],
  ['cr_s_dob, cr_s_nas, cr_s_tel', 'cr_s_dob, cr_s_tel'],
  ['Les réponses peuvent contenir des données très sensibles (numéro d’assurance sociale, enfants, statut au Canada). Elles passent par ce serveur seulement pour produire le PDF, ne sont jamais conservées ni journalisées, et le connecteur Capycom ne paie jamais.', CONF_RESTREINT.fr]
];

/** Description d'un modèle (résultat de decrire) sans les champs ni les mentions d'identifiant gouvernemental. */
export function descriptionRestreinte(modele, d) {
  const garder = (c) => c.type !== 'nas' && !estChampNas(modele, c.id);
  const copie = { ...d };
  if (Array.isArray(d.questions)) {
    copie.questions = d.questions.map((q) => ({
      ...q,
      champs: (q.champs || []).filter(garder).map((c) => (Array.isArray(c.membres) ? { ...c, membres: c.membres.filter((m) => !estChampNas(modele, m)) } : c))
    }));
  }
  let t = texteRestreint(JSON.stringify(copie));
  for (const [a, b] of REMPLACEMENTS_DESCRIPTION) t = t.split(a).join(b);
  return JSON.parse(t);
}
