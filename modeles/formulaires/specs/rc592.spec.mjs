import { T, champ, si, groupe, sources, question, ouiNon, toujours, centre, DEST, avertNas, avertPieces, avertSoi, compte, PROG, zonesEnt, PART, moi, versDest } from './arc-commun.mjs';
const S = sources('rc592', 'RC592'), I = 'IndividualAccountInformation.';
const sujets = question('sujets', 'cases', true, 'Sur quoi porte votre opposition ?', 'What are you objecting to?', [
  ['revenu', { w: I + 'IncomeTax_cb' }, 'Income tax', 'Impôt sur le revenu', 'Impôt sur le revenu', 'Income tax'],
  ['tps', { w: I + 'GST_HST_Credit_cb' }, 'GST / HST credit', 'Crédit pour la TPS/TVH', 'Crédit pour la TPS/TVH ou programme provincial', 'GST/HST credit or provincial program'],
  ['ace', { w: I + 'CCB_cb' }, 'Canada Child Benefit', 'Allocation', 'Allocation canadienne pour enfants ou programme provincial', 'Canada child benefit or provincial program'],
  ['ciph', { w: I + 'DisabilityTaxCredit_cb' }, 'Disability Tax Credit', 'Crédit d\'impôt pour personnes handicapées', 'Crédit d\'impôt pour personnes handicapées (CIPH)', 'Disability tax credit (DTC)'],
  ['tiers', { w: I + 'ThirdParty_cb' }, 'Third-party assessment', 'Cotisation de tiers', 'Cotisation de tiers (T779 ou GST259)', 'Third-party assessment (T779 or GST259)'],
  ['celiapp', { w: I + 'FHSA_cb' }, 'First Home Savings Account', 'Compte', 'Compte d\'épargne libre d\'impôt pour l\'achat d\'une première propriété (CELIAPP)', 'First home savings account (FHSA)'],
  ['celi', { w: I + 'TFSA_cb' }, 'Tax-Free Savings Account', 'Compte d\'épargne libre d\'impôt', 'Compte d\'épargne libre d\'impôt (CELI)', 'Tax-free savings account (TFSA)'],
  ['tlsu', { w: I + 'UHT_cb' }, 'Underused Housing Tax', 'Taxe sur les logements sous-utilisés', 'Taxe sur les logements sous-utilisés (TLSU)', 'Underused housing tax (UHT)'],
  ['autre', { w: I + 'Other_cb' }, 'Other', 'Autre', 'Autre', 'Other'],
]);
si(PART, true, sujets.champ);
const paie = question('paie', 'cases', true, 'Ce que vous contestez sur la paie', 'What you dispute about payroll', [
  ['rpc', { w: 'SpecifyAccounts.Payroll_cb1' }, 'Disputing payroll Canada', 'Contestation des retenues', 'Régime de pensions du Canada ou assurance-emploi', 'Canada Pension Plan or employment insurance'],
  ['impot', { w: 'SpecifyAccounts.Payroll_cb2' }, 'Disputing payroll tax', 'Contestation des', 'Retenues d\'impôt', 'Payroll tax'],
]);
si({ champ: 'ent_prog', egal: 'RP' }, true, paie.champ);
const liees = ouiNon('liees', true, 'D\'autres oppositions liées à celle-ci ont-elles été déposées ?', 'Have other related objections been filed?', { w: 'RelatedObjectsFiled_rb' }, { defaut: 'non' });
const dest = centre('sudbury', 'appels', 'RC592', 'Centre d\'arrivage des appels, Sudbury (adresse unique du formulaire)', 'Appeals Intake Centre, Sudbury (the only address on the form)', 'Adresse imprimée à la page 5 du formulaire RC592 officiel.', 'Address printed on page 5 of the official RC592 form.');
const yn = (w, oui, non) => [[0, 'Yes', 'Oui', oui], [1, 'No', 'Non', non]].map(([i, en, fr, v]) => ({ k: 'x', w, i, toujours: true, si: { champ: 'compte', egal: v }, labD: { en, fr } }));
export default {
  id: 'rc592', source: S.source, pages: [0, 1, 2, 3],
  def: {
    icone: 'megaphone', section: 'gouv',
    titre: T('Avis d\'opposition à l\'ARC (RC592)', 'Notice of objection to the CRA (RC592)'),
    description: T('Remplir le formulaire RC592 de l\'Agence du revenu du Canada pour contester un avis de cotisation ou de détermination (impôt, allocation pour enfants, TPS/TVH).', 'Fill in Canada Revenue Agency form RC592 to dispute a notice of assessment or determination (income tax, child benefit, GST/HST).'),
    seo: { slug: T('avis-opposition-arc-rc592', 'cra-notice-of-objection-rc592'),
      titre: T('RC592 : avis d\'opposition à l\'ARC à remplir en ligne | Capycom', 'RC592: CRA notice of objection, fill in online | Capycom'),
      description: T('Remplissez gratuitement l\'avis d\'opposition RC592 de l\'ARC, qui remplace le T400A. Prêt à signer et à poster au Centre d\'arrivage des appels.', 'Fill in the CRA notice of objection RC592 for free. It replaces form T400A. Ready to sign and mail to the Appeals Intake Centre.'),
      h1: T('Avis d\'opposition à l\'ARC (formulaire RC592)', 'CRA Notice of Objection (Form RC592)') },
    champs: [].concat([champ('tel', 'tel', true, 20, 'Votre numéro de téléphone', 'Your phone number', '613 555 1234')], compte([PROG.RC, PROG.RT, PROG.RP]), [
      paie.champ, sujets.champ,
      si({ champ: 'sujets', contient: 'tiers' }, false, champ('tiers_ref', 'texte', false, 40, 'Numéro de référence du tiers, si vous l\'avez', 'Third-party reference number, if you have it')),
      si({ champ: 'sujets', contient: 'autre' }, true, champ('sujet_autre', 'texte', true, 60, 'Précisez le sujet', 'Specify the subject')),
    ], groupe('L\'avis contesté', 'The notice you dispute', [
      champ('avis_date', 'date', true, 10, 'Date inscrite sur l\'avis', 'Date on the notice'),
      champ('avis_autres', 'texte', false, 110, 'Dates des autres avis, si vous en contestez plusieurs', 'Dates of the other notices, if you dispute several'),
      champ('per_du', 'date', true, 10, 'Année ou période visée, du (pour l\'impôt : le 1er janvier de l\'année)', 'Tax year or period, from (for income tax: January 1 of the year)'),
      champ('per_au', 'date', true, 10, 'au (pour l\'impôt : le 31 décembre de l\'année)', 'to (for income tax: December 31 of the year)'),
      champ('per_autres', 'texte', false, 110, 'Autres années ou périodes, s\'il y en a plusieurs', 'Other years or periods, if there are several'),
      liees.champ,
      si({ champ: 'liees', egal: 'oui' }, false, champ('liees_no', 'texte-long', false, 300, 'Numéros de dossier connus', 'Case numbers, if known')),
    ]), groupe('Vos motifs', 'Your reasons', [
      champ('motifs', 'texte-long', true, 1700, 'Faits et raisons de votre opposition', 'Facts and reasons for your objection', 'Expliquez en quoi l\'ARC a mal compris votre situation ou mal appliqué la loi.', 'Explain how the CRA misunderstood your situation or applied the law incorrectly.'),
      champ('retard', 'choix', true, 3, 'Le délai d\'opposition est-il dépassé ?', 'Is the deadline to object past?', '', '', { defaut: 'non', options: [{ valeur: 'non', fr: 'Non', en: 'No' }, { valeur: 'oui', fr: 'Oui, je demande une prorogation', en: 'Yes, I request an extension' }] }),
      si({ champ: 'retard', egal: 'oui' }, true, champ('retard_txt', 'texte-long', true, 2500, 'Ce qui vous a empêché de déposer votre opposition à temps', 'What prevented you from filing your objection on time')),
      champ('centre', 'choix', true, 20, 'Où envoyer le formulaire', 'Where to send the form', '', '', { defaut: 'sudbury', options: [dest] }),
    ])),
    destinataire: DEST, destinataireDepuis: 'centre', liens: [S.lien],
    avertsPlus: [
      T('Le délai est court : dans bien des cas, 90 jours après la date de l\'avis. Pour un particulier et l\'impôt sur le revenu, c\'est généralement la plus tardive de ces deux dates : 90 jours après l\'avis, ou un an après la date limite de production de la déclaration. Vérifiez votre délai sur canada.ca.', 'The deadline is short: in many cases, 90 days from the date of the notice. For individuals and income tax, it is generally the later of 90 days from the notice and one year after the filing due date of the return. Check your deadline on canada.ca.'),
      T('Si le délai est proche, déposez plutôt votre opposition en ligne dans votre compte de l\'ARC. Par la poste, prévoyez le temps de livraison.', 'If the deadline is close, file your objection online in your CRA account instead. By mail, allow for delivery time.'),
      T('Les intérêts continuent de courir sur un montant à payer, même contesté.', 'Interest keeps adding up on an amount you owe, even if you dispute it.'),
      avertPieces, avertSoi, avertNas],
  },
  exemple: { ...moi, tel: '613 555 1234', compte: 'particulier', nas: '046 454 286', sujets: 'revenu,autre', sujet_autre: 'Crédit pour frais médicaux', avis_date: '2026-11-10', per_du: '2025-01-01', per_au: '2025-12-31', liees: 'oui', liees_no: 'GB-0000-1111', motifs: 'L\'ARC a refusé mes frais médicaux de 2 340 $ parce que les reçus étaient illisibles.\nJe joins des copies lisibles de tous les reçus. Ces frais ont été payés en 2025 pour moi et mon enfant, et ils n\'ont pas été remboursés par une assurance.', retard: 'oui', retard_txt: 'J\'étais hospitalisée du 12 novembre au 10 décembre 2026. Une preuve d\'hospitalisation est jointe.', centre: 'sudbury', ...versDest(dest) },
  zones: [
    { w: 'Section1.TaxpayerName', champ: 'exp_nom' }, { w: 'Section1.BusinessName', champ: 'ent_nom' }, { w: 'Section1.MailingAddress', champ: 'exp_ligne' }, { w: 'Section1.CityTownCommunity', champ: 'exp_ville' },
    { w: 'Section1.ProvinceTerritoryState', champ: 'exp_prov', fmt: 'prov-en', fmtf: 'prov-fr' }, { w: 'Section1.PostalCodeZIP', champ: 'exp_cp', fmt: 'cp' }, { w: 'Page1.IntPhoneNumber', wf: 'Section1.IntPhoneNumber', champ: 'tel', fmt: 'tel-tiret' },
    toujours({ w: 'SubmittingQuestion_rb', i: 1 }, 'No', 'Non'),
    ...yn('IndividualAccountObjection_rb', 'particulier', 'entreprise'), { w: 'SIN_ITN_TTN_entry.Account_Number', k: 'comb', n: 9, champ: 'nas', fmt: 'nas' }, ...sujets.zones,
    { w: 'ThirdPartyReferenceNumber_Field', champ: 'tiers_ref', fs: 9 }, { w: 'IndividualAccount_Objection_OtherSpecify.OtherEntry', champ: 'sujet_autre', fs: 9 },
    ...yn('BusinessAccountQuestion_rb', 'entreprise', 'particulier'), ...zonesEnt({ RC: 'CorporationNumber', RT: 'GSTHSTNumber', RP: 'PayrollNumber' }), ...paie.zones,
    toujours({ w: 'ObjectionRelation_rb', i: 1 }, 'No', 'Non'), ...liees.zones, { w: 'CaseNumbersKnown', k: 'm', champ: 'liees_no' },
    { w: 'DateYYYYMMDD_Comb_Top.DateYYYYMMDD_Comb', wf: 'DateOnNote_DateField.DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'avis_date', fmt: 'aaaammjj' }, { w: 'DateOnNotice', champ: 'avis_autres', fs: 9 },
    { w: 'FromDate', k: 'comb', n: 8, champ: 'per_du', fmt: 'aaaammjj' }, { w: 'ToDate', k: 'comb', n: 8, champ: 'per_au', fmt: 'aaaammjj' }, { w: 'Page3.ReportingPeriod', champ: 'per_autres', fs: 9 },
    { w: 'DetailOnExemption', k: 'm', champ: 'retard_txt' }, { w: 'DescribeObjection', k: 'm', champ: 'motifs' },
    { w: 'CertificationTaxpayerInfo', champ: 'exp_nom' }, { w: 'Ceritification_SignatureDate.DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'date_lettre', fmt: 'aaaammjj' },
    { p: 3, r: [66, 286, 186, 26], rf: [66, 280, 186, 26], k: 'sig' },
  ],
};
