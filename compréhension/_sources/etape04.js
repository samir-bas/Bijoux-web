// Compte rendu — Étape 4 : Tailwind CSS v4, UX Toolkit et écran de connexion
const fs = require("fs");
const path = require("path");
const { Paragraph, ImageRun, AlignmentType } = require("docx");
const L = require("./lib");
const { C, P, H1, H2, B, gap, table, code, callout, stack, figure, cover, makeDoc, save } = L;

const out = process.argv[2] || "Etape-04_Tailwind-Toolkit-Ecran-connexion.docx";

const image = (fichier, largeur, hauteur, legende) =>
  figure([new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(__dirname, "images", fichier)), transformation: { width: largeur, height: hauteur } })],
  })], legende);

const children = [
  ...cover({
    title: "Étape 4 — L'écran de connexion",
    subtitle: "Tailwind CSS v4, Symfony UX Toolkit et analyse de l'écran VFP « Mot de passe »",
    meta: [
      ["Projet", "Bijoux Web — gestion de bijouterie (migration depuis Visual FoxPro)"],
      ["Étape", "4 — Interface et écran de connexion"],
      ["Date", "14/12/2026"],
      ["Statut", "✔ Écran terminé et testé · ⚠ Aucun compte utilisateur n'existe encore"],
    ],
  }),

  H1("1. Le résultat"),
  image("connexion-ordinateur.png", 620, 388, "Figure 1 — La page /connexion sur grand écran (la barre noire en bas est l'outil de débogage, absent en production)"),
  gap(),
  table(["Élément", "Détail"], [
    ["Deux colonnes", "Le formulaire à gauche, un panneau de marque à droite, disposition courante des applications professionnelles. Sur petit écran, seul le formulaire reste."],
    ["E-mail et mot de passe", "Champs avec icône, saisie assistée par le navigateur."],
    ["Afficher / masquer", "Bouton en forme d'œil sur le mot de passe."],
    ["Rester connecté", "Pendant 7 jours, case décochée par défaut."],
    ["Messages", "Erreur affichée en français : « Identifiants invalides »."],
    ["Mot de passe oublié", "Renvoie vers l'administrateur : aucun envoi d'e-mail n'est configuré."],
  ], [2600, 7038]),

  H1("2. L'écran VFP d'origine", true),
  P("Analyse des fichiers `mp.scx` (écran « Mot de passe ») et `bijoux.scx` (écran principal)."),
  stack([
    { title: "Saisie du mot de passe seul", sub: "5 caractères au plus, convertis en majuscules (InputMask !!!!!)", fill: "64748B" },
    { title: "Recherche dans UTILISATEUR", sub: "where mdp_utilisateur = la saisie ; 3 essais au maximum", fill: C.primary },
    { title: "Mémorisation", sub: "Nom du vendeur et niveau (SEQ_NIVEAU)", fill: "334E7A" },
    { title: "Menu principal", sub: "Les entrées absentes de DROIT pour ce niveau sont désactivées (programme BIJOUX)", fill: C.accent },
  ], "Figure 2 — Le fonctionnement actuel dans VFP"),
  gap(),
  table(["Sujet", "VFP", "Application web"], [
    ["Identification", "Mot de passe seul", "E-mail + mot de passe"],
    ["Mot de passe", "5 caractères, lisible dans la base", "Long, enregistré haché (illisible)"],
    ["Doublons", "45 utilisateurs pour 41 mots de passe différents : le premier trouvé l'emporte", "Chaque e-mail désigne une seule personne"],
    ["Droits", "NIVEAU, DROIT, MENU", "Les mêmes tables, à reprendre"],
    ["Connexion à la base", "Serveur local, base bijoux, sans identifiant", "Identique (compte Windows)"],
  ], [2300, 3600, 3738]),
  gap(),
  callout("⚠ Sécurité — à traiter :", "le code VFP contient, en commentaire, l'adresse d'un serveur distant et le mot de passe de son compte `sa`. Même en commentaire, ils sont lisibles dans les fichiers. Changez ce mot de passe s'il est encore valide, puis retirez ces lignes. Ils ne sont volontairement pas recopiés ici.", C.danger),

  H1("3. Ce qui a été installé", true),
  P("Le détail des commandes est dans le Guide 00, section 16."),
  table(["Composant", "Version", "Rôle"], [
    ["Tailwind CSS (bundle Symfonycasts)", "4.3.5 (bundle 1.0.0)", "Produit la feuille de style, sans Node.js"],
    ["UX Toolkit (kit shadcn)", "3.9.0", "Composants Button, Input, Field, Checkbox, Label, Alert"],
    ["UX Twig Component", "3.9.0", "Permet d'écrire `<twig:Button>` dans les gabarits"],
    ["UX Icons", "3.9.0", "Icônes Lucide, copiées dans `assets/icons/`"],
  ], [3600, 2300, 3738]),

  H1("4. Les fichiers créés ou modifiés"),
  table(["Fichier", "Rôle"], [
    ["`src/Controller/SecurityController.php`", "Routes `/connexion`, `/deconnexion` et redirection de `/`"],
    ["`templates/security/login.html.twig`", "La page de connexion"],
    ["`templates/base.html.twig`", "Langue française et adaptation aux petits écrans"],
    ["`templates/components/`", "Composants du Toolkit, modifiables librement"],
    ["`assets/styles/app.css`", "Thème, couleurs « or » et « nuit » de la marque"],
    ["`assets/controllers/password_visibility_controller.js`", "Afficher / masquer le mot de passe"],
    ["`config/packages/security.yaml`", "Formulaire de connexion, déconnexion, « rester connecté »"],
    ["`config/packages/translation.yaml`", "Langue par défaut : français"],
    ["`outils/poste/installer-projet.ps1`", "Compile désormais la feuille de style"],
  ], [4700, 4938]),

  H1("5. Les vérifications", true),
  table(["Contrôle", "Résultat"], [
    ["Syntaxe des 21 gabarits Twig", "✔ Valide"],
    ["Page `/connexion`", "✔ Réponse 200"],
    ["Adresse `/`", "✔ Redirige vers `/connexion`"],
    ["Feuilles de style et scripts", "✔ Chargés"],
    ["Tentative de connexion d'essai", "✔ Refusée avec « Identifiants invalides »"],
    ["`symfony serve`", "✔ Fonctionne"],
    ["`installer-projet.ps1`", "✔ « Projet prêt »"],
    ["Bouton œil et clic réel dans un navigateur", "⚠ À essayer par vous"],
    ["Protection contre les essais répétés", "⚠ Pas encore en place, prévue avec les comptes"],
  ], [6000, 3638]),
  H2("5.1 Voir la page"),
  code(["cd C:\\samir\\Ali\\DEV\\Bijoux_Web", "symfony serve", "# puis ouvrir http://127.0.0.1:8000 (ou l'adresse affichée)"]),

  H1("6. Prochaine étape : les comptes"),
  P("La table `UTILISATEUR` n'avait **pas de colonne e-mail** et son mot de passe est limité à 5 caractères. Décision retenue : ajouter deux colonnes **directement dans `UTILISATEUR`** (voir le compte rendu de l'étape 5)."),
  B("Créer le premier compte administrateur."),
  B("Limiter les essais répétés."),
  B("Créer la première page après connexion, avec les droits de `DROIT`."),
];

save(makeDoc({ title: "Étape 4 — L'écran de connexion", footer: "Bijoux Web — Étape 4", children }), out).catch((e) => { console.error(e); process.exit(1); });
