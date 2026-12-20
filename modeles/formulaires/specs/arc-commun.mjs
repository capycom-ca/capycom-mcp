// Éléments communs aux formulaires de l'ARC en deux langues (T1-ADJ, RC592, RC65, RC4288, AUT-01).
import { T } from '../../outils/formulaire-generer.mjs';
export { T };
export const CONSULTE = '2026-12-19';
export const champ = (id, type, requis, max, fr, en, exFr, exEn, extra) => Object.assign({ id, type, requis, max, libelle: T(fr, en), exemple: T(exFr || '', exEn || exFr || '') }, extra || {});
// Champ affiché (et exigé si requis) seulement quand la condition est remplie
export const si = (cond, requis, c) => Object.assign(c, { requis: false, visibleSi: cond }, requis ? { requisSi: cond } : {});
// Titre affiché au-dessus du premier champ d'un groupe
export const groupe = (fr, en, champs) => champs.map(c => Object.assign(c, { groupe: T(fr, en) }));
export const sources = (f, code) => {
  const u = { en: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/' + f + '.html', fr: 'https://www.canada.ca/fr/agence-revenu/services/formulaires-publications/formulaires/' + f + '.html' };
  return {
    source: { en: { pdf: f + '-en.pdf', url: u.en, consulte: CONSULTE }, fr: { pdf: f + '-fr.pdf', url: u.fr, consulte: CONSULTE } },
    lien: { cle: 'page', fr: u.fr, en: u.en, but: { fr: 'Page officielle du formulaire ' + code + ' (canada.ca)', en: 'Official page of form ' + code + ' (canada.ca)' } },
  };
};
// Question à une réponse ou à plusieurs réponses, reliée à ses cases.
// rep : [valeur, zone { w, wf, i, ifr }, texte officiel anglais, texte officiel français, libellé fr, libellé en]
export const question = (id, type, requis, fr, en, rep, extra) => ({
  champ: champ(id, type, requis, 200, fr, en, '', '', Object.assign({ options: rep.map(([valeur, z, oen, ofr, lfr, len]) => Object.assign({ valeur }, z ? { texteOfficiel: oen, texteOfficielFr: ofr } : {}, { fr: lfr, en: len })) }, extra)),
  zones: rep.filter(x => x[1]).map(([valeur, z, oen, ofr]) => Object.assign({ k: 'x', champ: id }, z, type === 'cases' ? { contient: valeur } : { egal: valeur }, { labD: { en: oen, fr: ofr } })),
});
export const ouiNon = (id, requis, fr, en, w, extra) => question(id, 'choix', requis, fr, en, [['oui', { ...w, i: 0 }, 'Yes', 'Oui', 'Oui', 'Yes'], ['non', { ...w, i: 1 }, 'No', 'Non', 'Non', 'No']], extra);
export const toujours = (w, en, fr) => ({ k: 'x', toujours: true, ...w, labD: { en, fr } });

const CENTRES = {
  winnipeg14000: ['Centre fiscal de Winnipeg, Agence du revenu du Canada', 'PO Box 14000 Stn Main', 'Winnipeg', 'MB', 'R3C 3M2'],
  winnipeg14005: ['Centre fiscal de Winnipeg, Agence du revenu du Canada', 'PO Box 14005 Stn Main', 'Winnipeg', 'MB', 'R3C 0E3'],
  sudbury: ['Centre fiscal de Sudbury, Agence du revenu du Canada', 'PO Box 20000 Stn A', 'Sudbury', 'ON', 'P3A 5C1'],
  jonquiere: ['Centre fiscal de Jonquière, Agence du revenu du Canada', '2251 boulevard René-Lévesque', 'Jonquière', 'QC', 'G7S 5J2'],
  appels: ['Centre d\'arrivage des appels, Agence du revenu du Canada', '1050 Notre Dame Avenue', 'Sudbury', 'ON', 'P3A 5C1'],
  prairies: ['Bureau des services fiscaux de l\'Est des Prairies, ARC', '800-360 Main Street, PO Box 1022 Stn Main', 'Winnipeg', 'MB', 'R3C 2W2'],
  ipe: ['Centre fiscal de l\'Île-du-Prince-Édouard, ARC', '275 Pope Road', 'Summerside', 'PE', 'C1N 6A2'],
};
export const centre = (valeur, cle, service, fr, en, aideFr, aideEn) => { const c = CENTRES[cle]; return { valeur, fr, en, dest: { nom: c[0], service, ligne: c[1], ville: c[2], prov: c[3], cp: c[4] }, aide: T(aideFr, aideEn) }; };
export const DEST = T('L\'adresse vient du formulaire officiel. L\'adresse de retour est la vôtre (« Vous »).', 'The address comes from the official form. The return address is yours (“You”).');
export const avertNas = T('Le formulaire contient des renseignements protégés (NAS). Il est créé dans votre navigateur ; il est transmis à Capycom seulement si vous choisissez l\'envoi par la poste.', 'The form holds protected information (SIN). It is created in your browser; it is sent to Capycom only if you choose to mail it.');
export const avertPieces = T('Pour un envoi par Capycom, vous pouvez ajouter vos documents (PDF ou photos) à votre envoi avant de payer. Envoyez des copies et gardez les originaux.', 'If Capycom mails it for you, you can add your documents (PDF or photos) to your mailing before you pay. Send copies and keep the originals.');
export const avertSoi = T('Cet outil remplit le formulaire pour vous-même. Si vous agissez pour une autre personne, utilisez le formulaire officiel et joignez l\'autorisation demandée.', 'This tool fills in the form for yourself. If you act for someone else, use the official form and attach the required authorization.');

// Compte visé : particulier (NAS) ou entreprise (numéro à 9 chiffres, programme, 4 chiffres)
export const ENT = { champ: 'compte', egal: 'entreprise' }, PART = { champ: 'compte', egal: 'particulier' };
export const compte = (progs) => [
  champ('compte', 'choix', true, 20, 'Quel compte est visé ?', 'Which account is this about?', '', '', { defaut: 'particulier', options: [
    { valeur: 'particulier', fr: 'Mon compte de particulier', en: 'My individual account' }, { valeur: 'entreprise', fr: 'Le compte de mon entreprise', en: 'My business account' }] }),
  si(PART, true, champ('nas', 'nas', true, 11, 'Numéro d\'assurance sociale (NAS)', 'Social insurance number (SIN)', '046 454 286')),
  si(ENT, true, champ('ent_nom', 'texte', true, 80, 'Nom de l\'entreprise', 'Business name', 'ex. Menuiserie Tremblay inc.', 'e.g. Tremblay Woodworking Inc.')),
  si(ENT, true, champ('ent_prog', 'choix', true, 2, 'Compte de programme visé', 'Program account', '', '', { options: progs })),
  si(ENT, true, champ('ent_ne', 'texte', true, 9, 'Numéro d\'entreprise (9 chiffres)', 'Business number (9 digits)', '123456789', '', { motif: '^\\d{9}$' })),
  si(ENT, true, champ('ent_ref', 'texte', true, 4, 'Numéro de référence du compte (4 derniers chiffres, souvent 0001)', 'Account reference number (last 4 digits, often 0001)', '0001', '', { motif: '^\\d{4}$' })),
];
export const PROG = {
  RC: { valeur: 'RC', fr: 'RC : impôt des sociétés', en: 'RC: corporation income tax' }, RT: { valeur: 'RT', fr: 'RT : TPS/TVH', en: 'RT: GST/HST' },
  RP: { valeur: 'RP', fr: 'RP : retenues sur la paie', en: 'RP: payroll deductions' }, RZ: { valeur: 'RZ', fr: 'RZ : déclarations de renseignements', en: 'RZ: information returns' },
};
export const zonesEnt = (noms) => Object.entries(noms).flatMap(([p, w]) => [
  { w: w + '_RT1', k: 'comb', n: 9, champ: 'ent_ne', si: { champ: 'ent_prog', egal: p } },
  { w: w + '_RT2', k: 'comb', n: 4, champ: 'ent_ref', si: { champ: 'ent_prog', egal: p } },
]);
export const moi = { exp_nom: 'Julie Tremblay', exp_ligne: '4-25 rue Rideau', exp_ville: 'Ottawa', exp_prov: 'Ontario', exp_cp: 'K1N 5X8', date_lettre: '2026-12-19' };
export const versDest = (o) => ({ dest_nom: o.dest.nom, dest_service: o.dest.service, dest_ligne: o.dest.ligne, dest_ville: o.dest.ville, dest_prov: { MB: 'Manitoba', ON: 'Ontario', QC: 'Québec', PE: 'Île-du-Prince-Édouard' }[o.dest.prov], dest_cp: o.dest.cp });
