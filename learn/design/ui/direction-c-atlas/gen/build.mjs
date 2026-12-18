// node gen/build.mjs [page...] — writes the mockups next to this folder.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "..");
const all = ["map", "landing", "today", "track", "lesson", "lesson-start", "lab", "review", "exam", "progress"];
const want = process.argv.slice(2).length ? process.argv.slice(2) : all;
for (const name of want) {
  const f = path.join(here, "pages", name + ".mjs");
  if (!fs.existsSync(f)) { console.log("skip", name); continue; }
  const mod = await import(f);
  const html = mod.default();
  fs.writeFileSync(path.join(out, name + ".html"), html);
  console.log("wrote", name + ".html", (html.length / 1024).toFixed(0) + " KB");
}
