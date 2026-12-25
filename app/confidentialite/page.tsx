const T: [string, string][] = [
  ['Ce qui est enregistré', "Votre pseudonyme, votre emblème, vos réponses, vos résultats et vos parties. Votre e-mail seulement si vous créez un compte. Votre mot de passe n'est jamais lisible."],
  ['Qui voit vos réponses', "Dans l'application, vous seul. Pendant une partie, les autres voient que vous avez répondu, pas votre réponse. Exception : dans « Qui me connaît le mieux ? », les réponses de l'organisateur sont montrées aux participants, c'est le principe du jeu. Un administrateur peut voir votre pseudonyme et le nombre de tests terminés, jamais vos réponses ni vos résultats dans l'application."],
  ['Qui voit vos résultats', "Vous seul, sauf si vous choisissez de partager votre profil avec une salle. Vous pouvez arrêter ce partage à tout moment."],
  ['Résultats de groupe', "La moyenne et la répartition s'affichent à partir de trois résultats. Dans un très petit groupe, il reste parfois possible de deviner qui se cache derrière un chiffre."],
  ['Mode invité', "Vos résultats sont liés à ce navigateur. Si vous effacez ses données, vous ne pourrez plus les retrouver."],
  ['Suppression', "Dans « Mon espace », vous pouvez supprimer un résultat, ou votre compte avec toutes vos données. L'effacement est immédiat et définitif."],
  ['Limites', "Ces questionnaires servent à se découvrir et à jouer. Ils ne posent aucun diagnostic et ne doivent pas servir à recruter ou à juger quelqu'un."]];
export default function Page() { return <div className="max-w-2xl"><h1>Confidentialité</h1>{T.map(([t, p]) => <section key={t} className="mt-6"><h2>{t}</h2><p className="mt-1.5">{p}</p></section>)}</div>; }
