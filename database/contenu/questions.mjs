// Questions originales, rédigées pour ce projet.
// 16 types : par axe, des paires [affirmation du 1er pôle, affirmation du 2e pôle].
export const AXES = {
EI: [
["Après une journée chargée, voir du monde me redonne de l'énergie.","Après une journée chargée, j'ai besoin d'un moment seul pour récupérer."],
["J'engage facilement la conversation avec des inconnus.","Dans un groupe nouveau, j'observe avant de parler."],
["Je réfléchis mieux en parlant avec quelqu'un.","Je préfère mettre mes idées au clair avant de les partager."],
["J'aime avoir un cercle d'amis large et varié.","Je préfère quelques amitiés profondes à beaucoup de connaissances."],
["Le silence prolongé dans un groupe me pousse à prendre la parole.","Un long moment de silence ne me gêne pas."],
["Je propose souvent des sorties ou des activités à plusieurs.","Une soirée tranquille à la maison me convient parfaitement."],
["Je montre vite mon enthousiasme.","Les gens mettent du temps à savoir ce que je ressens vraiment."],
["Travailler dans un lieu animé me stimule.","Je travaille mieux dans un endroit calme."],
["Je me présente volontiers le premier.","J'attends en général que l'on vienne vers moi."],
["Être au centre de l'attention ne me dérange pas.","Je préfère agir en coulisses."]],
SN: [
["Je fais confiance à ce que j'ai pu vérifier moi-même.","Je fais souvent confiance à mes intuitions."],
["Je préfère les explications concrètes, avec des exemples.","Les idées abstraites me passionnent."],
["Je remarque facilement les petits détails autour de moi.","Je retiens l'idée générale plus que les détails."],
["Je préfère une méthode qui a fait ses preuves.","J'aime essayer une nouvelle façon de faire, même incertaine."],
["Je m'intéresse surtout à ce qui est utile maintenant.","Je pense souvent à ce qui pourrait exister dans dix ans."],
["Je suis une recette ou une notice étape par étape.","Je saute volontiers les étapes pour voir l'ensemble."],
["Je décris les faits tels qu'ils se sont passés.","J'utilise beaucoup d'images et de comparaisons."],
["Je préfère terminer un projet réaliste que rêver d'un grand projet.","Imaginer des possibilités me plaît autant que les réaliser."],
["J'apprends mieux en pratiquant.","J'apprends mieux en comprenant d'abord la théorie."],
["Je me fie à mon expérience passée pour décider.","Je cherche des liens cachés entre des sujets différents."]],
TF: [
["Quand je décide, la logique passe avant les sentiments.","Quand je décide, je pense d'abord à l'effet sur les personnes."],
["Je préfère une vérité dure à un silence poli.","Je fais attention à ne pas blesser, même quand j'ai raison."],
["Une règle doit s'appliquer à tous de la même façon.","Une règle doit tenir compte de la situation de chacun."],
["Dans un débat, je cherche les failles du raisonnement.","Dans un débat, je cherche ce qui peut rapprocher les gens."],
["On me dit parfois que je suis trop direct.","On me dit souvent que je suis à l'écoute."],
["Je reste calme face à l'émotion des autres.","L'émotion des autres me touche immédiatement."],
["Être compétent compte plus pour moi qu'être apprécié.","L'ambiance d'une équipe compte autant que ses résultats."],
["Je critique une idée sans penser critiquer la personne.","J'ai du mal à critiquer quelqu'un que j'apprécie."],
["Je veux comprendre pourquoi avant d'accepter une décision.","J'accepte un compromis pour préserver l'entente."],
["Je console en proposant des solutions.","Je console d'abord en écoutant."]],
JP: [
["J'aime savoir à l'avance comment ma journée va se dérouler.","J'aime laisser ma journée ouverte aux imprévus."],
["Je termine mon travail bien avant la date limite.","Je donne le meilleur de moi-même à l'approche de la date limite."],
["Je fais des listes et je les suis.","Je change volontiers de plan en cours de route."],
["Un espace en désordre me dérange.","Je me retrouve bien dans mon propre désordre."],
["Une fois ma décision prise, je m'y tiens.","J'aime garder plusieurs options le plus longtemps possible."],
["Je prépare mes voyages en détail.","Je préfère voyager sans programme fixe."],
["Je finis une tâche avant d'en commencer une autre.","J'avance sur plusieurs choses à la fois."],
["Un changement de dernière minute me contrarie.","Un changement de dernière minute m'amuse plutôt."],
["Je me sens mieux quand une question est réglée.","Une question encore ouverte ne m'inquiète pas."],
["Je respecte les horaires à la lettre.","Je vois les horaires comme une indication."]]};

// Autres modèles : dimension -> affirmations. Un « - » au début inverse la notation.
export const ECHELLES = {
temperaments: {
SAN:["Je vois presque toujours le bon côté des choses.","Je me fais des amis en quelques minutes.","J'aime raconter des histoires et faire rire.","Je m'enthousiasme vite pour un nouveau projet.","J'oublie facilement une dispute."],
COL:["J'aime prendre les commandes quand rien n'avance.","Je décide vite, même sous pression.","Un obstacle me donne envie d'insister.","Je dis clairement ce que je pense.","La lenteur des autres me rend impatient."],
MEL:["Je veux que mon travail soit fait avec soin.","Je repense longtemps à ce que l'on m'a dit.","Je suis très sensible à la musique ou aux belles choses.","Je préfère réfléchir longuement avant d'agir.","Je me fixe des exigences élevées."],
FLE:["Je garde mon calme quand les autres s'énervent.","Je préfère éviter les conflits.","J'avance à mon rythme, sans me presser.","On me confie facilement ses soucis.","J'aime les habitudes simples et régulières."]},
disc: {
D:["Je vais droit au résultat.","J'aime relever des défis difficiles.","Je prends des risques quand l'enjeu en vaut la peine.","Je préfère décider que suivre.","La compétition me motive.","Je recadre rapidement une discussion qui s'égare."],
I:["Je sais transmettre mon enthousiasme.","Je convaincs mieux à l'oral qu'à l'écrit.","J'aime rencontrer de nouvelles personnes au travail.","Je félicite facilement les autres.","Une bonne ambiance me rend plus efficace.","Je m'exprime avec beaucoup de gestes et d'expressions."],
S:["Je suis une personne sur qui l'on peut compter dans la durée.","J'aide les autres sans attendre de retour.","Je préfère un environnement stable.","J'écoute jusqu'au bout avant de répondre.","J'aime travailler longtemps avec la même équipe.","J'ai besoin de temps pour m'adapter à un changement."],
C:["Je vérifie mon travail plusieurs fois.","Je m'appuie sur des données avant de conclure.","Je respecte les procédures établies.","Je pose beaucoup de questions avant de m'engager.","Une erreur de détail me gêne.","J'aime organiser l'information avec méthode."]},
bigfive: {
O:["J'aime découvrir des idées qui bousculent les miennes.","J'ai beaucoup d'imagination.","Une œuvre d'art peut me toucher profondément.","J'apprends volontiers des choses sans utilité immédiate.","-Les discussions philosophiques m'ennuient.","-Je préfère faire toujours les choses de la même manière.","-Les nouveautés m'attirent peu.","-J'ai du mal à imaginer ce que je n'ai pas vu."],
C:["Je tiens mes engagements, même petits.","Je prépare les choses à l'avance.","Je range après avoir utilisé quelque chose.","Je vais au bout de ce que je commence.","-Je remets souvent les choses à plus tard.","-Je perds régulièrement mes affaires.","-J'agis souvent sans plan.","-Je me laisse facilement distraire."],
E:["Je me sens à l'aise au milieu de beaucoup de monde.","Je parle facilement en public.","Je suis souvent celui ou celle qui lance la conversation.","Je déborde d'énergie en groupe.","-Je parle peu quand je ne connais pas les gens.","-Je préfère rester en retrait.","-Les grandes fêtes me fatiguent vite.","-Je garde mes opinions pour moi."],
A:["Je me mets facilement à la place des autres.","J'accorde ma confiance assez vite.","Je rends service même quand cela me coûte du temps.","Je pardonne sans trop de difficulté.","-Je m'intéresse peu aux problèmes des autres.","-Je peux être dur quand quelqu'un se trompe.","-Je me méfie des intentions des gens.","-Je préfère gagner une discussion que ménager l'autre."],
S:["Je m'inquiète facilement.","Mon humeur change souvent dans la journée.","Une critique me trotte longtemps dans la tête.","Je suis vite tendu quand j'ai beaucoup à faire.","-Je reste détendu dans la plupart des situations.","-Je me remets vite d'une contrariété.","-Les imprévus me laissent serein.","-Je me sens rarement découragé."]},
enneagramme: {
T1:["Je vois tout de suite ce qui pourrait être amélioré.","J'ai un sens fort de ce qui est juste.","Je me reproche longtemps mes erreurs.","Je préfère refaire que laisser un travail imparfait."],
T2:["Je devine souvent ce dont les autres ont besoin.","Me sentir utile me rend heureux.","J'ai du mal à demander de l'aide pour moi.","Je donne beaucoup dans mes relations."],
T3:["Atteindre un objectif me donne une grande satisfaction.","Je m'adapte pour faire bonne impression.","J'aime que mes réussites soient reconnues.","Je me mesure souvent à mes propres records."],
T4:["Je me sens souvent différent des autres.","J'ai besoin d'exprimer ce que je vis intérieurement.","Les émotions fortes ne me font pas peur.","L'authenticité compte plus que la réussite."],
T5:["J'aime comprendre un sujet à fond.","J'ai besoin de protéger mon temps et mon espace.","J'observe longtemps avant de participer.","Je garde souvent mes connaissances pour moi jusqu'à ce qu'on me les demande."],
T6:["Je pense à ce qui pourrait mal tourner pour mieux m'y préparer.","La loyauté est essentielle pour moi.","J'ai besoin de savoir à qui je peux me fier.","Je vérifie plusieurs avis avant de me décider."],
T7:["J'ai toujours un nouveau projet en tête.","Je m'ennuie vite dans la routine.","Je tourne facilement une difficulté en plaisanterie.","J'ai peur de manquer une bonne occasion."],
T8:["Je défends ceux que l'on traite injustement.","Je n'aime pas dépendre des autres.","Je vais au conflit s'il le faut.","On me trouve souvent solide et imposant."],
T9:["Je comprends le point de vue de chacun.","Je préfère céder que créer une tension.","J'oublie parfois mes propres priorités pour la paix du groupe.","Ma présence apaise les autres."]},
styles: {
LEA:["Je prends naturellement la direction d'un groupe.","J'assume une décision, même impopulaire.","J'aide les autres à voir où l'on va."],
ANA:["Je décompose un problème avant de le résoudre.","Je cherche les chiffres derrière une affirmation.","Je repère les incohérences dans un raisonnement."],
CRE:["J'ai souvent des idées inattendues.","J'aime fabriquer, écrire ou dessiner.","Je trouve des usages nouveaux à des choses ordinaires."],
COM:["Je sais expliquer simplement une chose compliquée.","J'aime parler devant un groupe.","Je fais circuler l'information autour de moi."],
STR:["Je pense à plusieurs coups d'avance.","J'adapte mon plan selon la réaction des autres.","Je sacrifie un gain immédiat pour un but plus lointain."],
MED:["On me demande d'arbitrer les désaccords.","Je reformule pour que chacun se comprenne.","Je cherche une solution acceptable pour tous."],
ORG:["Je sais qui fait quoi et pour quand.","Je mets en place des outils pour ne rien oublier.","J'aime que chaque chose ait sa place."],
EXP:["J'aime aller là où je ne connais personne.","J'essaie avant d'avoir toutes les informations.","La nouveauté m'attire plus que le confort."],
INN:["Je remets en question les habitudes d'un groupe.","J'aime améliorer un outil ou un procédé existant.","J'adopte tôt les nouvelles technologies."],
OBS:["Je remarque les changements d'humeur chez les autres.","J'écoute plus que je ne parle.","Je retiens des détails que personne n'a vus."]}};

// Situations à quatre choix : [question pour soi, la même à propos d'un ami, [[style, réponse] x4]]
export const SITUATIONS = [
["Votre groupe doit organiser un événement. Quel rôle prenez-vous naturellement ?","Son groupe doit organiser un événement. Quel rôle prend-il naturellement ?",[["LEA","Coordonner les activités"],["CRE","Imaginer le concept"],["ORG","Gérer le budget et le matériel"],["COM","Parler aux participants"]]],
["Face à un problème complexe, quelle est votre première réaction ?","Face à un problème complexe, quelle est sa première réaction ?",[["ANA","Analyser les informations"],["EXP","Tester tout de suite une solution"],["MED","Demander l'avis des autres"],["INN","Chercher une approche différente"]]],
["Vous arrivez dans une ville inconnue avec une journée libre.","Il arrive dans une ville inconnue avec une journée libre. Que fait-il ?",[["EXP","Marcher au hasard"],["ORG","Suivre un programme préparé"],["COM","Discuter avec les habitants"],["OBS","S'asseoir et regarder la vie passer"]]],
["Deux amis se disputent devant vous.","Deux amis se disputent devant lui. Que fait-il ?",[["MED","Les aider à se comprendre"],["OBS","Écouter avant d'intervenir"],["LEA","Mettre fin à la dispute"],["ANA","Chercher qui a raison sur les faits"]]],
["Vous gagnez une somme importante et inattendue.","Il gagne une somme importante et inattendue. Que fait-il ?",[["STR","La placer pour un projet futur"],["EXP","Partir en voyage"],["INN","Lancer une activité nouvelle"],["ORG","Établir un budget précis"]]],
["Un projet commun prend du retard.","Un projet commun prend du retard. Que fait-il ?",[["LEA","Répartir à nouveau les tâches"],["STR","Garder seulement l'essentiel"],["COM","Réunir tout le monde pour en parler"],["ANA","Chercher la cause exacte"]]],
["On vous confie une pièce vide à aménager.","On lui confie une pièce vide à aménager. Que fait-il d'abord ?",[["CRE","Imaginer une ambiance"],["ORG","Mesurer et faire un plan"],["INN","Détourner des objets"],["OBS","Regarder la lumière et l'usage du lieu"]]],
["Vous devez apprendre quelque chose de nouveau.","Il doit apprendre quelque chose de nouveau. Comment fait-il ?",[["EXP","Essayer et se tromper"],["ANA","Lire et prendre des notes"],["COM","En parler avec un connaisseur"],["OBS","Regarder quelqu'un faire"]]],
["Dans une réunion qui s'éternise, que faites-vous ?","Dans une réunion qui s'éternise, que fait-il ?",[["LEA","Demander une décision"],["MED","Résumer les points d'accord"],["CRE","Proposer une idée surprenante"],["STR","Penser déjà à la suite"]]],
["Un ami vous annonce une idée qui vous paraît risquée.","Un ami lui annonce une idée qui lui paraît risquée. Que fait-il ?",[["ANA","Lister les risques avec lui"],["INN","L'aider à l'améliorer"],["MED","Chercher ce qui compte pour lui"],["STR","Prévoir un plan de secours"]]],
["Le jeu que vous préférez entre amis :","Le jeu qu'il préfère entre amis :",[["STR","Un jeu de stratégie"],["CRE","Un jeu de dessin ou de mime"],["COM","Un jeu d'ambiance où l'on parle"],["EXP","Une course ou un défi dehors"]]],
["Vous recevez une critique sur votre travail.","Il reçoit une critique sur son travail. Que fait-il ?",[["ANA","Vérifier si elle est fondée"],["INN","Changer de méthode"],["MED","En discuter calmement"],["OBS","Y réfléchir seul un moment"]]],
["Une panne de courant interrompt votre soirée.","Une panne de courant interrompt sa soirée. Que fait-il ?",[["ORG","Sortir les lampes déjà prévues"],["COM","Raconter des histoires"],["LEA","Prendre les choses en main"],["CRE","Inventer un jeu dans le noir"]]],
["Pour un cadeau important, vous préférez :","Pour un cadeau important, il préfère :",[["CRE","Le fabriquer"],["OBS","Se rappeler un détail entendu des mois avant"],["ORG","L'acheter bien à l'avance"],["INN","Trouver un objet que personne ne connaît"]]],
["Une règle du groupe vous semble mauvaise.","Une règle du groupe lui semble mauvaise. Que fait-il ?",[["LEA","La contester ouvertement"],["INN","En proposer une nouvelle"],["STR","Attendre le bon moment"],["MED","Comprendre pourquoi elle existe"]]]];
