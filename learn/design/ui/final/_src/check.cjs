// node _src/check.cjs [--shots] [page ...]
// Renders every page at 1440, 1024 and 375 in light and dark, and measures what the brief asks:
// horizontal scroll, tap targets, keyboard reach of answer options, skip link, visible focus,
// live regions, text under 12 px, contrast of rendered text, page weight and font bytes.
// Writes _src/check-results.json and prints a summary. With --shots, full-page PNGs go to shots/.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2);
const SHOTS = args.includes("--shots");
const only = args.filter((a) => !a.startsWith("--"));
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, "pages.json"), "utf8")).filter((p) => !only.length || only.includes(p));
const WIDTHS = [1440, 1024, 375];
const THEMES = ["light", "dark"];
const TYPES = { ".html": "text/html", ".css": "text/css", ".woff2": "font/woff2", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml" };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});

const gz = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const results = [];
  if (SHOTS) fs.mkdirSync(path.join(ROOT, "shots"), { recursive: true });
  for (const name of pages) {
    for (const w of WIDTHS) for (const theme of THEMES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 812 : 900 }, colorScheme: theme, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const files = new Set();
      page.on("requestfinished", (rq) => { const u = rq.url(); if (u.startsWith(base)) files.add(decodeURIComponent(u.slice(base.length).split("?")[0])); });
      await page.goto(base + name + ".html", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(({ w }) => {
        const out = { scroll: document.documentElement.scrollWidth - window.innerWidth };
        const vis = (el) => { const s = getComputedStyle(el); if (s.display === "none" || s.visibility === "hidden") return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !el.closest(".vh,.live,[hidden],details:not([open]) > :not(summary)"); };
        const clipped = (el) => { for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.opacity === "0") return true; } return false; };
        // targets
        const sel = "a[href], button, select, textarea, input:not([type=radio]):not([type=checkbox]):not([type=range]), summary, label.opt, label.switch, .seg > label, .fader__track";
        const small = [], inlineSmall = [];
        for (const el of document.querySelectorAll(sel)) {
          if (!vis(el) || clipped(el)) continue;
          if (el.closest(".katex")) continue;
          const b = el.getBoundingClientRect();
          if (b.width >= 24 && b.height >= 24) continue;
          const inline = getComputedStyle(el).display === "inline";
          (inline ? inlineSmall : small).push(`${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(" ")[0] : ""} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)}" ${Math.round(b.width)}×${Math.round(b.height)}`);
        }
        out.small = small; out.inlineSmall = inlineSmall.length;
        // primary actions on phone
        out.primarySmall = w < 600 ? [...document.querySelectorAll(".btn--pen, .grade")].filter(vis).filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim().slice(0, 30)) : [];
        // structure
        const first = document.querySelector("a, button, input, select, textarea");
        out.skip = !!(first && first.classList.contains("skip") && document.querySelector(first.getAttribute("href")));
        out.main = document.querySelectorAll("main").length;
        out.h1 = document.querySelectorAll("h1").length;
        out.live = document.querySelectorAll("[aria-live], [role=status], [role=alert], [role=timer]").length;
        // open answer groups
        const groups = [...document.querySelectorAll("fieldset")].filter((f) => !f.disabled && f.querySelector("input[type=radio]"));
        out.groups = groups.length;
        out.groupsWithLegend = groups.filter((f) => f.querySelector(":scope > legend")).length;
        // text size
        const tiny = [], tinyMath = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        while (walker.nextNode()) {
          const t = walker.currentNode; if (!t.textContent.replace(/\u200b/g, "").trim()) continue;
          const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
          if (!vis(el) || el.closest("title,style,script,.katex-mathml")) continue;
          let px = parseFloat(getComputedStyle(el).fontSize);
          if (el instanceof SVGElement && el.ownerSVGElement) { const m = el.getScreenCTM(); if (m) px *= Math.hypot(m.a, m.b); }
          if (px < 11.95) (el.closest(".katex") ? tinyMath : tiny).push(`${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(" ")[0]} "${t.textContent.trim().slice(0, 20)}" ${px.toFixed(1)}px`);
        }
        out.tiny = tiny; out.tinyMath = tinyMath.length;
        // map labels: no name may run into another, and a wide screen shows the whole drawing
        const clash = [];
        for (const svg of document.querySelectorAll("svg.arcmap")) {
          if (!vis(svg)) continue;
          const ts = [...svg.querySelectorAll("text")].filter(vis).map((t) => [[...t.childNodes].filter((n) => n.nodeType === 3 || n.tagName === "tspan").map((n) => n.textContent).join(""), t.getBoundingClientRect()]);
          for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
            const [a, A] = ts[i], [b, B] = ts[j];
            const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left), oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
            if (ox > -2 && oy > 4) clash.push(`${a} | ${b}`);
          }
          const box = svg.closest(".figscroll");
          if (box && w >= 1280 && box.scrollWidth > box.clientWidth + 1) clash.push(`map cut off by ${box.scrollWidth - box.clientWidth}px`);
        }
        out.mapClash = clash;
        // contrast of rendered text
        const rgb = (c) => { let m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]; m = c.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?/); if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]]; return null; };
        const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const bgOf = (el) => { for (let p = el; p; p = p.parentElement) { const c = rgb(getComputedStyle(p).backgroundColor); if (c && c[3] > 0.5) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
        const low = [];
        let checked = 0;
        for (const el of seen) {
          if (!vis(el) || el instanceof SVGElement || el.closest(".katex,.cover,[aria-disabled=true],:disabled,.opt:has(input:disabled)")) continue;
          const s = getComputedStyle(el); const fg = rgb(s.color); if (!fg) continue;
          const op = (() => { let o = 1; for (let p = el; p; p = p.parentElement) o *= +getComputedStyle(p).opacity; return o; })();
          if (op < 0.99) continue;
          const bg = bgOf(el); const L1 = lum(fg), L2 = lum(bg); const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          const px = parseFloat(s.fontSize), bold = +s.fontWeight >= 700; const need = px >= 24 || (bold && px >= 18.66) ? 3 : 4.5;
          checked++;
          if (cr < need) low.push(`"${el.textContent.trim().slice(0, 24)}" ${cr.toFixed(2)}`);
        }
        out.contrastChecked = checked; out.lowContrast = low;
        out.text = w === 1440 ? document.body.innerText : "";
        return out;
      }, { w });
      // keyboard: tab until a radio in the first open answer group is focused, then arrow to the next option
      if (r.groups) {
        r.kbd = await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); return true; });
        let reached = false, moved = false, focusVisible = true;
        for (let i = 0; i < 200 && !reached; i++) {
          await page.keyboard.press("Tab");
          const info = await page.evaluate(() => { const a = document.activeElement; if (!a) return {}; const s = getComputedStyle(a.closest(".opt") || a); return { radio: a.type === "radio" && !!a.closest("fieldset:not([disabled])"), name: a.name, out: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 }; });
          if (info.radio) { reached = true; focusVisible = info.out; const before = await page.evaluate(() => document.activeElement.value); await page.keyboard.press("ArrowDown"); moved = await page.evaluate((b) => document.activeElement.type === "radio" && document.activeElement.checked && document.activeElement.value !== b, before); }
        }
        r.kbdReach = reached; r.kbdArrow = moved; r.kbdFocusVisible = focusVisible;
      }
      // visible focus on the first five tab stops
      await page.evaluate(() => { document.activeElement && document.activeElement.blur(); });
      let fvOk = 0, fvN = 0;
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press("Tab");
        const ok = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== "none" || a.classList.contains("skip"); });
        if (ok === null) continue; fvN++; if (ok) fvOk++;
      }
      r.focusVisible = `${fvOk}/${fvN}`;
      // weight
      const list = [...files];
      const sum = (f) => f.reduce((a, x) => a + fs.statSync(path.join(ROOT, x)).size, 0);
      const sumgz = (f) => f.reduce((a, x) => a + gz(path.join(ROOT, x)), 0);
      const html = [name + ".html"], css = list.filter((x) => x.endsWith(".css")), ownFonts = list.filter((x) => x.startsWith("fonts/")), kFonts = list.filter((x) => x.startsWith("katex/fonts/"));
      r.weight = { html: sum(html), htmlGz: sumgz(html), css: sum(css), cssGz: sumgz(css), fonts: sum(ownFonts), fontFiles: ownFonts.length, katexFonts: sum(kFonts), katexFiles: kFonts.length, total: sum(html) + sum(css) + sum(ownFonts) + sum(kFonts), totalGz: sumgz(html) + sumgz(css) + sum(ownFonts) + sum(kFonts), js: 0 };
      r.weight.js = await page.evaluate(() => [...document.scripts].reduce((a, s) => a + s.textContent.length, 0));
      if (SHOTS) await page.screenshot({ path: path.join(ROOT, "shots", `${name}-${w}-${theme}.png`), fullPage: true });
      results.push({ name, w, theme, ...r });
      await ctx.close();
    }
    process.stdout.write(".");
  }
  await browser.close(); server.close();
  // banned words (02-voice.md), on the visible copy of every page
  const BANNED = ["delve", "tapestry", "realm", "embark", "journey", "unlock", "unleash", "harness", "leverage", "empower", "elevate", "seamless", "cutting-edge", "game-changer", "revolutioni[sz]e", "paradigm shift", "robust", "crucial", "pivotal", "vital", "myriad", "plethora", "intricate", "meticulous", "navigate", "foster", "holistic", "synergy", "supercharge", "demystify", "deep dive", "dive in", "buckle up", "magic", "simply", "just", "easy", "easily", "obviously", "of course", "landscape"];
  const lint = [];
  for (const r of results.filter((x) => x.w === 1440 && x.theme === "light")) {
    for (const b of BANNED) { const re = new RegExp(`\\b${b}\\b`, "gi"); const m = r.text.match(re); if (m) lint.push(`${r.name}: ${b} ×${m.length}`); }
    if (/!(\s|$)/.test(r.text.replace(/!=/g, ""))) lint.push(`${r.name}: exclamation mark`);
  }
  for (const r of results) delete r.text;
  fs.writeFileSync(path.join(__dirname, "check-results.json"), JSON.stringify({ lint, results }, null, 1));
  console.log("\n");
  const bad = (r) => [r.scroll > 0 && `scroll +${r.scroll}`, r.small.length && `targets<24: ${r.small.length}`, r.primarySmall.length && `primary<44: ${r.primarySmall.length}`, !r.skip && "no skip", r.main !== 1 && `main=${r.main}`, r.h1 !== 1 && `h1=${r.h1}`, !r.live && "no live", r.tiny.length && `text<12: ${r.tiny.length}`, r.mapClash.length && `map labels: ${r.mapClash.join("; ")}`, r.lowContrast.length && `contrast: ${r.lowContrast.length}`, r.groups && !r.kbdReach && "radios unreachable", r.groups && !r.kbdArrow && "arrow fails", r.groups && r.groupsWithLegend !== r.groups && "legend missing"].filter(Boolean);
  let fails = 0;
  for (const r of results) { const b = bad(r); if (b.length) { fails++; console.log(`${r.name} ${r.w} ${r.theme}: ${b.join(", ")}`); } }
  console.log(`\n${results.length} renders, ${fails} with findings. Lint: ${lint.length ? lint.join("; ") : "clean"}`);
})();
