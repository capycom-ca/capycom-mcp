import { T, champ, si, groupe, sources, question, centre, DEST, avertNas, avertPieces, avertSoi, moi, versDest } from './arc-commun.mjs';
const S = sources('t1-adj', 'T1-ADJ'), SV = 'T1-ADJ';
const adresse = question('adresse', 'choix', true, 'Votre adresse est-elle la même que dans la déclaration ?', 'Is your address the same as on the return?', [
  ['meme', { w: 'CheckBox_Group1.CheckBox1', j: 0 }, 'same as the return', 'même adresse que dans la déclaration', 'Oui, la même', 'Yes, the same'],
  ['autre', { w: 'CheckBox_Group1.CheckBox1', j: 1 }, 'Or', 'adresse suivante', 'Non, utiliser mon adresse actuelle (carte « Vous »)', 'No, use my current address (“You” card)'],
], { defaut: 'meme' });
const centres = [
  centre('winnipeg', 'winnipeg14000', SV, 'Winnipeg : Ouest canadien, Yukon, T.N.-O., sud-ouest et nord-ouest de l\'Ontario', 'Winnipeg: Western Canada, Yukon, N.W.T., southwestern and northwestern Ontario',
    'Selon le formulaire : Alberta, Manitoba, Territoires du Nord-Ouest, Colombie-Britannique, Yukon, Regina, Saskatoon, London, Thunder Bay, Hamilton, Kitchener/Waterloo et Windsor.', 'According to the form: Alberta, Manitoba, Northwest Territories, British Columbia, Yukon, Regina, Saskatoon, London, Thunder Bay, Hamilton, Kitchener/Waterloo and Windsor.'),
  centre('sudbury', 'sudbury', SV, 'Sudbury : Toronto, Ottawa, Montréal, Outaouais, Sherbrooke, Atlantique', 'Sudbury: Toronto, Ottawa, Montréal, Outaouais, Sherbrooke, Atlantic Canada',
    'Selon le formulaire : Toronto, Barrie, Sudbury, Belleville, Kingston, Peterborough, St. Catharines, Ottawa, Outaouais, Montréal, Sherbrooke, Nouveau-Brunswick, Nouvelle-Écosse, Île-du-Prince-Édouard et Terre-Neuve-et-Labrador.', 'According to the form: Toronto, Barrie, Sudbury, Belleville, Kingston, Peterborough, St. Catharines, Ottawa, Outaouais, Montréal, Sherbrooke, New Brunswick, Nova Scotia, Prince Edward Island and Newfoundland and Labrador.'),
  centre('jonquiere', 'jonquiere', SV, 'Jonquière : Québec, Laval, Montérégie, Trois-Rivières, Nunavut', 'Jonquière: Québec City, Laval, Montérégie, Trois-Rivières, Nunavut',
    'Selon le formulaire : Chicoutimi, Montérégie-Rive-Sud, Laval, Rouyn-Noranda, Québec, Rimouski, Trois-Rivières et Nunavut.', 'According to the form: Chicoutimi, Montérégie-Rive-Sud, Laval, Rouyn-Noranda, Québec, Rimouski, Trois-Rivières and Nunavut.'),
];
const N = { 2: ['2', '3', '4'], 3: ['3', '4'], 4: ['4'] };
const lignes = [1, 2, 3, 4].flatMap(n => {
  const c = [
    champ('l' + n + '_no', 'texte', true, 7, 'Numéro de la ligne dans la déclaration', 'Line number on the return', 'ex. 10100', 'e.g. 10100'),
    champ('l' + n + '_nom', 'texte', true, 70, 'Nom de la ligne', 'Name of the line', 'ex. Revenus d\'emploi', 'e.g. Employment income'),
    champ('l' + n + '_avant', 'solde', true, 14, 'Montant précédent (celui de l\'avis de cotisation ; 0 si rien n\'était inscrit)', 'Previous amount (the one on the notice of assessment; 0 if nothing was claimed)', '28 600', '28,600'),
    champ('l' + n + '_apres', 'solde', true, 14, 'Montant corrigé', 'Revised amount', '28 800', '28,800'),
  ];
  return groupe('Changement ' + n, 'Change ' + n, n === 1 ? c : c.map(x => si({ champ: 'nb', dans: N[n] }, true, x)));
});
const zl = [1, 2, 3, 4].flatMap(n => { const r = 'Table.Row' + n + '.Cell', av = 'l' + n + '_avant', ap = 'l' + n + '_apres'; return [
  { w: r + '1', champ: 'l' + n + '_no' }, { w: r + '2', champ: 'l' + n + '_nom' }, { w: r + '3', champ: av, fmt: 'solde-en', fmtf: 'solde-fr' },
  { w: r + '4', calc: 'signe', champs: [av, ap], fs: 12 }, { w: r + '5', calc: 'change', champs: [av, ap], fmt: 'solde-en', fmtf: 'solde-fr' }, { w: r + '6', champ: ap, fmt: 'solde-en', fmtf: 'solde-fr' }]; });
export default {
  id: 't1-adj', source: S.source, pages: [0],
  def: {
    icone: 'graphique', section: 'gouv',
    titre: T('Corriger une déclaration de revenus (T1-ADJ)', 'Change a tax return (T1-ADJ)'),
    description: T('Remplir le formulaire T1-ADJ de l\'Agence du revenu du Canada pour corriger une déclaration de revenus déjà traitée : montant oublié, reçu retrouvé, erreur de ligne.', 'Fill in Canada Revenue Agency form T1-ADJ to change a tax return that has already been assessed: missed amount, late receipt, wrong line.'),
    seo: { slug: T('demande-redressement-t1-adj', 't1-adjustment-request-t1-adj'),
      titre: T('T1-ADJ : corriger sa déclaration de revenus par la poste | Capycom', 'T1-ADJ: change your tax return by mail, free form | Capycom'),
      description: T('Remplissez gratuitement le formulaire T1-ADJ de l\'ARC : les montants du redressement sont calculés pour vous. Prêt à signer, envoi par la poste possible.', 'Fill in CRA form T1-ADJ for free: the amounts of change are calculated for you. Ready to sign, mailing available.'),
      h1: T('Corriger une déclaration de revenus (formulaire T1-ADJ)', 'Change a Tax Return (Form T1-ADJ)') },
    champs: [].concat([
      champ('nas', 'nas', true, 11, 'Numéro d\'assurance sociale (NAS)', 'Social insurance number (SIN)', '046 454 286'),
      champ('annee', 'texte', true, 4, 'Année d\'imposition à corriger (une seule par formulaire)', 'Tax year to change (one per form)', 'ex. 2025', 'e.g. 2025', { motif: '^(19|20)\\d{2}$' }),
      adresse.champ,
      champ('nb', 'choix', true, 1, 'Combien de lignes voulez-vous corriger ?', 'How many lines do you want to change?', '', '', { defaut: '1', options: ['1', '2', '3', '4'].map(v => ({ valeur: v, fr: v, en: v })) }),
    ], lignes, groupe('Pour finir', 'To finish', [
      champ('details', 'texte-long', false, 380, 'Explications', 'Explanations', 'ex. J\'ai reçu un feuillet T4 supplémentaire après mon avis de cotisation.', 'e.g. I received an additional T4 slip after my notice of assessment.'),
      champ('tel_dom', 'tel', false, 20, 'Téléphone à la maison', 'Home phone number', '613 555 1234'),
      champ('tel_trav', 'tel', false, 20, 'Téléphone au travail', 'Business phone number'),
      champ('nom_form', 'texte', false, 60, 'Nom complet, nom de famille en premier (si le découpage automatique de votre nom ne convient pas)', 'Full name, surname first (if the automatic split of your name is wrong)'),
      champ('centre', 'choix', true, 20, 'Centre fiscal de votre région', 'Tax centre for your area', '', '', { options: centres }),
    ])),
    destinataire: DEST, destinataireDepuis: 'centre', liens: [S.lien],
    avertsPlus: [
      T('Attendez l\'avis de cotisation de l\'année visée avant de demander un changement.', 'Wait for the notice of assessment for that year before you ask for a change.'),
      T('Le service « Modifier ma déclaration » de votre compte de l\'ARC permet de faire la demande en ligne. Le formulaire papier sert surtout aux cas exclus de ce service.', 'The Change my Return service in your CRA account lets you make the request online. The paper form is mainly for cases that service excludes.'),
      T('Joignez les pièces justificatives du montant corrigé au complet (reçus, feuillets, annexes) si vous ne les avez pas déjà envoyées.', 'Include the supporting documents for the entire revised amount (receipts, slips, schedules) if you have not already sent them.'),
      avertPieces, avertSoi, avertNas],
  },
  exemple: { ...moi, nas: '046 454 286', annee: '2025', adresse: 'autre', nb: '2', l1_no: '10100', l1_nom: 'Revenus d\'emploi', l1_avant: '28 600', l1_apres: '28 800', l2_no: '21200', l2_nom: 'Cotisations syndicales', l2_avant: '520', l2_apres: '500,50', details: 'J\'ai reçu un feuillet T4 supplémentaire après mon avis de cotisation. Une copie du feuillet est jointe à cette demande.', tel_dom: '613 555 1234', centre: 'sudbury', ...versDest(centres[1]) },
  zones: [
    { w: 'SIN.SIN_Comb', k: 'comb', n: 9, champ: 'nas', fmt: 'nas' },
    { w: 'Date_YYYY_BordersAll', champ: 'annee' },
    { w: 'FullName', champ: 'exp_nom', fmt: 'nom-prenom', pref: 'nom_form', fs: 11 },
    ...adresse.zones,
    { w: 'Address_Multiline.Address', k: 'm', champs: ['exp_ligne', 'exp_ville', 'exp_prov', 'exp_cp'], si: { champ: 'adresse', egal: 'autre' }, fs: 9 },
    ...zl,
    { w: 'OtherDetails', k: 'm', champ: 'details', fs: 9 },
    { w: 'sfAttestation.Date', champ: 'date_lettre' },
    { w: 'HomePhoneNumber', champ: 'tel_dom', fmt: 'tel-tiret' }, { w: 'BusinessPhoneNumber', champ: 'tel_trav', fmt: 'tel-tiret' },
    { p: 0, r: [126, 128, 144, 26], rf: [126, 119, 144, 26], k: 'sig' },
  ],
};
