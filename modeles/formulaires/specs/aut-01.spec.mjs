import { T, champ, si, groupe, sources, question, toujours, centre, DEST, avertNas, ENT, PART, moi, versDest } from './arc-commun.mjs';
const S = sources('aut-01', 'AUT-01'), SV = 'AUT-01';
const rep = question('rep', 'choix', true, 'Qui autorisez-vous ?', 'Who are you authorizing?', [
  ['personne', { w: 'P2_Ln1_sf.P2_Ln1_cb' }, 'Option 1', 'Option 1', 'Une personne (proche, comptable)', 'An individual (relative, accountant)'], ['firme', { w: 'P2_Ln3_sf.P2_Ln1_cb' }, 'Option 2', 'Option 2', 'Une entreprise (cabinet)', 'A firm']]);
const niveau = question('niveau', 'choix', true, 'Niveau d\'accès', 'Level of access', [
  ['1', { w: 'P3_Ln1_sf.P3_cb' }, 'Level 1', 'Niveau 1', 'Niveau 1 : voir mes renseignements seulement', 'Level 1: see my information only'], ['2', { w: 'P3_Ln3_sf.P3_cb' }, 'Level 2', 'Niveau 2', 'Niveau 2 : voir mes renseignements et demander certains changements', 'Level 2: see my information and request certain changes']]);
const q = (i) => ({ w: 'P5_Ln3_sf.cbGrp', wf: 'P5_Ln1_sf.cbGrp', i });
const qualite = question('qualite', 'choix', true, 'Vous signez en tant que', 'You are signing as', [
  ['contribuable', q(0), 'taxpayer', 'le contribuable', 'Contribuable', 'Taxpayer'], ['parent', q(1), 'parent or legal guardian', 'le parent ou le tuteur', 'Parent ou tuteur d\'un contribuable de moins de 16 ans', 'Parent or legal guardian of a taxpayer under 16'],
  ['legal', q(2), 'legal representative', 'le représentant légal', 'Représentant légal (exécuteur, fondé de pouvoir, fiduciaire)', 'Legal representative (executor, power of attorney, trustee)'], ['proprio', q(3), 'owner', 'le propriétaire', 'Propriétaire unique ou associé', 'Sole proprietor or partner'],
  ['osbl', q(4), 'officer of a non-profit', 'l\'agent d\'un organisme', 'Agent d\'un organisme à but non lucratif', 'Officer of a non-profit organization'], ['admin', q(5), 'corporate director', 'l\'administrateur', 'Administrateur ou dirigeant d\'une société', 'Corporate director or officer'],
  ['delegue', q(6), 'individual with delegated', 'la personne détenant', 'Personne avec pouvoirs délégués pour l\'entreprise', 'Individual with delegated authority for the business']]);
const R1 = { champ: 'rep', egal: 'personne' }, R2 = { champ: 'rep', egal: 'firme' };
// Parent, tuteur ou représentant légal : le compte (étape 1) est au nom du contribuable, pas du signataire
const TIERS = { champ: 'qualite', dans: ['parent', 'legal'] };
const centres = [
  centre('jonquiere', 'jonquiere', SV, 'Jonquière : vous habitez au Québec, ou le formulaire est en français', 'Jonquière: you live in Quebec, or the form is in French', 'Selon le formulaire : formulaire rempli en français, ou résidents du Québec.', 'According to the form: forms completed in French, or residents of Quebec.'),
  centre('sudbury', 'sudbury', SV, 'Sudbury : vous habitez en Ontario, formulaire en anglais', 'Sudbury: you live in Ontario, form in English', 'Selon le formulaire : résidents de l\'Ontario ou de l\'extérieur du Canada, formulaire en anglais.', 'According to the form: residents of Ontario or outside Canada, form completed in English.'),
  centre('winnipeg', 'winnipeg14000', SV, 'Winnipeg : ailleurs au Canada, formulaire en anglais', 'Winnipeg: anywhere else in Canada, form in English', 'Selon le formulaire : ailleurs au Canada, formulaire en anglais.', 'According to the form: anywhere else in Canada, form completed in English.')];
export default {
  id: 'aut-01', source: S.source, pages: [0, 1],
  def: {
    icone: 'carte_id', section: 'gouv',
    titre: T('Autoriser un représentant auprès de l\'ARC (AUT-01)', 'Authorize a representative with the CRA (AUT-01)'),
    description: T('Remplir le formulaire AUT-01 pour permettre à un proche, à un comptable ou à un cabinet de parler de votre dossier avec l\'Agence du revenu du Canada.', 'Fill in form AUT-01 to let a relative, an accountant or a firm deal with the Canada Revenue Agency about your file.'),
    seo: { slug: T('autoriser-representant-arc-aut-01', 'cra-authorize-representative-aut-01'),
      titre: T('AUT-01 : autoriser un représentant à l\'ARC, à remplir en ligne | Capycom', 'AUT-01: authorize a CRA representative, fill in online | Capycom'),
      description: T('Remplissez gratuitement le formulaire AUT-01 de l\'ARC pour autoriser un proche ou un comptable par téléphone et par la poste. Prêt à signer.', 'Fill in CRA form AUT-01 for free to authorize a relative or accountant by phone and mail. Ready to sign.'),
      h1: T('Autoriser un représentant auprès de l\'ARC (formulaire AUT-01)', 'Authorize a Representative with the CRA (Form AUT-01)') },
    champs: [].concat([
      qualite.champ,
      champ('compte', 'choix', true, 20, 'À quel compte donnez-vous accès ?', 'Which account are you giving access to?', '', '', { defaut: 'particulier', options: [{ valeur: 'particulier', fr: 'Un compte de particulier', en: 'An individual account' }, { valeur: 'entreprise', fr: 'Tous les comptes d\'une entreprise', en: 'All the accounts of a business' }] }),
      si(PART, true, champ('nas', 'nas', true, 11, 'Numéro d\'assurance sociale (NAS) du compte', 'Social insurance number (SIN) of the account', '046 454 286')),
      si(TIERS, true, champ('ctb_prenom', 'texte', true, 50, 'Prénom du contribuable que vous représentez', 'First name of the taxpayer you represent')),
      si(TIERS, true, champ('ctb_nom', 'texte', true, 50, 'Nom de famille du contribuable que vous représentez', 'Last name of the taxpayer you represent')),
      si(ENT, true, champ('ent_ne', 'texte', true, 9, 'Numéro d\'entreprise (9 chiffres)', 'Business number (9 digits)', '123456789', '', { motif: '^\\d{9}$' })), si(ENT, true, champ('ent_nom', 'texte', true, 80, 'Nom de l\'entreprise', 'Business name')),
    ], groupe('Votre représentant', 'Your representative', [rep.champ,
      si(R1, true, champ('rep_prenom', 'texte', true, 50, 'Prénom', 'First name')), si(R1, true, champ('rep_nom', 'texte', true, 50, 'Nom de famille', 'Last name')), si(R2, true, champ('rep_firme', 'texte', true, 80, 'Nom du cabinet ou de l\'entreprise', 'Firm name')),
      champ('rep_tel', 'tel', true, 20, 'Téléphone du représentant', 'Phone number of the representative', '613 555 9876'), champ('rep_poste', 'texte', false, 6, 'Poste téléphonique', 'Extension'),
      niveau.champ, champ('fin', 'date', false, 10, 'Date de fin de l\'autorisation', 'Authorization expiry date'),
    ]), groupe('Pour finir', 'To finish', [champ('tel', 'tel', true, 20, 'Votre numéro de téléphone', 'Your phone number', '613 555 1234'),
      champ('prenom_form', 'texte', false, 60, 'Votre prénom, si le découpage automatique de votre nom ne convient pas', 'Your first name, if the automatic split of your name is wrong'), champ('nom_form', 'texte', false, 60, 'Votre nom de famille, si le découpage automatique ne convient pas', 'Your last name, if the automatic split is wrong'),
      champ('centre', 'choix', true, 20, 'Centre fiscal', 'Tax centre', '', '', { options: centres })])),
    destinataire: DEST, destinataireDepuis: 'centre', liens: [S.lien],
    avertsPlus: [
      T('Ce formulaire donne un accès par téléphone, télécopieur, poste ou en personne, pas en ligne. Pour l\'accès en ligne, utilisez votre compte de l\'ARC ou « Représenter un client ».', 'This form gives access by phone, fax, mail or in person, not online. For online access, use your CRA account or Represent a Client.'),
      T('Envoyez le formulaire dans les six mois suivant la date de la signature, sinon l\'ARC ne le traitera pas. Votre nom doit être le même que dans ses dossiers.', 'Send the form within six months of the signature date, or the CRA will not process it. Your name must match the one in its records.'),
      T('Sans date de fin, l\'autorisation reste valide jusqu\'à ce que vous l\'annuliez. Donnez accès seulement à une personne de confiance.', 'With no expiry date, the authorization stays in place until you cancel it. Only give access to someone you trust.'),
      avertNas],
  },
  exemple: { ...moi, compte: 'particulier', nas: '046 454 286', rep: 'personne', rep_prenom: 'Marc', rep_nom: 'Dubois', rep_tel: '613 555 9876', rep_poste: '204', niveau: '2', fin: '2027-12-31', qualite: 'contribuable', tel: '613 555 1234', centre: 'jonquiere', ...versDest(centres[0]) },
  zones: [
    { w: 'P1_Ln1_sf.Account_Number_Comb_EN.Account_Number', k: 'comb', n: 9, champ: 'nas', fmt: 'nas' }, { w: 'P1_Ln1_inpt1', champ: 'exp_nom', fmt: 'prenom', pref: ['ctb_prenom', 'prenom_form'], si: PART }, { w: 'P1_Ln1_inpt2', champ: 'exp_nom', fmt: 'nom', pref: ['ctb_nom', 'nom_form'], si: PART },
    { w: 'P1_Ln4_grp_BN', k: 'comb', n: 9, champ: 'ent_ne' }, { w: 'P1_Ln4_inpt', champ: 'ent_nom' }, { ...toujours({ w: 'P1_In5_sf.cbGrp', wf: 'P1_Ln5_sf.cbGrp', i: 0 }, 'Option 1', 'Option 1'), si: ENT },
    ...rep.zones, { w: 'P2_Ln2_inpt1', champ: 'rep_prenom' }, { w: 'P2_Ln2_inpt2', champ: 'rep_nom' }, { w: 'P2_Ln2_inpt3', champ: 'rep_tel', fmt: 'tel-tiret', si: R1 }, { w: 'P2_Ln2_inpt4', champ: 'rep_poste', si: R1 },
    { w: 'P2_Ln4_inpt1', champ: 'rep_firme' }, { w: 'P2_Ln4_inpt2', champ: 'rep_tel', fmt: 'tel-tiret', si: R2 }, { w: 'P2_Ln4_inpt3', champ: 'rep_poste', si: R2 },
    ...niveau.zones, { w: 'P4_Ln_grp_fill', k: 'comb', n: 8, champ: 'fin', fmt: 'aaaammjj' }, ...qualite.zones,
    { w: 'P5_Ln5_inpt1', wf: 'P5_Ln2_inpt1', champ: 'exp_nom', fmt: 'prenom', pref: 'prenom_form' }, { w: 'P5_Ln5_inpt2', wf: 'P5_Ln2_inpt2', champ: 'exp_nom', fmt: 'nom', pref: 'nom_form' }, { w: 'P5_Ln5_inpt3', wf: 'P5_Ln2_inpt3', champ: 'tel', fmt: 'tel-tiret' },
    { w: 'P5_Ln7_grp2_fill', wf: 'P5_Ln4_grp2_fill', k: 'comb', n: 8, champ: 'date_lettre', fmt: 'aaaammjj' },
    { p: 1, r: [84, 217, 300, 26], rf: [82, 203, 300, 26], k: 'sig' },
  ],
};
