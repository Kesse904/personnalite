import type { Mode } from './types';
export const MODES: Record<Mode, { nom: string; aide: string; format: 'likert' | 'choix' }> = {
  amis: { nom: 'Découverte entre amis', aide: 'Chacun répond pour soi, puis découvre son profil et choisit de le partager ou non.', format: 'likert' },
  groupe: { nom: 'Personnalité du groupe', aide: 'Le même questionnaire pour tous, avec un portrait commun à la fin. Il faut au moins trois personnes.', format: 'likert' },
  situations: { nom: 'Jeu de situations', aide: 'Des situations imaginaires, quatre réactions possibles.', format: 'choix' },
  devine: { nom: 'Qui me connaît le mieux ?', aide: "L'organisateur répond pour lui-même. Les autres devinent ses réponses et marquent des points.", format: 'choix' },
};
