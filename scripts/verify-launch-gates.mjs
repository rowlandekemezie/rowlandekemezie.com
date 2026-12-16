import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  chunksContaining,
  distRelative,
  fileGzipSize,
  fullClosure,
  gzipSize,
  pageJsGzip,
  staticImports,
} from './dist-modules.mjs';

const distDir = resolve(process.cwd(), 'dist');

const routes = {
  about: 'about/index.html',
  home: 'index.html',
  percy: 'posts/improving-your-visual-review-with-percy/index.html',
  projects: 'projects/index.html',
  searchCatalog: 'post-search.json',
  topThirty: 'posts/top-30-things-i-learnt-at-gitstart/index.html',
  writing: 'writing/index.html',
};

const sizeBudgetBytes = {
  about: 17_000,
  // The gateway: the world is CSS and a lazily imported engine, so the HTML stays small.
  home: 18_000,
  percy: 34_000,
  projects: 16_000,
  searchCatalog: 10_000,
  // Top 30's thirty items are h2 sections, so its table of contents lists all of them.
  topThirty: 47_000,
  // The writing index inherits the old home page's budget.
  writing: 31_000,
};

// gzip -9 budgets (docs/portal/DESIGN.md 5.8 and 9.2).
const gzipBudgetBytes = {
  homeJsBeforeIdle: 7_500,
  portalPageChunk: 1_800,
  portalEngineGraph: 14_336,
  // Render-blocking CSS: every stylesheet a page links plus its inline <style> blocks, each
  // gzipped on its own as a server sends them.
  homeCss: 10_240,
  // The BaseLayout stylesheet that every page links.
  sharedCss: 6_200,
};

function readRoute(route) {
  return readFileSync(resolve(distDir, route), 'utf8');
}

function routeSize(route) {
  return statSync(resolve(distDir, route)).size;
}

const home = readRoute(routes.home);
const about = readRoute(routes.about);
const writing = readRoute(routes.writing);
const projects = readRoute(routes.projects);
const topThirty = readRoute(routes.topThirty);
const percy = readRoute(routes.percy);

// Home JS before idle: every first-party script the HTML references plus its static import
// graph. The Cloudflare beacon is third-party, and the engine is only reachable through a
// dynamic import(), so neither is counted.
const homeJs = pageJsGzip(home, routes.home);
const bootChunks = chunksContaining('rowland-portal-boot');
const engineChunks = chunksContaining('rowland-portal-engine');
const portalPageChunk = bootChunks.length === 1 ? fileGzipSize(bootChunks[0]) : Number.POSITIVE_INFINITY;
// The engine graph is everything reachable only through import('./engine').
const engineGraph = [...fullClosure(engineChunks)].filter((file) => !homeJs.files.has(file));
const portalEngineGraph = engineGraph.reduce((total, file) => total + fileGzipSize(file), 0);

const STYLESHEET = /<link\b[^>]*\brel="stylesheet"[^>]*>/gi;
const INLINE_STYLE = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;

/** The first-party stylesheets an HTML page links, as absolute dist paths. */
function linkedStylesheets(html) {
  return [...html.matchAll(STYLESHEET)]
    .map(([tag]) => tag.match(/\bhref="(\/[^"/][^"]*)"/)?.[1])
    .filter(Boolean)
    .map((href) => resolve(distDir, `.${href.split(/[?#]/)[0]}`));
}

function renderBlockingCssGzip(html) {
  const inline = [...html.matchAll(INLINE_STYLE)].reduce((total, [, css]) => total + gzipSize(css), 0);
  return linkedStylesheets(html).reduce((total, file) => total + fileGzipSize(file), inline);
}

const homeCss = renderBlockingCssGzip(home);
// The stylesheet(s) linked by every representative page: BaseLayout's.
const sharedStylesheets = [about, writing, projects, topThirty, percy].reduce(
  (shared, html) => shared.filter((file) => linkedStylesheets(html).includes(file)),
  linkedStylesheets(home)
);
const sharedCss = sharedStylesheets.reduce((total, file) => total + fileGzipSize(file), 0);

const assertions = [
  ['Home HTML stays within the size budget', routeSize(routes.home) <= sizeBudgetBytes.home],
  ['Writing HTML stays within the size budget', routeSize(routes.writing) <= sizeBudgetBytes.writing],
  ['Projects HTML stays within the size budget', routeSize(routes.projects) <= sizeBudgetBytes.projects],
  ['About HTML stays within the size budget', routeSize(routes.about) <= sizeBudgetBytes.about],
  ['Post search catalog stays within the size budget', routeSize(routes.searchCatalog) <= sizeBudgetBytes.searchCatalog],
  ['Top 30 article HTML stays within the size budget', routeSize(routes.topThirty) <= sizeBudgetBytes.topThirty],
  ['Percy article HTML stays within the size budget', routeSize(routes.percy) <= sizeBudgetBytes.percy],
  ['Home JS before idle stays within the gzip budget', homeJs.total <= gzipBudgetBytes.homeJsBeforeIdle],
  ['Exactly one chunk carries the portal boot marker', bootChunks.length === 1],
  ['Exactly one chunk carries the portal engine marker', engineChunks.length === 1],
  [
    'Home loads the portal boot chunk before idle',
    bootChunks.length === 1 && homeJs.files.has(bootChunks[0]),
  ],
  [
    'Portal engine loads only through a dynamic import',
    engineChunks.length > 0 &&
      engineChunks.every((file) => !homeJs.files.has(file)) &&
      bootChunks.every((file) => !staticImports(file).some((target) => engineChunks.includes(target))),
  ],
  ['Portal page chunk stays within the gzip budget', portalPageChunk <= gzipBudgetBytes.portalPageChunk],
  ['Portal engine graph stays within the gzip budget', portalEngineGraph <= gzipBudgetBytes.portalEngineGraph],
  ['Home links at least one stylesheet', linkedStylesheets(home).length > 0],
  ['Home render-blocking CSS stays within the gzip budget', homeCss <= gzipBudgetBytes.homeCss],
  ['Exactly one stylesheet is shared by every representative page', sharedStylesheets.length === 1],
  ['The shared stylesheet stays within the gzip budget', sharedCss <= gzipBudgetBytes.sharedCss],
  ['Home emits a canonical URL', home.includes('<link rel="canonical" href="https://rowlandekemezie.com/">')],
  ['Writing index emits a canonical URL', writing.includes('<link rel="canonical" href="https://rowlandekemezie.com/writing/">')],
  ['Projects page emits a canonical URL', projects.includes('<link rel="canonical" href="https://rowlandekemezie.com/projects/">')],
  ['About page emits a canonical URL', about.includes('<link rel="canonical" href="https://rowlandekemezie.com/about/">')],
  ['Top 30 article emits article Open Graph type', topThirty.includes('<meta property="og:type" content="article">')],
  ['Top 30 article emits BlogPosting JSON-LD', topThirty.includes('"@type":"BlogPosting"')],
  ['Top 30 article emits a Twitter image', topThirty.includes('<meta name="twitter:image" content="https://rowlandekemezie.com/_astro/')],
  ['Percy article emits article Open Graph type', percy.includes('<meta property="og:type" content="article">')],
  ['Percy article emits BlogPosting JSON-LD', percy.includes('"@type":"BlogPosting"')],
  ['Percy article emits a Twitter image', percy.includes('<meta name="twitter:image" content="https://rowlandekemezie.com/_astro/')],
];

const sizes = Object.entries(routes)
  .map(([name, route]) => `${name} ${routeSize(route)}/${sizeBudgetBytes[name]}`)
  .join(', ');
// The preload helper is a separate shared chunk that the boot chunk imports statically; it is
// counted in the home JS figure, and reported here next to the boot chunk for reference.
const helperShare = bootChunks.length === 1
  ? staticImports(bootChunks[0]).reduce((total, file) => total + fileGzipSize(file), 0)
  : 0;
console.log(`Raw HTML bytes (actual/budget): ${sizes}.`);
console.log(
  `gzip -9 bytes: home JS before idle ${homeJs.total}/${gzipBudgetBytes.homeJsBeforeIdle} ` +
    `(${[...homeJs.files].map(distRelative).join(', ')}); ` +
    `portal page chunk ${portalPageChunk}/${gzipBudgetBytes.portalPageChunk} ` +
    `(+${helperShare} in its static imports); ` +
    `portal engine graph ${portalEngineGraph}/${gzipBudgetBytes.portalEngineGraph}; ` +
    `home render-blocking CSS ${homeCss}/${gzipBudgetBytes.homeCss}; ` +
    `shared stylesheet ${sharedCss}/${gzipBudgetBytes.sharedCss} (${sharedStylesheets.map(distRelative).join(', ')}).`
);

for (const [description, passed] of assertions) {
  if (!passed) {
    throw new Error(`Launch gate verification failed: ${description}`);
  }
}

console.log('Launch gate verification passed.');
