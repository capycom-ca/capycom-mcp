// Page de consentement Capycom, servie par le Worker. Deux langues, aucun script.
// Thème de capycom.ca (couleurs, boutons, cartes de static/css/site.css), styles en ligne.
// Seule ressource externe : le logo https://capycom.ca/static/img/logo.svg (autorisé par img-src dans la CSP, voir oauth.js).
// Polices : celles du site (Newsreader, Public Sans) si elles sont installées, sinon Georgia et la police système ;
// capycom.ca ne les sert pas aux autres origines (pas d'en-tête CORS), on ne les charge donc pas.

const TEXTES = {
  fr: {
    titre: 'Autoriser la connexion à Capycom',
    intro: (c) => `<strong>${c}</strong> demande l'accès à votre compte Capycom.`,
    permet: 'Cette application pourra :',
    liste: [
      'estimer le prix d\'une lettre',
      'préparer des lettres et des envois groupés au nom de votre compte, sans les payer',
      'voir l\'état, les adresses et le suivi de vos lettres (jamais leur texte), et annuler un brouillon'
    ],
    nePeutPas: 'Elle ne peut pas payer : c\'est vous qui payez sur capycom.ca, après avoir vérifié la lettre et les adresses.',
    cle: 'Votre clé d\'API Capycom',
    exempleCle: 'capy_…',
    surtitre: 'Connexion d\'un assistant IA',
    etapesTitre: 'Comment obtenir votre clé',
    etapes: [
      'Connectez-vous à <strong>capycom.ca</strong> (ou créez votre compte).',
      'Ouvrez <strong>Mon espace</strong>, <strong>Mon profil</strong>, puis <strong>« Clé API / MCP »</strong>.',
      'Cliquez sur <strong>Générer</strong>. La clé ne s\'affiche qu\'une fois : copiez-la tout de suite.',
      'Revenez ici et collez-la ci-dessous.'
    ],
    lienCle: 'Obtenir ma clé sur capycom.ca',
    nouvelOnglet: '(nouvel onglet)',
    lienCleNote: 'Le lien s\'ouvre dans un nouvel onglet : gardez cette page ouverte. Sans session, le site vous demande de vous connecter ou de créer un compte, puis vous ramène à la page de la clé. Générer une nouvelle clé remplace l\'ancienne.',
    confidentialite: 'Votre clé est placée, chiffrée, dans l\'accès remis à l\'application. Elle n\'est pas enregistrée sur ce serveur, et le contenu de vos lettres n\'y est pas conservé.',
    retour: (h) => `Après votre accord, vous serez renvoyé vers <strong>${h}</strong>. Le nom de l'application est celui qu'elle déclare, Capycom ne le vérifie pas.`,
    autoriser: 'Autoriser',
    annuler: 'Annuler',
    autreLangue: 'English',
    inviteTitre: 'Continuer sans compte',
    inviteTexte: 'Sans clé ni inscription. L\'application pourra préparer jusqu\'à 3 lettres par 24 heures et ne verra que celles-là. Vous vérifiez et payez chaque lettre sur capycom.ca. Une lettre non payée est supprimée après 24 heures.',
    inviteBouton: 'Continuer sans compte',
    inviteSansScript: 'Ce choix demande JavaScript, pour le test anti-robot. Vous pouvez aussi vous connecter avec une clé, ci-dessous.',
    inviteOu: 'Ou avec votre compte Capycom',
    erreurs: {
      invite_robot: 'Le test anti-robot n\'a pas réussi. Attendez qu\'il soit terminé, puis réessayez.',
      invite_ferme: 'L\'accès sans compte n\'est pas disponible pour le moment. Vous pouvez vous connecter avec une clé d\'API.',
      cle_invalide: 'Cette clé n\'est pas reconnue. Vérifiez qu\'elle est complète et qu\'elle n\'a pas été remplacée par une nouvelle.',
      cle_vide: 'Collez votre clé d\'API.',
      indisponible: 'Capycom ne répond pas pour le moment. Réessayez dans quelques minutes.',
      expire: 'Cette demande a expiré. Retournez dans l\'application et relancez la connexion.'
    }
  },
  en: {
    titre: 'Authorize the connection to Capycom',
    intro: (c) => `<strong>${c}</strong> is asking for access to your Capycom account.`,
    permet: 'This application will be able to:',
    liste: [
      'estimate the price of a letter',
      'prepare letters and bulk mailings on behalf of your account, without paying for them',
      'see the status, addresses and tracking of your letters (never their text), and cancel a draft'
    ],
    nePeutPas: 'It cannot pay: you pay yourself on capycom.ca, after checking the letter and the addresses.',
    cle: 'Your Capycom API key',
    exempleCle: 'capy_…',
    surtitre: 'AI assistant connection',
    etapesTitre: 'How to get your key',
    etapes: [
      'Sign in to <strong>capycom.ca</strong> (or create your account).',
      'Open <strong>My account</strong>, <strong>My profile</strong>, then <strong>"API key / MCP"</strong>.',
      'Click <strong>Generate</strong>. The key is shown only once: copy it right away.',
      'Come back here and paste it below.'
    ],
    lienCle: 'Get my key on capycom.ca',
    nouvelOnglet: '(new tab)',
    lienCleNote: 'The link opens in a new tab: keep this page open. If you are not signed in, the site asks you to sign in or create an account, then brings you back to the key page. Generating a new key replaces the old one.',
    confidentialite: 'Your key is placed, encrypted, inside the access granted to the application. It is not stored on this server, and the content of your letters is not kept here.',
    retour: (h) => `Once you agree, you will be sent back to <strong>${h}</strong>. The application name is the one it declares; Capycom does not verify it.`,
    autoriser: 'Authorize',
    annuler: 'Cancel',
    autreLangue: 'Français',
    inviteTitre: 'Continue without an account',
    inviteTexte: 'No key, no sign-up. The application can prepare up to 3 letters per 24 hours and sees only those. You check and pay for each letter on capycom.ca. An unpaid letter is deleted after 24 hours.',
    inviteBouton: 'Continue without an account',
    inviteSansScript: 'This option needs JavaScript for the anti-robot check. You can also connect with a key, below.',
    inviteOu: 'Or with your Capycom account',
    erreurs: {
      invite_robot: 'The anti-robot check did not succeed. Wait until it is finished, then try again.',
      invite_ferme: 'Access without an account is not available right now. You can connect with an API key.',
      cle_invalide: 'This key is not recognized. Check that it is complete and has not been replaced by a newer one.',
      cle_vide: 'Paste your API key.',
      indisponible: 'Capycom is not answering right now. Try again in a few minutes.',
      expire: 'This request has expired. Go back to the application and start the connection again.'
    }
  }
};

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function choisirLangue(request, url) {
  const l = url.searchParams.get('lang');
  if (l === 'fr' || l === 'en') return l;
  return /^\s*fr/i.test(request.headers.get('accept-language') || '') ? 'fr' : 'en';
}

export const LOGO = 'https://capycom.ca/static/img/logo.svg';
const SITE = 'https://capycom.ca/';

// Valeurs reprises de capycom.ca (static/css/site.css) : bleu marine, écru, cognac pour le bouton qui fait avancer.
const CSS = `
:root{--creme:#f4efe3;--papier:#ffffff;--bord:#ddd5c3;--bord-champ:#827c70;--encre:#14203a;--texte2:#474c58;--texte3:#5b5e66;--marine:#14233f;--marine-pale:#eceff5;--action:#9a4c1e;--action-fonce:#7c3b15;--rouge:#b01c2e;--marque:"Newsreader",Georgia,"Times New Roman",serif;--titre:"Public Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--texte:"Public Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
*{box-sizing:border-box}
body{margin:0;background:var(--creme);color:var(--encre);font:16px/1.5 var(--texte);-webkit-font-smoothing:antialiased}
a{color:var(--marine)}h1,h2,p{margin:0}
:focus-visible{outline:3px solid rgba(20,35,63,.45);outline-offset:2px}
.entete{display:flex;align-items:center;justify-content:space-between;gap:16px;height:69px;padding:0 24px;background:var(--marine)}
.marque{display:inline-flex;align-items:center;gap:10px;text-decoration:none;color:#fff;font:600 24px/1.4 var(--marque)}
.marque img{border-radius:6px;display:block;background:#fff}
.entete :focus-visible{outline-color:#fff}
.langues{display:inline-flex;background:rgba(255,255,255,.16);border-radius:10px;padding:3px;gap:2px}
.langues a,.langues span{font:600 13px/1.1 var(--texte);color:#fff;text-decoration:none;padding:7px 11px;border-radius:8px}
.langues span{background:#fff;color:var(--encre);font-weight:700}
main{max-width:600px;margin:0 auto;padding:40px 16px 72px}
.carte{background:#fff;border:1px solid var(--bord);border-radius:16px;padding:28px}
.surtitre{font:700 13px/1.4 var(--texte);color:var(--texte2);margin-bottom:10px}
h1{font:650 30px/1.2 var(--titre);margin-bottom:14px}
.intro{font-size:17px;color:var(--encre);margin-bottom:12px}
.carte>p,.carte form>p{margin-bottom:12px}
.texte2{color:var(--texte2)}
ul{margin:0 0 14px;padding-left:22px;color:var(--texte2);line-height:1.6}li+li{margin-top:4px}
.etapes{background:var(--marine-pale);border:1px solid rgba(20,35,63,.14);border-radius:16px;padding:20px 22px;margin:20px 0}
.etapes h2{font:600 19px/1.3 var(--titre);margin-bottom:10px}
.etapes ol{margin:0 0 16px;padding-left:22px;line-height:1.6}.etapes li+li{margin-top:6px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:10px;font:600 16px/1 var(--texte);padding:0 24px;height:52px;text-decoration:none;border:1px solid transparent;cursor:pointer;white-space:nowrap}
.btn-plein{background:var(--action);color:#fff}.btn-plein:hover{background:var(--action-fonce)}
.etapes .btn-plein{background:var(--marine)}.etapes .btn-plein:hover{background:#0d182c}
.btn-contour{background:transparent;color:var(--encre);border-color:rgba(20,32,58,.22)}.btn-contour:hover{border-color:rgba(20,32,58,.5)}
.lien-cle{width:100%;white-space:normal;text-align:center;line-height:1.25}
.lien-cle small{font-weight:500;font-size:13px;opacity:.8}
.aide{font-size:13px;color:var(--texte3);margin-top:10px}
label{display:block;font-weight:600;font-size:14px;margin:4px 0 6px}
input[type=password]{width:100%;font:400 16px/1.4 var(--texte);color:var(--encre);background:#fff;border:1px solid var(--bord-champ);border-radius:10px;padding:12px 14px}
input:focus{outline:none;border-color:var(--marine);box-shadow:0 0 0 3px rgba(20,35,63,.15)}
.erreur{background:#f8e9e7;color:var(--rouge);border:1px solid #ecc8c4;border-radius:12px;padding:12px 16px;font-size:15px;font-weight:600;margin:14px 0 0}
.actions{display:flex;gap:12px;margin:20px 0 18px;flex-wrap:wrap}
.actions .btn{flex:1 1 180px}
.petit{color:var(--texte3);font-size:13.5px;line-height:1.55}
.pied{text-align:center;color:var(--texte3);font-size:13px;margin-top:22px}
.pied a{color:var(--texte2)}
@media (max-width:520px){.entete{padding:0 16px}.carte{padding:20px}h1{font-size:28px}.etapes{padding:16px}}
`;

function entete(lang, lienAutreLangue) {
  const T = TEXTES[lang];
  const langues = lienAutreLangue
    ? (lang === 'fr'
      ? `<span aria-current="true">FR</span><a href="${lienAutreLangue}" lang="en" hreflang="en" title="${esc(T.autreLangue)}">EN</a>`
      : `<a href="${lienAutreLangue}" lang="fr" hreflang="fr" title="${esc(T.autreLangue)}">FR</a><span aria-current="true">EN</span>`)
    : '';
  return `<header class="entete"><a class="marque" href="${SITE}" target="_blank" rel="noopener noreferrer"><img src="${LOGO}" alt="" width="36" height="36">Capycom</a>${langues ? `<nav class="langues" aria-label="Langue / Language">${langues}</nav>` : ''}</header>`;
}

function tete(lang, titre) {
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(titre)} | Capycom</title><style>${CSS}</style></head>`;
}

/** Bloc « Continuer sans compte ». Vide (page inchangée) tant que la clé de site Turnstile n'est pas configurée. */
function blocInvite({ T, lang, req, action, turnstile, msg }) {
  if (!turnstile) return '';
  return `<style>.invite{border:1px solid var(--bord);border-radius:16px;padding:20px 22px;margin:20px 0}.invite h2,.ou{font:600 19px/1.3 var(--titre);margin-bottom:10px}.invite .btn{width:100%}.cf-turnstile{min-height:65px;margin:14px 0}@media (max-width:520px){.invite{border:0;padding:0}}@media (max-width:379px){.cf-turnstile{margin:14px -20px}}</style>
<section class="invite" aria-labelledby="invite-titre">
<h2 id="invite-titre">${esc(T.inviteTitre)}</h2>
<p class="texte2">${esc(T.inviteTexte)}</p>
${msg ? `<p class="erreur" role="alert">${esc(msg)}</p>` : ''}
<form method="post" action="${esc(action)}">
<input type="hidden" name="req" value="${esc(req)}"><input type="hidden" name="lang" value="${lang}">
<div class="cf-turnstile" data-sitekey="${esc(turnstile)}" data-action="invite" data-language="${lang}" data-theme="light" data-size="flexible"></div>
<noscript><p class="aide">${esc(T.inviteSansScript)}</p></noscript>
<button class="btn btn-plein" type="submit" name="decision" value="invite">${esc(T.inviteBouton)}</button>
</form></section>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
<h2 class="ou">${esc(T.inviteOu)}</h2>
`;
}

export function pageConsentement({ lang, nomClient, hoteRetour, req, lienAide, action, erreur, turnstile }) {
  const T = TEXTES[lang];
  const autre = lang === 'fr' ? 'en' : 'fr';
  const erreurInvite = String(erreur || '').startsWith('invite_');
  const msg = erreur && !erreurInvite ? T.erreurs[erreur] || T.erreurs.cle_invalide : '';
  return `${tete(lang, T.titre)}
<body>${entete(lang, `${esc(action)}?req=${encodeURIComponent(req)}&amp;lang=${autre}`)}
<main><div class="carte">
<p class="surtitre">${esc(T.surtitre)}</p>
<h1>${esc(T.titre)}</h1>
<p class="intro">${T.intro(esc(nomClient))}</p>
<p>${esc(T.permet)}</p>
<ul>${T.liste.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<p class="texte2">${esc(T.nePeutPas)}</p>
${blocInvite({ T, lang, req, action, turnstile, msg: erreurInvite ? T.erreurs[erreur] : '' })}<section class="etapes" aria-labelledby="etapes-titre">
<h2 id="etapes-titre">${esc(T.etapesTitre)}</h2>
<ol>${T.etapes.map((x) => `<li>${x}</li>`).join('')}</ol>
<a class="btn btn-plein lien-cle" href="${esc(lienAide)}" target="_blank" rel="noopener noreferrer">${esc(T.lienCle)} <small>${esc(T.nouvelOnglet)}</small></a>
<p class="aide">${esc(T.lienCleNote)}</p>
</section>
<form method="post" action="${esc(action)}" autocomplete="off">
<input type="hidden" name="req" value="${esc(req)}"><input type="hidden" name="lang" value="${lang}">
<label for="cle">${esc(T.cle)}</label>
<input id="cle" name="cle" type="password" placeholder="${esc(T.exempleCle)}" autocomplete="off" autocapitalize="off" spellcheck="false" required${msg ? ' aria-invalid="true" aria-describedby="cle-erreur"' : ''}>
${msg ? `<p class="erreur" id="cle-erreur" role="alert">${esc(msg)}</p>` : ''}
<div class="actions"><button class="btn btn-plein" type="submit" name="decision" value="oui">${esc(T.autoriser)}</button>
<button class="btn btn-contour" type="submit" name="decision" value="non" formnovalidate>${esc(T.annuler)}</button></div>
<p class="petit">${esc(T.confidentialite)}</p>
<p class="petit">${T.retour(esc(hoteRetour))}</p>
</form></div>
<p class="pied"><a href="${SITE}" target="_blank" rel="noopener noreferrer">capycom.ca</a></p>
</main></body></html>`;
}

export function pageErreur(lang, titre, detail) {
  return `${tete(lang, titre)}<body>${entete(lang, '')}<main><div class="carte"><h1>${esc(titre)}</h1><p class="texte2">${esc(detail)}</p></div></main></body></html>`;
}

export { TEXTES };
