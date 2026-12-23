// Renders the realm pages' posters (public/posters/{view}-{size}-{theme}.webp): the engine's own
// converged image of /writing/ and /projects/, which realm-world.css shows until the scene draws,
// and for good where it cannot (Low Power Mode, no WebGL2, paused). Dev-only: run it after a
// change to the scene, the palette or the realm framing, then commit the images.
//
//   pnpm build && node scripts/render-realm-posters.mjs
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { loadPlaywright } from './lib/harness.mjs';
import { serveDist } from './lib/serve-dist.mjs';

const root = resolve(import.meta.dirname, '..');
const sharp = createRequire(resolve(root, 'package.json'))('sharp');
const out = resolve(root, 'public/posters');
mkdirSync(out, { recursive: true });

// narrow: a phone's band (≤ 40rem); wide: every larger band; column: the fixed column beside the
// page from 88rem in landscape (realm-world.css).
const SIZES = {
  narrow: { viewport: { width: 414, height: 896 }, deviceScaleFactor: 2 },
  wide: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 },
  column: { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 },
};

const { chromium } = await loadPlaywright();
const server = await serveDist({ distDir: resolve(root, 'dist') });
const browser = await chromium.launch();
try {
  for (const view of ['writing', 'projects']) {
    for (const [size, options] of Object.entries(SIZES)) {
      for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({ ...options, colorScheme: theme });
        await context.addInitScript((t) => localStorage.setItem('rowland.theme', t), theme);
        const page = await context.newPage();
        await page.goto(`${server.origin}/${view}/?gl=force,t2,read`, { waitUntil: 'load' });
        await page.addStyleTag({ content: '[data-world-caption]{visibility:hidden!important}' });
        await page.waitForFunction(() => document.querySelector('[data-world]')?.portalProbe?.refine === 'done', null, {
          timeout: 300_000,
          polling: 250,
        });
        const png = await page.locator('.realm-world').screenshot();
        const file = resolve(out, `${view}-${size}-${theme}.webp`);
        await sharp(png).webp({ quality: 78 }).toFile(file);
        console.log(file.slice(root.length + 1));
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
