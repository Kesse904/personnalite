// Fiches : d (description), f (forces), v (points de vigilance), com, lead, eq (équipe), c (conseils).
export const MODELES = [
{id:'types16',nom:'Les 16 types',kind:'bipolar',desc:"Quatre axes de préférence qui se combinent en 16 profils. Questionnaire original inspiré de la typologie de Jung, sans lien avec l'indicateur MBTI® officiel.",
 dims:[{id:'EI',label:'Énergie',high:'Extraversion',low:'Introversion'},{id:'SN',label:'Information',high:'Sensation',low:'Intuition'},{id:'TF',label:'Décision',high:'Pensée',low:'Sentiment'},{id:'JP',label:'Organisation',high:'Jugement',low:'Perception'}]},
{id:'temperaments',nom:'Les quatre tempéraments',kind:'dominant',desc:"Une grille héritée de l'Antiquité, simple et imagée. Elle a une valeur culturelle plus que scientifique."},
{id:'disc',nom:'Le modèle DISC',kind:'dominant',desc:"Quatre styles de comportement, souvent utilisés pour parler de communication au travail."},
{id:'bigfive',nom:'Le Big Five',kind:'dimensions',desc:"Cinq dimensions mesurées séparément. C'est le modèle le plus étudié par la recherche ; il ne range pas les personnes dans une case.",
 dims:[{id:'O',label:"Ouverture à l'expérience"},{id:'C',label:'Conscienciosité'},{id:'E',label:'Extraversion'},{id:'A',label:'Agréabilité'},{id:'S',label:'Sensibilité émotionnelle'}]},
{id:'enneagramme',nom:"L'ennéagramme",kind:'dominant',desc:"Neuf profils décrits par leurs motivations. Un support de réflexion personnelle, peu validé scientifiquement."},
{id:'styles',nom:'Les styles comportementaux',kind:'dominant',desc:"Dix manières d'agir dans un groupe, créées pour ce projet."}];

export const POLES = { // sert à composer les 16 fiches à partir des quatre préférences
E:{f:"entre facilement en contact",v:"parler avant d'avoir écouté",com:"Vous pensez à voix haute et rendez les échanges vivants.",eq:"Vous apportez de l'élan au groupe et créez des liens.",c:"Laissez trois secondes de silence avant de répondre."},
I:{f:"sait se concentrer longtemps",v:"garder ses idées pour soi",com:"Vous parlez après avoir réfléchi, avec des mots choisis.",eq:"Vous contribuez mieux en petit comité et avec du temps de préparation.",c:"Partagez une idée avant qu'elle soit parfaite."},
S:{f:"garde les pieds sur terre",v:"écarter trop vite une idée nouvelle",pen:"Vous partez des faits et de l'expérience, étape par étape.",c:"Demandez-vous une fois par semaine : et si on faisait autrement ?"},
N:{f:"relie des idées éloignées",v:"négliger les détails pratiques",pen:"Vous partez de l'ensemble et cherchez les possibilités.",c:"Transformez chaque grande idée en une première action datée."},
T:{f:"raisonne avec clarté",v:"paraître froid sans le vouloir",dec:"Vous pesez les arguments et cherchez la cohérence.",conf:"Vous abordez un désaccord par les faits et cherchez la solution.",c:"Dites ce que vous appréciez avant ce qui ne va pas."},
F:{f:"perçoit ce que vivent les autres",v:"éviter une vérité difficile",dec:"Vous décidez selon vos valeurs et l'effet sur les personnes.",conf:"Vous cherchez d'abord à préserver la relation.",c:"Exprimez un désaccord clair par semaine, avec douceur."},
J:{f:"tient ses engagements",v:"mal vivre les imprévus",lead:"Vous fixez un cap, un calendrier et vous vous y tenez.",c:"Gardez une plage libre dans votre journée."},
P:{f:"s'adapte vite",v:"repousser les décisions",lead:"Vous guidez en souplesse et ajustez en chemin.",c:"Fixez une date limite pour vos décisions en attente."}};

export const TYPES16 = {
INTJ:["L'architecte","Vous construisez des plans à long terme et cherchez à comprendre comment tout s'emboîte."],
INTP:["Le penseur","Vous aimez démonter les idées pour en saisir le principe, par pur plaisir de comprendre."],
ENTJ:["Le commandant","Vous voyez vite où aller et entraînez les autres vers un but ambitieux."],
ENTP:["Le visionnaire","Vous jouez avec les idées, débattez volontiers et ouvrez des pistes inattendues."],
INFJ:["Le conseiller","Vous percevez ce qui n'est pas dit et avancez guidé par des convictions profondes."],
INFP:["Le médiateur","Vous vivez selon vos valeurs, avec une imagination riche et beaucoup d'empathie."],
ENFJ:["Le protagoniste","Vous aidez les autres à grandir et savez rassembler autour d'une cause."],
ENFP:["L'inspirateur","Votre curiosité et votre chaleur donnent envie d'oser."],
ISTJ:["Le logisticien","Vous êtes fiable, précis et fidèle à la parole donnée."],
ISFJ:["Le protecteur","Vous veillez discrètement sur les autres et n'oubliez pas les détails qui comptent."],
ESTJ:["Le directeur","Vous organisez, tranchez et faites avancer les choses concrètement."],
ESFJ:["Le consul","Vous créez l'harmonie et prenez soin de la vie du groupe."],
ISTP:["Le virtuose","Vous comprenez les choses en les manipulant et restez calme dans l'urgence."],
ISFP:["L'aventurier","Vous suivez votre sensibilité et savourez l'instant présent."],
ESTP:["L'entrepreneur","Vous agissez vite, lisez bien les situations et aimez le terrain."],
ESFP:["L'artiste","Vous mettez de la joie autour de vous et vivez pleinement le moment."]};

const F=(d,f,v,com,lead,eq,c)=>({d,f,v,com,lead,eq,c});
export const FICHES = {
temperaments:{
SAN:['Sanguin',F("Chaleureux et spontané, vous avancez à l'enthousiasme.",["Optimisme","Contact facile","Capacité à rebondir"],["Se disperser","Promettre trop vite"],"Vivante, expressive, pleine d'anecdotes.","Vous motivez par votre énergie.","Vous détendez l'atmosphère et reliez les gens.",["Terminez une chose avant d'en lancer une autre.","Notez vos promesses."])],
COL:['Colérique',F("Énergique et décidé, vous aimez que les choses avancent.",["Détermination","Courage","Sens de l'action"],["L'impatience","Imposer son rythme"],"Directe et brève.","Vous prenez la tête et fixez des objectifs.","Vous débloquez les situations.",["Demandez un avis avant de trancher.","Remerciez avant de corriger."])],
MEL:['Mélancolique',F("Profond et exigeant, vous cherchez le sens et la qualité.",["Rigueur","Sensibilité","Fidélité"],["Ruminer","Viser la perfection"],"Réfléchie et nuancée.","Vous guidez par l'exemple et la qualité.","Vous repérez ce que les autres laissent passer.",["Fixez à l'avance ce qui est « assez bien ».","Parlez d'une inquiétude le jour même."])],
FLE:['Flegmatique',F("Calme et constant, vous apaisez ceux qui vous entourent.",["Patience","Écoute","Stabilité"],["Éviter les décisions","Taire un désaccord"],"Posée et bienveillante.","Vous dirigez avec tact et régularité.","Vous maintenez la cohésion.",["Donnez votre avis en premier une fois par réunion.","Choisissez une petite nouveauté chaque semaine."])]},
disc:{
D:['Dominant',F("Vous êtes tourné vers le résultat et les défis.",["Décision rapide","Audace","Franchise"],["Brusquer les autres","Négliger les détails"],"Allez à l'essentiel : c'est ce que vous faites et attendez.","Vous fixez des objectifs élevés.","Vous donnez l'impulsion.",["Expliquez le pourquoi de vos décisions.","Laissez une personne plus lente finir."])],
I:['Influent',F("Vous avancez par la relation et l'enthousiasme.",["Persuasion","Optimisme","Créativité sociale"],["Manquer de suivi","Trop parler"],"Chaleureuse, imagée, démonstrative.","Vous entraînez par l'envie.","Vous animez et valorisez les autres.",["Confirmez par écrit ce qui est décidé.","Posez deux questions avant de donner votre avis."])],
S:['Stable',F("Vous êtes loyal, patient et attentif à l'équilibre.",["Fiabilité","Écoute","Coopération"],["Résister au changement","Dire oui trop souvent"],"Calme et encourageante.","Vous soutenez et sécurisez.","Vous êtes le socle de l'équipe.",["Demandez du temps plutôt que de dire oui.","Annoncez vos besoins clairement."])],
C:['Consciencieux',F("Vous recherchez l'exactitude et la qualité.",["Précision","Analyse","Méthode"],["Trop vérifier","Paraître distant"],"Factuelle et structurée.","Vous fixez des standards clairs.","Vous garantissez la qualité.",["Décidez avec 80 % des informations.","Partagez aussi votre ressenti."])]},
enneagramme:{
T1:['Type 1 : le perfectionniste',F("Vous êtes guidé par le désir de bien faire et d'être juste.",["Intégrité","Sens du détail","Fiabilité"],["Se critiquer durement","Juger trop vite"],"Précise et argumentée.","Vous donnez l'exemple.","Vous élevez le niveau d'exigence.",["Relevez chaque jour une chose réussie.","Acceptez une manière différente de la vôtre."])],
T2:["Type 2 : l'altruiste",F("Vous avez besoin d'être utile et proche des autres.",["Générosité","Empathie","Chaleur"],["S'oublier","Attendre en silence de la reconnaissance"],"Affectueuse et attentive.","Vous faites grandir les personnes.","Vous veillez à ce que personne ne soit laissé de côté.",["Demandez de l'aide une fois par semaine.","Vérifiez que l'aide est souhaitée."])],
T3:['Type 3 : le battant',F("Vous aimez réussir et progresser.",["Efficacité","Adaptation","Énergie"],["Se confondre avec ses succès","Ne jamais s'arrêter"],"Positive et orientée vers le but.","Vous mobilisez autour d'objectifs clairs.","Vous donnez le rythme.",["Prévoyez un temps sans objectif.","Parlez aussi de ce qui a été difficile."])],
T4:["Type 4 : l'individualiste",F("Vous cherchez l'authenticité et l'expression de soi.",["Créativité","Profondeur","Sensibilité"],["Se comparer","Se laisser porter par l'humeur"],"Personnelle et imagée.","Vous inspirez par votre vision singulière.","Vous apportez du sens et de l'originalité.",["Agissez même sans inspiration.","Notez ce que vous avez, pas seulement ce qui manque."])],
T5:["Type 5 : l'investigateur",F("Vous voulez comprendre avant d'agir.",["Analyse","Autonomie","Recul"],["S'isoler","Accumuler sans agir"],"Sobre et documentée.","Vous guidez par l'expertise.","Vous éclairez les décisions.",["Partagez une réflexion en cours.","Passez à l'essai après trois sources."])],
T6:['Type 6 : le loyaliste',F("Vous cherchez la sécurité et la confiance.",["Loyauté","Anticipation","Sens du collectif"],["Douter de soi","Imaginer le pire"],"Prudente, avec beaucoup de questions.","Vous préparez et protégez le groupe.","Vous repérez les risques.",["Écrivez aussi le meilleur scénario.","Rappelez-vous vos décisions réussies."])],
T7:["Type 7 : l'enthousiaste",F("Vous aimez explorer et garder l'avenir ouvert.",["Optimisme","Curiosité","Rapidité d'esprit"],["Fuir l'inconfort","Trop entreprendre"],"Rapide et joyeuse.","Vous ouvrez des perspectives.","Vous relancez l'énergie.",["Finissez un projet avant le suivant.","Restez cinq minutes avec une émotion désagréable."])],
T8:['Type 8 : le protecteur',F("Vous êtes fort, direct et défendez les vôtres.",["Courage","Franchise","Décision"],["Dominer","Cacher sa vulnérabilité"],"Franche et puissante.","Vous prenez les responsabilités et protégez.","Vous affrontez ce que les autres évitent.",["Baissez le ton d'un cran.","Dites ce qui vous touche."])],
T9:['Type 9 : le pacificateur',F("Vous recherchez la paix et l'harmonie.",["Écoute","Diplomatie","Acceptation"],["S'effacer","Remettre à plus tard"],"Douce et conciliante.","Vous rassemblez les points de vue.","Vous réduisez les tensions.",["Dites votre préférence en premier.","Commencez la journée par votre priorité."])]},
styles:{
LEA:['Leader',F("Vous donnez une direction et assumez.",["Initiative","Responsabilité","Vision partagée"],["Décider seul"],"Claire et mobilisatrice.","Naturel et affirmé.","Vous fixez le cap.",["Déléguez une vraie décision ce mois-ci."])],
ANA:['Analyste',F("Vous comprenez avant de conclure.",["Logique","Précision","Esprit critique"],["Trop analyser"],"Structurée, appuyée sur des faits.","Par la compétence.","Vous vérifiez la solidité des idées.",["Fixez une limite de temps à l'analyse."])],
CRE:['Créatif',F("Vous imaginez ce qui n'existe pas encore.",["Imagination","Originalité","Sensibilité"],["Abandonner avant la fin"],"Imagée et surprenante.","Par l'inspiration.","Vous renouvelez les idées.",["Montrez un brouillon tôt."])],
COM:['Communicateur',F("Vous faites circuler les idées.",["Clarté","Aisance","Contact"],["Occuper tout l'espace"],"Vivante et accessible.","Par la parole et l'écoute.","Vous reliez les personnes.",["Reformulez ce que l'autre a dit."])],
STR:['Stratège',F("Vous pensez à plusieurs étapes.",["Anticipation","Adaptation","Recul"],["Garder son plan pour soi"],"Ciblée, au bon moment.","Par la préparation.","Vous choisissez les priorités.",["Expliquez votre plan aux autres."])],
MED:['Médiateur',F("Vous rapprochez les points de vue.",["Écoute","Équité","Patience"],["Taire sa propre opinion"],"Neutre et apaisante.","Par le consensus.","Vous désamorcez les conflits.",["Donnez aussi votre avis personnel."])],
ORG:['Organisateur',F("Vous mettez de l'ordre et de la régularité.",["Fiabilité","Planification","Suivi"],["Manquer de souplesse"],"Concrète et ordonnée.","Par la méthode.","Vous transformez les idées en tâches.",["Prévoyez une marge pour l'imprévu."])],
EXP:['Explorateur',F("Vous apprenez en allant voir.",["Curiosité","Audace","Autonomie"],["Négliger les risques"],"Enthousiaste et directe.","Par l'exemple et l'essai.","Vous ouvrez de nouvelles voies.",["Notez ce que chaque essai vous apprend."])],
INN:['Innovateur',F("Vous améliorez ce qui existe.",["Inventivité","Sens pratique","Remise en question"],["Changer pour changer"],"Tournée vers les solutions.","Par le changement.","Vous modernisez les façons de faire.",["Demandez d'abord ce qui marche déjà."])],
OBS:['Observateur',F("Vous voyez ce que les autres ne voient pas.",["Attention","Discrétion","Finesse"],["Rester en retrait"],"Rare et juste.","Discret, par la justesse.","Vous signalez les détails importants.",["Partagez une observation à chaque rencontre."])]}};
export const BIG5 = {
O:["Votre curiosité vous porte vers les idées nouvelles.","Vous appréciez aussi bien la nouveauté que les repères connus.","Vous préférez le concret et ce qui a fait ses preuves."],
C:["Vous êtes organisé et persévérant.","Vous alternez méthode et souplesse.","Vous préférez la spontanéité aux plans."],
E:["Le contact des autres vous donne de l'énergie.","Vous aimez la compagnie comme le calme.","Vous vous ressourcez dans le calme."],
A:["Vous êtes porté vers la confiance et la coopération.","Vous coopérez tout en défendant votre point de vue.","Vous êtes direct et attentif à vos intérêts."],
S:["Vous ressentez les émotions avec intensité.","Vos émotions varient selon les circonstances.","Vous gardez facilement votre calme."]};
