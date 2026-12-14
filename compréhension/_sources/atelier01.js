// Atelier 01 — Concevoir soi-même l'écran de connexion, pas à pas.
// Le code affiché est LU dans les fichiers (projet et dossier atelier/) : il n'est pas recopié à la main.
const fs = require("fs");
const path = require("path");
const { Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, ImageRun, AlignmentType } = require("docx");
const L = require("./lib");
const { C, W, P, H1, H2, H3, B, gap, table, code, callout, stack, figure, cover, makeDoc, save } = L;

const out = process.argv[2] || "Atelier-01_Concevoir-l-ecran-de-connexion.docx";
const racine = path.resolve(__dirname, "..", "..");
const lire = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n").replace(/\n+$/, "");
const projet = (f) => lire(racine, f);
const atelier = (f) => lire(__dirname, "atelier", f);

// Bloc de code qui peut s'étaler sur plusieurs pages (celui de lib.js reste d'un seul tenant)
function fichier(titre, texte) {
  const bord = { style: BorderStyle.SINGLE, size: 4, color: C.line };
  const lignes = [new Paragraph({ keepNext: true, spacing: { after: 80 }, children: [new TextRun({ text: titre, font: "Calibri", size: 18, bold: true, color: "FBBF24" })] })];
  for (const l of texte.split("\n")) {
    const t = l.trim();
    const commentaire = t.startsWith("{#") || t.startsWith("//") || t.startsWith("/*") || t.startsWith("*") || t.startsWith("--") || t.startsWith("#");
    lignes.push(new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: l || " ", font: "Consolas", size: 16, color: commentaire ? "94A3B8" : "E2E8F0" })] }));
  }
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: [W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: W, type: WidthType.DXA },
      borders: { top: bord, bottom: bord, right: bord, left: { style: BorderStyle.SINGLE, size: 28, color: C.accent } },
      shading: { type: ShadingType.CLEAR, fill: "1E293B", color: "auto" },
      margins: { top: 100, bottom: 100, left: 160, right: 120 },
      children: lignes,
    })] })],
  });
}

const image = (nom, legende, largeur = 620, hauteur = 388) => figure([new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(__dirname, "images", nom)), transformation: { width: largeur, height: hauteur } })],
})], legende);

// Découpe le gabarit final selon les repères {# [A] ... #}
const gabarit = atelier("login.html.twig");
function bloc(lettre) {
  const lignes = gabarit.split("\n");
  const debut = lignes.findIndex((l) => l.includes(`{# [${lettre}]`));
  if (debut < 0) throw new Error("Repère absent : " + lettre);
  let fin = lignes.findIndex((l, i) => i > debut && /\{# \[[A-M]\]/.test(l));
  if (fin < 0) fin = lignes.length;
  return lignes.slice(debut, fin).join("\n").replace(/\n+$/, "");
}
const etapeBloc = (lettre, titre, points) => [H3(`Bloc [${lettre}] — ${titre}`), fichier(`login.html.twig — bloc [${lettre}]`, bloc(lettre)), gap(80), ...points.map(B)];

const css = projet("assets/styles/app.css");
const marque = css.slice(css.indexOf("/* Couleurs de la marque Bijoux */"));

const k = [];

k.push(...cover({
  kicker: "PROJET BIJOUX WEB — ATELIER PRATIQUE",
  title: "Atelier 01 — Concevoir l'écran de connexion",
  subtitle: "Écran D « Joaillier », de la maquette au code : vous l'écrivez bloc par bloc, et chaque fichier est expliqué",
  meta: [
    ["Pour qui", "Vous : vous écrivez, je relis et je corrige"],
    ["Date", "14/12/2026"],
    ["Prérequis", "Étapes 1 à 5 terminées (Symfony, base BIJOUX, Tailwind, UX Toolkit)"],
    ["Code", "✔ Testé dans une copie du projet : page, erreur, œil, Verr. Maj, bouton, largeur téléphone"],
  ],
}));

// ───────── 1
k.push(
  H1("1. Ce que vous allez construire"),
  image("atelier-resultat.png", "Figure 1 — L'écran à obtenir, sur ordinateur"),
  gap(),
  image("atelier-erreur.png", "Figure 2 — Après une erreur : message, e-mail conservé, curseur sur le mot de passe"),
  gap(),
  image("atelier-mobile.png", "Figure 3 — Sur téléphone : le panneau sombre laisse place à un petit diamant", 180, 390),
  gap(),
  H2("1.1 Avant de commencer : un point de retour"),
  P("Le projet contient déjà une version simple de cet écran. Vous allez la **remplacer par la vôtre**. Enregistrez d'abord l'état actuel : vous pourrez toujours y revenir."),
  code(["cd C:\\samir\\Ali\\DEV\\Bijoux_Web", "git add .", "git commit -m \"Avant l'atelier : écran de connexion de départ\""]),
  gap(),
  P("Pour annuler vos modifications d'un fichier et retrouver la version enregistrée :"),
  code(["git restore templates/security/login.html.twig"]),
  H2("1.2 Votre poste de travail : deux terminaux"),
  code(["# Terminal 1 : le serveur web", "symfony serve", "", "# Terminal 2 : recompile le style à chaque enregistrement", "php bin/console tailwind:build --watch"]),
  gap(),
  P("Ouvrez `http://127.0.0.1:8000/connexion` (ou l'adresse affichée par le terminal 1). Après chaque modification : enregistrez, puis rechargez la page avec **F5**. Si vous êtes déjà connecté, la page vous renvoie à l'accueil : déconnectez-vous d'abord."),
);

// ───────── 2
k.push(
  H1("2. Concevoir avant de coder", true),
  H2("2.1 Les règles d'un écran professionnel"),
  table(["Règle", "Pourquoi", "Dans notre écran"], [
    ["**Une seule action principale**", "L'œil sait immédiatement quoi faire", "Un seul gros bouton foncé, « Se connecter »"],
    ["**Étiquette au-dessus du champ**", "Elle reste visible pendant la saisie, contrairement à un texte grisé", "« Adresse e-mail », « Mot de passe »"],
    ["**Cibles confortables**", "Saisie facile à la souris et au doigt", "Champs de 48 px (`h-12`), bouton de 52 px (`h-13`)"],
    ["**Aider la saisie**", "Moins d'erreurs", "Œil, alerte Verr. Maj, remplissage automatique"],
    ["**Montrer l'état**", "L'utilisateur sait que son clic est pris en compte", "« Connexion… » et roue qui tourne"],
    ["**Erreur sans indice**", "Ne pas révéler si l'e-mail existe", "« Identifiants invalides »"],
    ["**Accessibilité**", "Utilisable au clavier et par un lecteur d'écran", "`label`, `aria-label`, trait doré épaissi au focus"],
    ["**Adapté aux petits écrans**", "Le même écran sur tablette et téléphone", "Le panneau sombre disparaît"],
    ["**Décor au service du contenu**", "Le formulaire reste le centre", "Le diamant d'un côté, la saisie de l'autre"],
  ], [2700, 3600, 3338]),
  H2("2.2 Ce qu'on retient des applications de référence"),
  P("Pages de connexion observées le 14/12/2026 : Stripe, Linear, Vercel, Shopify, Square, Lightspeed, GitHub, Notion, Clerk et Slack."),
  table(["Constat", "Dans notre écran"], [
    ["Une colonne de saisie étroite", "`max-w-sm` (384 px)"],
    ["Des étiquettes visibles au-dessus des champs (Stripe, GitHub, Shopify)", "Deux étiquettes, toujours affichées"],
    ["Mot de passe et e-mail sur le même écran (Stripe, GitHub)", "Un seul envoi"],
    ["Un grand visuel à côté du formulaire pour un logiciel de commerce (Lightspeed)", "Le panneau du diamant"],
    ["Connexion par clé d'accès, souvent proposée", "Étape ultérieure : pas de bouton tant que ce n'est pas construit"],
    ["« Mot de passe oublié » en lien (Stripe, GitHub)", "Une consigne : la réinitialisation par e-mail n'existe pas encore"],
  ], [5600, 4038]),
  H2("2.3 La maquette"),
  P("On dessine d'abord des rectangles, sans couleur :", { keepNext: true }),
  code([
    "┌──────────────────────────────┬──────────────────────────────┐",
    "│                              │                              │",
    "│                              │  BIJOUX                      │",
    "│          [diamant]           │  Identifiez-vous             │",
    "│                              │  sous-titre                  │",
    "│                              │  (message d'erreur)          │",
    "│                              │  Adresse e-mail              │",
    "│     L'éclat du détail        │  [@] ____________________    │",
    "│   MAISON DE JOAILLERIE       │  Mot de passe                │",
    "│                              │  [#] ______________ (oeil)   │",
    "│                              │  [ ] Rester connecté         │",
    "│                              │  [    SE CONNECTER ->    ]   │",
    "│                              │  Mot de passe oublié ?       │",
    "└──────────────────────────────┴──────────────────────────────┘",
  ]),
  H2("2.4 La charte"),
  table(["Élément", "Choix"], [
    ["Brun nuit `#14100c`", "Panneau de gauche et bouton"],
    ["Ivoire `#faf6ee`", "Fond du formulaire, plus chaleureux que le blanc"],
    ["Champagne `#f6e7bd`", "Textes posés sur le brun"],
    ["Or", "Halo, diamant, trait du champ actif. Pour le petit texte, un or plus foncé (`#7f6328`), lisible sur l'ivoire"],
    ["Titres de marque", "Police à empattements (Georgia), qui évoque la joaillerie"],
    ["Formes", "Angles droits et champs soulignés d'un trait : un style de maison de luxe"],
    ["Espacement", "Multiples de 4 px : c'est l'échelle de Tailwind (`p-6` = 24 px)"],
  ], [2700, 6938]),
  P("Les textes « L'éclat du détail » et « Maison de joaillerie » sont des exemples : remplacez-les par les vôtres."),
);

// ───────── 3
k.push(
  H1("3. Les fichiers et leur utilité", true),
  stack([
    { title: "Navigateur → /connexion", sub: "Demande la page", fill: "64748B" },
    { title: "SecurityController.php", sub: "Choisit le gabarit et lui donne l'erreur et le dernier e-mail", fill: C.primary },
    { title: "login.html.twig + base.html.twig", sub: "Produisent le HTML, avec les composants de templates/components/", fill: "334E7A" },
    { title: "app.css (Tailwind) + contrôleurs Stimulus", sub: "Apparence et comportements dans le navigateur", fill: C.accent },
    { title: "Envoi du formulaire → security.yaml", sub: "Le pare-feu vérifie avec l'entité Utilisateur", fill: C.ok },
  ], "Figure 4 — Qui fait quoi"),
  gap(),
  table(["Fichier", "Utilité", "Dans l'atelier"], [
    ["`templates/security/login.html.twig`", "La page : structure, champs, décor", "⚠ Vous l'écrivez"],
    ["`templates/security/_diamant.html.twig`", "Le dessin du diamant, réutilisé deux fois", "⚠ Vous le créez"],
    ["`assets/controllers/password_visibility_controller.js`", "Afficher ou masquer le mot de passe", "⚠ Vous le réécrivez"],
    ["`assets/controllers/caps_lock_controller.js`", "Alerte Verr. Maj", "⚠ Vous le créez"],
    ["`assets/controllers/submit_state_controller.js`", "État d'envoi du bouton", "⚠ Vous le créez"],
    ["`templates/base.html.twig`", "Squelette commun à toutes les pages", "Déjà en place"],
    ["`assets/styles/app.css`", "Thème Tailwind et couleurs de la marque", "Déjà en place"],
    ["`templates/components/`", "Button, Input, Field, Checkbox, Label, Alert", "Déjà en place"],
    ["`src/Controller/SecurityController.php`", "Routes de connexion et de déconnexion", "Déjà en place"],
    ["`config/packages/security.yaml`", "Règles de sécurité", "Déjà en place"],
    ["`src/Entity/Utilisateur.php`", "Représente une ligne de la table `UTILISATEUR`", "Déjà en place"],
    ["`src/Repository/UtilisateurRepository.php`", "Recherche des utilisateurs", "Déjà en place"],
    ["`src/Command/UtilisateurAccesCommand.php`", "Crée un accès web", "Déjà en place"],
  ], [4600, 3200, 1838]),
);

// ───────── 4
k.push(
  H1("4. Étape 1 — Le squelette HTML", true),
  P("On commence **sans aucun style**. Un formulaire qui fonctionne vaut mieux qu'un formulaire joli qui n'envoie rien. Remplacez tout le contenu de `templates/security/login.html.twig` par ceci, **en le tapant** :"),
  fichier("templates/security/login.html.twig — version 1 (squelette)", atelier("squelette.html.twig")),
  gap(),
  table(["Élément", "Rôle"], [
    ["`{% extends 'base.html.twig' %}`", "La page reprend le squelette commun et ne remplit que ses blocs."],
    ["`{% block body %}`", "Tout ce qui sera affiché dans `<body>`."],
    ["`method=\"post\"`", "Les données partent dans le corps de la requête, pas dans l'adresse."],
    ["`action=\"{{ path('app_login') }}\"`", "Envoi vers la route `app_login`. `path()` calcule l'adresse."],
    ["`name=\"_username\"` / `name=\"_password\"`", "**Noms imposés** par le pare-feu de Symfony. Une faute ici et la connexion échoue."],
    ["`for` et `id` identiques", "Un clic sur l'étiquette place le curseur dans le champ ; lu par les lecteurs d'écran."],
    ["`type=\"email\"`", "Le navigateur contrôle le format et affiche le bon clavier sur mobile."],
    ["`autocomplete`", "Permet au gestionnaire de mots de passe de remplir les champs."],
    ["`required`, `autofocus`", "Champ obligatoire ; curseur placé dès l'ouverture."],
    ["`value=\"{{ last_username }}\"`", "Après une erreur, l'e-mail n'est pas à retaper."],
    ["`_remember_me`", "Nom imposé pour « rester connecté »."],
    ["`_csrf_token`", "Jeton qui prouve que l'envoi vient bien de notre page, et pas d'un site piégé."],
    ["`data-controller=\"csrf-protection\"`", "Active le script Symfony qui sécurise ce jeton."],
  ], [3900, 5738]),
  H2("Testez avant d'aller plus loin"),
  image("atelier-squelette.png", "Figure 5 — Le squelette : brut, mais il fonctionne"),
  gap(),
  callout("Critère de réussite :", "saisissez un e-mail et un mot de passe au hasard : « Identifiants invalides » doit s'afficher. Puis avec votre accès (`php bin/console app:utilisateur:acces`) : vous devez arriver sur « Bonjour ».", C.ok),
);

// ───────── 5
k.push(
  H1("5. Étape 2 — La route et le contrôleur", true),
  P("Ce fichier existe déjà. Lisez-le : c'est lui qui fournit les variables `error` et `last_username` du gabarit."),
  fichier("src/Controller/SecurityController.php", projet("src/Controller/SecurityController.php")),
  gap(),
  table(["Ligne", "Explication"], [
    ["`#[Route('/connexion', name: 'app_login', …)]`", "Associe l'adresse à la méthode. Le nom sert à `path('app_login')`."],
    ["`methods: ['GET', 'POST']`", "GET affiche la page, POST reçoit le formulaire."],
    ["`if (null !== $this->getUser())`", "Déjà connecté : inutile de revoir le formulaire."],
    ["`AuthenticationUtils`", "Service qui donne la dernière erreur et le dernier identifiant saisi."],
    ["`render(…, [...])`", "Affiche le gabarit en lui passant des variables."],
    ["`logout()`", "La méthode ne s'exécute jamais : le pare-feu intercepte l'adresse avant."],
  ], [3900, 5738]),
);

// ───────── 6, 7
k.push(
  H1("6. Étape 3 — Le gabarit commun", true),
  fichier("templates/base.html.twig", projet("templates/base.html.twig")),
  gap(),
  B("`lang=\"fr\"` indique la langue de la page."),
  B("La balise `viewport` adapte la page à la largeur du téléphone. Sans elle, l'écran serait affiché en miniature."),
  B("`importmap('app')` charge `assets/app.js`, qui importe le CSS et démarre Stimulus."),
  B("`antialiased` lisse le texte ; `min-h-screen` occupe toute la hauteur."),
  H1("7. Étape 4 — Le thème et Tailwind", true),
  P("La fin de `assets/styles/app.css` déclare les couleurs de la marque. Une couleur `--color-gold` crée automatiquement les classes `text-gold`, `bg-gold`, `border-gold`…"),
  fichier("assets/styles/app.css (extrait)", marque),
  H2("7.1 Lire les classes Tailwind"),
  table(["Classe", "Effet"], [
    ["`flex`, `grid`, `items-center`, `justify-center`, `gap-3`", "Disposer et aligner les éléments"],
    ["`p-6`, `mt-8`, `space-y-3`", "Marges : 1 unité = 4 px"],
    ["`size-5`, `h-12`, `w-full`, `max-w-sm`", "Dimensions"],
    ["`text-3xl`, `font-semibold`, `tracking-tight`", "Taille, graisse et espacement du texte"],
    ["`bg-gold/15`, `opacity-60`", "Couleurs ; `/15` = 15 % d'opacité"],
    ["`bg-[#14100c]`, `tracking-[0.4em]`", "Valeur libre entre crochets, quand l'échelle ne suffit pas"],
    ["`rounded-none`, `shadow-lg`, `border-b`", "Angles droits, ombre, bordure du bas seulement"],
    ["`hover:`, `focus-visible:`, `disabled:`", "La classe ne s'applique que dans cet état"],
    ["`md:`, `lg:`, `xl:`", "À partir d'une largeur d'écran (768, 1024, 1280 px)"],
    ["`group` et `group-focus-within:`", "Un enfant réagit à l'état de son parent"],
    ["`absolute`, `relative`, `inset-0`", "Superposer : icône dans un champ, décor"],
    ["`animate-in fade-in slide-in-from-bottom-4`", "Apparition en douceur au chargement"],
  ], [4600, 5038]),
);

// ───────── 8
k.push(
  H1("8. Étape 5 — Les composants et les icônes", true),
  P("Une balise `<twig:Input>` n'est pas du HTML : Symfony la remplace par le contenu de `templates/components/Input.html.twig`, déjà installé par le Toolkit. Les attributs que vous écrivez (`name`, `class`…) sont ajoutés au résultat. Ouvrez ces fichiers : vous pouvez les modifier."),
  table(["Vous écrivez", "Fichier utilisé", "Produit"], [
    ["`<twig:Input …/>`", "`Input.html.twig`", "Un `<input>` stylé"],
    ["`<twig:Button>`", "`Button.html.twig`", "Un `<button>` (ou un lien avec `as=\"a\"`)"],
    ["`<twig:Checkbox />`", "`Checkbox.html.twig`", "Une case à cocher avec sa coche"],
    ["`<twig:Field:Group>`, `<twig:Field>`", "`Field/Group.html.twig`, `Field.html.twig`", "Espacement et alignement des champs"],
    ["`<twig:Field:Label>`", "`Field/Label.html.twig`", "Un `<label>`"],
    ["`<twig:Alert variant=\"destructive\">`", "`Alert.html.twig`", "Un encadré d'erreur"],
    ["`<twig:ux:icon name=\"lucide:gem\" />`", "`assets/icons/lucide/gem.svg`", "Une icône vectorielle"],
  ], [3900, 3200, 2538]),
  gap(),
  P("Le nouvel écran utilise trois icônes de plus. Téléchargez-les une fois (elles seront dans Git) :"),
  code(["php bin/console ux:icons:import lucide:arrow-right lucide:loader-circle lucide:triangle-alert"]),
);

// ───────── 9
k.push(
  H1("9. Étape 6 — Les trois comportements (Stimulus)", true),
  P("Stimulus relie un fichier JavaScript au HTML par des attributs. Le nom du fichier donne le nom du contrôleur : `caps_lock_controller.js` devient `caps-lock`. Aucun enregistrement à faire : il suffit de créer le fichier."),
  table(["Attribut HTML", "Signification"], [
    ["`data-controller=\"caps-lock\"`", "Ce bloc est géré par ce contrôleur"],
    ["`data-caps-lock-target=\"warning\"`", "Élément accessible dans le code par `this.warningTarget`"],
    ["`data-action=\"keyup->caps-lock#check\"`", "À l'événement `keyup`, appeler la méthode `check`"],
  ], [4600, 5038]),
  H2("9.1 Afficher ou masquer le mot de passe"),
  fichier("assets/controllers/password_visibility_controller.js", projet("assets/controllers/password_visibility_controller.js")),
  gap(),
  P("On change le `type` du champ entre `password` et `text`, on échange les deux icônes et on met à jour les attributs `aria-` pour les lecteurs d'écran."),
  H2("9.2 Alerte Verr. Maj"),
  fichier("assets/controllers/caps_lock_controller.js — à créer", atelier("caps_lock_controller.js")),
  gap(),
  P("Le navigateur indique l'état de la touche à chaque frappe avec `getModifierState('CapsLock')`. L'alerte disparaît aussi quand on quitte le champ."),
  H2("9.3 État d'envoi du bouton"),
  fichier("assets/controllers/submit_state_controller.js — à créer", atelier("submit_state_controller.js")),
  gap(),
  P("Si un champ obligatoire est vide, le navigateur bloque l'envoi et `start` n'est pas appelé : le bouton reste actif."),
);

// ───────── 10
k.push(
  H1("10. Étape 7 — Dessiner le diamant", true),
  P("Le diamant n'est pas une image téléchargée : c'est un dessin **SVG**, du texte que le navigateur trace. Il reste net à toutes les tailles. Créez le fichier `templates/security/_diamant.html.twig` (le `_` signale un morceau de page, pas une page entière) :"),
  fichier("templates/security/_diamant.html.twig — à créer", atelier("_diamant.html.twig")),
  gap(),
  table(["Élément", "Rôle"], [
    ["`viewBox=\"0 0 400 340\"`", "La feuille de dessin : 400 de large, 340 de haut. La taille à l'écran est donnée par les classes."],
    ["`<polygon points=\"x,y x,y x,y\">`", "Une facette : trois sommets, en partant du coin en haut à gauche de la feuille"],
    ["`fill`", "La couleur de la facette ; les écarts de teinte créent le relief"],
    ["`<g stroke=…>`", "Le même filet clair appliqué à toutes les facettes"],
    ["`class=\"{{ classe }}\"`", "La page choisit la taille au moment d'inclure le fichier"],
    ["`aria-hidden=\"true\"`", "Décor : les lecteurs d'écran l'ignorent"],
  ], [3900, 5738]),
);

// ───────── 11
k.push(
  H1("11. Étape 8 — Habiller l'écran, bloc par bloc", true),
  P("Vous transformez maintenant le squelette. Construisez dans l'ordre des lettres et **rechargez la page après chaque bloc**. Les repères `{# [A] #}` sont des commentaires Twig : ils n'apparaissent pas dans la page. Chaque balise ouverte doit être refermée : la section 12 donne le fichier complet pour comparer."),
  P("Avant le bloc [A], une variable évite de répéter les classes des deux champs :"),
  fichier("login.html.twig — début du bloc body", gabarit.split("\n").find((l) => l.startsWith("{% set champ"))),
  gap(80),
  ...etapeBloc("A", "La page en deux colonnes", [
    "`min-h-screen` : toute la hauteur. `bg-[#faf6ee]` : le fond ivoire.",
    "`lg:grid-cols-[1.15fr_1fr]` : sur petit écran une colonne ; à partir de 1024 px deux, la gauche un peu plus large.",
  ]),
  ...etapeBloc("B", "Le panneau sombre", ["`hidden lg:flex` : invisible sur petit écran.", "`flex-col items-center justify-center` : tout est empilé et centré.", "`overflow-hidden` empêche le halo de déborder."]),
  ...etapeBloc("C", "Le halo", ["Un grand rond doré très flou (`blur-3xl`) : c'est lui qui donne l'impression de lumière."]),
  ...etapeBloc("D", "Le diamant", ["`include` insère le fichier de l'étape 7 et lui transmet la variable `classe`.", "`drop-shadow-[…]` : une lueur dorée qui suit la forme du diamant."]),
  ...etapeBloc("E", "La signature", ["`italic` et `font-display` pour le slogan ; `tracking-[0.4em] uppercase` pour la mention espacée.", "`</aside>` referme le panneau."]),
  ...etapeBloc("F", "L'en-tête du formulaire", [
    "`max-w-sm` limite la largeur à 384 px.",
    "Le second `include` affiche un petit diamant **seulement** sur petit écran (`lg:hidden`).",
    "`animate-in fade-in slide-in-from-bottom-4` : apparition en douceur.",
  ]),
  ...etapeBloc("G", "Le message d'erreur", ["Affiché seulement si `error` existe.", "`trans(…, 'security')` traduit le message de Symfony en français.", "`border-l-2` : un simple filet rouge à gauche, dans le style de l'écran."]),
  ...etapeBloc("H", "La balise form", ["`data-controller=\"submit-state\"` surveille l'envoi.", "`<twig:Field:Group>` espace régulièrement les champs."]),
  ...etapeBloc("I", "Le champ e-mail", [
    "L'icône est `absolute` dans un parent `relative` ; le `pl-11` de la variable `champ` réserve sa place.",
    "`group-focus-within:` : l'icône devient dorée quand le champ est actif.",
    "`:autofocus=\"not error\"` : le `:` indique que la valeur est calculée par Twig. Le curseur est ici au premier affichage.",
  ]),
  ...etapeBloc("J", "Le champ mot de passe", [
    "Deux contrôleurs sur le même bloc : `password-visibility` et `caps-lock`.",
    "Après une erreur, c'est ce champ qui reçoit le curseur.",
    "Le bouton œil est `type=\"button\"`, sinon il enverrait le formulaire.",
  ]),
  ...etapeBloc("K", "Rester connecté", ["`orientation=\"horizontal\"` place la case et son texte côte à côte.", "La bordure de la case est foncée pour rester visible sur l'ivoire."]),
  ...etapeBloc("L", "La protection CSRF", ["Champ caché, identique à celui du squelette. Sans lui, toute connexion est refusée."]),
  ...etapeBloc("M", "Le bouton et la fin de la page", [
    "`rounded-none uppercase tracking-widest` : angles droits et capitales espacées.",
    "`group/btn` et `group-hover/btn:translate-x-1` : la flèche avance au survol.",
    "Les trois `data-submit-state-target` sont modifiés pendant l'envoi.",
    "Les dernières lignes referment le groupe, le formulaire, la colonne et la grille.",
  ]),
);

// ───────── 12
k.push(
  H1("12. Le fichier complet, pour comparer", true),
  P("À ouvrir seulement après avoir essayé. Les erreurs les plus courantes sont une balise non refermée et un attribut mal orthographié."),
  fichier("templates/security/login.html.twig — version finale", gabarit),
);

// ───────── 13
k.push(
  H1("13. Côté serveur : ce qui vérifie le mot de passe", true),
  P("Ces fichiers sont en place. Les voici en entier, pour comprendre ce qui se passe après le clic."),
  H2("13.1 La base de données"),
  fichier("outils/sql/01_colonnes_connexion_web.sql", projet("outils/sql/01_colonnes_connexion_web.sql")),
  H2("13.2 Les règles de sécurité"),
  fichier("config/packages/security.yaml", projet("config/packages/security.yaml")),
  gap(),
  table(["Réglage", "Rôle"], [
    ["`password_hashers: auto`", "Choisit l'algorithme de hachage recommandé"],
    ["`providers: utilisateurs`", "Cherche la personne par son e-mail"],
    ["`form_login`", "Traite le formulaire envoyé à `app_login`"],
    ["`login_throttling`", "Bloque après 5 essais faux pendant une minute"],
    ["`logout`, `remember_me`", "Déconnexion ; connexion conservée 7 jours"],
    ["`access_control`", "`/connexion` est publique, tout le reste exige d'être connecté"],
  ], [3300, 6338]),
  H2("13.3 L'entité : la table vue par PHP"),
  fichier("src/Entity/Utilisateur.php", projet("src/Entity/Utilisateur.php")),
  H2("13.4 Le dépôt de recherche"),
  fichier("src/Repository/UtilisateurRepository.php", projet("src/Repository/UtilisateurRepository.php")),
  H2("13.5 La commande qui crée un accès"),
  fichier("src/Command/UtilisateurAccesCommand.php", projet("src/Command/UtilisateurAccesCommand.php")),
  H2("13.6 La page d'arrivée"),
  fichier("src/Controller/HomeController.php", projet("src/Controller/HomeController.php")),
  gap(),
  fichier("templates/home/index.html.twig", projet("templates/home/index.html.twig")),
);

// ───────── 14
k.push(
  H1("14. Vérifier et dépanner", true),
  H2("14.1 Votre liste de contrôle"),
  table(["À vérifier", "Attendu"], [
    ["`php bin/console lint:twig templates`", "Aucune erreur"],
    ["Mauvais mot de passe", "« Identifiants invalides », e-mail conservé"],
    ["Bon mot de passe", "Page « Bonjour »"],
    ["Clic sur l'œil", "Le mot de passe devient lisible, puis masqué"],
    ["Verr. Maj activé dans le mot de passe", "Alerte orange"],
    ["Clic sur « Se connecter »", "« Connexion… » et bouton inactif"],
    ["Touche Tab", "Le contour passe d'un élément à l'autre, dans l'ordre"],
    ["Après une erreur", "Le curseur est sur le mot de passe"],
    ["Fenêtre étroite", "Le panneau sombre disparaît, un petit diamant apparaît"],
  ], [4800, 4838]),
  H2("14.2 Erreurs probables"),
  table(["Symptôme", "Solution"], [
    ["Les nouveaux styles n'apparaissent pas", "Vérifier que `tailwind:build --watch` tourne, puis Ctrl+F5"],
    ["Un bouton ne réagit pas", "Nom du fichier et `data-controller` : `caps_lock` dans le fichier, `caps-lock` dans le HTML ; regarder la console (F12)"],
    ["`Unknown \"…\" tag` ou `Unclosed`", "Une balise Twig n'est pas refermée : le message donne la ligne"],
    ["« Jeton CSRF invalide »", "Le champ caché `_csrf_token` a été oublié ou modifié"],
    ["Toujours « Identifiants invalides »", "Vérifier `name=\"_username\"` et `name=\"_password\"`, et que votre accès existe"],
    ["« Plusieurs tentatives… »", "Attendre une minute, ou `php bin/console cache:pool:clear cache.rate_limiter`"],
  ], [3800, 5838]),
  H2("14.3 Enregistrer votre travail"),
  code(["git add .", "git commit -m \"Écran de connexion réalisé pendant l'atelier 01\"", "git push"]),
  gap(),
  callout("Ensuite :", "envoyez-moi une capture de votre écran et votre fichier `login.html.twig`. Je les relis et je vous explique les corrections, sans réécrire à votre place.", C.info),
);

save(makeDoc({ title: "Atelier 01 — Concevoir l'écran de connexion", footer: "Bijoux Web — Atelier 01", children: k }), out).catch((e) => { console.error(e); process.exit(1); });
