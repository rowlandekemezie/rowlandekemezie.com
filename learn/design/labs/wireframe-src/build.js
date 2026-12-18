const fs = require("fs"); const path = require("path"); const { execFileSync } = require("child_process");
const out = path.join(__dirname, "..");
const which = process.argv.slice(2);
const all = { "gradient-descent-3d": "./gd.js", "backprop-stepper": "./bp.js", "attention-lab": "./attn.js", "eval-significance": "./eval.js" };
(async () => {
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  for (const [id, mod] of Object.entries(all)) {
    if (which.length && !which.includes(id)) continue;
    const html = require(mod);
    const file = path.join(out, id + ".html");
    fs.writeFileSync(file, html);
    for (const [suffix, width] of [["desktop", 1280], ["375", 375]]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto("file://" + file);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const frames = await page.$$(".frame");
      const shots = [];
      for (let i = 0; i < frames.length; i++) { const p = path.join(out, `${id}-${suffix}-${i + 1}.png`); await frames[i].screenshot({ path: p }); shots.push(p); }
      console.log(id, suffix, "frames", frames.length, "overflow", overflow);
      execFileSync("python3", [path.join(__dirname, "squash.py"), ...shots], { stdio: "inherit" });
      await ctx.close();
    }
  }
  await browser.close();
})();
