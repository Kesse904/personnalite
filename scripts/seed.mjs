// Fabrique database/migrations/0003_contenu.sql à partir de database/contenu/.
import { writeFileSync } from 'node:fs';
import { AXES, ECHELLES, SITUATIONS } from '../database/contenu/questions.mjs';
import { MODELES, POLES, TYPES16, FICHES, BIG5 } from '../database/contenu/fiches.mjs';
const LIKERT = ["Pas du tout d'accord", "Plutôt pas d'accord", 'Neutre', "Plutôt d'accord", "Tout à fait d'accord"];
const out = { models: [], types: [], questionnaires: [], questions: [], links: [], options: [], rules: [] };
const likert = (model, id, texte, dim, inverse) => {
  out.questions.push({ id, model_id: model, body: texte });
  LIKERT.forEach((label, k) => { out.options.push({ id: `${id}-${k}`, question_id: id, position: k, label }); out.rules.push({ option_id: `${id}-${k}`, dimension: dim, weight: inverse ? 4 - k : k }); });
};
const questionnaire = (id, model_id, title, description, format, ids) => {
  out.questionnaires.push({ id, model_id, title, description, format, position: out.questionnaires.length });
  ids.forEach((q, i) => out.links.push({ questionnaire_id: id, question_id: q, position: i }));
};
MODELES.forEach((m, i) => {
  const dims = m.dims ?? Object.entries(FICHES[m.id]).map(([id, [label]]) => ({ id, label: label.replace(/^Type (\d) : .*/, 'Type $1') }));
  out.models.push({ id: m.id, position: i, name: m.nom, description: m.desc, kind: m.kind, dimensions: dims });
});
// 16 types : les questions alternent axes et pôles, les versions courtes restent donc équilibrées
const ids16 = [];
for (let paire = 0; paire < 10; paire++) for (let pole = 0; pole < 2; pole++) for (const [axe, paires] of Object.entries(AXES)) {
  const id = `t16-${axe}-${paire}${pole ? 'b' : 'a'}`; likert('types16', id, paires[paire][pole], axe, pole === 1); ids16.push(id);
}
questionnaire('t16-rapide', 'types16', 'Les 16 types, rapide', '15 questions pour une première idée.', 'likert', ids16.slice(0, 15));
questionnaire('t16-inter', 'types16', 'Les 16 types, intermédiaire', '40 questions, un bon équilibre.', 'likert', ids16.slice(0, 40));
questionnaire('t16-appro', 'types16', 'Les 16 types, approfondi', '80 questions pour des scores plus stables.', 'likert', ids16);
for (const [model, dims] of Object.entries(ECHELLES)) {
  const ids = []; const n = Math.max(...Object.values(dims).map(l => l.length));
  for (let k = 0; k < n; k++) for (const [dim, l] of Object.entries(dims)) if (l[k]) { const id = `${model}-${dim}-${k}`; likert(model, id, l[k].replace(/^-/, ''), dim, l[k][0] === '-'); ids.push(id); }
  const m = MODELES.find(x => x.id === model); questionnaire(model, model, m.nom, `${ids.length} affirmations à évaluer.`, 'likert', ids);
}
SITUATIONS.forEach(([body, body_other, choix], i) => {
  const id = `sit-${i}`; out.questions.push({ id, model_id: 'styles', body, body_other });
  choix.forEach(([dim, label], k) => { out.options.push({ id: `${id}-${k}`, question_id: id, position: k, label }); out.rules.push({ option_id: `${id}-${k}`, dimension: dim, weight: 1 }); });
});
questionnaire('situations', 'styles', 'Jeu de situations', `${SITUATIONS.length} situations à quatre choix.`, 'choix', SITUATIONS.map((_, i) => `sit-${i}`));
// Fiches
Object.entries(TYPES16).forEach(([id, [nom, d]], i) => {
  const p = [...id].map(l => POLES[l]);
  out.types.push({ model_id: 'types16', id, position: i, name: `${id} : ${nom[0].toLowerCase()}${nom.slice(1)}`, content: { d, f: p.map(x => x.f[0].toUpperCase() + x.f.slice(1)), v: p.map(x => x.v[0].toUpperCase() + x.v.slice(1)), pen: p[1].pen, dec: p[2].dec, conf: p[2].conf, com: p[0].com, lead: p[3].lead, eq: p[0].eq, c: p.map(x => x.c) } });
});
for (const [m, t] of Object.entries(FICHES)) Object.entries(t).forEach(([id, [name, content]], i) => out.types.push({ model_id: m, id, position: i, name, content }));
Object.entries(BIG5).forEach(([id, n], i) => out.types.push({ model_id: 'bigfive', id, position: i, name: MODELES[3].dims[i].label, content: { d: n[1], niveaux: n } }));

const T = { models: ['personality_models', 'id text, position int, name text, description text, kind text, dimensions jsonb'], types: ['personality_types', 'model_id text, id text, position int, name text, content jsonb'], questionnaires: ['questionnaires', 'id text, model_id text, position int, title text, description text, format text'], questions: ['questions', 'id text, model_id text, body text, body_other text'], links: ['questionnaire_questions', 'questionnaire_id text, question_id text, position int'], options: ['answer_options', 'id text, question_id text, position int, label text'], rules: ['scoring_rules', 'option_id text, dimension text, weight numeric'] };
let sql = '-- Fichier généré par « npm run seed ». Modifier database/contenu/, pas ce fichier.\n';
for (const [k, [table, cols]] of Object.entries(T)) {
  const noms = cols.split(', ').map(c => c.split(' ')[0]).join(', ');
  sql += `insert into ${table} (${noms}) select ${noms} from jsonb_to_recordset($json$${JSON.stringify(out[k])}$json$::jsonb) as x(${cols});\n`;
}
writeFileSync(new URL('../database/migrations/0003_contenu.sql', import.meta.url), sql);
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(', '));
