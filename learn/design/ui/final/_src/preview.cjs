// node _src/preview.cjs — the curated viewport-sized previews in preview/ (deviceScaleFactor 1, each under 400 KB).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "preview");
const LIST = [
  ["01-landing", "landing", 1440, "light"],
  ["02-today", "today", 1440, "light"],
  ["03-map", "map", 1440, "dark"],
  ["04-lesson-start-phone", "lesson-start", 375, "light"],
  ["05-lesson-lab-at-q2", "lesson", 1440, "light", "#q2"],
  ["06-which-is-closest", "selfmatch", 1440, "dark"],
  ["07-lesson-close", "lesson-close", 1440, "light"],
  ["08-lab-2d", "lab", 1440, "dark"],
  ["09-lab-3d", "lab-3d", 1440, "light"],
  ["10-review-phone", "review", 375, "dark"],
  ["11-exam", "exam", 1440, "light"],
  ["12-exam-fail", "exam-fail", 1440, "light"],
  ["13-progress-calibration", "progress", 1440, "dark", "#c-h"],
  ["14-settings", "settings", 1440, "light", "#s-tutor"],
  ["15-tutor-phone", "tutor-phone", 375, "light"],
  ["16-placement", "start", 1440, "light"],
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (f.endsWith(".png")) fs.unlinkSync(path.join(OUT, f));
  const browser = await chromium.launch();
  for (const [out, name, w, theme, anchor] of LIST) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 812 : 900 }, colorScheme: theme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto("file://" + path.join(ROOT, name + ".html"));
    await page.evaluate(() => document.fonts.ready);
    if (anchor) await page.evaluate((a) => { const el = document.querySelector(a); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 72); }, anchor);
    await page.waitForTimeout(150);
    const file = path.join(OUT, out + ".png");
    await page.screenshot({ path: file });
    console.log(out, Math.round(fs.statSync(file).size / 1024) + " KB");
    await ctx.close();
  }
  await browser.close();
})();
