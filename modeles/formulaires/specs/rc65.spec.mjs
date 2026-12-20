import { T, champ, si, groupe, sources, question, ouiNon, centre, DEST, avertNas, avertSoi, moi, versDest } from './arc-commun.mjs';
const S = sources('rc65', 'RC65'), SV = 'RC65', C = { champ: 'civil', dans: ['marie', 'fait'] }, D = { champ: 'domicile', egal: 'different' }, DEM = { champ: 'demenage', egal: 'oui' };
const langue = question('langue', 'choix', true, 'Langue de correspondance avec l\'ARC', 'Language of correspondence with the CRA', [
  ['fr', { w: 'Language_RadioButtonGroup', i: 1, ifr: 0 }, 'Français', 'Français', 'Français', 'French'], ['en', { w: 'Language_RadioButtonGroup', i: 0, ifr: 1 }, 'English', 'English', 'Anglais', 'English']]);
const et = (n) => ({ w: 'MaritalStatus_List.Checkbox' + n + '.CheckBox', wf: 'MaritalStatus.Checkbox' + n + '.CheckBox' });
const civil = question('civil', 'choix', true, 'Votre nouvel état civil', 'Your new marital status', [
  ['marie', et(1), 'Married', 'Marié', 'Marié(e)', 'Married'], ['fait', et(2), 'Living common-law', 'Conjoint de fait', 'Conjoint(e) de fait', 'Living common-law'], ['separe', et(3), 'Separated', 'Séparé', 'Séparé(e)', 'Separated'],
  ['veuf', et(4), 'Widowed', 'Veuf', 'Veuf ou veuve', 'Widowed'], ['divorce', et(5), 'Divorced', 'Divorcé', 'Divorcé(e)', 'Divorced'], ['celib', et(6), 'Single', 'Célibataire', 'Célibataire', 'Single']]);
const aide = (v, fr, en) => { civil.champ.options.find(o => o.valeur === v).aide = T(fr, en); };
aide('fait', 'Vous vivez en relation conjugale depuis au moins 12 mois de suite, ou vous avez un enfant ensemble, ou cette personne a la garde de votre enfant, qui dépend entièrement d\'elle.', 'You have lived in a conjugal relationship for at least 12 months in a row, or you have a child together, or this person has custody of your child, who is wholly dependent on them.');
aide('separe', 'Attendez d\'être séparé(e) depuis au moins 90 jours de suite avant d\'envoyer le formulaire. La date à inscrire est le premier jour de la séparation.', 'Wait until you have been separated for at least 90 days in a row before you send the form. The date to enter is the first day of the separation.');
aide('celib', 'Seulement si aucun des autres états civils ne s\'applique à vous.', 'Only if none of the other marital statuses apply to you.');
const demenage = ouiNon('demenage', true, 'Avez-vous changé de province ou de territoire dans les 12 derniers mois ?', 'Have you moved from a different province or territory within the last 12 months?', { w: 'MailingAddress_sf.RadioButtonGroup', wf: 'MailingAddress_sf.IfYes_RadioButtonGroup' }, { defaut: 'non' });
const domicile = question('domicile', 'choix', true, 'Votre adresse du domicile est-elle la même que votre adresse postale ?', 'Is your home address the same as your mailing address?', [
  ['meme', { w: 'HomeAddress_sf.SameAddress' }, 'Same as mailing address', 'Même que l\'adresse postale', 'Oui, la même', 'Yes, the same'], ['different', null, '', '', 'Non, elle est différente', 'No, it is different']], { defaut: 'meme' });
const nonres = question('cj_nonres', 'cases', false, 'Résidence de votre époux ou conjoint de fait', 'Residence of your spouse or common-law partner', [
  ['oui', { w: 'Step3.SpouseNon-res' }, 'Your spouse or common-law partner is a non', 'Votre époux ou conjoint de fait est un non', 'Cette personne est non-résidente du Canada', 'This person is a non-resident of Canada']]);
si(C, false, nonres.champ);
const centres = [
  centre('winnipeg', 'winnipeg14005', SV, 'Winnipeg : Ouest canadien et territoires', 'Winnipeg: Western Canada and the territories', 'Alberta, Colombie-Britannique, Manitoba, Saskatchewan, Nunavut, Territoires du Nord-Ouest et Yukon.', 'Alberta, British Columbia, Manitoba, Saskatchewan, Northwest Territories, Nunavut and Yukon.'),
  centre('sudbury', 'sudbury', SV, 'Sudbury : Ontario et Atlantique', 'Sudbury: Ontario and Atlantic Canada', 'Ontario, Nouveau-Brunswick, Nouvelle-Écosse, Île-du-Prince-Édouard et Terre-Neuve-et-Labrador.', 'Ontario, New Brunswick, Nova Scotia, Prince Edward Island and Newfoundland and Labrador.'),
  centre('jonquiere', 'jonquiere', SV, 'Jonquière : Québec', 'Jonquière: Quebec', 'Province de Québec.', 'Province of Quebec.'),
];
const P = { fmt: 'prov-en', fmtf: 'prov-fr' };
export default {
  id: 'rc65', source: S.source, pages: [0, 1],
  def: {
    icone: 'coeur', section: 'gouv',
    titre: T('Changement d\'état civil à l\'ARC (RC65)', 'Marital status change with the CRA (RC65)'),
    description: T('Remplir le formulaire RC65 pour annoncer à l\'Agence du revenu du Canada un mariage, une union de fait, une séparation, un divorce ou un décès du conjoint.', 'Fill in form RC65 to tell the Canada Revenue Agency about a marriage, common-law relationship, separation, divorce or death of a spouse.'),
    seo: { slug: T('changement-etat-civil-arc-rc65', 'cra-marital-status-change-rc65'),
      titre: T('RC65 : changement d\'état civil à l\'ARC, à remplir en ligne | Capycom', 'RC65: CRA marital status change, fill in online | Capycom'),
      description: T('Mariage, union de fait, séparation, divorce : remplissez gratuitement le formulaire RC65 de l\'ARC. Prêt à signer et à poster au bon centre fiscal.', 'Marriage, common-law, separation, divorce: fill in CRA form RC65 for free. Ready to sign and mail to the right tax centre.'),
      h1: T('Changement d\'état civil à l\'ARC (formulaire RC65)', 'CRA Marital Status Change (Form RC65)') },
    champs: [].concat([
      champ('nas', 'nas', true, 11, 'Votre numéro d\'assurance sociale (NAS)', 'Your social insurance number (SIN)', '046 454 286'),
      champ('naissance', 'date', true, 10, 'Votre date de naissance', 'Your date of birth'), langue.champ,
      champ('tel_dom', 'tel', false, 20, 'Téléphone à la maison', 'Home phone number', '613 555 1234'), champ('tel_cell', 'tel', false, 20, 'Cellulaire', 'Cell phone number'), champ('tel_trav', 'tel', false, 20, 'Téléphone au travail', 'Work phone number'),
    ], groupe('Votre état civil', 'Your marital status', [
      civil.champ, champ('civil_date', 'date', true, 10, 'Date du début de cet état civil', 'Date this status began'),
    ]), groupe('Votre époux ou conjoint de fait', 'Your spouse or common-law partner', [
      si(C, true, champ('cj_prenom', 'texte', true, 50, 'Prénom', 'First name')), si(C, true, champ('cj_nom', 'texte', true, 50, 'Nom de famille', 'Last name')),
      si(C, false, champ('cj_nas', 'nas', false, 11, 'Numéro d\'assurance sociale (NAS)', 'Social insurance number (SIN)')), si(C, true, champ('cj_naissance', 'date', true, 10, 'Date de naissance', 'Date of birth')),
      si(C, false, champ('cj_adresse', 'texte-long', false, 160, 'Son adresse, seulement si elle est différente de la vôtre', 'Their address, only if it is different from yours')), nonres.champ,
    ]), groupe('Votre adresse', 'Your address', [
      demenage.champ, si(DEM, true, champ('prov_avant', 'province', true, 30, 'Province ou territoire précédent', 'Previous province or territory')), si(DEM, true, champ('date_dem', 'date', true, 10, 'Date du déménagement', 'Date you moved')),
      domicile.champ, si(D, true, champ('dom_ligne', 'texte', true, 90, 'Domicile : appartement, numéro et rue', 'Home: apartment, street number and name')), si(D, true, champ('dom_ville', 'texte', true, 60, 'Domicile : ville', 'Home: city')),
      si(D, true, champ('dom_prov', 'province', true, 30, 'Domicile : province ou territoire', 'Home: province or territory')), si(D, true, champ('dom_cp', 'cp', true, 7, 'Domicile : code postal', 'Home: postal code', 'K1A 0B1')),
    ]), groupe('Pour finir', 'To finish', [
      champ('prenom_form', 'texte', false, 60, 'Votre prénom, si le découpage automatique de votre nom ne convient pas', 'Your first name, if the automatic split of your name is wrong'), champ('nom_form', 'texte', false, 60, 'Votre nom de famille, si le découpage automatique ne convient pas', 'Your last name, if the automatic split is wrong'),
      champ('centre', 'choix', true, 20, 'Centre fiscal de votre province', 'Tax centre for your province', '', '', { options: centres }),
    ])),
    destinataire: DEST, destinataireDepuis: 'centre', liens: [S.lien],
    avertsPlus: [
      T('Prévenez l\'ARC au plus tard à la fin du mois qui suit le changement. Pour une séparation, attendez d\'avoir vécu séparément au moins 90 jours de suite.', 'Tell the CRA by the end of the month after the change. For a separation, wait until you have lived apart for at least 90 days in a row.'),
      T('Vous pouvez aussi déclarer ce changement dans votre compte de l\'ARC ou au 1-800-387-1193, sans formulaire papier.', 'You can also report this change in your CRA account or by calling 1-800-387-1193, with no paper form.'),
      T('Ce changement peut modifier vos prestations et crédits pour enfants et familles.', 'This change can affect your child and family benefits and credits.'),
      avertSoi, avertNas],
  },
  exemple: { ...moi, nas: '046 454 286', naissance: '1985-03-17', langue: 'fr', tel_dom: '613 555 1234', tel_cell: '613 555 9876', civil: 'marie', civil_date: '2026-11-28', cj_prenom: 'Marc', cj_nom: 'Dubois', cj_nas: '046 454 286', cj_naissance: '1983-07-02', cj_adresse: '12 boulevard Saint-Laurent, Montréal QC H2Y 2Y5', cj_nonres: 'oui', demenage: 'oui', prov_avant: 'Québec', date_dem: '2026-09-01', domicile: 'different', dom_ligne: '88 chemin du Lac', dom_ville: 'Kanata', dom_prov: 'Ontario', dom_cp: 'K2K 1X1', centre: 'sudbury', ...versDest(centres[1]) },
  zones: [
    { w: 'Step1.SIN_Comb_Top.SIN_Comb', k: 'comb', n: 9, champ: 'nas', fmt: 'nas' }, { w: 'Step1.FirstName', champ: 'exp_nom', fmt: 'prenom', pref: 'prenom_form' }, { w: 'Step1.LastName', champ: 'exp_nom', fmt: 'nom', pref: 'nom_form' },
    { w: 'DOB_Step1.DateYYYYMMDD_Comb', wf: 'Step1.DOB.DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'naissance', fmt: 'aaaammjj' }, ...langue.zones,
    { w: 'TelephoneNumber1', champ: 'tel_dom', fmt: 'tel-tiret' }, { w: 'TelephoneNumber2', champ: 'tel_trav', fmt: 'tel-tiret' }, { w: 'TelephoneNumber3', champ: 'tel_cell', fmt: 'tel-tiret' },
    { w: 'MailingAddress1', champ: 'exp_ligne' }, { w: 'City1', champ: 'exp_ville' }, { w: 'ProvState_DropDown1', wf: 'MailingAddress_sf.Prov_DropDown', champ: 'exp_prov', ...P }, { w: 'MailingAddress_sf.PostalCode', wf: 'MailingAddress_sf.PostalCode_Underlined', champ: 'exp_cp', fmt: 'cp' },
    ...demenage.zones, { w: 'MailingAddress_sf.ProvState_DropDown', champ: 'prov_avant', ...P }, { w: 'MailingAddress_sf.Date.DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'date_dem', fmt: 'aaaammjj' },
    ...domicile.zones, { w: 'HomeAddress_sf.HomeAddress', champ: 'dom_ligne' }, { w: 'HomeAddress_sf.City', champ: 'dom_ville' }, { w: 'HomeAddress_sf.ProvState_DropDown2', wf: 'HomeAddress_sf.Prov_DropDown', champ: 'dom_prov', ...P }, { w: 'HomeAddress_sf.PostalCode', wf: 'HomeAddress_sf.PostalCode_Underlined', champ: 'dom_cp', fmt: 'cp' },
    ...civil.zones, { w: 'Step3.Date.DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'civil_date', fmt: 'aaaammjj' },
    { w: 'Step3.SIN_Comb_Top.SIN_Comb', k: 'comb', n: 9, champ: 'cj_nas', fmt: 'nas' }, { w: 'Step3.FirstName', champ: 'cj_prenom' }, { w: 'Step3.LastName', champ: 'cj_nom' }, { w: 'S3_DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'cj_naissance', fmt: 'aaaammjj' },
    { w: 'SpouseAddress.MultilineTextField', k: 'm', champ: 'cj_adresse' }, ...nonres.zones,
    { w: 'Step4.Date1.DateYYYYMMDD_Comb', k: 'comb', n: 8, champ: 'date_lettre', fmt: 'aaaammjj' },
    { p: 1, r: [78, 129, 350, 26], rf: [78, 120, 350, 26], k: 'sig' },
  ],
};
