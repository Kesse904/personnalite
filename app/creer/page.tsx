'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormSalle } from '@/components/FormSalle';
import { Alerte, Attente, Porte } from '@/components/ui';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useSession } from '@/hooks/useSession';
import { de } from '@/lib/analyse';
import { msg, rpc } from '@/lib/api';
function Creer() {
  const { cat, erreur: e0 } = useCatalogue(), { profil } = useSession(), nav = useRouter(), [erreur, setErreur] = useState('');
  if (!cat) return e0 ? <Alerte>{e0}</Alerte> : <Attente />;
  return <div className="mx-auto max-w-2xl"><h1 className="mb-6">Créer une salle</h1><div className="carte"><FormSalle cat={cat} bouton="Créer la salle" depart={{ name: `Salle ${de(profil?.pseudo ?? 'jeu')}`, mode: 'amis', questionnaire_id: 't16-rapide', max_players: 6, is_public: false, seconds: 30 }}
    onValider={async r => { try { nav.push(`/salle/${await rpc<string>('create_room', { p_name: r.name, p_mode: r.mode, p_questionnaire: r.questionnaire_id, p_max: r.max_players, p_public: r.is_public, p_seconds: r.seconds })}`); } catch (e) { setErreur(msg(e)); } }} /><Alerte>{erreur}</Alerte></div></div>;
}
export default function Page() { return <Porte titre="Jouer en groupe"><Creer /></Porte>; }
