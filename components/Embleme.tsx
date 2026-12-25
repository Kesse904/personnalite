/** Emblème original : une rosace dessinée à partir d'un nom. Le même nom donne toujours le même dessin. */
const PALETTES = [['#7c4dff', '#3d7bff'], ['#3d7bff', '#22c3e6'], ['#c04dff', '#6a3df0'], ['#ff7ab8', '#7c4dff'], ['#ffb45c', '#e0559a'], ['#35d0a5', '#2f7bff']];
const graine = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ (h >>> 15)) >>> 0; };
export function Embleme({ nom, taille = 48, className = '' }: { nom: string; taille?: number | string; className?: string }) {
  const h = graine(nom), n = 5 + (h % 5), n2 = n * (1 + ((h >>> 4) % 2)), l = 10 + ((h >>> 6) % 9), r = 14 + ((h >>> 10) % 8), [a, b] = PALETTES[(h >>> 14) % 6], id = `e${h.toString(36)}`;
  return <svg viewBox="0 0 100 100" width={taille} height={taille} className={className} aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
    <g fill={`url(#${id})`}>{Array.from({ length: n }, (_, i) => <ellipse key={i} cx="50" cy={50 - r} rx={l * .72} ry={r + 8} opacity=".5" transform={`rotate(${360 / n * i} 50 50)`} />)}</g>
    <g fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.3">{Array.from({ length: n2 }, (_, i) => <path key={i} d={`M50 50Q${50 + l / 2} ${50 - r} 50 ${50 - r - 9}`} transform={`rotate(${360 / n2 * i + 12} 50 50)`} />)}</g>
    <circle cx="50" cy="50" r="6.5" fill="#fff" /></svg>;
}
export const Avatar = ({ n, taille = 44 }: { n: number; taille?: number }) => <Embleme nom={`avatar-${n}`} taille={taille} className="shrink-0" />;
