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

// Version compacte : le SQL reconstruit les identifiants, les réponses et les coefficients.
if (process.argv[2] === '--json') { console.log(JSON.stringify(out)); process.exit(); }
const J = o => `$j$${JSON.stringify(o)}$j$::jsonb`;
const echelles = Object.entries(ECHELLES).map(([m, d]) => [m, Object.entries(d)]);
const dims = Object.fromEntries(out.models.map(m => [m.id, m.dimensions]));
const sql = `-- Fichier généré par « npm run seed ». Modifier database/contenu/, pas ce fichier.
insert into personality_models select v->>0, (o-1)::int, v->>1, v->>2, v->>3, v->4 from jsonb_array_elements(${J(out.models.map(m => [m.id, m.name, m.description, m.kind, dims[m.id]]))}) with ordinality x(v,o);
insert into questionnaires select v->>0, v->>1, (o-1)::int, v->>2, v->>3, v->>4 from jsonb_array_elements(${J(out.questionnaires.map(q => [q.id, q.model_id, q.title, q.description, q.format]))}) with ordinality x(v,o);
create temp table t_q (id text, model text, body text, dim text, inv boolean, pos int);
-- 16 types : [axe, [[pôle a, pôle b], …]]
insert into t_q select 't16-'||(a->>0)||'-'||(p-1)||case z when 1 then 'a' else 'b' end, 'types16', b->>(z-1), a->>0, z=2, ((p-1)*8+(z-1)*4+ao-1)::int
from jsonb_array_elements(${J(Object.entries(AXES))}) with ordinality x(a,ao), jsonb_array_elements(a->1) with ordinality y(b,p), generate_series(1,2) z;
-- autres modèles : [modèle, [[dimension, [affirmations]], …]] ; « - » inverse la notation
insert into t_q select (m->>0)||'-'||(d->>0)||'-'||(k-1), m->>0, ltrim(t,'-'), d->>0, t like '-%', ((k-1)*100+dn)::int
from jsonb_array_elements(${J(echelles)}) m, jsonb_array_elements(m->1) with ordinality x(d,dn), jsonb_array_elements_text(d->1) with ordinality y(t,k);
insert into questions (id, model_id, body) select id, model, body from t_q;
insert into answer_options select q.id||'-'||(n-1), q.id, n-1, l from t_q q, unnest(array[${LIKERT.map(l => `'${l.replace(/'/g, "''")}'`).join(',')}]) with ordinality x(l,n);
insert into scoring_rules select q.id||'-'||n, q.dim, case when q.inv then 4-n else n end from t_q q, generate_series(0,4) n;
insert into questionnaire_questions select n.id, q.id, q.pos from t_q q join (values ('t16-rapide',15),('t16-inter',40),('t16-appro',80)) n(id,max) on q.pos < n.max where q.model = 'types16';
insert into questionnaire_questions select model, id, row_number() over (partition by model order by pos) - 1 from t_q where model <> 'types16';
drop table t_q;
-- situations : [question, question sur un ami, [[style, réponse] x 4]]
create temp table t_s as select 'sit-'||(o-1) id, (o-1)::int pos, s from jsonb_array_elements(${J(SITUATIONS)}) with ordinality x(s,o);
insert into questions select id, 'styles', s->>0, s->>1 from t_s;
insert into questionnaire_questions select 'situations', id, pos from t_s;
insert into answer_options select id||'-'||(k-1), id, k-1, c->>1 from t_s, jsonb_array_elements(s->2) with ordinality y(c,k);
insert into scoring_rules select id||'-'||(k-1), c->>0, 1 from t_s, jsonb_array_elements(s->2) with ordinality y(c,k);
drop table t_s;
-- fiches des 16 types, composées à partir des huit préférences
with p as (select ${J(POLES)} p), t as (select v->>0 id, v->>1 nom, v->>2 d, o from jsonb_array_elements(${J(Object.entries(TYPES16).map(([i, [n, d]]) => [i, n, d]))}) with ordinality x(v,o)),
l as (select t.*, p->substr(id,1,1) a, p->substr(id,2,1) b, p->substr(id,3,1) c, p->substr(id,4,1) e from t, p)
insert into personality_types select 'types16', id, (o-1)::int, id||' : '||lower(left(nom,1))||substr(nom,2), jsonb_build_object('d',d,
  'f',(select jsonb_agg(upper(left(x->>'f',1))||substr(x->>'f',2) order by n) from unnest(array[a,b,c,e]) with ordinality u(x,n)),
  'v',(select jsonb_agg(upper(left(x->>'v',1))||substr(x->>'v',2) order by n) from unnest(array[a,b,c,e]) with ordinality u(x,n)),
  'pen',b->'pen','dec',c->'dec','conf',c->'conf','com',a->'com','lead',e->'lead','eq',a->'eq','c',jsonb_build_array(a->'c',b->'c',c->'c',e->'c')) from l;
-- autres fiches : [modèle, identifiant, position, nom, contenu]
insert into personality_types select v->>0, v->>1, (v->>2)::int, v->>3, jsonb_build_object('d',v->4,'f',v->5,'v',v->6,'com',v->7,'lead',v->8,'eq',v->9,'c',v->10) from jsonb_array_elements(${J(out.types.filter(t => !['types16', 'bigfive'].includes(t.model_id)).map(({ model_id, id, position, name, content: c }) => [model_id, id, position, name, c.d, c.f, c.v, c.com, c.lead, c.eq, c.c]))}) v;
insert into personality_types select 'bigfive', v->>0, (o-1)::int, v->>1, jsonb_build_object('d',v->2->1,'niveaux',v->2) from jsonb_array_elements(${J(Object.entries(BIG5).map(([id, n], i) => [id, MODELES[3].dims[i].label, n]))}) with ordinality x(v,o);
`;
writeFileSync(new URL('../database/migrations/0003_contenu.sql', import.meta.url), sql);
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(', '));
