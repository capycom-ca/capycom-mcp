/* Fonds des formulaires officiels (images PNG des pages vierges du RC66, du RC66SCH et des formulaires Equifax et TransUnion).
 *   const { charger } = require('./fonds.cjs');  const fonds = charger();   // { 'rc66:0': 'data:image/png;base64,...', 'sch:0': ..., 'cr.acc:0': ... }
 * Ce sont des documents publics des organismes ; ils ne contiennent aucune donnée de client. */
'use strict';
var fs = require('fs'), path = require('path');
function charger(dossier) {
  dossier = dossier || path.join(__dirname, 'fonds');
  var lire = function (n) { return JSON.parse(fs.readFileSync(path.join(dossier, n + '.json'), 'utf8')); }, f = {};
  lire('rc66').forEach(function (u, i) { f['rc66:' + i] = u; });
  lire('sch').forEach(function (u, i) { f['sch:' + i] = u; });
  var cr = lire('credit'); Object.keys(cr).forEach(function (k) { cr[k].forEach(function (u, i) { f['cr.' + k + ':' + i] = u; }); });
  var fm = lire('formulaires'); Object.keys(fm).forEach(function (k) { fm[k].forEach(function (u, i) { f['f.' + k + ':' + i] = u; }); });
  // formulaires en deux langues, un fichier par formulaire : { en: [...], fr: [...] }
  var db = path.join(dossier, 'bilingues');
  if (fs.existsSync(db)) fs.readdirSync(db).filter(function (n) { return /\.json$/.test(n); }).sort().forEach(function (n) {
    var id = n.replace(/\.json$/, ''), b = JSON.parse(fs.readFileSync(path.join(db, n), 'utf8'));
    b.en.forEach(function (u, i) { f['f.' + id + ':' + i] = u; }); b.fr.forEach(function (u, i) { f['f.' + id + '.fr:' + i] = u; });
  });
  return f;
}
module.exports = { charger: charger };
