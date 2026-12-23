// Les douze outils MCP. Chacun a un title et les trois indices readOnlyHint, destructiveHint, openWorldHint explicites
// (exigence d'OpenAI). Lecture et écriture sont séparées. Les descriptions disent ce que fait l'outil et dans quelles
// situations il sert, sans consigne de comportement au modèle (critères du répertoire Claude).
// Noms anglais préfixés capycom_ depuis 0.3.0 ; les anciens noms français restent acceptés par tools/call (ALIAS).

import * as api from './capycom.js';
import { etapeInvite, schemaOutil, champCourriel } from './invite.js';
import { composer, mettreEnPage, apercuTexte, aujourdhuiOttawa, champsApi, validerAdresse, LIMITES } from './lettre.js';
import { versBase64, depuisBase64, compterPages } from './pdf.js';
import { OUTILS_MODELES, CHAMPS_MODELE, appelerOutilModele, traiterModele } from './outils-modeles.js';
import { valider, ok, echec, erreurChamps, erreurApi, PDF_INVALIDE } from './resultats.js';

const TAILLE_PDF_MAX = 6 * 1024 * 1024;

const SCHEMA_ADRESSE = {
  type: 'object',
  description: 'Canadian postal address. Only Canada is supported.',
  properties: {
    nom: { type: 'string', description: 'Full name of the person or organization' },
    adresse: { type: 'string', description: 'Street number and street name' },
    appartement: { type: 'string', description: 'Apartment or unit number (optional)' },
    ville: { type: 'string', description: 'City' },
    province: { type: 'string', description: 'Province or territory: name in French or English, or postal abbreviation (QC, ON, BC...)' },
    code_postal: { type: 'string', description: 'Canadian postal code, format A1A 1A1' },
    pays: { type: 'string', description: 'Country (optional). Only Canada is accepted; any other country is refused' }
  },
  required: ['nom', 'adresse', 'ville', 'province', 'code_postal'],
  additionalProperties: false
};

const CHAMPS_CONTENU = {
  langue: { type: 'string', enum: ['fr', 'en'], description: 'Language of the letter and of the payment page (default fr)' },
  couleur: { type: 'boolean', description: 'Print in color instead of black and white (default false)' },
  texte: { type: 'string', description: `Body of the letter as plain text, paragraphs separated by a blank line (maximum ${LIMITES.texte} characters). Salutation, closing, date and signature are added by the layout. Use this OR pdf_url OR pdf_base64.` },
  objet: { type: 'string', description: 'Subject line (optional)' },
  salutation: { type: 'string', description: 'Opening line, e.g. "Madame, Monsieur," (optional, has a default)' },
  formule_politesse: { type: 'string', description: 'Closing line (optional, has a default; empty string for none)' },
  signature: { type: 'string', description: 'Name printed under the signature line (default: sender name)' },
  date: { type: 'string', description: 'Letter date, YYYY-MM-DD (default: today, Ottawa time)' },
  lieu: { type: 'string', description: 'Place shown before the date (default: sender city)' },
  pdf_url: { type: 'string', description: 'HTTPS address of a ready-made PDF to mail as is (maximum 6 MB). Use this OR texte OR pdf_base64.' },
  pdf_base64: { type: 'string', description: 'A ready-made PDF encoded in base64 (maximum 6 MB). Use this OR texte OR pdf_url.' }
};

const OPTION_RECOMMANDE = { type: 'boolean', description: 'Canada Post Registered Mail: delivered against a signature, tracked online (default false). Adds a fixed price per letter.' };
const OPTION_MANUSCRITE = { type: 'boolean', description: 'Handwritten letter: a real person copies the text out in black pen (default false). Latin alphabet only; priced per word on top of the normal price. Works with texte only: a PDF is always printed.' };

const SCHEMA_DESTINATAIRE_LOT = {
  type: 'object',
  description: 'One recipient of the bulk mailing (Canada only).',
  properties: {
    nom: { type: 'string', description: 'Full name of the person or organization' },
    adresse: { type: 'string', description: 'Street number and street name' },
    appartement: { type: 'string', description: 'Apartment or unit number (optional)' },
    ville: { type: 'string', description: 'City' },
    province: { type: 'string', description: 'Province or territory: name or postal abbreviation' },
    code_postal: { type: 'string', description: 'Canadian postal code, format A1A 1A1' },
    champs: { type: 'object', additionalProperties: { type: 'string' }, description: 'Values of this recipient for the fields used in the text, e.g. {"dossier": "A-12"} for {{dossier}}' },
    lettre: {
      type: 'object',
      description: 'A different letter for this recipient (optional). Anything left out comes from the mailing.',
      properties: {
        texte: { type: 'string', description: 'Full text of this letter, instead of the shared text; {{field}} also works here' },
        manuscrit: { type: 'boolean', description: 'Handwritten or not, for this letter only' },
        recommande: { type: 'boolean', description: 'Registered Mail or not, for this letter only' }
      },
      additionalProperties: false
    }
  },
  required: ['nom', 'adresse', 'ville', 'province', 'code_postal'],
  additionalProperties: false
};

export const OUTILS = [
  {
    name: 'capycom_estimate_price',
    title: 'Estimate the cost of mailing a letter',
    description: 'Returns the price before tax of printing and mailing a letter within Canada (envelope, stamp and printing) for a given number of sheets, in black and white or color, optionally as Registered Mail or handwritten. Use when the user asks how much it costs to send a letter or a form by mail in Canada. Creates nothing and needs no account details.',
    inputSchema: {
      type: 'object',
      properties: {
        nombre_feuilles: { type: 'integer', minimum: 1, description: 'Number of sheets' },
        couleur: { type: 'boolean', description: 'Color printing (default false)' },
        recommande: OPTION_RECOMMANDE,
        manuscrit: OPTION_MANUSCRITE,
        nombre_mots: { type: 'integer', minimum: 0, description: 'Number of words to be handwritten (with manuscrit)' }
      },
      required: ['nombre_feuilles'],
      additionalProperties: false
    },
    annotations: { title: 'Estimate the cost of mailing a letter', readOnlyHint: true, destructiveHint: false, openWorldHint: true }
  },
  ...OUTILS_MODELES,
  {
    name: 'capycom_prepare_letter',
    title: 'Lay out a letter and check it',
    description: 'Checks the Canadian sender and recipient addresses and lays out a letter text as a Letter-size PDF (sender left, recipient right, date and signature line at the bottom), or checks a ready-made PDF. Returns the page count, a text preview and the price before tax. Use for any letter to be sent by post in Canada: cancellation, complaint, notice, request to a business or a government office. Creates nothing at Capycom and keeps nothing on this server.',
    inputSchema: {
      type: 'object',
      properties: {
        expediteur: SCHEMA_ADRESSE,
        destinataire: SCHEMA_ADRESSE,
        ...CHAMPS_CONTENU,
        recommande: OPTION_RECOMMANDE,
        manuscrit: OPTION_MANUSCRITE,
        inclure_pdf: { type: 'boolean', description: 'Also return the generated PDF in base64 (default false)' }
      },
      required: ['expediteur', 'destinataire'],
      additionalProperties: false
    },
    annotations: { title: 'Lay out a letter and check it', readOnlyHint: true, destructiveHint: false, openWorldHint: true }
  },
  {
    name: 'capycom_create_draft',
    title: 'Create a mail draft and payment link',
    description: 'Creates a draft mail item on the connected Capycom account from a letter text, a ready-made PDF or a filled-in template (modele, with reponses, signature and attachments as for capycom_check_template; the sender and the recipient then come from the template), and returns the price before tax and a payment link. Nothing is printed or mailed until the account holder opens the link, checks the letter and the addresses, and pays on capycom.ca. This tool never pays. Unpaid drafts are deleted automatically. Requires adresses_confirmees set to true, meaning the user confirmed the recipient address and the content.',
    inputSchema: {
      type: 'object',
      properties: {
        expediteur: SCHEMA_ADRESSE,
        destinataire: SCHEMA_ADRESSE,
        ...CHAMPS_CONTENU,
        modele: { type: 'string', description: 'Template id (from capycom_list_templates) instead of texte, pdf_url or pdf_base64. Then give reponses, and for official forms signature_url or signature_base64 and the attachments; expediteur and destinataire are not used.' },
        ...CHAMPS_MODELE,
        recommande: OPTION_RECOMMANDE,
        manuscrit: OPTION_MANUSCRITE,
        adresses_confirmees: { type: 'boolean', description: 'Must be true: states that the user confirmed the recipient address and the content' },
        cle_idempotence: { type: 'string', description: 'Optional. Calling again with the same value returns the same draft instead of creating a second one' }
      },
      required: ['adresses_confirmees'],
      additionalProperties: false
    },
    annotations: { title: 'Create a mail draft and payment link', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
  },
  {
    name: 'capycom_get_mail_status',
    title: 'Check the status of a mailed letter',
    description: 'Returns the status (draft, paid, accepted, printed, mailed or problem) of one mail item of the connected Capycom account, with the date of each step, its reference, price, tracking page and, for a mailed Registered letter, its Canada Post tracking number. Also returns the sender and recipient addresses in the format capycom_create_draft takes, for another letter to the same person; the text of a past letter is not available. Use when the user asks where their letter is or wants to write to the same person again.',
    inputSchema: {
      type: 'object',
      properties: { id_courrier: { type: 'string', description: 'Identifier returned when the item was created, or the letter reference, such as CAP-001005' } },
      required: ['id_courrier'],
      additionalProperties: false
    },
    annotations: { title: 'Check the status of a mailed letter', readOnlyHint: true, destructiveHint: false, openWorldHint: true }
  },
  {
    name: 'capycom_list_mail',
    title: 'List recent mail items',
    description: 'Returns the five most recent mail items of the connected Capycom account, each with its recipient, city, date, status, reference, price and tracking page. A letter that belongs to a bulk mailing also carries id_lot.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { title: 'List recent mail items', readOnlyHint: true, destructiveHint: false, openWorldHint: true }
  },
  {
    name: 'capycom_cancel_draft',
    title: 'Cancel an unpaid draft',
    description: 'Cancels an unpaid draft mail item and deletes its pages and PDF files at Capycom. A paid item cannot be cancelled.',
    inputSchema: {
      type: 'object',
      properties: { id_courrier: { type: 'string', description: 'Identifier of the draft' } },
      required: ['id_courrier'],
      additionalProperties: false
    },
    annotations: { title: 'Cancel an unpaid draft', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
  },
  {
    name: 'capycom_create_bulk_mailing',
    title: 'Create a bulk mailing (one letter per recipient)',
    description: 'Creates up to 100 letters at once on the connected Capycom account from one text with fields such as {{nom}}, {{adresse}}, {{date}} or your own {{field}} filled in for each recipient, or a different letter for some recipients, with optional handwriting, Registered Mail and color. With simulation set to true, everything is checked and priced and nothing is created. Otherwise the mailing goes to the Capycom team for review; once accepted, the account holder receives an e-mail with a link to pay the total in one payment, and the letters are produced as soon as it is paid. This tool never pays. Requires adresses_confirmees set to true unless simulation is true.',
    inputSchema: {
      type: 'object',
      properties: {
        expediteur: SCHEMA_ADRESSE,
        destinataires: { type: 'array', minItems: 1, maxItems: 100, items: SCHEMA_DESTINATAIRE_LOT, description: 'The recipients, one letter each' },
        texte: { type: 'string', description: 'The letter text shared by all recipients, with fields written {{field}} (maximum 20,000 characters). Printed as is: include the salutation, closing and signature. Optional when pdf_base64 is given or when every recipient has its own letter.' },
        pdf_base64: { type: 'string', description: 'Optional PDF attached to every letter and printed after the text (maximum 5 MB)' },
        manuscrit: OPTION_MANUSCRITE,
        recommande: OPTION_RECOMMANDE,
        couleur: { type: 'boolean', description: 'Print in color (default false)' },
        langue: { type: 'string', enum: ['fr', 'en'], description: 'Language of the e-mails and payment page (default: the account language)' },
        nom: { type: 'string', description: 'Name of the mailing, for the account holder (optional)' },
        simulation: { type: 'boolean', description: 'true: check and price only, create nothing (default false)' },
        adresses_confirmees: { type: 'boolean', description: 'Must be true to create the mailing: states that the user confirmed the recipients and the content' },
        cle_idempotence: { type: 'string', description: 'Optional. Calling again with the same value returns the same mailing instead of creating a second one' }
      },
      required: ['expediteur', 'destinataires'],
      additionalProperties: false
    },
    annotations: { title: 'Create a bulk mailing (one letter per recipient)', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
  },
  {
    name: 'capycom_get_bulk_mailing_status',
    title: 'Check the status of a bulk mailing',
    description: 'Returns the status of a bulk mailing of the connected Capycom account (under review, awaiting payment, paid, mailed, declined, cancelled), its total, its payment link once accepted, and each letter with its reference, status and tracking number.',
    inputSchema: {
      type: 'object',
      properties: { id_lot: { type: 'string', description: 'Identifier returned when the mailing was created, or its reference, such as LOT-00105' } },
      required: ['id_lot'],
      additionalProperties: false
    },
    annotations: { title: 'Check the status of a bulk mailing', readOnlyHint: true, destructiveHint: false, openWorldHint: true }
  },
  {
    name: 'capycom_cancel_bulk_mailing',
    title: 'Cancel an unpaid bulk mailing',
    description: 'Cancels a bulk mailing that is not paid yet and deletes all its letters at Capycom. A paid mailing cannot be cancelled.',
    inputSchema: {
      type: 'object',
      properties: { id_lot: { type: 'string', description: 'Identifier of the mailing' } },
      required: ['id_lot'],
      additionalProperties: false
    },
    annotations: { title: 'Cancel an unpaid bulk mailing', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
  }
];

/** Texte simple d'une lettre manuscrite : la personne recopie ce texte, la mise en page PDF n'est pas utilisée. */
function texteManuscrit(L) {
  return [L.dateLigne, '', ...(L.objet ? [L.objet, ''] : []), L.salut, '', L.corps.join('\n\n'), ...(L.politesse ? ['', L.politesse] : []), '', L.nom].join('\n');
}

/* ---------- contenu : texte mis en page ou PDF fourni ---------- */

async function lirePdfFourni(args, cfg) {
  let octets, nom = 'document.pdf';
  if (args.pdf_url) {
    let u;
    try { u = new URL(args.pdf_url); } catch { return { erreurs: ['pdf_url : invalid address / adresse invalide'] }; }
    if (u.protocol !== 'https:' || u.username || u.password) return { erreurs: ['pdf_url : only https addresses without credentials are accepted / adresse https sans identifiants seulement'] };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await cfg.fetch(u.toString(), { headers: { accept: 'application/pdf' }, redirect: 'follow', signal: ctrl.signal });
      if (!r.ok) return { erreurs: [`pdf_url : the address answered HTTP ${r.status} / l'adresse a répondu HTTP ${r.status}`] };
      const len = parseInt(r.headers.get('content-length') || '0', 10);
      if (len > TAILLE_PDF_MAX) return { erreurs: ['pdf_url : file larger than 6 MB / fichier de plus de 6 Mo'] };
      octets = new Uint8Array(await r.arrayBuffer());
    } catch {
      return { erreurs: ['pdf_url : the file could not be downloaded / le fichier n\'a pas pu être téléchargé'] };
    } finally { clearTimeout(t); }
    const fin = decodeURIComponent(u.pathname.split('/').pop() || '');
    if (/^[\w.\- ()]+\.pdf$/i.test(fin)) nom = fin;
  } else {
    try { octets = depuisBase64(args.pdf_base64); } catch { return { erreurs: ['pdf_base64 : invalid base64 / base64 invalide'] }; }
  }
  if (octets.length > TAILLE_PDF_MAX) return { erreurs: ['pdf : file larger than 6 MB / fichier de plus de 6 Mo'] };
  const info = await compterPages(octets);
  if (!info.valide) return { erreurs: ['pdf : not a PDF file / ce n\'est pas un fichier PDF'] };
  if (info.chiffre) return { pdfInvalide: true };
  const avert = [];
  if (info.pages == null) avert.push('The page count could not be read here; Capycom counts the pages when the draft is created. / Nombre de pages non lisible ici, Capycom le compte à la création.');
  return { octets, nom, pages: info.pages, avertissements: avert };
}

/** Prépare le PDF et les adresses. Renvoie { erreurs } ou le contenu prêt à envoyer. */
async function preparerContenu(args, cfg) {
  const sources = ['texte', 'pdf_url', 'pdf_base64'].filter((k) => args[k]);
  const erreurs = [];
  if (sources.length !== 1) erreurs.push('texte, pdf_url, pdf_base64 : exactly one of them is required / un seul des trois est obligatoire');

  if (args.texte || !sources.length) {
    const c = composer(args, aujourdhuiOttawa(cfg.maintenant() * 1000));
    if (c.erreurs.length) return { erreurs: [...erreurs, ...c.erreurs].filter((e, i, a) => a.indexOf(e) === i) };
    if (erreurs.length) return { erreurs };
    const mep = mettreEnPage(c.L);
    const avert = [];
    if (c.remplaces.length) avert.push(`Characters not supported by the PDF font were simplified: ${c.remplaces.join(' ')}`);
    return {
      mode: 'texte', octets: mep.octets, pages: mep.pages, nom: `lettre-${aujourdhuiOttawa(cfg.maintenant() * 1000)}.pdf`,
      adresses: c.adresses, apercu: apercuTexte(c.L), avertissements: avert, taille_police: mep.taille, L: c.L
    };
  }

  // PDF fourni : les adresses viennent des arguments.
  const exp = validerAdresse(args.expediteur, 'expediteur');
  const dest = validerAdresse(args.destinataire, 'destinataire');
  erreurs.push(...exp.erreurs, ...dest.erreurs);
  if (erreurs.length) return { erreurs };
  const pdf = await lirePdfFourni(args, cfg);
  if (pdf.erreurs) return { erreurs: pdf.erreurs };
  if (pdf.pdfInvalide) return { pdfInvalide: true };
  return { mode: 'pdf', octets: pdf.octets, pages: pdf.pages, nom: pdf.nom, adresses: { exp: exp.adresse, dest: dest.adresse }, avertissements: pdf.avertissements };
}

/* ---------- exécution des outils ---------- */

/** Anciens noms (jusqu'à 0.2.0), acceptés par tools/call pour ne pas casser les connexions existantes. */
export const ALIAS = {
  estimer_prix: 'capycom_estimate_price',
  lister_modeles: 'capycom_list_templates',
  decrire_modele: 'capycom_describe_template',
  remplir_modele: 'capycom_check_template',
  preparer_lettre: 'capycom_prepare_letter',
  creer_courrier: 'capycom_create_draft',
  statut_courrier: 'capycom_get_mail_status',
  lister_courriers: 'capycom_list_mail',
  annuler_brouillon: 'capycom_cancel_draft'
};

export async function appelerOutil(nom, args, cfg, cle) {
  if (Object.hasOwn(ALIAS, nom)) nom = ALIAS[nom];
  const outil = OUTILS.find((o) => o.name === nom);
  if (!outil) return null;
  // Nom de l'outil (nom actuel, même si l'ancien alias a été appelé) : en-tête X-Capycom-Outil des appels à l'API.
  cfg = { ...cfg, outil: nom };
  args = args || {};
  const err = valider(schemaOutil(outil, cfg), args);
  if (err.length) return erreurChamps(err);

  if (nom === 'capycom_list_templates' || nom === 'capycom_describe_template' || nom === 'capycom_check_template') return appelerOutilModele(nom, args, cfg);

  switch (nom) {
    case 'capycom_estimate_price': {
      if (args.manuscrit && args.nombre_mots == null) return erreurChamps(['nombre_mots : required with manuscrit / obligatoire avec manuscrit']);
      const r = await api.estimerPrix(cfg, args);
      return r.statut === 'ok' ? ok(r) : erreurApi(r);
    }

    case 'capycom_prepare_letter': {
      const c = await preparerContenu(args, cfg);
      if (c.erreurs) return erreurChamps(c.erreurs);
      if (c.pdfInvalide) return echec(PDF_INVALIDE);
      const sortie = {
        statut: 'ok', mode: c.mode, pages: c.pages, couleur: !!args.couleur,
        expediteur: c.apercu?.expediteur, destinataire: c.apercu?.destinataire,
        apercu: c.apercu, avertissements: c.avertissements
      };
      if (c.mode === 'pdf') { sortie.expediteur = adresseTexte(c.adresses.exp); sortie.destinataire = adresseTexte(c.adresses.dest); }
      if (c.pages) {
        if (args.manuscrit && c.mode !== 'texte') return erreurChamps(['manuscrit : only with texte, a PDF is always printed / seulement avec texte, un PDF est toujours imprimé']);
        const p = await api.estimerPrix(cfg, { nombre_feuilles: c.pages, couleur: !!args.couleur, recommande: !!args.recommande, manuscrit: !!args.manuscrit, texte: args.manuscrit ? texteManuscrit(c.L) : undefined });
        if (p.statut === 'ok') sortie.prix = p; else sortie.avertissements.push(`Price estimate unavailable: ${p.message || p.erreur}`);
        sortie.remarque_prix = 'Estimate assumes one page per sheet; the exact price is returned when the draft is created.';
      }
      if (args.inclure_pdf) sortie.pdf_base64 = versBase64(c.octets);
      return ok(sortie);
    }

    case 'capycom_create_draft': {
      if (args.adresses_confirmees !== true) {
        return erreurChamps(['adresses_confirmees : must be true once the user has confirmed the recipient address and the content / doit être vrai après confirmation par l\'utilisateur']);
      }
      const courriel = champCourriel(args, cfg);
      if (courriel.erreurs) return erreurChamps(courriel.erreurs);
      if (args.modele && args.manuscrit) return erreurChamps(['manuscrit : not available with a template, only with texte / pas avec un modèle, seulement avec texte']);
      if (args.modele) return creerDepuisModele(args, cfg, cle);
      if (args.manuscrit && !args.texte) return erreurChamps(['manuscrit : requires texte, a PDF is always printed / demande texte, un PDF est toujours imprimé']);
      if (!args.expediteur || !args.destinataire) {
        return erreurChamps([...(!args.expediteur ? ['expediteur : required / obligatoire'] : []), ...(!args.destinataire ? ['destinataire : required / obligatoire'] : [])]);
      }
      const c = await preparerContenu(args, cfg);
      if (c.erreurs) return erreurChamps(c.erreurs);
      if (c.pdfInvalide) return echec(PDF_INVALIDE);
      const langue = String(args.langue || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';
      // Lettre manuscrite : le texte part tel quel, Capycom le met en page pour la personne qui le recopie.
      const contenu = args.manuscrit ? { texte: texteManuscrit(c.L), manuscrit: true } : { pdf: { filename: c.nom, contents: versBase64(c.octets), private: true } };
      const corps = {
        ...contenu,
        ...champsApi('dest', c.adresses.dest),
        ...champsApi('exp', c.adresses.exp),
        ...courriel.champs,
        couleur: !!args.couleur,
        recommande: !!args.recommande,
        langue: langue === 'en' ? 'English' : 'Français',
        canal: 'mcp'
      };
      if (args.cle_idempotence) corps.cle_idempotence = String(args.cle_idempotence).slice(0, 120);
      const r = await api.creerCourrier(cfg, cle, corps);
      if (r.statut !== 'ok') return erreurApi(r);
      return ok({
        ...r,
        ...infoVente(cfg),
        avertissements: c.avertissements,
        etape_suivante: cfg.invite ? etapeInvite(langue) : langue === 'en'
          ? 'The item is a draft. It is printed and mailed only after the account holder opens lien_paiement, signs in, checks the summary and pays.'
          : 'Le courrier est un brouillon. Il est imprimé et posté seulement après que le titulaire du compte a ouvert lien_paiement, s\'est connecté, a vérifié le récapitulatif et a payé.'
      });
    }

    case 'capycom_get_mail_status': {
      const r = await api.statutCourrier(cfg, cle, args.id_courrier);
      return r.statut === 'ok' ? ok(r) : erreurApi(r);
    }

    case 'capycom_list_mail': {
      const r = await api.listerCourriers(cfg, cle);
      return r.statut === 'ok' ? ok(r) : erreurApi(r);
    }

    case 'capycom_cancel_draft': {
      const r = await api.annulerBrouillon(cfg, cle, args.id_courrier);
      return r.statut === 'ok' ? ok(r) : erreurApi(r);
    }

    case 'capycom_create_bulk_mailing': {
      if (args.simulation !== true && args.adresses_confirmees !== true) {
        return erreurChamps(['adresses_confirmees : must be true once the user has confirmed the recipients and the content (or use simulation) / doit être vrai après confirmation, ou simulation']);
      }
      const exp = validerAdresse(args.expediteur, 'expediteur');
      if (exp.erreurs.length) return erreurChamps(exp.erreurs);
      const corps = {
        texte: args.texte || '',
        ...champsApi('exp', exp.adresse),
        destinataires: args.destinataires.map((d) => ({ ...(d.champs || {}), nom: d.nom, ligne: d.adresse, appartement: d.appartement || '', ville: d.ville, province: d.province, code_postal: d.code_postal, ...(d.lettre ? { lettre: d.lettre } : {}) })),
        manuscrit: !!args.manuscrit,
        recommande: !!args.recommande,
        couleur: !!args.couleur,
        simulation: !!args.simulation,
        canal: 'mcp'
      };
      if (args.pdf_base64) corps.pdf = { filename: 'document.pdf', contents: args.pdf_base64 };
      if (args.langue) corps.langue = args.langue;
      if (args.nom) corps.nom = String(args.nom).slice(0, 80);
      if (args.cle_idempotence) corps.cle_idempotence = String(args.cle_idempotence).slice(0, 80);
      const r = await api.creerLot(cfg, cle, corps);
      if (r.statut !== 'ok') return erreurApi(r);
      if (r.simulation) return ok(r);
      const en = args.langue === 'en';
      return ok({
        ...r,
        ...infoVente(cfg),
        etape_suivante: en
          ? 'The mailing is under review by the Capycom team. Once accepted, the account holder receives an e-mail with the payment link; the letters are produced as soon as it is paid.'
          : 'L\'envoi est en vérification par l\'équipe Capycom. Une fois accepté, le titulaire du compte reçoit le lien de paiement par courriel ; les lettres sont produites dès le paiement.'
      });
    }

    case 'capycom_get_bulk_mailing_status': {
      const r = await api.statutLot(cfg, cle, args.id_lot);
      return r.statut === 'ok' ? ok(r) : erreurApi(r);
    }

    case 'capycom_cancel_bulk_mailing': {
      const r = await api.annulerLot(cfg, cle, args.id_lot);
      return r.statut === 'ok' ? ok(r) : erreurApi(r);
    }
  }
  return null;
}

/** Brouillon depuis un modèle : le moteur remplit le formulaire et fusionne les pièces, le Worker crée le courrier. */
async function creerDepuisModele(args, cfg, cle) {
  if (args.texte || args.pdf_url || args.pdf_base64) {
    return erreurChamps(['modele, texte, pdf_url, pdf_base64 : use only one source / une seule source']);
  }
  const t = await traiterModele(args, cfg, 'creer', cle);
  if (t.sortie) return t.sortie;
  const { id, langue, moteur, avertissements } = t.donnees;
  const r = moteur.creation;
  if (!r || typeof r !== 'object') return echec({ statut: 'erreur', erreur: 'moteur_indisponible', message: 'The form engine returned no answer from Capycom.' });
  if (r.statut !== 'ok') return erreurApi(r);
  const avert = [...avertissements];
  if (typeof r.nombre_feuilles === 'number' && r.nombre_feuilles !== moteur.pages_total) {
    avert.push(`Capycom counted ${r.nombre_feuilles} sheet(s) while ${moteur.pages_total} page(s) were sent. Check the summary before paying.`);
  }
  return ok({
    ...api.prixUnique(r),
    ...infoVente(cfg),
    modele: id,
    pages_envoyees: moteur.pages_total,
    avertissements: avert,
    etape_suivante: cfg.invite ? etapeInvite(langue) : langue === 'en'
      ? 'The item is a draft. It is printed and mailed as shown only after the account holder opens lien_paiement, signs in, checks the summary and pays.'
      : 'Le courrier est un brouillon. Il est imprimé et posté tel quel seulement après que le titulaire du compte a ouvert lien_paiement, s\'est connecté, a vérifié le récapitulatif et a payé.'
  });
}

/**
 * Ce qu'un assistant doit pouvoir montrer avant un achat (exigé par Meta Muse, utile partout) : vendeur, devise,
 * état de la commande, conditions et politique d'annulation. Le prix reste celui calculé par l'API Capycom.
 */
function infoVente(cfg) {
  // Les pages publiques sont à la racine du site, même quand l'API vise /version-test.
  let site;
  try { site = new URL(cfg.apiBase).origin; } catch { site = 'https://capycom.ca'; }
  return {
    vendeur: 'Capycom',
    devise: 'CAD',
    etat_commande: 'brouillon_non_paye',
    conditions: `${site}/conditions-utilisation`,
    annulation_remboursement: `${site}/annulation-et-remboursement`
  };
}

function adresseTexte(a) {
  return [a.nom, a.appartement ? `${a.appartement}-${a.ligne}` : a.ligne, `${a.ville} ${a.province.abr} ${a.code_postal}`];
}
