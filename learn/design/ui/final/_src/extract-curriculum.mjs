// Reads learn/design/curriculum/<track>.md and writes curriculum.json next to this file.
// Run once after the curriculum changes: node _src/extract-curriculum.mjs
// Every lesson count, minute and prerequisite on every screen comes from that JSON.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { loadLabIds } from "../../../curriculum/_check/parse.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const CUR = join(here, "../../../curriculum");

// Study order of tracks, with phase, from curriculum/phases-0-3-summary.md, phases-6-9-summary.md and decisions.md.
const TRACKS = [
  ["start", 0, "How this school works", "Start"],
  ["math", 1, "Math for ML", "Math"],
  ["code", 1, "Numerical programming", "Code"],
  ["ml", 2, "Learning from data", "ML"],
  ["dl", 3, "Neural networks", "Neural nets"],
  ["tf", 4, "Transformers", "Transformers"],
  ["llm", 4, "Training LLMs", "LLMs"],
  ["eng", 5, "Building with models", "AI eng."],
  ["evals", 5, "Evaluation", "Evals"],
  ["sec", 5, "AI application security", "Security"],
  ["gen", 6, "Generative models", "Generative"],
  ["mm", 6, "Vision and multimodal", "Multimodal"],
  ["rl", 6, "Reinforcement learning", "RL"],
  ["sys", 7, "ML systems", "Systems"],
  ["inf", 7, "Inference engineering", "Inference"],
  ["safety", 8, "Safety and interpretability", "Safety"],
  ["research", 8, "Research skills", "Research"],
  ["career", 9, "Getting hired and getting great", "Career"],
];

// A Lab field can quote code (`1e8`, `mse`): only an id with a spec in labs.md counts as a lab.
const LABS = loadLabIds();
const isLab = (id) => (typeof LABS.has === "function" ? LABS.has(id) : id in LABS);
const tracks = [];
const missingFiles = [];
for (const [id, phase, name, short] of TRACKS) {
  const f = join(CUR, `${id}.md`);
  if (!existsSync(f)) { missingFiles.push(id); continue; }
  const src = readFileSync(f, "utf8");
  const blocks = src.split(/\n(?=### `)/).slice(1);
  const lessons = [];
  for (const b of blocks) {
    const body = b.split(/\n## /)[0];
    const h = body.match(/^### `([^`]+)` — (.+)$/m);
    if (!h) continue;
    // join continuation lines of "- Field:" items
    const fields = {};
    let cur = null;
    for (const line of body.split("\n").slice(1)) {
      const m = line.match(/^- ([A-Z][A-Za-z ]+?): ?(.*)$/);
      if (m) { cur = m[1]; fields[cur] = m[2]; }
      else if (cur && /^\s{2,}\S/.test(line)) fields[cur] += " " + line.trim();
      else if (/^\S/.test(line)) cur = null;
    }
    const mins = (fields.Minutes || "").match(/read (\d+) · practice (\d+)/);
    const bm = fields.Build && !/^none/i.test(fields.Build.trim()) ? [...fields.Build.matchAll(/(?:~|Est\.?|about)\s*(\d+(?:\.\d+)?)\s*(h|min)\b/gi)].pop() : null;
    const build = bm ? Math.round(+bm[1] * (bm[2].toLowerCase() === "h" ? 60 : 1)) : 0;
    const prereq = [...(fields.Prerequisites || "").matchAll(/`([a-z]+\.[a-z0-9-]+)`/g)].map((x) => x[1]);
    const lab = [...(fields.Lab || "").matchAll(/`([a-z0-9-]+)`/g)].map((x) => x[1]).find(isLab) ?? null;
    const objText = [...body.matchAll(/^\s+- O\d+: ([\s\S]*?)(?=\n\s+- O\d+:|\n- [A-Z])/gm)].map((x) => x[1].replace(/\s+/g, " ").trim());
    const objectives = objText.length;
    const q1 = body.match(/^\s+1\. Q: ([\s\S]*?) →/m)?.[1].replace(/\s+/g, " ").trim() ?? "";
    const steps = (body.match(/^\s+\d+\. Q:/gm) || []).length;
    lessons.push({
      id: h[1], title: h[2].trim(), path: (fields.Path || "spine").trim(),
      read: mins ? +mins[1] : 0, practice: mins ? +mins[2] : 0, build,
      prereq, lab, objectives, objText, steps, q1,
      promise: (fields.Promise || "").trim(),
    });
  }
  tracks.push({ id, phase, name, short, lessons });
}
const ids = new Set(tracks.flatMap((t) => t.lessons.map((l) => l.id)));
const dangling = [...new Set(tracks.flatMap((t) => t.lessons.flatMap((l) => l.prereq.filter((p) => !ids.has(p)))))].sort();
writeFileSync(join(here, "curriculum.json"), JSON.stringify({ source: "learn/design/curriculum/*.md", missingFiles, dangling, tracks }, null, 1));
console.log(`tracks ${tracks.length}, lessons ${ids.size}, missing files: ${missingFiles.join(", ") || "none"}, dangling prerequisites: ${dangling.length}`);
console.log(dangling.join(" "));
