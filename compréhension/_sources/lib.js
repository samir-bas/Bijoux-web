// Bibliothèque de mise en forme commune aux comptes rendus du projet Bijoux Web.
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, HeadingLevel, BorderStyle, ShadingType, LevelFormat, Footer,
  PageNumber, TableOfContents, PageBreak, VerticalAlign,
} = require("docx");

const FONT = "Calibri";
const MONO = "Consolas";
const W = 9638; // largeur utile A4, marges 2 cm (DXA)
const C = { primary: "1F3A5F", accent: "B8893B", line: "D1D5DB", ok: "15803D", warn: "B45309", info: "1D4ED8", danger: "B91C1C", muted: "6B7280" };

const thin = { style: BorderStyle.SINGLE, size: 4, color: C.line };
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };
const noBorders = { top: none, bottom: none, left: none, right: none };

// Mini-balisage : **gras**, `code`
function runs(input, base = {}) {
  const out = [];
  for (const p of String(input).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean)) {
    if (p.startsWith("**")) out.push(new TextRun({ text: p.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (p.startsWith("`")) out.push(new TextRun({ text: p.slice(1, -1), font: MONO, size: 20, color: "9F1239", ...base }));
    else out.push(new TextRun({ text: p, font: FONT, ...base }));
  }
  return out;
}

const P = (t, o = {}) => new Paragraph({ children: runs(t), spacing: { after: 120, line: 288 }, ...o });
const H1 = (t, pageBreak = false) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: pageBreak, children: [new TextRun({ text: t })] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t })] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: t })] });
const B = (t) => new Paragraph({ numbering: { reference: "bul", level: 0 }, children: runs(t), spacing: { after: 60, line: 276 } });
// Liste numérotée : chaque "instance" redémarre à 1
const N = (t, instance = 1) => new Paragraph({ numbering: { reference: "num", level: 0, instance }, children: runs(t), spacing: { after: 70, line: 276 } });
const gap = (n = 120) => new Paragraph({ spacing: { after: n }, children: [] });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

function cell(content, width, o = {}) {
  const paras = (Array.isArray(content) ? content : [content]).map((c) =>
    typeof c === "string"
      ? new Paragraph({ children: runs(c, { size: o.size || 20, bold: o.bold, color: o.color }), alignment: o.align, spacing: { after: 40 } })
      : c
  );
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: o.borders || borders,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
    columnSpan: o.span,
    children: paras,
  });
}

// Tableau standard ; une cellule commençant par ✔ est en vert gras, ⚠ en orange gras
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
          const s = typeof c === "string" ? c : "";
          const color = s.startsWith("✔") ? C.ok : s.startsWith("⚠") ? C.warn : undefined;
          return cell(c, widths[i], { fill: ri % 2 ? "F9FAFB" : undefined, bold: !!color, color });
        }),
      })),
    ],
  });
}

function boxed(children, leftColor, fill) {
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: [W],
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({
      width: { size: W, type: WidthType.DXA },
      borders: { top: thin, bottom: thin, right: thin, left: { style: BorderStyle.SINGLE, size: 28, color: leftColor } },
      shading: { type: ShadingType.CLEAR, fill, color: "auto" },
      margins: { top: 100, bottom: 100, left: 180, right: 140 },
      children,
    })] })],
  });
}

// Bloc de code (fond sombre). Les lignes commençant par # sont des commentaires.
function code(lines, title) {
  const kids = [];
  if (title) kids.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: title, font: FONT, size: 17, bold: true, color: "FBBF24" })] }));
  for (const l of lines) {
    const comment = l.trim().startsWith("#") || l.trim().startsWith(";");
    kids.push(new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: l || " ", font: MONO, size: 19, color: comment ? "94A3B8" : "E2E8F0" })] }));
  }
  return boxed(kids, C.accent, "1E293B");
}

function callout(label, text, color) {
  const lines = Array.isArray(text) ? text : [text];
  return boxed(lines.map((t, i) => new Paragraph({ spacing: { after: i === lines.length - 1 ? 0 : 60 }, children: [
    ...(i === 0 ? [new TextRun({ text: label + " ", bold: true, color, font: FONT })] : []),
    ...runs(t),
  ] })), color, "FAFAF9");
}

// Grille de cases colorées (cartes) : items = [{n, title, sub, fill}]
function cardGrid(items, cols, caption) {
  const cw = Math.floor((W - 320) / cols);
  const rows = [];
  for (let i = 0; i < items.length; i += cols) {
    const slice = items.slice(i, i + cols);
    while (slice.length < cols) slice.push(null);
    rows.push(new TableRow({ cantSplit: true, children: slice.map((it) => new TableCell({
      width: { size: cw, type: WidthType.DXA },
      borders: { top: { style: BorderStyle.SINGLE, size: 18, color: "FFFFFF" }, bottom: { style: BorderStyle.SINGLE, size: 18, color: "FFFFFF" }, left: { style: BorderStyle.SINGLE, size: 18, color: "FFFFFF" }, right: { style: BorderStyle.SINGLE, size: 18, color: "FFFFFF" } },
      shading: it ? { type: ShadingType.CLEAR, fill: it.fill, color: "auto" } : undefined,
      margins: { top: 100, bottom: 100, left: 120, right: 120 },
      verticalAlign: VerticalAlign.CENTER,
      children: it ? [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [new TextRun({ text: it.n, bold: true, size: 26, color: "FFFFFF", font: FONT })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [new TextRun({ text: it.title, bold: true, size: 19, color: "FFFFFF", font: FONT })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: it.sub, size: 16, color: "F1F5F9", font: FONT })] }),
      ] : [new Paragraph({ children: [] })],
    })) }));
  }
  const grid = new Table({ width: { size: cw * cols, type: WidthType.DXA }, columnWidths: Array(cols).fill(cw), alignment: AlignmentType.CENTER, rows });
  return figure([grid], caption);
}

// Pile verticale de couches reliées par des flèches : layers = [{title, sub, fill}]
function stack(layers, caption, width = 7000) {
  const rows = [];
  layers.forEach((l, i) => {
    if (i) rows.push(new TableRow({ children: [new TableCell({ width: { size: width, type: WidthType.DXA }, borders: noBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: "▼", size: 22, color: C.accent })] })] })] }));
    rows.push(new TableRow({ cantSplit: true, children: [new TableCell({
      width: { size: width, type: WidthType.DXA }, borders: noBorders,
      shading: { type: ShadingType.CLEAR, fill: l.fill, color: "auto" },
      margins: { top: 110, bottom: 110, left: 150, right: 150 },
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [new TextRun({ text: l.title, bold: true, size: 23, color: "FFFFFF", font: FONT })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: l.sub, size: 18, color: "FFFFFF", font: FONT })] }),
      ],
    })] }));
  });
  return figure([new Table({ width: { size: width, type: WidthType.DXA }, columnWidths: [width], alignment: AlignmentType.CENTER, rows })], caption);
}

function figure(inner, caption) {
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({
    width: { size: W, type: WidthType.DXA }, borders,
    margins: { top: 160, bottom: 160, left: 160, right: 160 },
    children: [...inner, new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 0 }, children: [new TextRun({ text: caption, italics: true, size: 18, color: C.muted, font: FONT })] })],
  })] })] });
}

// Page de titre + fiche d'identité + sommaire
function cover({ kicker = "PROJET BIJOUX WEB", title, subtitle, meta }) {
  return [
    new Paragraph({ spacing: { before: 1200, after: 120 }, children: [new TextRun({ text: kicker, bold: true, size: 22, color: C.accent, font: FONT, characterSpacing: 60 })] }),
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: title })] }),
    new Paragraph({ spacing: { after: 360 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.accent, space: 8 } }, children: [new TextRun({ text: subtitle, size: 26, color: "4B5563", font: FONT })] }),
    table(["Information", "Valeur"], meta, [2600, 7038]),
    pageBreak(),
    new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: "Sommaire", bold: true, size: 32, color: C.primary, font: FONT })] }),
    new TableOfContents("Sommaire", { hyperlink: true, headingStyleRange: "1-2" }),
    pageBreak(),
  ];
}

function makeDoc({ title, footer, children }) {
  const hs = (id, name, size, color, before, after, lvl) => ({ id, name, basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true, keepLines: true, outlineLevel: lvl } });
  return new Document({
    creator: "Tech lead — Projet Bijoux Web",
    title,
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: FONT, size: 22 } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 52, bold: true, color: C.primary }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
        hs("Heading1", "Heading 1", 32, C.primary, 360, 140, 0),
        hs("Heading2", "Heading 2", 26, "334E7A", 260, 100, 1),
        hs("Heading3", "Heading 3", 23, "4B5563", 200, 80, 2),
      ],
    },
    numbering: { config: [
      { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      { reference: "num", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 340 } } } }] },
    ] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
        new TextRun({ text: footer + " — Page ", size: 18, color: C.muted, font: FONT }),
        new TextRun({ children: [PageNumber.CURRENT], size: 18, color: C.muted, font: FONT }),
      ] })] }) },
      children,
    }],
  });
}

async function save(doc, out) {
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(out, buf);
  console.log("OK", out, buf.length, "octets");
}

module.exports = { C, W, P, H1, H2, H3, B, N, gap, pageBreak, table, code, callout, cardGrid, stack, figure, cover, makeDoc, save, runs };
