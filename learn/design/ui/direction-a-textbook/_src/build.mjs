// Build the static mockups: node _src/build.mjs [page ...]
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const out = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = {
  lesson: async () => (await import("./lesson.mjs")).lessonPage(),
  "lesson-start": async () => (await import("./lesson-start.mjs")).lessonStartPage(),
  lab: async () => (await import("./lab.mjs")).labPage(),
  landing: async () => (await import("./landing.mjs")).landingPage(),
  today: async () => (await import("./today.mjs")).todayPage(),
  map: async () => (await import("./map.mjs")).mapPage(),
  track: async () => (await import("./track.mjs")).trackPage(),
  review: async () => (await import("./review.mjs")).reviewPage(),
  exam: async () => (await import("./exam.mjs")).examPage(),
  progress: async () => (await import("./progress.mjs")).progressPage(),
};
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(pages);
for (const k of want) {
  const html = await pages[k]();
  writeFileSync(join(out, `${k}.html`), html);
  console.log(`${k}.html ${(html.length / 1024).toFixed(1)} KB`);
}
