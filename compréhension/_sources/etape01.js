const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, HeadingLevel, BorderStyle, ShadingType, LevelFormat, Footer,
  PageNumber, TableOfContents, PageBreak, VerticalAlign,
} = require("docx");

const FONT = "Calibri";
const MONO = "Consolas";
const W = 9638; // content width A4 with 2cm margins (DXA)
const C = { primary: "1F3A5F", accent: "B8893B", grey: "F3F4F6", line: "D1D5DB", ok: "15803D", warn: "B45309", info: "1D4ED8" };

// ---------- helpers ----------
function runs(input, base = {}) {
  // "**gras**" and "`code`" mini-markup
  const out = [];
  const parts = String(input).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  for (const p of parts) {
    if (p.startsWith("**")) out.push(new TextRun({ text: p.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (p.startsWith("`")) out.push(new TextRun({ text: p.slice(1, -1), font: MONO, size: 20, color: "9F1239", ...base }));
    else out.push(new TextRun({ text: p, font: FONT, ...base }));
  }
  return out;
}
const P = (t, o = {}) => new Paragraph({ children: runs(t), spacing: { after: 120, line: 288 }, ...o });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t })] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t })] });
const B = (t) => new Paragraph({ numbering: { reference: "bul", level: 0 }, children: runs(t), spacing: { after: 60, line: 276 } });
const N = (t) => new Paragraph({ numbering: { reference: "num", level: 0 }, children: runs(t), spacing: { after: 60, line: 276 } });
const gap = (n = 120) => new Paragraph({ spacing: { after: n }, children: [] });

const thin = { style: BorderStyle.SINGLE, size: 4, color: C.line };
const borders = { top: thin, bottom: thin, left: thin, right: thin };

function cell(content, width, o = {}) {
  const paras = (Array.isArray(content) ? content : [content]).map((c) =>
    typeof c === "string"
      ? new Paragraph({ children: runs(c, { size: o.size || 20, bold: o.bold, color: o.color }), alignment: o.align, spacing: { after: 40 } })
      : c
  );
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
    columnSpan: o.span,
    children: paras,
  });
}

function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], { fill: C.primary, bold: true, color: "FFFFFF" })) }),
      ...rows.map((r, ri) => new TableRow({
        cantSplit: true,
        children: r.map((c, i) => {
          const isStatus = typeof c === "string" && c.startsWith("✔");
          return cell(c, widths[i], { fill: ri % 2 ? "F9FAFB" : undefined, bold: isStatus, color: isStatus ? C.ok : undefined });
        }),
      })),
    ],
  });
}

function code(lines) {
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: [W],
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({
      width: { size: W, type: WidthType.DXA },
      borders: { top: thin, bottom: thin, right: thin, left: { style: BorderStyle.SINGLE, size: 24, color: C.accent } },
      shading: { type: ShadingType.CLEAR, fill: "1E293B", color: "auto" },
      margins: { top: 100, bottom: 100, left: 180, right: 140 },
      children: lines.map((l) => new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: l || " ", font: MONO, size: 19, color: l.startsWith("#") ? "94A3B8" : "E2E8F0" })] })),
    })] })],
  });
}

function callout(label, text, color) {
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: [W],
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({
      width: { size: W, type: WidthType.DXA },
      borders: { top: thin, bottom: thin, right: thin, left: { style: BorderStyle.SINGLE, size: 28, color } },
      shading: { type: ShadingType.CLEAR, fill: "FAFAF9", color: "auto" },
      margins: { top: 100, bottom: 100, left: 180, right: 140 },
      children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: label + " ", bold: true, color, font: FONT }), ...runs(text)] })],
    })] })],
  });
}

// ---- layered architecture diagram (native table) ----
function layer(title, sub, fill, txt = "FFFFFF") {
  return new TableRow({ cantSplit: true, children: [new TableCell({
    width: { size: 7000, type: WidthType.DXA },
    borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
    shading: { type: ShadingType.CLEAR, fill, color: "auto" },
    margins: { top: 110, bottom: 110, left: 150, right: 150 },
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [new TextRun({ text: title, bold: true, size: 23, color: txt, font: FONT })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: sub, size: 18, color: txt, font: FONT })] }),
    ],
  })] });
}
function arrow() {
  return new TableRow({ children: [new TableCell({
    width: { size: 7000, type: WidthType.DXA },
    borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: "▼", size: 22, color: C.accent })] })],
  })] });
}
function architecture() {
  const t = new Table({
    width: { size: 7000, type: WidthType.DXA }, columnWidths: [7000], alignment: AlignmentType.CENTER,
    rows: [
      layer("Navigateur de l'utilisateur", "Pages HTML + Tailwind CSS v4 + composants Symfony UX Toolkit", "0F766E"),
      arrow(),
      layer("Symfony 7.4 (PHP 8.5)", "Routes · Contrôleurs · Formulaires · Sécurité · Templates Twig", C.primary),
      arrow(),
      layer("Doctrine ORM / DBAL", "Entités PHP ⇄ tables SQL (clients, articles, ventes…)", "334E7A"),
      arrow(),
      layer("pdo_sqlsrv + ODBC Driver 18", "Pilote qui permet à PHP de parler à SQL Server", "5B6B82"),
      arrow(),
      layer("SQL Server 2025 (localhost)", "Base de données de la bijouterie", C.accent),
    ],
  });
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ children: [new TableCell({
    width: { size: W, type: WidthType.DXA },
    borders: { top: thin, bottom: thin, left: thin, right: thin },
    shading: { type: ShadingType.CLEAR, fill: "FFFFFF", color: "auto" },
    margins: { top: 160, bottom: 160, left: 160, right: 160 },
    children: [t, new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 0 }, children: [new TextRun({ text: "Figure 1 — Architecture cible du projet (de l'écran à la base de données)", italics: true, size: 18, color: "6B7280", font: FONT })] })],
  })] })] });
}

// ---------- document ----------
const children = [];

// Title block
children.push(
  new Paragraph({ spacing: { before: 1200, after: 120 }, children: [new TextRun({ text: "PROJET BIJOUX WEB", bold: true, size: 22, color: C.accent, font: FONT, characterSpacing: 60 })] }),
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: "Étape 1 — Cadrage et vérification de l'environnement" })] }),
  new Paragraph({ spacing: { after: 360 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.accent, space: 8 } }, children: [new TextRun({ text: "Migration d'une application VFP de gestion de bijouterie vers Symfony 7.4", size: 26, color: "4B5563", font: FONT })] }),
  table(
    ["Information", "Valeur"],
    [
      ["Date", "13 décembre 2026"],
      ["Rôle du lecteur", "Développeur — exécute les instructions pas à pas"],
      ["Rôle de Claude", "Tech lead — conçoit, explique, documente"],
      ["Dossier du projet", "`c:\\samir\\Ali\\DEV\\Bijoux_Web` (vide à ce stade)"],
      ["Statut de l'étape", "✔ Terminée — environnement validé, aucune installation nécessaire"],
    ],
    [2600, 7038]
  ),
  gap(240),
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: "Sommaire" })] }),
  new TableOfContents("Sommaire", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({ children: [new PageBreak()] })
);

// 1
children.push(
  H1("1. Objectif de cette étape"),
  P("Avant d'écrire la moindre ligne de code, un tech lead vérifie trois choses : **ce que l'on construit**, **avec quels outils**, et **que la machine est prête**. Cette étape sert exactement à cela. Elle évite les mauvaises surprises plus tard (extension manquante, mauvaise version, base inaccessible) qui font perdre des heures."),
  P("À la fin de cette étape, vous savez :"),
  B("pourquoi chaque technologie a été choisie et ce qu'elle apporte ;"),
  B("comment les différentes briques s'empilent (schéma d'architecture) ;"),
  B("que votre poste est **déjà conforme** pour démarrer ;"),
  B("quelle est la feuille de route des étapes suivantes.")
);

// 2
children.push(
  H1("2. Le contexte : de VFP à Symfony"),
  P("Visual FoxPro (VFP) est un environnement de développement ancien, à la fois langage, interface et moteur de base de données (fichiers `.dbf`). Il n'est plus maintenu par Microsoft. Le but du projet est de **reconstruire la gestion de la bijouterie sous forme d'application web moderne**, en conservant le savoir-faire métier de l'application existante."),
  P("Nous n'allons pas « convertir » le code VFP ligne à ligne : ce serait reproduire de vieux défauts dans une nouvelle technologie. Nous allons **comprendre le métier** à partir de vos captures d'écran et de votre code, puis le **reconstruire proprement**. Voici comment les éléments VFP se traduisent :"),
  table(
    ["Élément VFP", "Équivalent dans le nouveau projet", "Commentaire"],
    [
      ["Formulaires (`.scx`)", "Pages Twig + composants UX Toolkit", "Chaque écran VFP devient une page web"],
      ["Tables (`.dbf`)", "Tables SQL Server + entités Doctrine", "Le modèle de données sera repensé et normalisé"],
      ["Programmes (`.prg`) et classes", "Services PHP et contrôleurs Symfony", "La logique métier est isolée et testable"],
      ["Rapports (`.frx`)", "Pages imprimables / export PDF", "Traité plus tard (factures, étiquettes, états)"],
      ["Menus VFP", "Navigation Twig + rôles de sécurité", "Droits d'accès gérés par Symfony Security"],
    ],
    [2500, 3500, 3638]
  ),
  gap(),
  callout("Principe directeur :", "on avance **écran par écran**. Vous me montrez une capture et le code VFP correspondant, nous en déduisons les règles métier, puis nous construisons l'équivalent web.", C.accent)
);

// 3
children.push(
  H1("3. La stack technique et ses raisons"),
  table(
    ["Brique", "Rôle", "Pourquoi ce choix"],
    [
      ["**Symfony 7.4**", "Framework PHP : routage, formulaires, sécurité, injection de dépendances", "Version **LTS** (support long terme) : stable pendant plusieurs années, idéale pour une application métier durable"],
      ["**Twig**", "Moteur de templates (le HTML des pages)", "Installé avec Symfony ; syntaxe claire, échappement automatique contre les failles XSS"],
      ["**Tailwind CSS v4**", "Mise en forme par classes utilitaires", "Pas de fichiers CSS à maintenir à la main ; rendu cohérent ; la v4 est plus rapide et plus simple à configurer"],
      ["**Symfony UX Toolkit**", "Bibliothèque de composants d'interface prêts à l'emploi (boutons, tableaux, boîtes de dialogue…)", "Gain de temps énorme ; composants basés sur Twig + Tailwind, donc cohérents avec le reste"],
      ["**Doctrine ORM**", "Fait le lien entre les objets PHP et les tables SQL", "Standard de l'écosystème Symfony ; gère les migrations de schéma"],
      ["**SQL Server**", "Base de données", "Imposé par votre contexte ; robuste et déjà installé sur votre poste"],
    ],
    [2200, 3300, 4138]
  ),
  gap(),
  architecture(),
  gap(),
  P("**Comment lire ce schéma :** une demande part du haut (l'utilisateur clique dans son navigateur), traverse Symfony qui applique les règles métier, passe par Doctrine qui traduit les objets en requêtes SQL, puis arrive à SQL Server via le pilote. La réponse remonte par le même chemin. Chaque couche a **une seule responsabilité**, ce qui rend le code plus facile à comprendre et à corriger.")
);

// 4
children.push(
  H1("4. Vérification de l'environnement"),
  P("J'ai interrogé votre poste avec des commandes en lecture seule : rien n'a été installé ni modifié. Voici le résultat comparé aux exigences de Symfony 7.4."),
  table(
    ["Outil", "Version trouvée", "Exigence", "Statut"],
    [
      ["PHP", "8.5.8 (NTS, x64)", "8.2 minimum", "✔ OK"],
      ["Composer", "2.8.12", "2.x", "✔ OK"],
      ["Symfony CLI", "5.15.1", "Recommandé", "✔ OK"],
      ["Node.js / npm", "24.20.0 / 11.19.0", "Optionnel", "✔ OK"],
      ["Git", "2.49.0", "Recommandé", "✔ OK"],
      ["SQL Server", "2025 (17.0) Developer", "2017 et plus", "✔ OK"],
      ["Service SQL Server", "MSSQLSERVER — en cours d'exécution", "Démarré", "✔ OK"],
      ["Pilote ODBC", "ODBC Driver 17 et 18", "17 ou 18", "✔ OK"],
      ["Extension `pdo_sqlsrv`", "5.13.1", "Présente", "✔ OK"],
      ["Extension `sqlsrv`", "5.13.1", "Présente", "✔ OK"],
    ],
    [2400, 3300, 2138, 1800]
  ),
  gap(),
  H2("4.1 Les extensions PHP indispensables"),
  P("Symfony s'appuie sur des extensions PHP. Toutes celles qui sont requises sont chargées : `intl` (dates et nombres localisés), `mbstring` (accents et caractères spéciaux), `xml`, `ctype`, `iconv`, `openssl`, `curl`, `zip`, `fileinfo`. Les extensions `pdo_sqlsrv` et `sqlsrv` sont les **ponts entre PHP et SQL Server** : sans elles, l'application ne pourrait pas lire ni écrire dans la base."),
  H2("4.2 Le contrôle officiel de Symfony"),
  P("La commande suivante est le test de référence ; elle valide à elle seule la conformité du poste :"),
  code(["symfony check:requirements"]),
  gap(60),
  P("Résultat obtenu : **« Your system is ready to run Symfony projects »**, avec un seul avertissement facultatif (voir section 5)."),
  H2("4.3 Connexion à SQL Server"),
  P("Un test de connexion avec l'authentification Windows a bien répondu : le moteur est joignable sur `localhost`. Le détail de la connexion applicative (identifiants, chaîne de connexion) sera traité à l'étape 3.")
);

// 5
children.push(
  H1("5. Points d'attention relevés"),
  table(
    ["Sujet", "Constat", "Action prévue"],
    [
      ["Chiffrement ODBC 18", "Le pilote 18 chiffre la connexion par défaut et refuse un certificat serveur non reconnu (cas fréquent en local).", "Étape 3 : ajouter l'option `TrustServerCertificate=true` dans la connexion de développement."],
      ["`memory_limit` à 128 Mo", "Suffisant pour la console Symfony, mais Composer peut en demander davantage.", "Optionnel : passer à 512M dans `C:\\Php84\\php.ini` si Composer signale un manque de mémoire."],
      ["`realpath_cache_size`", "Symfony recommande au moins 5 Mo sous Windows pour de meilleures performances.", "Optionnel : `realpath_cache_size=5M` dans `php.ini`."],
      ["Dossier `Php84` / PHP 8.5", "Le dossier s'appelle `Php84` mais contient PHP 8.5.8.", "Aucune. Simple particularité de nommage, sans conséquence."],
      ["Fuseau horaire `UTC`", "`date.timezone` est à UTC.", "Rien à faire : on stocke en UTC et on affichera en heure locale côté application."],
    ],
    [2200, 3900, 3538]
  ),
  gap(),
  callout("À retenir :", "aucun de ces points n'est bloquant. Ils sont consignés ici pour que vous sachiez d'où viendra un éventuel comportement inattendu.", C.info)
);

// 6
children.push(
  H1("6. Feuille de route"),
  P("Voici le découpage prévu. Chaque étape donnera lieu à un compte rendu comme celui-ci ; l'ordre pourra s'adapter à ce que nous découvrirons dans votre application VFP."),
  table(
    ["N°", "Étape", "Ce que vous obtenez"],
    [
      ["1", "Cadrage et prérequis", "✔ Terminée — ce document"],
      ["2", "Création du squelette Symfony 7.4", "Projet qui démarre, structure expliquée"],
      ["3", "Connexion à SQL Server", "Doctrine relié à la base, première migration"],
      ["4", "Installation de Tailwind CSS v4", "Compilation du CSS, page de test stylée"],
      ["5", "Installation du UX Toolkit", "Premiers composants, gabarit de base (en-tête, menu)"],
      ["6", "Analyse de l'application VFP", "Inventaire des écrans, tables et règles métier"],
      ["7", "Modèle de données", "Entités et tables SQL Server issues des DBF"],
      ["8+", "Modules métier, écran par écran", "Clients, articles, ventes, stock… selon vos captures"],
    ],
    [800, 3800, 5038]
  )
);

// 7
children.push(
  H1("7. Prochaine étape"),
  P("**Étape 2 : créer le squelette Symfony 7.4.** Nous utiliserons la Symfony CLI pour générer un projet « web application » dans votre dossier vide `Bijoux_Web`. Je vous donnerai la commande exacte, le détail de chaque option, puis nous parcourrons ensemble l'arborescence générée (`src/`, `config/`, `templates/`, `public/`…) pour que chaque dossier ait un sens pour vous."),
  P("Rien à préparer de votre côté : l'environnement est prêt.")
);

// Glossary
children.push(
  H1("Annexe — Glossaire"),
  table(
    ["Terme", "Définition simple"],
    [
      ["LTS", "Long Term Support : version maintenue plusieurs années avec correctifs de sécurité."],
      ["Framework", "Socle de code réutilisable qui fournit la structure d'une application."],
      ["ORM", "Object-Relational Mapping : traduit des objets PHP en lignes de tables SQL, et inversement."],
      ["DBAL", "Couche d'accès à la base sous Doctrine : exécute les requêtes et masque les différences entre bases."],
      ["Twig", "Langage de templates : mélange HTML et petites instructions pour afficher des données."],
      ["Composer", "Gestionnaire de dépendances PHP : télécharge et met à jour les bibliothèques."],
      ["ODBC", "Standard Microsoft d'accès aux bases ; le pilote 18 est la version actuelle pour SQL Server."],
      ["DBF", "Format de fichier de table utilisé par VFP."],
    ],
    [2300, 7338]
  )
);

const doc = new Document({
  creator: "Tech lead — Projet Bijoux Web",
  title: "Étape 1 — Cadrage et vérification de l'environnement",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 52, bold: true, color: C.primary }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: C.primary }, paragraph: { spacing: { before: 360, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: "334E7A" }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      { reference: "num", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 340 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ text: "Bijoux Web — Étape 1 — Page ", size: 18, color: "6B7280", font: FONT }),
      new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "6B7280", font: FONT }),
    ] })] }) },
    children,
  }],
});

const out = process.argv[2];
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(out, buf); console.log("OK", out, buf.length); });
