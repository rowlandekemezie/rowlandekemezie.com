import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  chunksContaining,
  distRelative,
  fileGzipSize,
  fullClosure,
  gzipSize,
  pageJsGzip,
  staticClosure,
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
const notFoundRoute = '404.html';

const sizeBudgetBytes = {
  about: 17_000,
  // The gateway: the world is CSS and a lazily imported engine, so the HTML stays small.
  home: 18_000,
  percy: 36_000, // 34,000 before srcset on later images (AT-72): 2.2 KB of markup buys a phone 728 px files
  // 19 Dec 2026: +1,500 B for a 2:1 preview card per project (picture markup, srcset), then
  // +1,000 B for a fourth project, Gate Change; both asked for by the owner. Then +500 B for the
  // rendered posters' rules, which Astro inlines into this page (measured 18,739 B).
  // 2 Jan 2027: +1,000 B for a fifth project, Derive, asked for by the owner (measured 19,773 B).
  projects: 20_000,
  searchCatalog: 10_000,
  // Top 30's thirty items are h2 sections, so its table of contents lists all of them.
  topThirty: 47_000,
  // The writing index inherits the old home page's budget.
  writing: 31_000,
};

// gzip -9 budgets (docs/portal/DESIGN.md 5.8 and 9.2; Boundary II: docs/portal/DESIGN-2.md 11.1).
const gzipBudgetBytes = {
  // Subscribe on intent frees about 665 B; the Search trigger (+232) and the pass control (+103) use it.
  homeJsBeforeIdle: 7_500,
  // The pass control and the realm `view` option fit.
  portalPageChunk: 1_800,
  // Everything reachable through import('./engine'), lazy chunks included: refinement, the crossing
  // and the realm view, plates, pull and fit gate, pendulum, passes. It loads after idle, only where
  // the gates pass, never on posts (DESIGN-2.md 11.1, owner Q11).
  portalEngineGraph: 21_504,
  // The engine chunk and its static imports: what every capable visitor on / downloads. Keeps the
  // lazy split (hub, view, passes) honest (DESIGN-2.md 11.1).
  // +64 B (19 Dec 2026): motion frames on phones spend the tier's 1440×900 pixel budget on a
  // higher pixel ratio (measured 17,411 B), so the ring is not stair-stepped while scrolling.
  portalEngineCore: 17_472,
  // Render-blocking CSS: every stylesheet a page links plus its inline <style> blocks, each
  // gzipped on its own as a server sends them. Hub line, About inscription, pass control and the
  // ring-travel name scoping (<= 120 B of it) (DESIGN-2.md 11.1).
  homeCss: 10_752,
  // The BaseLayout stylesheet that every page links. The Search button, .brand-ring and the header
  // fix must fit; ::target-text lives in the post CSS.
  sharedCss: 6_200,
  // The realm boot chunk joins /writing/ and /projects/: the same ceiling as / (DESIGN-2.md 11.1).
  realmJsBeforeIdle: 7_500,
  // The realm column and band CSS (DESIGN-2.md 11.1).
  // 19 Dec 2026: +128 B and +64 B for the rendered posters' rules (measured 8,806 and 7,455), so a
  // realm band shows the scene's own image until it draws, not an empty band or a CSS slab.
  writingCss: 8_832,
  projectsCss: 7_488,
  // The void CSS (about 750 B) on the 404 only (DESIGN-2.md 11.1).
  notFoundCss: 6_912,
  // Lazy; measured 3,327 in the prototype (DESIGN-2.md 11.1).
  searchPaletteChunk: 3_584,
  // /search.json, loaded on first open (DESIGN-2.md 11.1).
  searchIndex: 4_096,
  // Quiet-period start, observer and anchor compensation; on the 3 diagram posts only (DESIGN-2.md 11.1).
  mermaidRendererChunk: 2_816,
};

// Raw bytes of inline scripts and the search index (DESIGN-2.md 11.1).
const rawBudgetBytes = {
  // Flight, iris-at and ring view-transition types (was <= 200 in DESIGN.md 6.5).
  headVtScript: 700,
  // The realm handoff reader; measured 360 in the prototype.
  realmHandoffScript: 400,
  // Loads subscribe-form.js on intent; measured 447 in the prototype.
  subscribeLoader: 500,
  // /search.json raw.
  searchIndex: 12_288,
};

function readRoute(route) {
  return readFileSync(resolve(distDir, route), 'utf8');
}

function routeSize(route) {
  return statSync(resolve(distDir, route)).size;
}

const home = readRoute(routes.home);
const notFound = readRoute(notFoundRoute);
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
// The engine core is the engine chunk and its static imports (what / downloads first).
const engineCore = [...staticClosure(engineChunks)].filter((file) => !homeJs.files.has(file));
const portalEngineCore = engineCore.reduce((total, file) => total + fileGzipSize(file), 0);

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
const writingJs = pageJsGzip(writing, routes.writing);
const projectsJs = pageJsGzip(projects, routes.projects);
const writingCss = renderBlockingCssGzip(writing);
const projectsCss = renderBlockingCssGzip(projects);
const notFoundCss = renderBlockingCssGzip(notFound);

// Chunks and inline scripts that a Boundary II feature adds. Until its feature lands a subject
// does not exist and its line reports "not built"; it is measured as soon as it ships.
const astroDir = resolve(distDir, '_astro');
const astroChunks = (prefix) =>
  readdirSync(astroDir).filter((name) => name.startsWith(prefix) && name.endsWith('.js')).map((name) => resolve(astroDir, name));
const paletteChunks = astroChunks('search-palette.');
const searchPaletteChunk = paletteChunks.reduce((total, file) => total + fileGzipSize(file), 0);
const mermaidChunks = astroChunks('MermaidRenderer.');
const mermaidRendererChunk = mermaidChunks.reduce((total, file) => total + fileGzipSize(file), 0);
const searchIndexFile = resolve(distDir, 'search.json');
const searchIndexRaw = existsSync(searchIndexFile) ? statSync(searchIndexFile).size : null;
const searchIndexGzip = existsSync(searchIndexFile) ? fileGzipSize(searchIndexFile) : null;
const inlineScripts = (html) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\bsrc=/.test(attributes) && !/type="(application\/ld\+json|speculationrules)"/.test(attributes))
    .map(([, , body]) => body);
const rawSize = (body) => (body === undefined ? null : Buffer.byteLength(body));
const headVtScript = rawSize(inlineScripts(home.split('</head>')[0]).find((body) => body.includes('pagereveal')));
const realmHandoffScript = rawSize(inlineScripts(writing).find((body) => body.includes('portal:handoff')));
const subscribeLoader = rawSize(inlineScripts(home).find((body) => body.includes('subscribe-form.js')));
const within = (value, budget) => value === null || value <= budget;
const shown = (value, budget) => `${value === null ? 'not built' : value}/${budget}`;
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
  ['Portal engine core stays within the gzip budget', portalEngineCore <= gzipBudgetBytes.portalEngineCore],
  ['Writing JS before idle stays within the gzip budget', writingJs.total <= gzipBudgetBytes.realmJsBeforeIdle],
  ['Projects JS before idle stays within the gzip budget', projectsJs.total <= gzipBudgetBytes.realmJsBeforeIdle],
  ['Writing render-blocking CSS stays within the gzip budget', writingCss <= gzipBudgetBytes.writingCss],
  ['Projects render-blocking CSS stays within the gzip budget', projectsCss <= gzipBudgetBytes.projectsCss],
  ['404 render-blocking CSS stays within the gzip budget', notFoundCss <= gzipBudgetBytes.notFoundCss],
  ['At most one Search palette chunk', paletteChunks.length <= 1],
  ['Search palette chunk stays within the gzip budget', searchPaletteChunk <= gzipBudgetBytes.searchPaletteChunk],
  ['Exactly one Mermaid renderer chunk', mermaidChunks.length === 1],
  ['Mermaid renderer chunk stays within the gzip budget', mermaidRendererChunk <= gzipBudgetBytes.mermaidRendererChunk],
  ['Search index stays within the raw budget', within(searchIndexRaw, rawBudgetBytes.searchIndex)],
  ['Search index stays within the gzip budget', within(searchIndexGzip, gzipBudgetBytes.searchIndex)],
  ['Every page carries the head view-transition script', headVtScript !== null],
  ['Head view-transition script stays within the raw budget', within(headVtScript, rawBudgetBytes.headVtScript)],
  ['Realm handoff script stays within the raw budget', within(realmHandoffScript, rawBudgetBytes.realmHandoffScript)],
  ['Subscribe loader stays within the raw budget', within(subscribeLoader, rawBudgetBytes.subscribeLoader)],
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
    `portal engine graph ${portalEngineGraph}/${gzipBudgetBytes.portalEngineGraph}, ` +
    `core ${portalEngineCore}/${gzipBudgetBytes.portalEngineCore}; ` +
    `home render-blocking CSS ${homeCss}/${gzipBudgetBytes.homeCss}; ` +
    `shared stylesheet ${sharedCss}/${gzipBudgetBytes.sharedCss} (${sharedStylesheets.map(distRelative).join(', ')}).`
);
console.log(
  `gzip -9 bytes: JS before idle /writing/ ${writingJs.total}/${gzipBudgetBytes.realmJsBeforeIdle}, ` +
    `/projects/ ${projectsJs.total}/${gzipBudgetBytes.realmJsBeforeIdle}; render-blocking CSS /writing/ ` +
    `${writingCss}/${gzipBudgetBytes.writingCss}, /projects/ ${projectsCss}/${gzipBudgetBytes.projectsCss}, ` +
    `404 ${notFoundCss}/${gzipBudgetBytes.notFoundCss}; Search palette chunk ` +
    `${shown(paletteChunks.length ? searchPaletteChunk : null, gzipBudgetBytes.searchPaletteChunk)}; ` +
    `/search.json ${shown(searchIndexGzip, gzipBudgetBytes.searchIndex)}; Mermaid renderer chunk ` +
    `${mermaidRendererChunk}/${gzipBudgetBytes.mermaidRendererChunk}.`
);
console.log(
  `Raw bytes: head view-transition script ${shown(headVtScript, rawBudgetBytes.headVtScript)}; realm handoff ` +
    `script ${shown(realmHandoffScript, rawBudgetBytes.realmHandoffScript)}; subscribe loader ` +
    `${shown(subscribeLoader, rawBudgetBytes.subscribeLoader)}; /search.json ${shown(searchIndexRaw, rawBudgetBytes.searchIndex)}.`
);

for (const [description, passed] of assertions) {
  if (!passed) {
    throw new Error(`Launch gate verification failed: ${description}`);
  }
}

console.log('Launch gate verification passed.');
