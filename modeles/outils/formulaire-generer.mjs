// Générateur de définitions de formulaires officiels.
//   node modeles/outils/formulaire-cli.mjs generer modeles/formulaires/specs/<id>.spec.mjs
// Une spec (export default) décrit : id, source {pdf,url,consulte}, def (libellés, champs, liens...), zones.
// Chaque zone pointe vers un champ du PDF officiel par son nom (w) ; le rectangle vient du PDF, jamais d'une saisie à la main.
// lab : texte attendu à côté du champ dans le PDF (vérifié à la génération, car les noms de champs sont parfois trompeurs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import { champs, fonds, sha, normaliser, texteADroite, avecPoppler, lirePy } from './formulaire.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '..');
export const T = (fr, en) => ({ fr, en });
const typo = (x) => typeof x === 'string' ? x.replace(/'/g, '’') : Array.isArray(x) ? x.map(typo) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typo(v)])) : x;
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export const AVERT = T('Ce formulaire est rempli à partir de vos réponses. Il ne remplace pas l’avis d’un avocat ou d’un organisme officiel. Les règles et les formulaires changent : relisez le formulaire et vérifiez les délais sur le site officiel avant de signer et d’envoyer.',
  'This form is filled in from your answers. It does not replace advice from a lawyer or an official body. Rules and forms change: review the form and check the deadlines on the official website before you sign and send it.');

export const nomCourt = (n) => n.replace(/\[\d+\]/g, '');
// Variante d'une zone pour la langue du PDF : wf, rf, fmtf, textef remplacent w, r, fmt, texte ; labD peut être une paire { fr, en }
const pourLangue = (z, lg) => {
  const o = { ...z };
  if (lg === 'fr') for (const [k, f] of [['w', 'wf'], ['i', 'ifr'], ['r', 'rf'], ['fmt', 'fmtf'], ['texte', 'textef']]) if (z[f] != null) o[k] = z[f];
  if (o.labD && typeof o.labD === 'object') o.labD = o.labD[lg];
  return o;
};
export async function resoudre(spec, pdf, lg = 'en') {
  const { champs: ws } = await champs(pdf), zones = [], ecarts = [];
  for (const brute of spec.zones) {
    const z = pourLangue(brute, lg);
    let rect, p;
    if (z.w) {
      let c = ws.filter(x => { const n = nomCourt(x.nom); return n === z.w || n.endsWith('.' + z.w); });
      if (z.i != null) c = c.filter(x => x.i === z.i);
      if (z.j != null) c = c.slice(z.j, z.j + 1); // champs distincts de même nom court (ex. CheckBox1[0] et CheckBox1[1])
      if (c.length !== 1) throw new Error(spec.id + ' (' + lg + ') : champ « ' + z.w + ' » trouvé ' + c.length + ' fois dans le PDF');
      rect = c[0].rect; p = c[0].p;
      if (z.lab && !norm(c[0].etiquette).includes(norm(z.lab))) throw new Error(spec.id + ' : champ ' + z.w + ' : étiquette lue « ' + c[0].etiquette + ' », attendue « ' + z.lab + ' »');
    } else { rect = { x: z.r[0], y: z.r[1], w: z.r[2], h: z.r[3] }; p = z.p; }
    if (z.labD) { const lire = tol => texteADroite(pdf, p, [rect.x, rect.y, rect.w, rect.h], tol), lu = lire(8); if (![8, 4, 16].some(tol => norm(lire(tol)).startsWith(norm(z.labD)))) ecarts.push(spec.id + ' (' + lg + ') : case ' + z.w + ' : texte à droite « ' + lu + ' », attendu « ' + z.labD + ' »'); }
    const o = { p, r: [rect.x, rect.y, rect.w, rect.h], k: z.k || 't' };
    if (z.labD) o.labD = z.labD;
    for (const k of ['champ', 'champs', 'sep', 'pref', 'toujours', 'fmt', 'motif', 'n', 'egal', 'contient', 'fs', 'texte', 'calc', 'si', 'j']) if (z[k] != null) o[k] = z[k];
    if (z.i != null) o.i = z.i;
    if (z.w) o.w = z.w;
    if (z.lab) o.lab = z.lab;
    zones.push(o);
  }
  if (ecarts.length) throw new Error(ecarts.join('\n'));
  return zones;
}

// Un formulaire dans une langue : PDF source, images des pages gardées et zones
async function variante(spec, src, lg, dpi) {
  const pdf = path.join(racine, 'formulaires', 'sources', src.pdf);
  let nb, taille;
  if (avecPoppler()) {
    const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'frm-'));
    const doc = await PDFDocument.load(fs.readFileSync(normaliser(pdf, path.join(tmp, 'n.pdf'))), { ignoreEncryption: true }), pg = doc.getPages();
    nb = pg.length; taille = [Math.round(pg[0].getWidth() * 100) / 100, Math.round(pg[0].getHeight() * 100) / 100];
  } else { const L = lirePy(pdf); nb = L.pages; taille = L.taille; }
  if (taille[0] !== 612 || taille[1] !== 792) throw new Error(spec.id + ' : page non lettre US (' + taille + ')');
  const toutes = await resoudre(spec, pdf, lg), imgsTous = await fonds(pdf, dpi);
  if (imgsTous.length !== nb) throw new Error('nombre de fonds différent du nombre de pages');
  // pages gardées dans le PDF produit (les pages de guide du formulaire ne sont pas imprimées)
  const gardees = spec.pages || imgsTous.map((_, i) => i), imgs = gardees.map(i => imgsTous[i]);
  const zones = toutes.map(z => { const n = gardees.indexOf(z.p); if (n < 0) throw new Error(spec.id + ' : zone sur une page non gardée (' + z.p + ')'); return { ...z, p: n, ps: z.p }; });
  const { champs: ws } = await champs(pdf); // instantané des champs du PDF, pour les tests sans poppler ni qpdf
  fs.writeFileSync(path.join(racine, 'formulaires', 'sources', path.basename(src.pdf, '.pdf') + '.champs.json'), JSON.stringify(ws.map(w => ({ nom: w.nom, p: w.p, i: w.i, rect: w.rect })), null, 1) + '\n');
  return { imgs, pages: gardees.length, pagesSource: nb, pagesGardees: gardees, taille, source: { pdf: 'formulaires/sources/' + src.pdf, url: src.url, consulte: src.consulte, sha256: sha(pdf) }, zones };
}

export async function generer(fichierSpec) {
  const spec = (await import(pathToFileURL(path.resolve(fichierSpec)).href)).default;
  // source.en et source.fr : le formulaire existe dans les deux langues (fonds/<id>.json) ; sinon un seul PDF (fonds/formulaires.json)
  const bilingue = !!spec.source.fr;
  const { imgs, ...base } = await variante(spec, bilingue ? spec.source.en : spec.source, 'en', bilingue ? 150 : 96);
  const formulaire = { fonds: 'f.' + spec.id, ...base };
  let poids = JSON.stringify(imgs).length;
  if (bilingue) {
    const { imgs: imgsFr, ...fr } = await variante(spec, spec.source.fr, 'fr', 150);
    formulaire.fr = { fonds: 'f.' + spec.id + '.fr', ...fr }; poids += JSON.stringify(imgsFr).length;
    fs.writeFileSync(path.join(racine, 'fonds', 'bilingues', spec.id + '.json'), JSON.stringify({ en: imgs, fr: imgsFr }));
  } else {
    const fp = path.join(racine, 'fonds', 'formulaires.json'), f = fs.existsSync(fp) ? JSON.parse(fs.readFileSync(fp, 'utf8')) : {};
    f[spec.id] = imgs; fs.writeFileSync(fp, JSON.stringify(f));
  }
  const s = spec.def, a = s.avert || AVERT;
  const d = {
    version: 1, id: spec.id, section: s.section, titre: s.titre, icone: s.icone, description: s.description, seo: s.seo, type: 'lettre',
    usage: s.usage || s.description, avertissement: a, champs: s.champs, champsCommuns: 'commun.champsLettre',
    destinataire: s.destinataire, piecesJointes: [], liensOfficiels: (s.liens || []).map(l => ({ ...l, cle: spec.id + '_' + l.cle })),
    avertissements: [a].concat(s.avertsPlus || []),
    production: { mode: 'moteur', fonction: 'plansDe("' + spec.id + '", reponses, options)', sortie: T('Le formulaire officiel rempli, en PDF, prêt à relire, signer et poster.', 'The official form filled in, as a PDF, ready to review, sign and mail.') },
    formulaire,
  };
  if (s.destinataireDepuis) d.destinataireDepuis = s.destinataireDepuis;
  const cp = path.join(racine, 'definitions', 'commun.json'), cm = JSON.parse(fs.readFileSync(cp, 'utf8'));
  d.liensOfficiels.forEach(l => { cm.liens[l.cle] = { fr: l.fr, en: l.en, but: l.but }; });
  const sec = cm.sections.find(x => x.id === s.section);
  if (!sec) throw new Error(spec.id + ' : section inconnue ' + s.section);
  if (!sec.modeles.includes(spec.id)) sec.modeles.push(spec.id);
  fs.writeFileSync(cp, JSON.stringify(cm, null, 2) + '\n');
  const dp = path.join(racine, 'definitions.cjs'), dj = fs.readFileSync(dp, 'utf8');
  if (!dj.includes("'" + spec.id + "'")) fs.writeFileSync(dp, dj.replace(/(var ORDRE = \[[^\]]*)\]/, "$1, '" + spec.id + "']"));
  const t = typo(d), j = JSON.stringify(t);
  if (/[—–]/.test(j)) throw new Error(spec.id + ' : tiret long');
  fs.writeFileSync(path.join(racine, 'definitions', spec.id + '.json'), JSON.stringify(t, null, 2) + '\n');
  if (spec.exemple) { fs.mkdirSync(path.join(racine, 'formulaires', 'exemples'), { recursive: true }); fs.writeFileSync(path.join(racine, 'formulaires', 'exemples', spec.id + '.json'), JSON.stringify(spec.exemple, null, 2) + '\n'); }
  console.log(spec.id, ':', base.zones.length, 'zones,', base.pages, 'pages, fonds', Math.round(poids / 1024) + ' Ko');
}
