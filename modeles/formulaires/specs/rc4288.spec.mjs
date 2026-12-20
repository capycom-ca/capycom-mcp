import { T, champ, si, groupe, sources, question, ouiNon, toujours, centre, DEST, avertNas, avertPieces, avertSoi, compte, PROG, zonesEnt, moi, versDest } from './arc-commun.mjs';
const S = sources('rc4288', 'RC4288'), SV = 'RC4288', PT = 'PenaltyTypes.', IT = 'InterestTypes.';
const pen = ouiNon('pen', true, 'Demandez-vous l\'annulation de pénalités ?', 'Are you requesting penalty relief?', { w: 'PenaltyRelief_rb' }), int = ouiNon('int', true, 'Demandez-vous l\'annulation d\'intérêts ?', 'Are you requesting interest relief?', { w: 'InterestRelief_rb' });
const PO = { champ: 'pen', egal: 'oui' }, IO = { champ: 'int', egal: 'oui' };
const penT = question('pen_types', 'cases', true, 'Types de pénalités', 'Types of penalties', [
  ['tardive', { w: PT + 'LateFiling' }, 'Late-filing', 'Production tardive', 'Production tardive', 'Late-filing'], ['nonprod', { w: PT + 'FailureToFile' }, 'Failure to file', 'Défaut de produire', 'Défaut de produire', 'Failure to file'],
  ['omission', { w: PT + 'FailureToReport' }, 'Repeated failure', 'Omission répétée', 'Omission répétée de déclarer un revenu', 'Repeated failure to report income'], ['versement', { w: PT + 'LateRemitting' }, 'Late-remitting', 'Versement tardif', 'Versement tardif', 'Late-remitting'],
  ['electro', { w: PT + 'FailureToFileElectronically' }, 'Failure to file', 'Défaut de produire par', 'Défaut de produire par voie électronique', 'Failure to file electronically'], ['nonvers', { w: PT + 'FailureToRemit' }, 'Failure to remit', 'Défaut de versement', 'Défaut de versement', 'Failure to remit'],
  ['acomptes', { w: PT + 'InstalmentPenalty' }, 'Instalment penalty', 'Pénalité pour acomptes', 'Pénalité pour acomptes provisionnels', 'Instalment penalty'], ['autre', { w: PT + 'Other' }, 'Other', 'Autre', 'Autre', 'Other']]);
si(PO, true, penT.champ);
const intT = question('int_types', 'cases', true, 'Types d\'intérêts', 'Types of interest', [
  ['arrieres', { w: IT + 'ArrearsInterest' }, 'Arrears interest', 'Intérêts sur arriérés', 'Intérêts sur arriérés', 'Arrears interest'], ['acomptes', { w: IT + 'InstalmentInterest' }, 'Instalment interest', 'Intérêts sur acomptes provisionnels', 'Intérêts sur acomptes provisionnels', 'Instalment interest'], ['autre', { w: IT + 'InterestOther' }, 'Other', 'Autre', 'Autre', 'Other']]);
si(IO, true, intT.champ);
const raisons = question('raisons', 'cases', true, 'Pourquoi n\'avez-vous pas pu respecter vos obligations ?', 'Why were you unable to meet your obligations?', [
  ['particulier', { w: 'FinancialIndividualHardship_cb' }, 'Financial hardship', 'Difficulté financière', 'Difficultés financières (particulier) : du mal à payer la nourriture, le logement, les vêtements', 'Financial hardship (individual): difficulty affording food, shelter, clothing'],
  ['societe', { w: 'FinancialBusinessHardship_cb' }, 'Financial hardship', 'Difficulté financière', 'Difficultés financières (entreprise)', 'Financial hardship (business)'],
  ['sinistre', { w: 'NaturalDisaster_cb' }, 'Natural or human', 'Catastrophe naturelle', 'Catastrophe : inondation, incendie, tempête, pandémie', 'Disaster: flood, fire, severe weather, pandemic'],
  ['maladie', { w: 'DeathAccidentSeriousIllness_cb' }, 'Death', 'Décès', 'Décès, accident, maladie grave, détresse psychologique', 'Death, accident, serious illness, emotional or mental distress'],
  ['troubles', { w: 'Row5.Cell1.CivilDisturbance_cb' }, 'Civil disturbance', 'Troubles civils', 'Troubles civils ou interruption de services, par exemple une grève postale', 'Civil disturbance or disruption in services, for example a postal strike'],
  ['erreur', { w: 'Row6.Cell1.CivilDisturbance_cb' }, 'CRA error', 'Erreur de l\'ARC', 'Erreur de l\'ARC', 'CRA error'], ['retard', { w: 'CRADelay_cb' }, 'CRA delay', 'Retard de l\'ARC', 'Retard de l\'ARC', 'CRA delay'],
  ['autre', { w: 'OtherCircumstance_cb' }, 'Other circumstances', 'Autres circonstances', 'Autres circonstances', 'Other circumstances']]);
const NON = ['I will not be providing', 'Je ne fournirai pas', 'Je ne joins pas de documents', 'I am not including documents'];
const docs = (r, titreFr, titreEn, liste, autreW, autreE, nonW) => {
  const id = 'doc_' + r, cond = { champ: 'raisons', contient: r };
  const q = question(id, 'cases', true, 'Documents que vous joindrez : ' + titreFr, 'Documents you will include: ' + titreEn, [...liste, ['autre', { w: autreW }, 'Other', 'Autre', 'Autre document', 'Other document'], ['aucun', { w: nonW }, ...NON]]);
  si(cond, true, q.champ);
  return { ch: [q.champ, si({ champ: id, contient: 'autre' }, true, champ(id + '_txt', 'texte', true, 50, 'Précisez le document', 'Specify the document'))], z: [...q.zones, { w: autreE, champ: id + '_txt', fs: 9 }] };
};
const D = [
  docs('particulier', 'difficultés financières (particulier)', 'financial hardship (individual)', [
    ['rc376', { w: 'FormRC376_cb' }, 'Form RC376', 'Formulaire RC376', 'Formulaire RC376 (revenus, dépenses, actif et passif), fortement recommandé', 'Form RC376 (income, expenses, assets and liabilities), strongly recommended'], ['releves', { w: 'BankAndCreditStatement_cb' }, 'Bank and credit card', 'Relevés bancaires', 'Relevés bancaires et de cartes de crédit des 3 derniers mois, fortement recommandés', 'Bank and credit card statements for the last 3 months, strongly recommended'],
    ['bail', { w: 'CurrentMortgage_cb' }, 'Current mortgage', 'Relevés hypothécaires', 'Relevés hypothécaires ou bail', 'Mortgage statements or rental agreement'], ['prets', { w: 'Loans_cb' }, 'Loans', 'Prêts', 'Prêts et factures mensuelles', 'Loans and monthly bills']], 'OtherIndividualSupportingDocuments_cb', 'OtherIndividualSupportingDocumentsSpecify.OtherEntry', 'NotProvidingIndividualSupportingDocuments_cb'),
  docs('societe', 'difficultés financières (entreprise)', 'financial hardship (business)', [
    ['t2125', { w: 'FormT2125_cb' }, 'Form T2125', 'Formulaire T2125', 'Formulaire T2125 (travail indépendant)', 'Form T2125 (self-employed)'], ['etats', { w: 'Row2.Cell2.Interim_cb' }, 'Current financial statements', 'États financiers', 'États financiers actuels', 'Current financial statements']], 'Row2.Cell2.OtherFinancialBusinessHardship_cb', 'OtherSpecifycialBusinessHardship.OtherEntry', 'Row2.Cell2.NotProvidingBusinessSupportingDocuments_cb'),
  docs('sinistre', 'catastrophe', 'disaster', [
    ['incendie', { w: 'FireReport_cb' }, 'Fire report', 'Rapport d\'incendie', 'Rapport d\'incendie', 'Fire report'], ['assurance', { w: 'InsuranceReport_cb' }, 'Insurance report', 'Rapport d\'assurance', 'Rapport d\'assurance', 'Insurance report'], ['presse', { w: 'NewArticle_cb' }, 'News article', 'Article de presse', 'Article de presse', 'News article']], 'OtherNaturalDisaster_cb', 'OtherNaturalDisasterSpecify.OtherEntry', 'NotProvidingNaturalDisaster_cb'),
  docs('maladie', 'décès, accident, maladie', 'death, accident, illness', [
    ['deces', { w: 'Row4.Cell2.Death_cb' }, 'Death certificate', 'Certificat de décès', 'Certificat de décès ou avis de décès', 'Death certificate or obituary'], ['medecin', { w: 'DoctorsCertificate_cb' }, 'Doctor\'s certificate', 'Certificat médical', 'Certificat ou lettre du médecin', 'Doctor\'s certificate or letter']], 'DeathAccidentSeriousIllnessOther_cb', 'Row4.Cell2.PenaltyOtherEntry.OtherEntry', 'NotProvidingDeathAccidentSeriousIllness'),
  docs('erreur', 'erreur de l\'ARC', 'CRA error', [['preuve', { w: 'Row6.Cell2.Interim_cb' }, 'Document or screenshot', 'Document ou capture', 'Document ou capture d\'écran qui prouve l\'erreur', 'Document or screenshot that proves the error']], 'Row6.Cell2.OtherFinancialBusinessHardship_cb', 'Row6.Cell2.OtherSpecifyBusinessHardship.OtherEntry', 'Row6.Cell2.NotProvidingBusinessSupportingDocuments_cb'),
  docs('retard', 'retard de l\'ARC', 'CRA delay', [['preuve', { w: 'DocumentScreenshot_cb' }, 'Document or screenshot', 'Document ou capture', 'Document ou capture d\'écran qui prouve le retard', 'Document or screenshot that proves the delay']], 'OtherCRADelay_cb', 'OtherSpecifyCRADelay.OtherEntry', 'NotProvidingCRADelayDocuments_cb'),
];
const autreDoc = question('doc_autre', 'cases', true, 'Documents que vous joindrez : autres circonstances', 'Documents you will include: other circumstances', [['doc', { w: 'SupportingDocument_cb' }, 'Supporting document', 'Document justificatif', 'Un document justificatif', 'A supporting document'], ['aucun', { w: 'Row8.Cell2.NotProvidingBusinessSupportingDocuments_cb' }, ...NON]]);
const A = { champ: 'raisons', contient: 'autre' };
si(A, true, autreDoc.champ);
const revoir = ouiNon('revoir', true, 'Demandez-vous la révision d\'une décision d\'allègement déjà reçue ?', 'Is this a request to reconsider a previous taxpayer relief decision?', { w: 'ReconsiderDecision_rb' }, { defaut: 'non' }), RO = { champ: 'revoir', egal: 'oui' }, RN = { champ: 'revoir', egal: 'non' };
const centres = [
  centre('ouest', 'prairies', SV, 'Winnipeg : Ouest canadien et territoires', 'Winnipeg: Western Canada and the territories', 'Alberta, Colombie-Britannique, Saskatchewan, Manitoba, Territoires du Nord-Ouest, Nunavut et Yukon.', 'Alberta, British Columbia, Saskatchewan, Manitoba, Northwest Territories, Nunavut and Yukon.'),
  centre('est', 'ipe', SV, 'Summerside : Ontario, Québec et Atlantique', 'Summerside: Ontario, Quebec and Atlantic Canada', 'Ontario, Québec, Nouveau-Brunswick, Nouvelle-Écosse, Île-du-Prince-Édouard et Terre-Neuve-et-Labrador.', 'Ontario, Quebec, New Brunswick, Nova Scotia, Prince Edward Island and Newfoundland and Labrador.')];
const yn = (w, oui, non) => [[0, 'Yes', 'Oui', oui], [1, 'No', 'Non', non]].map(([i, en, fr, v]) => ({ k: 'x', w, i, toujours: true, si: { champ: 'compte', egal: v }, labD: { en, fr } }));
export default {
  id: 'rc4288', source: S.source, pages: [0, 1, 2, 3, 4],
  def: {
    icone: 'poignee', section: 'gouv',
    titre: T('Annuler des pénalités ou des intérêts de l\'ARC (RC4288)', 'Cancel CRA penalties or interest (RC4288)'),
    description: T('Remplir le formulaire RC4288 pour demander à l\'Agence du revenu du Canada d\'annuler des pénalités ou des intérêts : maladie, catastrophe, difficultés financières, erreur de l\'ARC.', 'Fill in form RC4288 to ask the Canada Revenue Agency to cancel penalties or interest: illness, disaster, financial hardship, CRA error.'),
    seo: { slug: T('allegement-contribuables-rc4288', 'taxpayer-relief-request-rc4288'),
      titre: T('RC4288 : demande d\'allègement à l\'ARC, pénalités et intérêts | Capycom', 'RC4288: CRA taxpayer relief request, fill in online | Capycom'),
      description: T('Remplissez gratuitement le formulaire RC4288 pour demander l\'annulation de pénalités ou d\'intérêts de l\'ARC. Prêt à signer et à poster au bon bureau.', 'Fill in form RC4288 for free to ask the CRA to cancel penalties or interest. Ready to sign and mail to the right office.'),
      h1: T('Demande d\'allègement pour les contribuables (formulaire RC4288)', 'Taxpayer Relief Request (Form RC4288)') },
    champs: [].concat([champ('tel', 'tel', true, 20, 'Votre numéro de téléphone', 'Your phone number', '613 555 1234'), champ('tel2', 'tel', false, 20, 'Autre numéro de téléphone', 'Alternate phone number')], compte([PROG.RC, PROG.RT, PROG.RP, PROG.RZ]),
      groupe('Pénalités', 'Penalties', [pen.champ, penT.champ, si({ champ: 'pen_types', contient: 'autre' }, true, champ('pen_autre', 'texte', true, 50, 'Précisez la pénalité', 'Specify the penalty')),
        si(PO, true, champ('pen_montant', 'texte', true, 50, 'Montant des pénalités (séparez-les s\'il y en a plusieurs)', 'Penalty amount (list them separately if there are several)', '250 $ + 250 $', '$250 + $250')), si(PO, true, champ('pen_annees', 'texte', true, 140, 'Années ou périodes visées par les pénalités', 'Tax years or periods for the penalties', '2023, 2024'))]),
      groupe('Intérêts', 'Interest', [int.champ, intT.champ, si({ champ: 'int_types', contient: 'autre' }, true, champ('int_autre', 'texte', true, 50, 'Précisez les intérêts', 'Specify the interest')),
        si(IO, true, champ('int_montant', 'texte', true, 50, 'Montant des intérêts (séparez-les s\'il y en a plusieurs)', 'Interest amount (list them separately if there are several)', '180 $', '$180')), si(IO, true, champ('int_annees', 'texte', true, 140, 'Années ou périodes visées par les intérêts', 'Tax years or periods for the interest', '2023, 2024'))]),
      groupe('Vos raisons', 'Your reasons', [raisons.champ, ...D.flatMap(d => d.ch), si(A, true, champ('circ', 'texte-long', true, 170, 'Décrivez les autres circonstances', 'Describe the other circumstances')), autreDoc.champ, si({ champ: 'doc_autre', contient: 'doc' }, true, champ('doc_autre_txt', 'texte-long', true, 260, 'Précisez le document', 'Specify the document'))]),
      groupe('Vos explications', 'Your explanation', [revoir.champ, si(RO, false, champ('rev_no', 'texte', false, 30, 'Numéro de dossier après « GB » (lettre de décision), si vous l\'avez', 'Case number after “GB” (decision letter), if you have it')), si(RO, true, champ('rev_txt', 'texte-long', true, 700, 'Pourquoi vous êtes en désaccord, avec les renseignements nouveaux', 'Why you disagree, including any new information')),
        si(RN, true, champ('details', 'texte-long', true, 1900, 'Pourquoi vous n\'avez pas pu produire votre déclaration ou payer à temps', 'Why you were unable to file your return or pay on time')),
        champ('dates', 'texte-long', false, 2500, 'Dates importantes', 'Key dates', 'ex. 29 avril : un incendie a détruit mes documents, la veille de la date limite.', 'e.g. April 29: a fire destroyed my records, the day before the deadline.'),
        champ('centre', 'choix', true, 20, 'Bureau de votre province', 'Office for your province', '', '', { options: centres })])),
    destinataire: DEST, destinataireDepuis: 'centre', liens: [S.lien],
    avertsPlus: [
      T('L\'allègement vise les pénalités et les intérêts, pas l\'impôt lui-même. Pour contester l\'impôt, voyez l\'avis d\'opposition (RC592).', 'Relief covers penalties and interest, not the tax itself. To dispute the tax, see the notice of objection (RC592).'),
      T('L\'ARC décide au cas par cas : remplir ce formulaire ne garantit pas l\'annulation. Des limites de temps s\'appliquent ; vérifiez-les sur canada.ca.', 'The CRA decides case by case: filling in this form does not guarantee relief. Time limits apply; check them on canada.ca.'),
      T('Vous pouvez aussi envoyer ce formulaire en ligne avec « Soumettre des documents » dans votre compte de l\'ARC.', 'You can also send this form online with Submit documents in your CRA account.'),
      avertPieces, avertSoi, avertNas],
  },
  exemple: { ...moi, tel: '613 555 1234', tel2: '613 555 9876', compte: 'particulier', nas: '046 454 286', pen: 'oui', pen_types: 'tardive,autre', pen_autre: 'Pénalité de retard répété', pen_montant: '250 $ + 310 $', pen_annees: '2023, 2024', int: 'oui', int_types: 'arrieres,autre', int_autre: 'Intérêts sur pénalité', int_montant: '182 $', int_annees: '2023, 2024', raisons: 'particulier,societe,sinistre,maladie,troubles,erreur,retard,autre',
    doc_particulier: 'rc376,releves,autre', doc_particulier_txt: 'Avis de fin d\'emploi', doc_societe: 'etats,autre', doc_societe_txt: 'Avis de fermeture', doc_sinistre: 'incendie,autre', doc_sinistre_txt: 'Photos des dégâts', doc_maladie: 'medecin,autre', doc_maladie_txt: 'Relevé d\'hospitalisation', doc_erreur: 'preuve,autre', doc_erreur_txt: 'Notes d\'appel', doc_retard: 'preuve,autre', doc_retard_txt: 'Accusé de réception',
    circ: 'Courrier volé dans l\'immeuble pendant trois mois.', doc_autre: 'doc', doc_autre_txt: 'Rapport de police et lettre du gestionnaire de l\'immeuble.', revoir: 'non', details: 'Un incendie a détruit notre logement le 12 avril 2024, avec tous mes documents fiscaux. J\'ai ensuite été hospitalisée pendant cinq semaines.\nJ\'ai produit ma déclaration dès que j\'ai pu obtenir des copies de mes feuillets.', dates: '12 avril 2024 : incendie du logement.\n14 avril au 20 mai 2024 : hospitalisation.\n3 juillet 2024 : déclaration envoyée.', centre: 'est', ...versDest(centres[1]) },
  zones: [
    { w: 'Section1.TaxpayerName', champ: 'exp_nom', pref: 'ent_nom' }, { w: 'Section1.MailingAddress', champ: 'exp_ligne' }, { w: 'Section1.CityTownCommunity', champ: 'exp_ville' }, { w: 'Section1.ProvinceTerritoryState', champ: 'exp_prov', fmt: 'prov-en', fmtf: 'prov-fr' },
    { w: 'Section1.PostalCodeZIP', wf: 'Section1.PostalCode_ZIP', champ: 'exp_cp', fmt: 'cp' }, { w: 'Section1.IntPhoneNumber', champ: 'tel', fmt: 'tel-tiret' }, { w: 'Section1.AltIntlTelephoneNumber', wf: 'Section1.AltIntPhoneNumber', champ: 'tel2', fmt: 'tel-tiret' },
    toujours({ w: 'SubmittingQuestion_rb', i: 1 }, 'No', 'Non'),
    ...pen.zones, ...penT.zones, { w: 'PenaltyTypes.PenaltyOtherEntry.OtherEntry', champ: 'pen_autre', fs: 9 }, { w: PT + 'PenaltyAmount', champ: 'pen_montant' }, { w: PT + 'MultipleYears', k: 'm', champ: 'pen_annees' },
    ...int.zones, ...intT.zones, { w: 'InterestOtherEntry.OtherEntry', champ: 'int_autre', fs: 9 }, { w: IT + 'InterestAmount', champ: 'int_montant' }, { w: IT + 'MultipleYears', k: 'm', champ: 'int_annees' },
    ...yn('IndividualAccount_rb', 'particulier', 'entreprise'), { w: 'IndividualAccount.SIN.SIN.SIN_Comb', k: 'comb', n: 9, champ: 'nas', fmt: 'nas' },
    ...yn('BusinessAccountQuestion_rb', 'entreprise', 'particulier'), ...zonesEnt({ RC: 'CorporationNumber', RT: 'GSTHSTNumber', RP: 'EmployerNumber', RZ: 'InformationReturns' }),
    toujours({ w: 'PenaltyInterest_rb', i: 1 }, 'No', 'Non'),
    ...raisons.zones, ...D.flatMap(d => d.z), { w: 'Row8.Cell1.NoteSpecify', k: 'm', champ: 'circ' }, ...autreDoc.zones, { w: 'SupportingDocumentSpecify', k: 'm', champ: 'doc_autre_txt' },
    ...revoir.zones, { w: 'CaseInformation.CaseNumber', champ: 'rev_no' }, { w: 'DisagreeExplination', k: 'm', champ: 'rev_txt' }, { w: 'Page4.SupportingDetails', k: 'm', champ: 'details' }, { w: 'SuppliedDates', k: 'm', champ: 'dates' },
    { w: 'CertificationTaxpayerName', champ: 'exp_nom' }, { w: 'CertificationDate', champ: 'date_lettre' },
    { p: 4, r: [22, 254, 300, 26], rf: [22, 256, 300, 26], k: 'sig' },
  ],
};
