// node _src/build.mjs — writes every page into final/. One dataset (data.mjs), one name (lib.mjs NAME).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const out = join(dirname(fileURLToPath(import.meta.url)), "..");
const mods = ["p-lesson", "p-today", "p-map", "p-review", "p-exam", "p-progress", "p-start", "p-settings", "p-lab", "p-misc"];
const pages = {};
for (const m of mods) {
  try { const mod = await import(`./${m}.mjs`); Object.assign(pages, mod.PAGES || {}); }
  catch (e) { if (e.code === "ERR_MODULE_NOT_FOUND" && String(e.message).includes(`${m}.mjs`)) continue; throw e; }
}
const lesson = await import("./p-lesson.mjs");
Object.assign(pages, {
  "lesson-start": lesson.lessonStartPage,
  lesson: lesson.lessonPage,
  selfmatch: lesson.selfMatchPage,
  "lesson-close": () => lesson.lessonClosePage(),
  "lesson-close-completed": () => lesson.lessonClosePage({ completedOnly: true }),
  "states-lesson": lesson.lessonStatesPage,
});
const only = process.argv.slice(2);
let n = 0;
for (const [name, fn] of Object.entries(pages)) {
  if (only.length && !only.includes(name)) continue;
  writeFileSync(join(out, `${name}.html`), fn());
  n++;
}
console.log(`${n} pages written`);
export const PAGE_NAMES = Object.keys(pages);
writeFileSync(join(out, "_src", "pages.json"), JSON.stringify(Object.keys(pages)));
