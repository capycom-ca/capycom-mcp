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

const SANS_LOT = [
  [' Up to 100 letters can go out in one bulk mailing (capycom_create_bulk_mailing), reviewed by the Capycom team before payment.', ''],
  ['The account holder pays on capycom.ca; the tools never pay.', 'The user pays on capycom.ca; the tools never pay. This connection was made without a Capycom account: 3 drafts per 24 hours, PDF files up to 3 MB, and an unpaid draft is deleted after 24 hours. The payment link opens the draft without signing in, so it is meant for the user only.']
];

export function instructionsInvite(texte) {
  return SANS_LOT.reduce((t, [a, b]) => t.replace(a, b), texte);
}

export function outilsInvite(outils) {
  return outils.filter((o) => !OUTILS_REFUSES.includes(o.name)).map((o) => ({
    ...o,
    description: o.description
      .replaceAll('on the connected Capycom account', 'on this connection')
      .replaceAll('of the connected Capycom account', 'of this connection')
      .replace(' A letter that belongs to a bulk mailing also carries id_lot.', '')
  }));
}

export function etapeInvite(langue) {
  return langue === 'en'
    ? 'The item is a draft. It is printed and mailed only after the user opens lien_paiement, checks the summary and pays. No account is needed. Anyone with this link can see the draft, so give it to the user only. An unpaid draft is deleted after 24 hours.'
    : 'Le courrier est un brouillon. Il est imprimé et posté seulement après que la personne a ouvert lien_paiement, vérifié le récapitulatif et payé. Aucun compte n\'est nécessaire. Toute personne qui a ce lien voit le brouillon : donnez-le seulement à la personne concernée. Un brouillon non payé est supprimé après 24 heures.';
}
