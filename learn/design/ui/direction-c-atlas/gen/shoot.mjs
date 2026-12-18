// node gen/shoot.mjs [page...] [--quick]  — Playwright screenshots into shots/.
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const args = process.argv.slice(2);
const quick = args.includes("--quick");
const pages = args.filter((a) => !a.startsWith("--"));
const all = ["landing", "today", "map", "track", "lesson", "lesson-start", "lab", "review", "exam", "progress"];
const phone = all;
const list = pages.length ? pages : all;
const browser = await chromium.launch();
for (const name of list) {
  for (const scheme of quick ? ["light"] : ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto("file://" + path.join(root, name + ".html"));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(root, "shots", `${name}-1440-${scheme}.png`), fullPage: true });
    if (phone.includes(name)) {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(root, "shots", `${name}-375-${scheme}.png`), fullPage: true });
    }
    await ctx.close();
  }
  console.log("shot", name);
}
await browser.close();
