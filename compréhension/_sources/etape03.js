// Compte rendu — Étape 3 : connexion à la base BIJOUX
const L = require("./lib");
const { C, P, H1, H2, B, gap, table, code, callout, stack, cover, makeDoc, save } = L;

const out = process.argv[2] || "Etape-03_Connexion-base-BIJOUX.docx";

const children = [
  ...cover({
    title: "Étape 3 — Connexion à la base BIJOUX",
    subtitle: "Symfony lit la base SQL Server existante avec le compte Windows",
    meta: [
      ["Projet", "Bijoux Web — gestion de bijouterie (migration depuis Visual FoxPro)"],
      ["Étape", "3 — Connexion à la base de données"],
      ["Date", "14/12/2026"],
      ["Base", "BIJOUX, SQL Server local (copie ; VFP reste en service sur une autre base)"],
      ["Statut", "✔ Terminé et vérifié — 209 976 articles lus"],
    ],
  }),

  H1("1. Les choix retenus"),
  table(["Question", "Choix", "Conséquence"], [
    ["Quelle base ?", "La base `BIJOUX` existante (61 tables, 37 procédures stockées)", "Aucune reprise de données à faire. Sa structure ne doit pas changer."],
    ["Quel compte ?", "Le compte **Windows** de l'utilisateur", "Aucun mot de passe à gérer ni à stocker."],
    ["Sauvegarde préalable ?", "Aucune (copie de travail)", "⚠ Une erreur d'écriture ne pourrait pas être annulée avec une sauvegarde de cette étape."],
  ], [2300, 3400, 3938]),
  gap(),
  stack([
    { title: "Application Symfony", sub: "Lancée sous votre session Windows", fill: C.primary },
    { title: "DATABASE_URL (.env.local)", sub: "Adresse de la base, sans identifiant ni mot de passe", fill: "334E7A" },
    { title: "Pilote PHP pdo_sqlsrv", sub: "Connexion locale directe, sans numéro de port", fill: C.accent },
    { title: "SQL Server — base BIJOUX", sub: "Reconnaît le compte Windows", fill: C.ok },
  ], "Figure 1 — Le chemin de la connexion"),

  H1("2. Le fichier .env.local", true),
  P("Il se trouve à la racine du projet, à côté de `.env`. Git l'ignore : il ne part jamais sur GitHub."),
  code([
    "# Acces a la base SQL Server locale avec le compte Windows (aucun mot de passe)",
    "DATABASE_URL=\"mssql://:@localhost/BIJOUX?serverVersion=17.0&driverOptions[TrustServerCertificate]=1\"",
  ], ".env.local (complet)"),
  gap(),
  table(["Partie", "Signification"], [
    ["`mssql://`", "SQL Server, via le pilote `pdo_sqlsrv`."],
    ["`:@`", "Identifiant et mot de passe **vides** : authentification Windows. À ne pas retirer, sinon Symfony tente le compte `root` et la connexion est refusée."],
    ["`localhost`", "SQL Server de ce PC, sans port (voir Guide 00)."],
    ["`BIJOUX`", "Nom de la base. SQL Server ignore ici les majuscules : `bijoux` désigne la même."],
    ["`serverVersion=17.0`", "SQL Server 2025."],
    ["`TrustServerCertificate=1`", "Accepte le certificat auto-signé du serveur local."],
  ], [2800, 6838]),
  gap(),
  P("Le fichier est écrit en UTF-8 **sans BOM**. Avec ce caractère invisible en tête, Symfony refuse le fichier : « Invalid character in variable name » (testé sur le poste)."),

  H1("3. Les vérifications", true),
  code([
    "php bin/console dbal:run-sql \"SELECT COUNT(*) AS nb_articles FROM ARTICLE\"",
  ], "Test de connexion"),
  gap(),
  table(["Contrôle", "Résultat"], [
    ["Lecture de la table ARTICLE", "✔ 209976 lignes"],
    ["Compte utilisé", "✔ Compte Windows de la session"],
    ["Droits du compte sur SQL Server", "⚠ Administrateur (sysadmin)"],
    ["`.env.local` ignoré par Git", "✔ Oui"],
    ["`installer-projet.ps1` recrée `.env.local` à l'identique", "✔ Oui, puis teste la connexion"],
  ], [5600, 4038]),
  H2("3.1 L'erreur rencontrée : « could not find driver »"),
  P("La commande de test avait été lancée avant la création de `.env.local`. Symfony utilisait alors l'adresse d'exemple de `.env`, qui désigne une base **PostgreSQL**, dont PHP n'a pas le pilote. La création de `.env.local` a supprimé l'erreur."),

  H1("4. Règle de protection de la base", true),
  callout("Important :", "avec un compte administrateur, SQL Server **autorise** l'application à modifier ou supprimer des tables. La protection repose donc sur nos habitudes.", C.danger),
  gap(),
  B("Ne jamais lancer `doctrine:schema:update`, `doctrine:schema:drop` ni `doctrine:migrations:migrate` sur `BIJOUX`."),
  B("Ne pas modifier les colonnes ni les tables utilisées par l'application VFP."),
  B("Au déploiement en magasin, revoir le compte de connexion : un serveur web ne tourne pas sous votre session Windows."),

  H1("5. Deux connexions à ne pas confondre"),
  table(["", "Connexion à la base (cette étape)", "Connexion des utilisateurs (à venir)"], [
    ["**Qui**", "L'application", "Vous et les vendeurs"],
    ["**Comment**", "Compte Windows, automatique", "Formulaire : nom et mot de passe"],
    ["**Source**", "SQL Server", "Table `UTILISATEUR`"],
  ], [1900, 3869, 3869]),
  gap(),
  P("La table `UTILISATEUR` contient notamment `NOM_UTILISATEUR`, `MDP_UTILISATEUR` (5 caractères au plus), `SEQ_NIVEAU` et `COD_POINT_VENTE`. Les tables `NIVEAU`, `DROIT` et `MENU` décrivent très probablement les menus autorisés par profil ; à confirmer avec le code VFP. La limite de 5 caractères est faible et empêche d'enregistrer un mot de passe haché dans cette colonne : la solution sera décidée avec le formulaire."),

  H1("6. Git et prochaine étape"),
  code([
    "cd C:\\samir\\Ali\\DEV\\Bijoux_Web",
    "git add .",
    "git commit -m \"Étape 3 : connexion à la base BIJOUX, comptes rendus 2 et 3\"",
    "git push",
    "git status",
  ], "Commandes à exécuter"),
  gap(),
  P("`.env.local` ne sera pas envoyé. **Prochaine étape :** installer Tailwind CSS v4, puis créer l'écran de connexion à partir de la capture et du code de l'écran VFP."),
];

save(makeDoc({ title: "Étape 3 — Connexion à la base BIJOUX", footer: "Bijoux Web — Étape 3", children }), out).catch((e) => { console.error(e); process.exit(1); });
