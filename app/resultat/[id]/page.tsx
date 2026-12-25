'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { msg, rpc } from '@/lib/api';
import type { Resultat } from '@/lib/types';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useSession } from '@/hooks/useSession';
import { VueResultat } from '@/components/Resultat';
import { Alerte, Attente } from '@/components/ui';
export default function Page() {
  const { id } = useParams<{ id: string }>(), { cat } = useCatalogue(), { pret, user, profil } = useSession(), [r, setR] = useState<Resultat | null | undefined>(), [erreur, setErreur] = useState('');
  useEffect(() => { if (!pret) return; if (!user) { setR(null); return; } rpc<Resultat | null>('get_result', { p_session: id }).then(setR, e => setErreur(msg(e))); }, [id, pret, user]);
  if (erreur) return <Alerte>{erreur}</Alerte>;
  if (r === undefined || !cat) return <Attente />;
  if (r === null) return <div className="carte"><h1>Résultat privé</h1><p className="mt-3">Ce résultat n'existe pas ou n'a pas été partagé avec vous.</p></div>;
  return <><VueResultat r={r} cat={cat} />{r.mine && <div className="mt-6 flex flex-wrap gap-3"><Link className="btn btn-plein" href="/creer">Jouer avec des amis</Link><Link className="btn" href="/tests">Faire un autre test</Link>{profil?.is_guest && <Link className="btn" href="/compte">Créer un compte pour garder ce résultat</Link>}</div>}</>;
}
