'use client';
import Link from 'next/link';
import { Embleme } from '@/components/Embleme';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useSession } from '@/hooks/useSession';
import { Alerte } from '@/components/ui';
export default function Accueil() {
  const { cat, erreur } = useCatalogue(), { profil } = useSession();
  return <div className="space-y-14"><section className="relative isolate overflow-hidden py-8 sm:py-14"><div className="absolute -right-56 top-0 -z-10 opacity-30 sm:-right-10 sm:opacity-90"><Embleme nom="Personality Discovery" taille={420} className="tourne" /></div>
    <h1 className="max-w-xl">Découvrez votre personnalité, explorez celle des autres.</h1><p className="mt-4 max-w-lg text-lg text-doux">Chaque personnalité est unique. Découvrez votre façon de penser, de communiquer et d'interagir avec les autres.</p>
    <div className="mt-7 flex max-w-lg flex-wrap gap-3"><Link href="/tests" className="btn btn-plein">Commencer mon test</Link><Link href="/creer" className="btn">Jouer en groupe</Link><Link href="/jouer" className="btn">Rejoindre une partie</Link></div>
    <p className="mt-5">{profil && !profil.is_guest ? <Link className="lien" href="/espace">Mon tableau de bord</Link> : <><Link className="lien" href="/compte">Se connecter</Link> <span className="text-doux">ou</span> <Link className="lien" href="/compte?nouveau=1">créer un compte</Link></>}</p><Alerte>{erreur}</Alerte></section>
    {cat && <><section><h2>Six manières de se regarder</h2><p className="mt-1 text-doux">Chaque modèle a son questionnaire et sa notation. {cat.tests_done > 0 && `${cat.tests_done.toLocaleString('fr')} ${cat.tests_done > 1 ? 'résultats calculés' : 'résultat calculé'} à ce jour.`}</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cat.models.map(m => <Link key={m.id} href={`/encyclopedie?modele=${m.id}`} className="carte block hover:border-elec"><h3>{m.name}</h3><p className="mt-1.5 text-doux">{m.description}</p></Link>)}</div></section>
    <section><h2>Les 16 types</h2><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{cat.types.filter(t => t.model_id === 'types16').map(t => <Link key={t.id} href={`/encyclopedie?modele=types16&fiche=${t.id}`} className="flex flex-col items-center gap-2 rounded-2xl p-3 text-center hover:bg-carte"><Embleme nom={`types16-${t.id}`} taille={76} /><span className="font-semibold leading-snug">{t.name.split(' : ')[0]}<br /><span className="font-normal text-doux">{t.name.split(' : ')[1]}</span></span></Link>)}</div><p className="mt-5"><Link className="lien" href="/comparer">Comparer des profils</Link></p></section></>}</div>;
}
