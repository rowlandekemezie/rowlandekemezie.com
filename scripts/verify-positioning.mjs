// One voice for machines (DESIGN-2.md F11, AT-65).
//
// - Every page's Person JSON-LD description is site.positioning, and site.author.summary never
//   appears in JSON-LD; the summary is visible only on /about/ and in about.md.
// - No variant phrasing of the positioning survives anywhere in dist/.
// - The home page JSON-LD is a ProfilePage whose mainEntity is a Person.
// - dist/_agent/home.md lists the five newest non-archived posts, newest first.
// - The worker, imported in Node, answers /api/v1/profile with JSON that is valid against
//   openapi.json's PublicProfile (Ajv 8, strict) and whose description is site.positioning.
// - verify-agent-readiness still passes.
//
// Usage: node scripts/verify-positioning.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const failures = [];
const fail = (message) => failures.push(message);

const siteSource = readFileSync(resolve(root, 'src/lib/site.ts'), 'utf8');
const siteString = (key) => {
  const match = siteSource.match(new RegExp(`\\b${key}:\\s*'((?:[^'\\\\]|\\\\.)*)'`));
  if (!match) throw new Error(`verify-positioning: site.ts has no string ${key}`);
  return match[1].replace(/\\'/g, "'");
};
const positioning = siteString('positioning');
const summary = siteString('summary');

// Earlier phrasings that must not come back (the worker profile and llms.txt before F11).
const VARIANTS = [
  'Engineering leader, systems builder, and technical writer focused on reliable software',
  'engineering leader, systems builder, and technical writer',
  // The positioning until 2026-12-22, replaced at the owner's request.
  'systems builder, and product-minded technologist',
];

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });

const rel = (path) => path.slice(distDir.length + 1);
const decode = (text) =>
  text.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16))).replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const jsonLdOf = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => [JSON.parse(json)].flat());

const nodesOf = (value, found = []) => {
  if (Array.isArray(value)) value.forEach((item) => nodesOf(item, found));
  else if (value && typeof value === 'object') {
    found.push(value);
    Object.values(value).forEach((child) => nodesOf(child, found));
  }
  return found;
};
const isType = (node, type) => [node['@type']].flat().includes(type);

if (!existsSync(distDir)) {
  console.error('verify-positioning: dist/ is missing; run pnpm build first.');
  process.exit(1);
}

const all = files(distDir);
const textFiles = all.filter((path) => /\.(html|txt|md|xml|json|js|mjs)$/.test(path));
let pagesChecked = 0;

for (const path of all.filter((file) => file.endsWith('.html'))) {
  const html = readFileSync(path, 'utf8');
  if (/<meta http-equiv="refresh"/i.test(html)) continue; // redirect stub
  pagesChecked += 1;
  const nodes = nodesOf(jsonLdOf(html));
  const people = nodes.filter((node) => isType(node, 'Person') && 'description' in node);
  if (people.length === 0) fail(`${rel(path)}: no Person JSON-LD with a description`);
  for (const person of people) {
    if (person.description !== positioning) fail(`${rel(path)}: Person description is “${person.description}”, not site.positioning`);
  }
  if (nodes.some((node) => Object.values(node).some((value) => typeof value === 'string' && value.includes(summary)))) {
    fail(`${rel(path)}: site.author.summary appears in JSON-LD`);
  }
}

for (const path of textFiles) {
  const text = decode(readFileSync(path, 'utf8'));
  for (const variant of VARIANTS) {
    if (text.toLowerCase().includes(variant.toLowerCase())) fail(`${rel(path)}: variant phrasing “${variant}”`);
  }
  if (text.includes(summary) && !['about/index.html', 'about.md'].includes(rel(path))) {
    fail(`${rel(path)}: site.author.summary outside /about/ and about.md`);
  }
}

// Home: ProfilePage with a Person mainEntity.
const home = readFileSync(resolve(distDir, 'index.html'), 'utf8');
const profilePage = nodesOf(jsonLdOf(home)).find((node) => isType(node, 'ProfilePage'));
if (!profilePage) fail('index.html: no ProfilePage JSON-LD');
else if (!profilePage.mainEntity || !isType(profilePage.mainEntity, 'Person')) fail('index.html: ProfilePage mainEntity is not a Person');
else if (profilePage.mainEntity.description !== positioning) fail('index.html: ProfilePage Person description is not site.positioning');

// _agent/home.md "Latest writing": the catalogue order (post-search.json, newest first) minus archived posts.
const catalog = JSON.parse(readFileSync(resolve(distDir, 'post-search.json'), 'utf8')).posts;
const expectedLatest = catalog
  .filter((post) => !readFileSync(resolve(distDir, `.${post.href}index.html`), 'utf8').includes('class="archived-note"'))
  .slice(0, 5)
  .map((post) => post.href);
const agentHome = readFileSync(resolve(distDir, '_agent/home.md'), 'utf8');
const latestBlock = agentHome.split('### Latest writing')[1]?.split(/\n#/)[0] ?? '';
const listedLatest = [...latestBlock.matchAll(/\(https:\/\/rowlandekemezie\.com(\/posts\/[^)]+\/)\)/g)].map(([, href]) => href);
if (JSON.stringify(listedLatest) !== JSON.stringify(expectedLatest)) {
  fail(`_agent/home.md Latest writing lists ${listedLatest.join(', ')}; expected ${expectedLatest.join(', ')}`);
}

// The worker's profile endpoint against the OpenAPI schema.
const loadAjv = async () => {
  try {
    return (await import('ajv/dist/2020.js')).default;
  } catch {
    // Not a direct dependency yet: use the copy pnpm installs for the toolchain.
    const require = createRequire(resolve(root, 'node_modules/.pnpm/node_modules/ajv/package.json'));
    return require('ajv/dist/2020.js').default;
  }
};

const workerSource = readFileSync(resolve(distDir, '_worker.js'), 'utf8');
const worker = (await import(`data:text/javascript;base64,${Buffer.from(workerSource).toString('base64')}`)).default;
const response = await worker.fetch(new Request('https://rowlandekemezie.com/api/v1/profile'), {});
const profile = await response.json();
const openapi = JSON.parse(readFileSync(resolve(distDir, 'openapi.json'), 'utf8'));
const Ajv2020 = await loadAjv();
const ajv = new Ajv2020({ strict: true, allErrors: true });
ajv.addKeyword('example'); // an OpenAPI annotation, not a validation keyword
ajv.addFormat('uri', (value) => URL.canParse(value));
// OpenAPI keeps schemas under components; JSON Schema 2020-12 keeps them under $defs.
const defs = JSON.parse(JSON.stringify(openapi.components.schemas).replaceAll('"#/components/schemas/', '"#/$defs/'));
ajv.addSchema({ $id: 'openapi.json', $defs: defs });
const validate = ajv.getSchema('openapi.json#/$defs/PublicProfile');

if (response.status !== 200) fail(`/api/v1/profile answered ${response.status}`);
if (!validate(profile)) fail(`/api/v1/profile is not a valid PublicProfile: ${ajv.errorsText(validate.errors)}`);
if (profile.description !== positioning) fail(`/api/v1/profile description is “${profile.description}”, not site.positioning`);

const readiness = spawnSync(process.execPath, [resolve(root, 'scripts/verify-agent-readiness.mjs')], { cwd: root, encoding: 'utf8' });
if (readiness.status !== 0) fail(`verify-agent-readiness failed: ${(readiness.stderr || readiness.stdout).trim().split('\n').slice(0, 3).join(' ')}`);

console.log(`Positioning: ${pagesChecked} pages, ${textFiles.length} text files, profile API and agent home checked.`);

if (failures.length > 0) {
  for (const failure of failures.slice(0, process.env.ALL ? Infinity : 40)) console.error(`FAIL ${failure}`);
  if (!process.env.ALL && failures.length > 40) console.error(`… and ${failures.length - 40} more`);
  console.error(`Positioning verification failed: ${failures.length} problem(s).`);
  process.exit(1);
}

console.log('Positioning verification passed.');
