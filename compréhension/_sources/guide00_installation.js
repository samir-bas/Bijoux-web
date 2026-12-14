// Guide 00 — Installation de l'environnement de développement (Windows 11)
const { C, P, H1, H2, H3, B, N, gap, table, code, callout, cardGrid, cover, makeDoc, save } = require("./lib");

const out = process.argv[2] || "Guide-00_Installation-environnement.docx";
const k = [];
let inst = 1; // compteur d'instances de listes numérotées (chaque liste redémarre à 1)
const steps = (arr) => { const i = inst++; return arr.map((t) => N(t, i)); };
const poste = (lines) => callout("Sur votre poste :", lines, C.ok);
const attendu = (t) => P("**Résultat attendu :** " + t);

// ---------- Couverture ----------
k.push(...cover({
  title: "Guide 00 — Installation de l'environnement",
  subtitle: "Tous les composants nécessaires au projet, installés pas à pas sur Windows 11",
  meta: [
    ["Date", "14 décembre 2026 (mise à jour)"],
    ["Objet", "Installer de zéro tout ce qu'il faut pour développer Bijoux Web"],
    ["Système visé", "Windows 11 (64 bits)"],
    ["Durée estimée", "1 h 30 environ sur un poste neuf (dont 30 à 45 min pour SQL Server)"],
    ["Utilité", "Réinstaller un poste, équiper un collègue, ou comprendre ce qui est déjà en place"],
    ["État de votre poste", "✔ Tout est installé et fonctionnel — aucune action requise"],
  ],
}));

// ---------- 1. Introduction ----------
k.push(
  H1("1. Pourquoi ce guide"),
  P("Votre poste est déjà équipé, mais un projet professionnel doit pouvoir être **reconstruit à l'identique** : nouveau PC, panne, arrivée d'un collègue, serveur de test. Ce guide décrit chaque composant comme si l'on partait d'un Windows vierge, et précise pour chacun **ce qui est en place chez vous**, dans un encadré vert."),
  P("Chaque section suit le même plan :"),
  B("**À quoi ça sert** : le rôle du composant dans le projet ;"),
  B("**Installation** : les étapes à suivre, dans l'ordre ;"),
  B("**Vérification** : la commande qui prouve que tout fonctionne, et le résultat attendu ;"),
  B("**Sur votre poste** : la version et l'emplacement constatés le 13/12/2026."),
  gap(),
  callout("Convention :", [
    "les commandes sont à taper dans **PowerShell**. Quand une commande exige des droits administrateur, c'est indiqué : clic droit sur « Terminal » puis « Exécuter en tant qu'administrateur ».",
    "Après toute modification du **PATH** ou de `php.ini`, **fermez et rouvrez le terminal** : un terminal déjà ouvert garde l'ancienne configuration.",
  ], C.info)
);

// ---------- 2. Vue d'ensemble ----------
const PHPc = "1F3A5F", TOOL = "0F766E", DB = "B8893B";
k.push(
  H1("2. Vue d'ensemble et ordre d'installation"),
  P("Onze composants, en trois familles. L'ordre n'est pas arbitraire : certains composants **dépendent** des précédents."),
  cardGrid([
    { n: "1", title: "Visual C++ Redist.", sub: "Bibliothèques système", fill: PHPc },
    { n: "2", title: "PHP 8.5", sub: "Langage du projet", fill: PHPc },
    { n: "3", title: "Composer", sub: "Dépendances PHP", fill: PHPc },
    { n: "4", title: "Symfony CLI", sub: "Via Scoop", fill: TOOL },
    { n: "5", title: "Git", sub: "Historique du code", fill: TOOL },
    { n: "6", title: "Node.js", sub: "Optionnel", fill: TOOL },
    { n: "7", title: "SQL Server 2025", sub: "Moteur de base", fill: DB },
    { n: "8", title: "Protocoles", sub: "TCP/IP : selon besoin", fill: DB },
    { n: "9", title: "SSMS 22", sub: "Client graphique", fill: DB },
    { n: "10", title: "ODBC Driver 18", sub: "Pilote Microsoft", fill: DB },
    { n: "11", title: "Pilotes PHP sqlsrv", sub: "Pont PHP ⇄ SQL Server", fill: PHPc },
    { n: "✓", title: "Contrôle final", sub: "check:requirements", fill: "15803D" },
  ], 4, "Figure 1 — Ordre d'installation. Bleu : socle PHP · Vert : outils · Or : base de données"),
  gap(),
  H2("2.1 Les dépendances qui imposent cet ordre"),
  table(
    ["Composant", "Dépend de", "Pourquoi"],
    [
      ["PHP", "Visual C++ Redistributable", "PHP pour Windows est compilé avec Visual C++ 2022 ; sans ces bibliothèques, `php.exe` refuse de démarrer (erreur VCRUNTIME140.dll)."],
      ["Composer, Symfony CLI", "PHP", "Composer est lui-même un programme PHP ; la Symfony CLI pilote PHP."],
      ["Pilotes PHP sqlsrv", "PHP + ODBC Driver 18", "L'extension PHP s'appuie sur le pilote ODBC Microsoft pour dialoguer avec SQL Server."],
      ["Accès à la base depuis une autre machine", "TCP/IP activé", "La mémoire partagée ne fonctionne que sur le même ordinateur ; au-delà, seul le réseau (TCP/IP) le permet."],
    ],
    [2300, 2600, 4738]
  ),
  gap(),
  H2("2.2 Récapitulatif"),
  table(
    ["N°", "Composant", "Obligatoire", "Votre version"],
    [
      ["1", "Visual C++ Redistributable x64", "Oui", "14.52.37029"],
      ["2", "PHP (NTS, x64)", "Oui", "8.5.8"],
      ["3", "Composer", "Oui", "2.8.12"],
      ["4", "Symfony CLI (+ Scoop)", "Fortement conseillé", "5.15.1"],
      ["5", "Git", "Oui", "2.49.0"],
      ["6", "Node.js LTS", "Non", "24.20.0"],
      ["7", "SQL Server 2025 Developer", "Oui", "17.0.1165.4"],
      ["8", "Protocole TCP/IP de SQL Server", "Selon le besoin", "Désactivé (normal en local)"],
      ["9", "SQL Server Management Studio", "Conseillé", "22.12.1"],
      ["10", "ODBC Driver 18 for SQL Server", "Oui", "18.7.1.1"],
      ["11", "Pilotes PHP sqlsrv / pdo_sqlsrv", "Oui", "5.13.1"],
      ["12", "Tailwind CSS v4 (dans le projet)", "Oui", "4.3.5"],
      ["13", "Symfony UX Toolkit (dans le projet)", "Oui", "3.9.0"],
    ],
    [700, 4200, 2000, 2738]
  )
);

// ---------- 3. VC++ ----------
k.push(
  H1("3. Visual C++ Redistributable", true),
  H2("À quoi ça sert"),
  P("C'est un ensemble de bibliothèques système Microsoft dont ont besoin les programmes compilés avec Visual C++, ce qui est le cas de PHP pour Windows. On l'installe **en premier**."),
  H2("Installation"),
  ...steps([
    "Téléchargez la version x64 : `https://aka.ms/vs/17/release/vc_redist.x64.exe` (lien officiel Microsoft).",
    "Lancez le fichier, acceptez la licence, cliquez sur **Installer**.",
    "Redémarrez Windows si l'installateur le demande.",
  ]),
  P("Alternative en une ligne avec le gestionnaire de paquets Windows :"),
  code(["winget install --id Microsoft.VCRedist.2015+.x64 -e"]),
  H2("Vérification"),
  P("**Paramètres → Applications → Applications installées** : recherchez « Visual C++ ». Une ligne « Microsoft Visual C++ v14 Redistributable (x64) » doit apparaître."),
  poste("Visual C++ v14 Redistributable **x64 et x86**, version **14.52.37029** — ✔ conforme.")
);

// ---------- 4. PHP ----------
k.push(
  H1("4. PHP 8.5", true),
  H2("À quoi ça sert"),
  P("PHP est le langage dans lequel est écrit Symfony, donc toute notre application. Symfony 7.4 exige **PHP 8.2 au minimum** ; nous utilisons la 8.5, plus récente et plus rapide."),
  H2("Choisir le bon fichier : NTS ou TS ?"),
  P("Sur `windows.php.net`, chaque version existe en deux variantes :"),
  table(
    ["Variante", "Signification", "Pour qui"],
    [
      ["**NTS** — Non Thread Safe", "Un processus PHP traite une requête à la fois. Plus simple et plus rapide.", "**Notre cas** : ligne de commande et serveur local Symfony (mode FastCGI)."],
      ["TS — Thread Safe", "Plusieurs requêtes en parallèle dans le même processus.", "Uniquement Apache avec le module `mod_php` (ex. XAMPP)."],
    ],
    [2600, 3900, 3138]
  ),
  gap(),
  callout("Règle d'or :", "la variante (NTS/TS), l'architecture (x64) et la version (8.5) de PHP détermineront plus tard **le nom exact des pilotes SQL Server** à installer (section 13). Notez-les.", C.warn),
  H2("Installation"),
  ...steps([
    "Ouvrez `https://windows.php.net/download/`, section **PHP 8.5**, bloc **VS17 x64 Non Thread Safe**, puis cliquez sur **Zip**.",
    "Créez le dossier `C:\\php` (chez vous : `C:\\Php84`, voir l'encadré) et décompressez-y le contenu du zip : `php.exe` doit se trouver directement dans ce dossier.",
    "Dans ce dossier, **copiez** `php.ini-development` et renommez la copie en `php.ini`. La version « development » affiche les erreurs, ce qui est indispensable pour développer ; la version « production » les masque.",
    "Ajoutez le dossier au **PATH** : touche Windows, tapez « variables d'environnement », ouvrez **Modifier les variables d'environnement système**, puis **Variables d'environnement…**. Sélectionnez `Path`, cliquez sur **Modifier → Nouveau**, saisissez `C:\\php` et **montez-le tout en haut**.",
    "Ouvrez `php.ini` avec votre éditeur et réglez les lignes listées en section 14 (extensions et paramètres).",
    "Fermez et rouvrez le terminal.",
  ]),
  H2("Vérification"),
  code([
    "php -v                 # version, et mention NTS",
    "php --ini              # quel php.ini est réellement chargé",
    "where.exe php          # quel php.exe est trouvé en premier",
  ]),
  attendu("`PHP 8.5.x (cli) … (NTS Visual C++ 2022 x64)` et `Loaded Configuration File: C:\\php\\php.ini`."),
  poste([
    "PHP **8.5.8 NTS x64** dans `C:\\Php84` (le nom du dossier vient d'une ancienne version 8.4 : sans conséquence) — ✔ conforme.",
    "`php.ini` chargé : `C:\\Php84\\php.ini`.",
  ]),
  gap(),
  callout("⚠ Point de vigilance — deux PHP sur votre poste :", [
    "`where.exe php` renvoie `C:\\Php84\\php.exe` **puis** `C:\\xampp\\php\\php.exe` (PHP 8.2, variante TS, fourni par XAMPP). Windows utilise le premier trouvé, donc tout va bien aujourd'hui.",
    "Si l'ordre du PATH change un jour, Symfony tournerait sur le PHP de XAMPP, **sans les pilotes SQL Server**, avec des erreurs déroutantes. Conseil : si XAMPP ne sert plus, retirez `C:\\xampp\\php` du PATH. `C:\\php84` apparaît aussi deux fois : l'entrée en double peut être supprimée.",
  ], C.warn)
);

// ---------- 5. Composer ----------
k.push(
  H1("5. Composer", true),
  H2("À quoi ça sert"),
  P("Composer est le **gestionnaire de dépendances** de PHP. Il lit `composer.json` (la liste des bibliothèques voulues), les télécharge dans `vendor/` et note les versions exactes dans `composer.lock`. Ce dernier fichier garantit que tout le monde travaille avec **exactement les mêmes versions** : il doit toujours être versionné dans Git."),
  H2("Installation"),
  ...steps([
    "Téléchargez l'installateur officiel : `https://getcomposer.org/Composer-Setup.exe`.",
    "Lancez-le. Quand il demande le chemin de PHP, indiquez `C:\\php\\php.exe` (le PHP 8.5, **pas** celui de XAMPP).",
    "Laissez les options par défaut (pas de proxy). L'installateur ajoute Composer au PATH.",
    "Fermez et rouvrez le terminal.",
  ]),
  H2("Vérification"),
  code(["composer -V", "composer diagnose        # contrôle complet : PHP, réseau, certificats"]),
  attendu("`Composer version 2.x … PHP version 8.5.x (C:\\php\\php.exe)`. La ligne PHP doit bien pointer vers votre PHP 8.5."),
  poste("Composer **2.8.12** dans `C:\\composer`, branché sur `C:\\Php84\\php.exe` — ✔ conforme.")
);

// ---------- 6. Symfony CLI ----------
k.push(
  H1("6. Symfony CLI (via Scoop)", true),
  H2("À quoi ça sert"),
  P("La Symfony CLI est l'outil en ligne de commande officiel. Elle sert à **créer un projet** (`symfony new`), à lancer un **serveur web local en HTTPS** (`symfony serve`), à **vérifier la configuration** (`symfony check:requirements`) et à détecter les failles connues dans les dépendances (`symfony check:security`)."),
  P("Sous Windows, la méthode recommandée passe par **Scoop**, un gestionnaire de logiciels en ligne de commande, sans droits administrateur. Scoop facilite aussi les mises à jour."),
  H2("Installation"),
  P("Dans un PowerShell **normal** (pas en administrateur) :"),
  code([
    "# 1. Autoriser l'exécution des scripts signés pour votre compte uniquement",
    "Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser",
    "",
    "# 2. Installer Scoop",
    "Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression",
    "",
    "# 3. Installer la Symfony CLI",
    "scoop install symfony-cli",
  ]),
  P("**Explication :** par sécurité, Windows bloque l'exécution des scripts PowerShell. `RemoteSigned` autorise vos scripts locaux et les scripts téléchargés signés, et seulement pour votre compte (`-Scope CurrentUser`)."),
  P("**Mise à jour ultérieure :** `scoop update symfony-cli`."),
  H2("Vérification"),
  code(["symfony -V", "symfony check:requirements"]),
  attendu("la version de la CLI, puis `[OK] Your system is ready to run Symfony projects`."),
  poste("Symfony CLI **5.15.1** installée par Scoop (`C:\\Users\\samir\\scoop\\shims\\symfony.exe`) — ✔ conforme.")
);

// ---------- 7. Git ----------
k.push(
  H1("7. Git", true),
  H2("À quoi ça sert"),
  P("Git enregistre l'**historique complet** du code : chaque modification est un « commit » que l'on peut consulter, comparer ou annuler. C'est votre filet de sécurité : avant chaque étape risquée, on fait un commit et l'on peut toujours revenir en arrière. `symfony new` a d'ailleurs déjà créé deux commits dans votre projet."),
  H2("Installation"),
  ...steps([
    "Téléchargez Git depuis `https://git-scm.com/download/win`, ou tapez : `winget install --id Git.Git -e`.",
    "Dans l'installateur, gardez les options par défaut, en particulier **« Git from the command line and also from 3rd-party software »** et **« Checkout Windows-style, commit Unix-style line endings »**.",
    "Rouvrez le terminal, puis déclarez votre identité, qui apparaîtra dans chaque commit :",
  ]),
  code([
    "git config --global user.name  \"Prénom Nom\"",
    "git config --global user.email \"vous@exemple.com\"",
    "git config --global init.defaultBranch main",
  ]),
  H2("Vérification"),
  code(["git --version", "git config --global --list"]),
  poste("Git **2.49.0**, identité configurée — ✔ conforme.")
);

// ---------- 8. Node ----------
k.push(
  H1("8. Node.js (optionnel)", true),
  H2("À quoi ça sert"),
  P("Node.js exécute du JavaScript hors du navigateur. **Notre projet n'en a pas besoin** pour fonctionner : Symfony gère les fichiers JavaScript avec **AssetMapper**, sans étape de compilation, et le bundle Tailwind télécharge son propre exécutable autonome. Node reste utile pour certains outils annexes (formatage de code, etc.)."),
  H2("Installation"),
  code(["winget install --id OpenJS.NodeJS.LTS -e"]),
  P("Ou téléchargez la version **LTS** sur `https://nodejs.org`."),
  H2("Vérification"),
  code(["node -v", "npm -v"]),
  poste("Node.js **24.20.0** (LTS), npm **11.19.0** — ✔ présent.")
);

// ---------- 9. SQL Server ----------
k.push(
  H1("9. SQL Server 2025 Developer", true),
  H2("À quoi ça sert"),
  P("SQL Server est le **moteur de base de données** : il stockera clients, articles, ventes, stock… L'édition **Developer** est gratuite et offre toutes les fonctionnalités, mais elle est réservée au développement et aux tests, jamais à la production."),
  H2("Installation"),
  ...steps([
    "Ouvrez `https://www.microsoft.com/sql-server/sql-server-downloads`, choisissez l'édition **Developer** et téléchargez l'installateur.",
    "Lancez-le et choisissez **Personnalisé (Custom)**, qui permet de contrôler chaque option, puis **Installer**.",
    "Dans le **Centre d'installation SQL Server**, cliquez sur **Installation → Nouvelle installation autonome de SQL Server**.",
    "**Édition** : sélectionnez **Developer** (Enterprise Developer).",
    "**Fonctionnalités** : cochez **Services Moteur de base de données**. C'est le seul élément indispensable.",
    "**Configuration de l'instance** : **Instance par défaut** (nom `MSSQLSERVER`). On s'y connecte alors simplement avec `localhost`.",
    "**Configuration du serveur → onglet Classement** : vérifiez **`French_CI_AS`** (voir l'explication ci-dessous).",
    "**Configuration du moteur de base de données** : choisissez le **Mode mixte**, définissez un mot de passe fort pour le compte `sa` (à conserver dans un gestionnaire de mots de passe), puis cliquez sur **Ajouter l'utilisateur actuel**.",
    "Lancez l'installation et attendez la fin (15 à 30 minutes).",
  ]),
  H3("Comprendre deux choix importants"),
  table(
    ["Choix", "Explication"],
    [
      ["**Classement `French_CI_AS`**", "Le classement (collation) définit comment SQL Server **compare et trie** le texte. `French` : ordre alphabétique français. `CI` (Case Insensitive) : « BAGUE » = « bague ». `AS` (Accent Sensitive) : « é » ≠ « e ». C'est adapté aux données françaises héritées de VFP."],
      ["**Mode d'authentification mixte**", "Autorise deux façons de se connecter : avec votre **compte Windows**, et avec un **identifiant SQL** (nom + mot de passe). L'application utilisera un identifiant SQL dédié, aux droits limités : c'est la pratique professionnelle (étape 3)."],
    ],
    [2800, 6838]
  ),
  H2("Vérification"),
  code([
    "Get-Service MSSQLSERVER",
    "sqlcmd -S localhost -E -C -Q \"SELECT @@VERSION\"",
    "# -E : authentification Windows    -C : accepter le certificat local",
  ]),
  attendu("service `Running`, puis `Microsoft SQL Server 2025 … Developer Edition`."),
  P("Si `sqlcmd` est introuvable, installez-le avec `winget install --id Microsoft.Sqlcmd -e`."),
  poste([
    "SQL Server **2025 (17.0.1165.4) Enterprise Developer Edition**, instance par défaut `MSSQLSERVER`, démarrage **automatique** — ✔ conforme.",
    "Classement **French_CI_AS**, authentification **mixte** activée — ✔ conforme.",
  ])
);

// ---------- 10. TCP/IP ----------
k.push(
  H1("10. Les protocoles de connexion : faut-il activer TCP/IP ?", true),
  H2("Les trois « routes » vers SQL Server"),
  P("Un programme peut joindre SQL Server par trois chemins, appelés **protocoles**. Ils sont visibles dans le **Gestionnaire de configuration SQL Server** (Windows + R, puis `SQLServerManager17.msc`), sous **Configuration du réseau SQL Server → Protocoles pour MSSQLSERVER**."),
  table(
    ["Protocole", "Fonctionnement", "Portée", "Sur votre poste"],
    [
      ["**Mémoire partagée**", "Le programme et SQL Server échangent directement en mémoire, sans passer par le réseau. Le plus rapide.", "**Même ordinateur uniquement**", "✔ Activé"],
      ["Canaux nommés", "Ancien mécanisme de communication Windows, aujourd'hui peu utilisé.", "Local ou réseau Windows", "Désactivé"],
      ["**TCP/IP**", "Connexion réseau classique, sur le port 1433 par défaut.", "**Toute machine du réseau**", "Désactivé"],
    ],
    [2000, 3900, 1900, 1838]
  ),
  gap(),
  H2("Comment le pilote choisit sa route"),
  P("Le choix dépend de la façon d'écrire l'adresse du serveur :"),
  table(
    ["Adresse du serveur", "Protocole utilisé", "Résultat du test sur votre poste"],
    [
      ["`localhost` (sans port)", "Mémoire partagée en priorité, car le serveur est local", "✔ Connexion réussie"],
      ["`localhost,1433` (avec port)", "TCP/IP **obligatoirement**", "⚠ Échec : délai d'attente dépassé"],
      ["`192.168.x.x` ou nom d'un autre PC", "TCP/IP obligatoirement", "Non testé"],
    ],
    [2800, 3800, 3038]
  ),
  gap(),
  P("Le test a été fait avec PHP et l'extension `pdo_sqlsrv`, celle qu'utilisera Doctrine. C'est pourquoi **vos autres projets fonctionnent sans TCP/IP** : ils tournent sur la même machine que SQL Server et passent par la mémoire partagée."),
  callout("Conclusion pour le développement :", "TCP/IP **n'est pas nécessaire** tant que l'application et la base sont sur votre poste. Il suffira d'écrire l'adresse du serveur **sans port** dans la configuration de Symfony (étape 3). Votre configuration actuelle est donc conservée telle quelle.", C.ok),
  gap(),
  H2("Quand faudra-t-il activer TCP/IP ?"),
  B("quand l'application web et SQL Server seront sur **deux machines différentes** (cas fréquent en production) ;"),
  B("quand un **collègue** ou un autre poste devra accéder à votre base ;"),
  B("si l'application tourne un jour dans un **conteneur** (Docker, WSL), qui est vu comme une autre machine ;"),
  B("pour certains **outils tiers** (clients SQL en Java, par exemple) qui ne savent se connecter qu'en TCP."),
  H2("Procédure d'activation (pour le jour où ce sera utile)"),
  H3("Méthode 1 — Interface graphique (recommandée)"),
  ...steps([
    "Touche **Windows + R**, tapez `SQLServerManager17.msc` puis Entrée. C'est le **Gestionnaire de configuration SQL Server 2025**.",
    "Dans le volet gauche : **Configuration du réseau SQL Server → Protocoles pour MSSQLSERVER**.",
    "Clic droit sur **TCP/IP → Activer**. Un message indique que le changement prendra effet au redémarrage du service.",
    "Double-cliquez sur **TCP/IP**, onglet **Adresses IP**, descendez jusqu'à **IPAll** : **Ports TCP dynamiques** doit être **vide** et **Port TCP** doit valoir **1433** (déjà le cas chez vous).",
    "Volet gauche : **Services SQL Server**. Clic droit sur **SQL Server (MSSQLSERVER) → Redémarrer**.",
  ]),
  H3("Méthode 2 — PowerShell (administrateur)"),
  code([
    "# Active TCP/IP pour l'instance MSSQLSERVER de SQL Server 2025",
    "Set-ItemProperty \"HKLM:\\SOFTWARE\\Microsoft\\Microsoft SQL Server\\MSSQL17.MSSQLSERVER\\MSSQLServer\\SuperSocketNetLib\\Tcp\" -Name Enabled -Value 1",
    "Restart-Service MSSQLSERVER -Force",
  ]),
  H3("Vérification après activation"),
  code(["sqlcmd -S \"tcp:localhost,1433\" -E -C -Q \"SELECT net_transport FROM sys.dm_exec_connections WHERE session_id = @@SPID\""]),
  attendu("la valeur `TCP`, et non plus une erreur de délai d'attente."),
  callout("Pare-feu :", "pour un accès depuis un autre poste, il faudra aussi autoriser le port 1433 dans le pare-feu Windows. Ce sera traité au moment du déploiement.", C.info)
);

// ---------- 11. SSMS ----------
k.push(
  H1("11. SQL Server Management Studio (SSMS)", true),
  H2("À quoi ça sert"),
  P("SSMS est l'**outil graphique** d'administration de SQL Server : parcourir les tables, exécuter des requêtes, vérifier les données importées depuis VFP, gérer les comptes. Nous nous en servirons souvent pour contrôler ce que fait l'application."),
  H2("Installation"),
  ...steps([
    "Sur `https://learn.microsoft.com`, cherchez **« Install SQL Server Management Studio »** et téléchargez la dernière version (SSMS 22).",
    "Lancez l'installateur (basé sur Visual Studio Installer), gardez les options par défaut, puis installez.",
  ]),
  H2("Première connexion"),
  ...steps([
    "**Nom du serveur** : `localhost`.",
    "**Authentification** : Authentification Windows.",
    "Cochez **« Faire confiance au certificat du serveur » (Trust server certificate)**. Sans cela, la connexion locale est refusée (voir section 12).",
    "Cliquez sur **Se connecter**.",
  ]),
  poste("SSMS **22.12.1** — ✔ installé.")
);

// ---------- 12. ODBC ----------
k.push(
  H1("12. ODBC Driver 18 for SQL Server", true),
  H2("À quoi ça sert"),
  P("ODBC est le **pilote bas niveau** de Microsoft qui sait réellement parler à SQL Server. Les extensions PHP de la section suivante ne font que s'appuyer dessus. Il est souvent installé avec SQL Server ou SSMS, mais il faut s'en assurer."),
  H2("Installation"),
  ...steps([
    "Sur `https://learn.microsoft.com`, cherchez **« Download ODBC Driver for SQL Server »**.",
    "Téléchargez **msodbcsql.msi** en version **x64**, puis installez avec les options par défaut.",
  ]),
  H2("Vérification"),
  code(["Get-OdbcDriver -Platform 64-bit | Where-Object Name -like \"ODBC Driver*\""]),
  attendu("une ligne `ODBC Driver 18 for SQL Server`."),
  H2("Particularité importante : le chiffrement par défaut"),
  P("Depuis la version 18, le pilote **chiffre toujours la connexion** et vérifie le certificat du serveur. Or une installation locale de SQL Server utilise un certificat « auto-signé », que Windows ne reconnaît pas : la connexion est refusée avec l'erreur *« certificate chain was issued by an authority that is not trusted »*."),
  P("En développement, on indique au pilote de **faire confiance à ce certificat** avec l'option `TrustServerCertificate=true` (`-C` dans `sqlcmd`, case à cocher dans SSMS). En production, on installera un vrai certificat."),
  poste("ODBC Driver **17.10.6.1** et **18.7.1.1** (x64) — ✔ conforme. Nous utiliserons la version 18.")
);

// ---------- 13. Pilotes PHP ----------
k.push(
  H1("13. Pilotes PHP pour SQL Server", true),
  H2("À quoi ça sert"),
  P("Ce sont deux **extensions PHP** fournies par Microsoft, qui jettent le pont entre PHP et le pilote ODBC :"),
  table(
    ["Extension", "Rôle", "Utilisée par"],
    [
      ["`pdo_sqlsrv`", "Pilote SQL Server pour **PDO**, l'interface standard de PHP pour toutes les bases de données.", "**Doctrine**, donc notre application"],
      ["`sqlsrv`", "Fonctions natives `sqlsrv_*`, plus anciennes.", "Scripts ponctuels ; installée par sécurité"],
    ],
    [1900, 4900, 2838]
  ),
  gap(),
  H2("Choisir le bon fichier"),
  P("Le téléchargement contient des dizaines de DLL. Le nom de fichier encode tout ce qu'il faut savoir :"),
  table(
    ["Partie du nom", "Signification", "Doit correspondre à"],
    [
      ["`php_pdo_sqlsrv`", "Le nom de l'extension", "—"],
      ["`85`", "PHP **8.5**", "`php -v` → 8.5.x"],
      ["`nts`", "**Non Thread Safe**", "`php -v` → mention NTS"],
      ["`x64`", "**64 bits**", "`php -v` → x64"],
    ],
    [2400, 3600, 3638]
  ),
  P("Résultat pour notre configuration : **`php_pdo_sqlsrv_85_nts_x64.dll`** et **`php_sqlsrv_85_nts_x64.dll`**. Un fichier qui ne correspond pas provoque l'avertissement *« Unable to load dynamic library »* au démarrage de PHP."),
  H2("Installation"),
  ...steps([
    "Sur `https://learn.microsoft.com`, cherchez **« Download the Microsoft Drivers for PHP for SQL Server »**, ou ouvrez les versions publiées sur `https://github.com/microsoft/msphpsql/releases`. Prenez la version **5.13** (ou plus récente) compatible PHP 8.5.",
    "Décompressez l'archive dans un dossier temporaire.",
    "Copiez les deux fichiers `…_85_nts_x64.dll` dans le dossier `ext` de PHP (`C:\\php\\ext`).",
    "Déclarez-les dans `php.ini` (voir section 14) :",
  ]),
  code([
    "extension=php_sqlsrv_85_nts_x64.dll",
    "extension=php_pdo_sqlsrv_85_nts_x64.dll",
  ], "php.ini"),
  H2("Vérification"),
  code(["php -m | findstr sqlsrv", "php --ri pdo_sqlsrv"]),
  attendu("`pdo_sqlsrv` et `sqlsrv` listés, puis `pdo_sqlsrv support => enabled` avec la version 5.13.x."),
  poste([
    "`php_sqlsrv_85_nts_x64.dll` et `php_pdo_sqlsrv_85_nts_x64.dll` version **5.13.1**, chargés — ✔ conforme.",
    "Les variantes `_ts_` présentes dans `C:\\Php84\\ext` ne sont pas chargées : sans effet, elles peuvent rester.",
  ])
);

// ---------- 14. php.ini ----------
k.push(
  H1("14. Configuration de référence de php.ini", true),
  P("Voici les lignes à vérifier dans `php.ini`. Dans ce fichier, un point-virgule `;` en début de ligne **désactive** la ligne (c'est un commentaire). Pour activer une extension, on retire donc le `;`."),
  code([
    "; --- Dossier des extensions (relatif au dossier de php.exe) ---",
    "extension_dir = \"ext\"",
    "",
    "; --- Extensions requises par Symfony ---",
    "extension=curl",
    "extension=fileinfo",
    "extension=intl",
    "extension=mbstring",
    "extension=openssl",
    "extension=sodium",
    "extension=zip",
    "",
    "; --- SQL Server ---",
    "extension=php_sqlsrv_85_nts_x64.dll",
    "extension=php_pdo_sqlsrv_85_nts_x64.dll",
    "",
    "; --- Réglages recommandés ---",
    "memory_limit = 512M",
    "realpath_cache_size = 5M",
    "date.timezone = UTC",
    "upload_max_filesize = 20M",
    "post_max_size = 25M",
  ], "php.ini — lignes à vérifier"),
  gap(),
  table(
    ["Réglage", "Rôle", "Chez vous", "Recommandé"],
    [
      ["`intl`", "Formats de dates, nombres et devises en français", "Activé", "✔ Activé"],
      ["`mbstring`", "Gestion correcte des accents (UTF-8)", "Activé", "✔ Activé"],
      ["`sodium`", "Chiffrement moderne (mots de passe, jetons)", "Activé", "✔ Activé"],
      ["`memory_limit`", "Mémoire maximale par script ; Composer est gourmand", "128M", "⚠ 512M"],
      ["`realpath_cache_size`", "Cache des chemins de fichiers ; accélère nettement Symfony sous Windows", "Défaut", "⚠ 5M"],
      ["`date.timezone`", "Fuseau de référence : on stocke en UTC et on affiche en heure locale", "UTC", "✔ UTC"],
      ["`upload_max_filesize`", "Taille maximale d'un fichier envoyé (photos des bijoux, plus tard)", "Défaut (2M)", "⚠ 20M"],
    ],
    [2300, 3900, 1600, 1838]
  ),
  gap(),
  P("Les extensions `ctype`, `iconv`, `xml`, `dom` et `json`, également requises, sont **intégrées** à PHP pour Windows : rien à activer. OPcache, qui met en cache le code compilé, est lui aussi intégré à PHP 8.5."),
  callout("À faire (facultatif mais conseillé) :", "dans `C:\\Php84\\php.ini`, passez `memory_limit` à `512M`, ajoutez `realpath_cache_size = 5M` et portez `upload_max_filesize` à `20M` (avec `post_max_size = 25M`). Rouvrez ensuite le terminal.", C.warn)
);

// ---------- 15. Contrôle final ----------
k.push(
  H1("15. Contrôle final", true),
  P("Une fois tout installé, cette série de commandes valide l'ensemble en deux minutes. Gardez-la sous la main : c'est le premier réflexe en cas de doute."),
  code([
    "php -v",
    "php -m | findstr /i \"intl mbstring sqlsrv\"",
    "composer -V",
    "symfony -V",
    "symfony check:requirements",
    "git --version",
    "Get-Service MSSQLSERVER",
    "sqlcmd -S localhost -E -C -Q \"SELECT @@VERSION\"",
  ], "Contrôle complet de l'environnement"),
  gap(),
  table(
    ["Contrôle", "Résultat attendu", "Votre poste"],
    [
      ["Version de PHP", "8.5.x NTS x64", "✔ 8.5.8 NTS x64"],
      ["Extensions intl, mbstring, sqlsrv", "Toutes listées", "✔ OK"],
      ["Composer", "2.x sur PHP 8.5", "✔ 2.8.12"],
      ["Symfony CLI", "5.x", "✔ 5.15.1"],
      ["check:requirements", "[OK] … ready", "✔ OK (1 recommandation)"],
      ["Git", "2.x", "✔ 2.49.0"],
      ["Service SQL Server", "Running", "✔ Running"],
      ["Connexion locale à SQL Server", "Version de SQL Server affichée", "✔ OK (mémoire partagée)"],
    ],
    [3200, 3300, 3138]
  )
);

// ---------- 16. Tailwind et UX Toolkit ----------
k.push(
  H1("16. Tailwind CSS v4 et Symfony UX Toolkit", true),
  H2("À quoi ça sert"),
  P("**Tailwind CSS** produit la feuille de style à partir des classes écrites dans les gabarits. **Symfony UX Toolkit** copie dans le projet des composants prêts à l'emploi (boutons, champs, alertes), ici ceux du kit « shadcn ». Ce sont des **bibliothèques du projet**, pas des logiciels Windows. Node.js n'est pas nécessaire."),
  callout("Sur un autre PC :", "**ne refaites pas** les commandes ci-dessous. Tout est déjà dans Git ; il suffit de lancer `outils/poste/installer-projet.ps1`, qui télécharge les bibliothèques et compile la feuille de style.", C.ok),
  H2("Installation (faite une seule fois, le 14/12/2026)"),
  P("Dans le dossier du projet, dans cet ordre :"),
  code([
    "# 1. Tailwind CSS",
    "composer require symfonycasts/tailwind-bundle",
    "php bin/console tailwind:init",
    "",
    "# 2. Composants Twig, icônes et UX Toolkit",
    "composer require symfony/ux-twig-component symfony/ux-icons tales-from-a-dev/twig-tailwind-extra twig/html-extra",
    "composer require --dev symfony/ux-toolkit",
    "",
    "# 3. Styles utilisés par le kit shadcn",
    "php bin/console importmap:require shadcn/dist/tailwind.css tw-animate-css/dist/tw-animate.css",
    "",
    "# 4. Composants (une commande par composant)",
    "php bin/console ux:install button --kit=shadcn",
    "php bin/console ux:install field --kit=shadcn",
    "php bin/console ux:install input --kit=shadcn",
    "php bin/console ux:install checkbox --kit=shadcn",
    "php bin/console ux:install label --kit=shadcn",
    "php bin/console ux:install alert --kit=shadcn",
    "",
    "# 5. Icônes copiées dans assets/icons",
    "php bin/console ux:icons:import lucide:gem lucide:eye lucide:eye-off lucide:mail lucide:lock lucide:circle-alert lucide:shield-check lucide:check",
    "",
    "# 6. Compiler la feuille de style (plus de mémoire pour le 1er téléchargement)",
    "php -d memory_limit=512M bin/console tailwind:build",
  ], "PowerShell, dans C:\\samir\\Ali\\DEV\\Bijoux_Web"),
  gap(),
  P("Deux réglages manuels complètent ces commandes :"),
  B("dans `config/bundles.php`, activer `TalesFromADevTwigExtraTailwindBundle` (il n'est pas activé automatiquement) ;"),
  B("dans `assets/styles/app.css`, coller le thème donné par le fichier `INSTALL.md` du kit shadcn."),
  H2("Au quotidien : deux terminaux"),
  code([
    "symfony serve                               # le serveur web",
    "php bin/console tailwind:build --watch      # recompile le style à chaque modification",
  ]),
  H2("Vérification"),
  code(["php bin/console lint:twig templates", "php bin/console tailwind:build"]),
  attendu("`All … Twig files contain valid syntax`, puis `Done`.")
);

// ---------- 17. Éditeur ----------
k.push(
  H1("17. Éditeur de code et extensions utiles", true),
  P("Votre éditeur (Antigravity, compatible avec les extensions VS Code) devient bien plus efficace avec ces extensions, à chercher dans le panneau **Extensions** :"),
  table(
    ["Extension", "Apport"],
    [
      ["**PHP Intelephense**", "Autocomplétion PHP, navigation dans le code, détection d'erreurs avant exécution"],
      ["**Twig Language 2**", "Coloration et autocomplétion des templates Twig"],
      ["**Tailwind CSS IntelliSense**", "Autocomplétion des classes Tailwind, aperçu des couleurs"],
      ["**Symfony for VSCode**", "Navigation vers les services, routes et templates Symfony"],
      ["**EditorConfig**", "Applique automatiquement le fichier `.editorconfig` du projet (indentation, fins de ligne)"],
    ],
    [3200, 6438]
  )
);

// ---------- 17. Dépannage ----------
k.push(
  H1("18. Dépannage : erreurs et solutions", true),
  H2("18.1 Erreurs rencontrées sur ce projet"),
  table(
    ["Message ou symptôme", "Cause", "Solution"],
    [
      ["`could not find driver` lors d'une requête", "`.env.local` absent : Symfony utilise l'adresse **PostgreSQL** d'exemple de `.env`", "Créer `.env.local` (lancer `installer-projet.ps1`)"],
      ["`Login failed for user 'root'`", "Adresse de la base sans identifiant : Symfony ajoute `root`", "Écrire `mssql://:@localhost/…` (les deux signes `:@`)"],
      ["`Invalid character in variable name in \".env\"`", "Fichier enregistré avec un BOM (caractère invisible)", "Réenregistrer en **UTF-8 sans BOM**"],
      ["`Allowed memory size of 134217728 bytes exhausted` pendant `tailwind:build`", "Le 1er lancement télécharge un programme d'environ 110 Mo, au-delà des 128 Mo de PHP", "`php -d memory_limit=512M bin/console tailwind:build`"],
      ["`Unknown \"tailwind_classes\" filter`", "Bundle Twig Tailwind installé mais non activé", "L'ajouter dans `config/bundles.php` (section 16)"],
      ["`symfony server:start -d` : fichier `.log` utilisé par un autre processus", "Fichier journal verrouillé en mode arrière-plan ; cause exacte non identifiée", "Utiliser `symfony serve` (vérifié : fonctionne)"],
      ["Une nouvelle classe CSS ne fait rien", "La feuille de style n'a pas été recompilée", "Lancer `tailwind:build`, ou le laisser en `--watch`"],
      ["Connexion refusée sur `localhost,1433`", "Le port force TCP/IP, désactivé", "Écrire `localhost` sans port"],
      ["Accents illisibles dans un script `.ps1`", "Windows PowerShell 5.1 attend un BOM pour les scripts", "Enregistrer les `.ps1` en **UTF-8 avec BOM**"],
      ["PHP installé par `winget` inutilisable avec nos pilotes", "Le paquet installe la variante **TS**", "Prendre le zip **NTS** sur windows.php.net (section 4)"],
    ],
    [3300, 3100, 3238]
  ),
  gap(),
  H2("18.2 Autres erreurs fréquentes"),
  table(
    ["Symptôme", "Cause probable", "Solution"],
    [
      ["`php` n'est pas reconnu", "Dossier PHP absent du PATH, ou terminal ouvert avant la modification", "Vérifier le PATH, puis **rouvrir** le terminal"],
      ["Erreur `VCRUNTIME140.dll` manquant", "Visual C++ Redistributable absent", "Section 3"],
      ["`could not find driver`", "`pdo_sqlsrv` non chargé, ou mauvais `php.ini`", "`php --ini` puis `php -m` ; vérifier les lignes `extension=`"],
      ["`Unable to load dynamic library php_pdo_sqlsrv…`", "DLL incompatible (mauvaise version, TS au lieu de NTS, x86…)", "Section 13 : faire correspondre 85 / nts / x64"],
      ["`certificate chain … not trusted`", "Chiffrement imposé par ODBC 18", "`TrustServerCertificate=true` en développement (section 12)"],
      ["`Login timeout expired` / délai d'attente", "Service arrêté, ou connexion avec un port / depuis une autre machine alors que TCP/IP est désactivé", "`Get-Service MSSQLSERVER` ; retirer le port de l'adresse, ou activer TCP/IP (section 10)"],
      ["`Login failed for user`", "Mauvais identifiants, ou mode mixte désactivé", "Vérifier dans SSMS : Propriétés du serveur → Sécurité"],
      ["Composer : `Allowed memory size exhausted`", "`memory_limit` trop bas", "Passer à 512M, ou ponctuellement `php -d memory_limit=-1 C:\\composer\\composer.phar …`"],
      ["Symfony utilise une autre version de PHP", "Un autre PHP (XAMPP) passe en premier dans le PATH", "`where.exe php` et réordonner le PATH"],
    ],
    [3000, 3200, 3438]
  )
);

// ---------- Annexe ----------
k.push(
  H1("Annexe — Inventaire de votre poste au 13/12/2026", true),
  table(
    ["Composant", "Version", "Emplacement / détail"],
    [
      ["Windows", "11 Pro for Workstations (26100)", "—"],
      ["PHP", "8.5.8 NTS x64", "`C:\\Php84` — `php.ini` : `C:\\Php84\\php.ini`"],
      ["PHP (XAMPP, non utilisé)", "8.2.12 TS x64", "`C:\\xampp\\php` — 2ᵉ dans le PATH"],
      ["Composer", "2.8.12", "`C:\\composer\\composer.bat`"],
      ["Symfony CLI", "5.15.1", "Scoop — `C:\\Users\\samir\\scoop\\shims`"],
      ["Git", "2.49.0", "`C:\\Program Files\\Git`"],
      ["Node.js / npm", "24.20.0 / 11.19.0", "`C:\\Program Files\\nodejs`"],
      ["Tailwind CSS", "4.3.5 (bundle 1.0.0)", "Programme dans `var/tailwind/`, téléchargé automatiquement"],
      ["Symfony UX", "Toolkit 3.9.0, Twig Component 3.9.0, Icons 3.9.0", "Composants dans `templates/components/`"],
      ["SQL Server", "2025 — 17.0.1165.4 Enterprise Developer", "Instance `MSSQLSERVER`, classement `French_CI_AS`, mode mixte"],
      ["Protocoles SQL Server", "Mémoire partagée : actif — Canaux nommés et TCP/IP : inactifs", "Suffisant en local ; port 1433 déjà préconfiguré si TCP/IP est activé un jour"],
      ["SSMS", "22.12.1", "—"],
      ["ODBC Driver", "17.10.6.1 et 18.7.1.1", "x64"],
      ["Pilotes PHP SQL Server", "5.13.1", "`php_sqlsrv_85_nts_x64.dll`, `php_pdo_sqlsrv_85_nts_x64.dll`"],
      ["Visual C++ Redistributable", "14.52.37029", "x64 et x86"],
      ["Projet Symfony", "7.4.26 LTS", "`c:\\samir\\Ali\\DEV\\Bijoux_Web` — maintenance jusqu'en 11/2028"],
    ],
    [2700, 3100, 3838]
  )
);

save(makeDoc({ title: "Guide 00 — Installation de l'environnement", footer: "Bijoux Web — Guide 00 : Installation", children: k }), out);
