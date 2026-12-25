import type { Fiche, Modele, Scores } from './types';
/** Phrase décrivant un score, sans jamais le présenter comme une probabilité. */
export const penche = (d: Modele['dimensions'][number], s: number) => s === 50 ? 'Équilibre' : s > 50 ? `${d.high} ${s} %` : `${d.low} ${100 - s} %`;
/** « de Paul », « d'Awa ». */
export const de = (nom = '') => (/^[aeiouyhàâéèêëîïôûœ]/i.test(nom) ? `d'${nom}` : `de ${nom}`);
export const niveau = (s: number) => (s >= 60 ? 0 : s >= 40 ? 1 : 2);
export type Comparaison = { proches: string[]; differents: string[]; conseils: string[] };
/** Compare deux séries de scores du même modèle. */
export function comparer(m: Modele, a: Scores, b: Scores): Comparaison {
  const e = m.dimensions.map(d => ({ d, ecart: Math.abs(a[d.id] - b[d.id]) })).sort((x, y) => x.ecart - y.ecart);
  const nom = (d: Modele['dimensions'][number]) => d.high ? `${d.label} (${d.high} ou ${d.low})` : d.label;
  const proches = e.filter(x => x.ecart <= 15).slice(0, 4), differents = e.filter(x => x.ecart >= 25).reverse().slice(0, 4);
  const conseils = differents.length
    ? [`Parlez ensemble de « ${differents[0].d.label} » : c'est là que vos réponses s'écartent le plus.`, 'Avant une décision commune, dites chacun ce dont vous avez besoin pour vous sentir à l’aise.', 'Une différence peut servir : répartissez les tâches selon ce que chacun fait volontiers.']
    : ['Vos réponses se ressemblent : demandez un avis extérieur pour repérer vos angles morts communs.', 'Se ressembler ne veut pas dire être d’accord sur tout : continuez à poser la question.'];
  return { proches: proches.map(x => nom(x.d)), differents: differents.map(x => `${nom(x.d)} : ${x.ecart} points d'écart`), conseils };
}
export const trouver = (types: Fiche[], model: string, id: string | null) => types.find(t => t.model_id === model && t.id === id);
