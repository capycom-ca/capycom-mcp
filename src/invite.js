// Accès sans compte (« Continuer sans compte » sur la page de connexion).
// La clé d'invité est créée par capycom.ca après un test anti-robot, et transportée chiffrée comme une clé d'API.
// Les limites (brouillons par jour, taille des PDF, suppression après 24 h) sont appliquées par capycom.ca, pas ici.
// Un invité n'a ni envoi groupé, ni formulaire qui demande un numéro d'assurance sociale.

import { restreindre } from './profil.js';

export function estCleInvite(cle) {
  return /^capyi_[a-z0-9]{40}$/.test(String(cle || ''));
}

export const OUTILS_REFUSES = ['capycom_create_bulk_mailing', 'capycom_get_bulk_mailing_status', 'capycom_cancel_bulk_mailing'];

export function appliquerInvite(cfg, cle) {
  return estCleInvite(cle) ? { ...restreindre(cfg), invite: true } : cfg;
}

// Sans compte, le courriel est le seul moyen de recevoir la confirmation et le lien de suivi.
export const SCHEMA_COURRIEL = {
  type: 'string',
  description: 'E-mail address of the user, who has no Capycom account. It is filled in on the payment page, where the user can change it; the confirmation and the tracking link are sent there after payment, and nothing is sent before. Ask the user for it; never guess or invent one.'
};

/** Outil tel que l'invité le voit : capycom_create_draft demande en plus le courriel. */
function avecCourriel(o) {
  if (o.name !== 'capycom_create_draft') return o;
  const s = o.inputSchema;
  return { ...o, inputSchema: { ...s, properties: { ...s.properties, courriel: SCHEMA_COURRIEL }, required: [...s.required, 'courriel'] } };
}
export function schemaOutil(outil, cfg) {
  return cfg.invite ? avecCourriel(outil).inputSchema : outil.inputSchema;
}

/** Champ « courriel » à joindre au brouillon d'un invité (rien pour un compte), ou une erreur. */
export function champCourriel(args, cfg) {
  if (!cfg.invite) return { champs: {} };
  const courriel = String(args.courriel || '').trim();
  if (courriel.length > 254 || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(courriel)) return { erreurs: ['courriel : valid e-mail address of the user required / adresse courriel valide de la personne obligatoire'] };
  return { champs: { courriel } };
}

const SANS_LOT = [
  [' Up to 100 letters can go out in one bulk mailing (capycom_create_bulk_mailing), reviewed by the Capycom team before payment.', ''],
  ['The account holder pays on capycom.ca; the tools never pay.', 'The user pays on capycom.ca; the tools never pay. This connection was made without a Capycom account: 3 drafts per 24 hours, PDF files up to 3 MB, and an unpaid draft is deleted after 24 hours. Ask the user for an e-mail address before creating a draft: the confirmation and the tracking link are sent there after payment. The payment link opens the draft without signing in, so it is meant for the user only.']
];

export function instructionsInvite(texte) {
  return SANS_LOT.reduce((t, [a, b]) => t.replace(a, b), texte);
}

export function outilsInvite(outils) {
  return outils.filter((o) => !OUTILS_REFUSES.includes(o.name)).map(avecCourriel).map((o) => ({
    ...o,
    description: o.description
      .replaceAll('on the connected Capycom account', 'on this connection')
      .replaceAll('of the connected Capycom account', 'of this connection')
      .replace(' A letter that belongs to a bulk mailing also carries id_lot.', '')
  }));
}

export function etapeInvite(langue) {
  return langue === 'en'
    ? 'The item is a draft. It is printed and mailed only after the user opens lien_paiement, checks the summary and pays. No account is needed. The confirmation and the tracking link are sent to the e-mail address after payment. Anyone with this link can see the draft, so give it to the user only. An unpaid draft is deleted after 24 hours.'
    : 'Le courrier est un brouillon. Il est imprimé et posté seulement après que la personne a ouvert lien_paiement, vérifié le récapitulatif et payé. Aucun compte n\'est nécessaire. La confirmation et le lien de suivi sont envoyés au courriel indiqué après le paiement. Toute personne qui a ce lien voit le brouillon : donnez-le seulement à la personne concernée. Un brouillon non payé est supprimé après 24 heures.';
}
