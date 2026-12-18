// Contrast and colour-vision check of the token pairs in ../tokens.css.
// node _src/check-contrast.mjs  → prints Markdown tables used in README.md, exits 1 on a failure.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../tokens.css"), "utf8");
const block = (re) => Object.fromEntries([...css.match(re)[1].matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const light = block(/:root \{([\s\S]*?)\n\}/);
const dark = { ...light, ...block(/:root\[data-theme="dark"\] \{([\s\S]*?)\n\}/) };

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
export const ratio = (a, b) => { const x = L(hex(a)), y = L(hex(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// [foreground, background, minimum, use]
const PAIRS = [
  ["ink", "paper", 4.5, "body text"], ["ink", "paper-sunk", 4.5, "text on code, inputs, bands"], ["ink", "paper-raised", 4.5, "text in fields, dialogs"],
  ["ink-2", "paper", 4.5, "secondary text"], ["ink-2", "paper-sunk", 4.5, "secondary text on sunk"], ["ink-2", "paper-raised", 4.5, "secondary text in dialogs"],
  ["ink-3", "paper", 4.5, "labels, metadata, struck options"], ["ink-3", "paper-sunk", 4.5, "labels on sunk"], ["ink-3", "paper-raised", 4.5, "placeholders, dialog labels"], ["ink-3", "pen-wash", 4.5, "metadata on the learner's wash"],
  ["pen", "paper", 4.5, "the learner's answers"], ["pen", "paper-sunk", 4.5, "answers on sunk"], ["pen", "paper-raised", 4.5, "answers in fields"], ["pen", "pen-wash", 4.5, "pen on its wash"],
  ["on-pen", "pen", 4.5, "primary button"],
  ["right", "paper", 4.5, "grader: correct"], ["right", "right-wash", 4.5, "correct on its wash"], ["wrong", "paper", 4.5, "grader: wrong; errors"], ["wrong", "wrong-wash", 4.5, "wrong on its wash"], ["wrong", "paper-sunk", 4.5, "unstable-range label in a lab"],
  ["ink", "mark", 4.5, "text on the highlighter"], ["ink", "pen-wash", 4.5, "text on the learner's wash"],
  ["rule-strong", "paper", 3, "control borders, radio rings, glyph outlines"], ["rule-strong", "paper-sunk", 3, "borders on sunk"], ["rule-strong", "paper-raised", 3, "field borders"],
  ["pen", "paper", 3, "focus ring, learner marks on plots"], ["ink-3", "paper", 3, "axis lines and ticks"], ["wrong", "paper", 3, "hatched unstable range"],
];

let fail = 0;
const rows = PAIRS.map(([f, b, min, use]) => {
  const l = ratio(light[f], light[b]), d = ratio(dark[f], dark[b]);
  if (l < min || d < min) fail++;
  return `| \`${f}\` on \`${b}\` | ${use} | ${min}:1 | ${l.toFixed(2)} | ${d.toFixed(2)} |`;
});

// Colour vision: Machado, Oliveira & Fernandes (2009) matrices at severity 1.0, applied in linear RGB.
const M = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
const toOklab = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const sim = (h, mx) => { const c = hex(h).map(lin); return mx ? mx.map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))) : c; };
const dE = (a, b, mx) => { const x = toOklab(sim(a, mx)), y = toOklab(sim(b, mx)); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100; };
// Pairs that carry meaning, and the second channel each one also has.
const MEANING = [
  ["pen", "ink", "learner vs book", "pen italic, the YOU label"],
  ["right", "wrong", "correct vs wrong", "✓ / ✕ and the words CORRECT / YOUR ANSWER"],
  ["right", "ink", "correct mark vs text", "✓ glyph"],
  ["wrong", "ink", "wrong mark vs text", "✕ glyph, misconception label"],
  ["pen", "wrong", "prediction vs unstable range", "dashed line vs hatching"],
  ["pen", "right", "learner mark vs correct", "position and label"],
];
const cvd = MEANING.map(([a, b, what, second]) => {
  const cell = (pal) => ["", ...Object.values(M)].map((mx) => dE(pal[a], pal[b], mx || null).toFixed(0)).join(" / ");
  return `| \`${a}\` vs \`${b}\` | ${what} | ${cell(light)} | ${cell(dark)} | ${second} |`;
});

console.log("| Pair | Use | Needs | Light | Dark |\n| --- | --- | --: | --: | --: |\n" + rows.join("\n"));
console.log("\nΔE in OKLab ×100: normal / deuteranopia / protanopia / tritanopia (under 10 is hard to tell apart)\n");
console.log("| Pair | Meaning | Light | Dark | Second channel |\n| --- | --- | --- | --- | --- |\n" + cvd.join("\n"));
if (fail) { console.error(`${fail} pair(s) below their minimum`); process.exit(1); }
