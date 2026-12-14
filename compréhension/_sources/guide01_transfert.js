// Guide 01 — Transférer le projet sur un autre PC (copie conforme)
const { C, P, H1, H2, H3, B, N, gap, table, code, callout, cardGrid, stack, cover, makeDoc, save } = require("./lib");

const out = process.argv[2] || "Guide-01_Transfert-autre-PC.docx";
const k = [];
let inst = 1;
const steps = (arr) => { const i = inst++; return arr.map((t) => N(t, i)); };

k.push(...cover({
  title: "Guide 01 — Transférer le projet sur un autre PC",
  subtitle: "Obtenir une copie conforme : mêmes outils, mêmes versions, même projet",
  meta: [
    ["Date", "13 décembre 2026"],
    ["Objectif", "Reproduire à l'identique l'environnement et l'application Bijoux Web sur un autre ordinateur"],
    ["Outils fournis", "`outils/poste/` : versions.json, php.ini, installer-poste.ps1, verifier-poste.ps1, installer-projet.ps1"],
    ["Poste de référence", "✔ Contrôlé : 26 contrôles, 0 écart"],
    ["Limite connue", "⚠ installer-poste.ps1 n'a pas encore été exécuté sur un PC vierge (voir section 7)"],
  ],
}));

// 1
k.push(
  H1("1. Le principe : reconstruire, ne pas copier"),
  P("Copier le dossier du projet sur une clé USB ne suffit pas : l'application dépend aussi de PHP, de ses extensions, de SQL Server, de Composer… avec des **versions précises**. Une version différente, même mineure, peut changer un comportement. Le principe professionnel est donc le suivant :"),
  callout("Règle :", "le projet contient la **description exacte** de son environnement. Sur un nouveau PC, des scripts **reconstruisent** cet environnement à partir de cette description, puis un script de contrôle **prouve** que le résultat est identique.", C.accent),
  gap(),
  P("Une copie conforme se construit en trois couches, chacune avec son outil :"),
  stack([
    { title: "Couche 1 — Les outils du poste", sub: "PHP, pilotes, Composer, Symfony CLI, Git, ODBC… → installer-poste.ps1 + versions.json", fill: "1F3A5F" },
    { title: "Couche 2 — Le projet", sub: "Code source → Git · Bibliothèques → composer.lock + importmap.php → installer-projet.ps1", fill: "0F766E" },
    { title: "Couche 3 — Les données", sub: "Structure → migrations Doctrine · Contenu → sauvegarde SQL Server (.bak)", fill: "B8893B" },
  ], "Figure 1 — Les trois couches d'une copie conforme"),
  gap(),
  callout("Pourquoi pas Docker ?", "Docker garantit aussi des environnements identiques, mais il ferait tourner PHP et SQL Server dans des conteneurs Linux, loin de votre configuration Windows actuelle, avec une complexité supplémentaire. Nos scripts atteignent le même objectif en restant sous Windows.", C.info)
);

// 2
k.push(
  H1("2. Les fichiers de outils/poste", true),
  table(
    ["Fichier", "Rôle", "Modifie le poste ?"],
    [
      ["`versions.json`", "**La référence unique** : version exacte, adresse de téléchargement et empreinte SHA-256 de chaque composant.", "Non"],
      ["`php.ini`", "Copie exacte de la configuration PHP du poste de référence.", "Non"],
      ["`verifier-poste.ps1`", "Compare un poste à la référence et affiche chaque écart. **Lecture seule.**", "Non"],
      ["`installer-poste.ps1`", "Installe les outils dans les versions exactes. À lancer **en administrateur**. Peut être relancé sans risque.", "Oui"],
      ["`installer-projet.ps1`", "Reconstruit ce qui n'est pas dans Git (bibliothèques, cache). Sera complété à chaque étape.", "Projet uniquement"],
    ],
    [2600, 5300, 1738]
  ),
  gap(),
  H2("2.1 L'empreinte SHA-256 : la preuve de l'identité"),
  P("Une **empreinte SHA-256** est une suite de 64 caractères calculée à partir du contenu d'un fichier. Si un seul octet change, l'empreinte change complètement. Comparer deux empreintes revient donc à **prouver** que deux fichiers sont identiques."),
  P("`versions.json` contient les empreintes de `php.exe`, de `composer.phar` et des deux pilotes SQL Server de votre poste. L'installateur refuse tout fichier téléchargé dont l'empreinte diffère : impossible d'installer « presque » la bonne version."),
  code([
    "\"composer\": {",
    "  \"version\": \"2.8.12\",",
    "  \"url\": \"https://getcomposer.org/download/2.8.12/composer.phar\",",
    "  \"sha256\": \"F446EA719708BB85FCBF4EF18DEF5D0515F1F9B4D703F6D820C9C1656E10A2F2\"",
    "}",
  ], "Extrait de versions.json")
);

// 3
k.push(
  H1("3. Ce qui voyage, ce qui se reconstruit, ce qui se recrée", true),
  table(
    ["Élément", "Comment il arrive sur le nouveau PC", "Garantie d'identité"],
    [
      ["Code source (src/, templates/, config/…)", "**Git** (clone du dépôt)", "Historique Git"],
      ["`vendor/` (bibliothèques PHP)", "**Reconstruit** par `composer install`", "`composer.lock` fige chaque version"],
      ["`assets/vendor/` (bibliothèques JS)", "**Reconstruit** par `importmap:install`", "`importmap.php` fige chaque version"],
      ["`var/` (cache, journaux)", "**Reconstruit** automatiquement", "Sans objet (fichiers temporaires)"],
      ["`.env.local` (connexion à la base)", "**Créé par** `installer-projet.ps1`, jamais dans Git", "Connexion avec le compte Windows (étape 3)"],
      ["Base BIJOUX (structure et données)", "**Sauvegarde / restauration** SQL Server", "Fichier .bak de la base existante"],
      ["Colonnes de connexion web (UTILISATEUR)", "**Créées par** `installer-projet.ps1`", "`outils/sql/01_colonnes_connexion_web.sql`"],
      ["Outils du poste", "**installer-poste.ps1**", "Versions + empreintes de versions.json"],
    ],
    [3000, 3500, 3138]
  ),
  gap(),
  callout("Pourquoi les mots de passe ne vont jamais dans Git :", "un dépôt Git se copie, se partage, se sauvegarde ; tout ce qui y entre doit être considéré comme visible. Les secrets restent donc dans `.env.local`, que Git ignore (règle déjà présente dans `.gitignore`).", C.warn)
);

// 4
k.push(
  H1("4. Sur le PC actuel : préparer le transfert", true),
  H2("4.1 Mettre le projet dans un dépôt Git distant"),
  P("Deux possibilités :"),
  table(
    ["Option", "Principe", "Quand la choisir"],
    [
      ["**A. Dépôt privé en ligne** (GitHub, GitLab, Azure DevOps)", "Le projet est envoyé (« push ») sur un serveur ; l'autre PC le récupère (« clone »).", "**Recommandé** : sauvegarde externe automatique, historique accessible partout."],
      ["B. Fichier « bundle » sur clé USB", "Git emballe tout l'historique dans un seul fichier.", "Pas d'accès Internet ou pas de compte en ligne."],
    ],
    [3000, 3700, 2938]
  ),
  gap(),
  code([
    "# Option B : créer le paquet sur l'ancien PC",
    "git bundle create E:\\bijoux-web.bundle --all",
    "",
    "# puis sur le nouveau PC",
    "git clone E:\\bijoux-web.bundle C:\\samir\\Ali\\DEV\\Bijoux_Web",
  ], "Transfert par clé USB (E: = la clé)"),

  H2("4.2 Le dépôt GitHub du projet (mis en place le 13/12/2026)"),
  table(
    ["Élément", "Valeur"],
    [
      ["Adresse", "`https://github.com/samir-bas/Bijoux-web`"],
      ["Visibilité", "**Privé** : seul votre compte y a accès"],
      ["Branche principale", "`main` (renommée depuis `master`, convention actuelle de GitHub)"],
      ["Authentification", "Git Credential Manager : connexion par le navigateur au premier envoi, puis mémorisée"],
    ],
    [2600, 7038]
  ),
  gap(),
  P("Commandes exécutées pour la mise en ligne :"),
  code([
    "# Relier le dépôt local au dépôt GitHub (nommé « origin » par convention)",
    "git remote add origin https://github.com/samir-bas/Bijoux-web.git",
    "",
    "# Renommer la branche, puis envoyer en mémorisant le lien (-u)",
    "git branch -m master main",
    "git push -u origin main",
  ]),
  gap(60),
  code([
    "Enumerating objects: 80, done.",
    "Writing objects: 100% (80/80), 69.51 KiB | 1.88 MiB/s, done.",
    "To https://github.com/samir-bas/Bijoux-web.git",
    " * [new branch]      main -> main",
    "branch 'main' set up to track 'origin/main'.",
  ], "Sortie réelle du premier git push"),
  gap(),
  H3("Le piège rencontré : un commit oublié"),
  P("Après ce premier envoi, le contrôle a montré que GitHub ne contenait **que les deux commits initiaux de Symfony** : les dossiers `outils/` et `compréhension/` manquaient. Les fichiers avaient été **sélectionnés** (`git add`) mais pas **enregistrés** (`git commit`). Or `git push` n'envoie que des commits."),
  P("Pour comprendre, il faut connaître les quatre zones de Git :"),
  stack([
    { title: "1. Dossier de travail", sub: "Vos fichiers tels que vous les modifiez", fill: "5B6B82" },
    { title: "2. Zone de préparation (staging)", sub: "git add → les changements choisis pour le prochain commit", fill: "334E7A" },
    { title: "3. Dépôt local (.git)", sub: "git commit → photo enregistrée dans l'historique, sur votre PC", fill: "1F3A5F" },
    { title: "4. Dépôt distant (GitHub)", sub: "git push → envoi des commits vers GitHub", fill: "B8893B" },
  ], "Figure — Le trajet d'une modification, de votre éditeur jusqu'à GitHub", 7600),
  gap(),
  callout("Le réflexe :", "`git status` avant chaque `git push`. Des fichiers marqués `A` ou `M` en vert signifient « sélectionnés mais pas encore enregistrés » : il manque un `git commit`.", C.warn),
  gap(),
  H3("Le cycle quotidien"),
  code([
    "git status                              # 1. qu'est-ce qui a changé ?",
    "git add .                               # 2. sélectionner les changements",
    "git commit -m \"Message qui décrit\"      # 3. enregistrer la photo",
    "git push                                # 4. envoyer sur GitHub",
  ], "À chaque fin d'étape"),

  H2("4.3 Vérifier que la référence est à jour"),
  P("Avant chaque transfert, lancez le contrôle sur le poste de référence. Il doit afficher **0 écart** ; sinon, cela signifie qu'un outil a été mis à jour sans que `versions.json` le soit."),
  code(["powershell -ExecutionPolicy Bypass -File outils\\poste\\verifier-poste.ps1"]),
  P("**Explication de `-ExecutionPolicy Bypass` :** Windows bloque par défaut les scripts PowerShell. Cette option lève le blocage **uniquement pour cette exécution**, sans changer le réglage de sécurité du poste.")
);

// 5
k.push(
  H1("5. Sur le nouveau PC : la procédure complète", true),
  cardGrid([
    { n: "1", title: "Git", sub: "winget, version fixée", fill: "0F766E" },
    { n: "2", title: "Récupérer le projet", sub: "git clone", fill: "0F766E" },
    { n: "3", title: "SQL Server 2025", sub: "Guide 00 §9 + KB", fill: "B8893B" },
    { n: "4", title: "installer-poste", sub: "en administrateur", fill: "1F3A5F" },
    { n: "5", title: "verifier-poste", sub: "0 écart exigé", fill: "15803D" },
    { n: "6", title: "installer-projet", sub: "vendor, assets, cache", fill: "1F3A5F" },
  ], 3, "Figure 2 — Les six étapes sur le nouveau PC"),
  gap(),
  H3("Étape 1 — Installer Git (PowerShell en administrateur)"),
  P("Git est installé en premier, puisqu'il sert à récupérer le projet qui contient les autres scripts. `winget` est déjà présent sur Windows 11."),
  code(["winget install --id Git.Git -e --version 2.49.0 --accept-package-agreements --accept-source-agreements"]),
  H3("Étape 2 — Récupérer le projet (nouveau terminal)"),
  P("Gardez **le même chemin** que sur le poste de référence : la documentation et certains réglages y font référence."),
  code(["git clone https://github.com/samir-bas/Bijoux-web.git C:\\samir\\Ali\\DEV\\Bijoux_Web", "cd C:\\samir\\Ali\\DEV\\Bijoux_Web"]),
  P("Le dépôt étant **privé**, Git ouvre la fenêtre de connexion GitHub : connectez-vous avec le compte `samir-bas`."),
  H3("Étape 3 — Installer SQL Server 2025"),
  P("Suivez le **Guide 00, section 9**. Respectez impérativement : édition **Developer**, **instance par défaut**, classement **French_CI_AS**, **mode mixte**. Appliquez ensuite la mise à jour **KB5136058** (Windows Update, ou catalogue Microsoft Update) pour atteindre la version **17.0.1165.4**."),
  callout("Pourquoi cette étape reste manuelle :", "l'installation de SQL Server comporte des choix (classement, sécurité) qu'il vaut mieux faire en connaissance de cause. Un classement erroné, par exemple, ne se corrige pas facilement après coup. Le script de contrôle vérifiera ensuite chacun de ces choix.", C.info),
  H3("Étape 4 — Installer les outils (PowerShell en administrateur)"),
  code(["cd C:\\samir\\Ali\\DEV\\Bijoux_Web", "powershell -ExecutionPolicy Bypass -File outils\\poste\\installer-poste.ps1 -AvecSSMS -AvecNode"]),
  P("Le script installe, dans l'ordre : Visual C++, Git (déjà présent, donc ignoré), ODBC Driver 18, SSMS 22, PHP 8.5.8 NTS dans `C:\\Php84` avec le `php.ini` de référence, les pilotes SQL Server, Composer 2.8.12 dans `C:\\composer`, la Symfony CLI 5.15.1 et Node.js 24.20.0. Il termine en lançant automatiquement le contrôle."),
  H3("Étape 5 — Contrôler (nouveau terminal)"),
  code(["powershell -ExecutionPolicy Bypass -File outils\\poste\\verifier-poste.ps1"]),
  P("**Critère d'acceptation : « POSTE CONFORME … 0 écart ».** Tant qu'il reste un écart en rouge, on corrige avant d'aller plus loin."),
  H3("Étape 6 — Préparer le projet (terminal normal)"),
  code(["powershell -ExecutionPolicy Bypass -File outils\\poste\\installer-projet.ps1"]),
  attendu_("« Projet prêt. » La base `BIJOUX` doit d'abord être restaurée sur le SQL Server du nouveau PC, et votre compte Windows doit y avoir accès. Le script crée `.env.local` et teste la connexion.")
);
function attendu_(t) { return P("**Résultat attendu :** " + t); }

// 6
k.push(
  H1("6. À quoi ressemble le contrôle", true),
  P("Voici la sortie réelle de `verifier-poste.ps1` sur le poste de référence, le 13/12/2026. Chaque ligne compare la valeur attendue (dans `versions.json`) à la valeur trouvée sur le poste."),
  code([
    "Statut Composant                                  Attendu                    Trouvé",
    "------------------------------------------------------------------------------------------",
    "OK     PHP : exécutable utilisé                   C:\\Php84\\php.exe           C:\\Php84\\php.exe",
    "OK     PHP : empreinte de php.exe                 identique à la référence   identique",
    "OK     PHP : version                              8.5.8                      8.5.8",
    "OK     PHP : variante                             NTS                        NTS",
    "OK     PHP : contenu de php.ini                   identique                  identique",
    "OK     PHP : extensions requises                  11 chargées                toutes chargées",
    "OK     Pilote PHP : pdo_sqlsrv                    5.13.1                     5.13.1",
    "OK     Empreinte : composer.phar                  identique à la référence   identique",
    "OK     Symfony CLI                                5.15.1                     5.15.1",
    "OK     ODBC Driver 18 for SQL Server              18.7.1.1                   18.7.1.1",
    "OK     SQL Server : version                       17.0.1165.4                17.0.1165.4",
    "OK     SQL Server : classement                    French_CI_AS               French_CI_AS",
    "OK     SQL Server : mode mixte                    activé                     activé",
    "OK     symfony check:requirements                 OK                         OK",
    "   … (extrait : 26 contrôles au total)",
    "------------------------------------------------------------------------------------------",
    "POSTE CONFORME : 26 contrôles, 0 écart",
  ], "Sortie de verifier-poste.ps1 (extrait)"),
  gap(),
  P("Le contrôle de SQL Server passe par **PHP et le pilote `pdo_sqlsrv`**, exactement comme le fera l'application : s'il réussit, l'application saura se connecter."),
  P("Statuts possibles : **OK** (vert) conforme · **ECART** (rouge) à corriger · **INFO** (orange) composant optionnel absent ou différent, non bloquant.")
);

// 7
k.push(
  H1("7. Ce qui a été vérifié — et ce qui ne l'a pas été", true),
  P("Par transparence, voici l'état exact des vérifications au 13/12/2026."),
  table(
    ["Vérification", "Méthode", "Résultat"],
    [
      ["Archive PHP 8.5.8 NTS officielle = votre `C:\\Php84`", "Téléchargement puis comparaison de **tous** les fichiers par empreinte", "✔ Identique (0 fichier différent)"],
      ["Pilotes SQL Server 5.13.1 officiels = les vôtres", "Téléchargement + empreintes SHA-256", "✔ Identiques"],
      ["Composer 2.8.12 officiel = le vôtre", "Téléchargement + empreinte SHA-256", "✔ Identique"],
      ["Adresses de téléchargement (PHP, Composer, Node, Symfony CLI, pilotes)", "Requête HTTP sur chaque adresse", "✔ Toutes disponibles"],
      ["Versions exactes disponibles dans winget (VC++, Git, ODBC 18, SSMS 22)", "`winget show --versions`", "✔ Toutes disponibles"],
      ["`verifier-poste.ps1`", "Exécuté sur le poste de référence", "✔ 26 contrôles, 0 écart"],
      ["`installer-projet.ps1`", "Exécuté sur le poste de référence", "✔ « Projet prêt »"],
      ["Syntaxe de `installer-poste.ps1`", "Analyseur PowerShell", "✔ Aucune erreur"],
      ["**Exécution complète de `installer-poste.ps1`**", "Nécessite un Windows vierge", "⚠ Non testé"],
      ["Installation silencieuse par winget de l'ODBC et de SSMS", "Nécessite un Windows vierge", "⚠ Non testé"],
    ],
    [3800, 3400, 2438]
  ),
  gap(),
  H2("7.1 Comment lever la dernière incertitude"),
  P("Windows 11 Pro for Workstations inclut **Windows Sandbox** : un Windows vierge et jetable, qui s'ouvre dans une fenêtre et s'efface entièrement à sa fermeture. C'est l'endroit idéal pour tester `installer-poste.ps1` sans aucun risque pour votre poste. La fonctionnalité est actuellement **désactivée** ; son activation demande des droits administrateur et un redémarrage."),
  callout("Différence connue et assumée :", "sur votre poste, la Symfony CLI a été installée par **Scoop** ; le script l'installe directement dans `C:\\symfony-cli`. L'emplacement diffère, mais la version (5.15.1) et le comportement sont identiques. C'est la version que contrôle le script.", C.info)
);

// 8
k.push(
  H1("8. Règles de maintenance", true),
  P("Une copie conforme n'est possible que si la référence reste **à jour**. Trois règles :"),
  ...steps([
    "**Un outil est mis à jour sur le poste de référence ?** Mettez à jour `versions.json` (version, adresse, empreinte), puis relancez `verifier-poste.ps1` jusqu'à 0 écart.",
    "**`php.ini` est modifié ?** Recopiez-le dans `outils/poste/php.ini`. Le contrôle signale de toute façon la différence.",
    "**Le projet gagne une étape d'installation** (base de données, Tailwind…) ? Elle est ajoutée à `installer-projet.ps1` **dans la même étape**. C'est ce que nous ferons systématiquement.",
  ]),
  gap(),
  callout("Réflexe à adopter :", "`verifier-poste.ps1` est le premier outil à lancer dès qu'un comportement diffère entre deux postes. Dans la majorité des cas, il désigne directement la cause.", C.accent)
);

save(makeDoc({ title: "Guide 01 — Transférer le projet sur un autre PC", footer: "Bijoux Web — Guide 01 : Transfert", children: k }), out);
