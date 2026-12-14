// Compte rendu — Étape 5 : les comptes (connexion par e-mail)
const L = require("./lib");
const { C, P, H1, H2, B, gap, table, code, callout, stack, cover, makeDoc, save } = L;

const out = process.argv[2] || "Etape-05_Comptes-utilisateurs.docx";

const children = [
  ...cover({
    title: "Étape 5 — La connexion par e-mail",
    subtitle: "Deux colonnes dans la table UTILISATEUR et branchement de la sécurité Symfony",
    meta: [
      ["Projet", "Bijoux Web — gestion de bijouterie (migration depuis Visual FoxPro)"],
      ["Étape", "5 — Comptes utilisateurs"],
      ["Date", "14/12/2026"],
      ["Statut", "✔ Connexion testée · ⚠ Premier compte à créer par vous"],
    ],
  }),

  H1("1. La modification de la base"),
  P("Décision : ajouter les informations web **directement dans `UTILISATEUR`**. Les deux colonnes sont facultatives et placées à la fin de la table."),
  table(["Colonne ajoutée", "Type", "Contenu"], [
    ["`EMAIL_UTILISATEUR`", "varchar(180), NULL", "Identifiant de connexion web"],
    ["`MDP_WEB_UTILISATEUR`", "varchar(255), NULL", "Mot de passe web **haché** (illisible)"],
  ], [3200, 2400, 4038]),
  gap(),
  P("`MDP_UTILISATEUR`, le mot de passe VFP, n'est ni modifié ni lu par l'application web. Le script est dans `outils/sql/01_colonnes_connexion_web.sql` ; il peut être relancé sans risque."),
  callout("À surveiller côté VFP :", "l'écran de connexion VFP nomme ses colonnes, il n'est donc pas concerné. En revanche, un écran qui ajouterait un utilisateur avec `INSERT INTO utilisateur VALUES (…)` sans liste de colonnes échouerait désormais. À vérifier sur l'écran de gestion des utilisateurs avant d'appliquer le script à la base du magasin.", C.warn),

  H1("2. Le trajet d'une connexion", true),
  stack([
    { title: "Formulaire", sub: "E-mail et mot de passe", fill: "64748B" },
    { title: "Pare-feu Symfony", sub: "Vérifie le jeton CSRF et limite à 5 essais par minute", fill: C.primary },
    { title: "Table UTILISATEUR", sub: "Recherche par EMAIL_UTILISATEUR", fill: "334E7A" },
    { title: "Comparaison du mot de passe haché", sub: "MDP_WEB_UTILISATEUR", fill: C.accent },
    { title: "Page d'accueil", sub: "« Bonjour » suivi du nom", fill: C.ok },
  ], "Figure 1 — De la saisie à la page d'accueil"),

  H1("3. Créer votre accès"),
  code([
    "cd C:\\samir\\Ali\\DEV\\Bijoux_Web",
    "php bin/console app:utilisateur:acces",
  ], "Commande à lancer"),
  gap(),
  P("La commande affiche les utilisateurs, demande le numéro, l'adresse e-mail puis deux fois le mot de passe (10 caractères au moins, saisie masquée). Relancée sur la même personne, elle change son mot de passe."),

  H1("4. Les fichiers", true),
  table(["Fichier", "Rôle"], [
    ["`src/Entity/Utilisateur.php`", "Lecture de la table `UTILISATEUR`"],
    ["`src/Repository/UtilisateurRepository.php`", "Recherche d'un utilisateur"],
    ["`src/Command/UtilisateurAccesCommand.php`", "Création d'un accès web"],
    ["`src/Controller/HomeController.php` et `templates/home/`", "Page d'accueil après connexion"],
    ["`config/packages/security.yaml`", "Fournisseur par e-mail, pages protégées, limite d'essais"],
    ["`outils/sql/01_colonnes_connexion_web.sql`", "Ajout des deux colonnes"],
    ["`outils/poste/installer-projet.ps1`", "Lance aussi ce script sur un autre PC"],
  ], [5000, 4638]),
  callout("Rappel :", "ne jamais lancer `doctrine:schema:update` ni de migration sur `BIJOUX` : l'entité ne décrit qu'une partie de la table.", C.danger),

  H1("5. Les vérifications"),
  table(["Contrôle", "Résultat"], [
    ["Page d'accueil sans être connecté", "✔ Renvoie vers `/connexion`"],
    ["Bon mot de passe", "✔ Accueil affiché"],
    ["Déconnexion", "✔ Fonctionne"],
    ["6ᵉ essai faux", "✔ « Plusieurs tentatives… réessayez dans 1 minute »"],
    ["Accès d'essai effacé après le test", "✔ 45 utilisateurs, aucun e-mail enregistré"],
    ["Saisie masquée de la commande", "⚠ Non testable automatiquement : à faire par vous"],
  ], [5000, 4638]),

  H1("6. Le mot de passe seul, comme dans VFP ?"),
  P("Ce type d'écran existe : c'est le vôtre (`mp.scx`), et les caisses utilisent souvent un code seul. Pour une application web, il est déconseillé : la personne n'est reconnue que par son secret. Dans votre table, 45 utilisateurs ont 41 mots de passe différents : certains partagent le même et peuvent être pris l'un pour l'autre."),

  H1("7. Git"),
  code(["git add .", "git commit -m \"Étapes 4 et 5 : écran de connexion et comptes par e-mail\"", "git push"]),
];

save(makeDoc({ title: "Étape 5 — La connexion par e-mail", footer: "Bijoux Web — Étape 5", children }), out).catch((e) => { console.error(e); process.exit(1); });
