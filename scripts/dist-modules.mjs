// Shared helpers for the verify scripts: the module graph of built pages and gzip sizes.
// This file is imported by verify-static-output.mjs and verify-launch-gates.mjs; it is not
// a verify script itself. Graph edges are read with regexes over the minified output
// (docs/portal/DESIGN.md 9.2): import"./x.js" and from"./x.js" are static, import("./x.js")
// and import(`./x.js`) are dynamic. Every gzip figure uses level 9.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

export const distDir = resolve(process.cwd(), 'dist');

// Static import specifiers are always ' or " string literals.
const STATIC_IMPORT = /(?:\bimport|\bfrom)\s*(["'])([^"'\n]+?\.m?js)\1/g;
const DYNAMIC_IMPORT = /\bimport\(\s*(["'`])([^"'`\n]+?\.m?js)\1\s*\)/g;
const SCRIPT_ELEMENT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const MODULEPRELOAD = /<link\b[^>]*\brel="modulepreload"[^>]*\bhref="([^"]+)"[^>]*>/gi;

export function gzipSize(content) {
  return gzipSync(content, { level: 9 }).length;
}

export function fileGzipSize(absolutePath) {
  return gzipSize(readFileSync(absolutePath));
}

export function distRelative(absolutePath) {
  return relative(distDir, absolutePath).split(sep).join('/');
}

export function readDist(relativePath) {
  return readFileSync(resolve(distDir, relativePath), 'utf8');
}

/** Every file under dist/ whose name ends with one of the extensions. */
export function distFiles(extensions, directory = distDir) {
  const found = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = resolve(directory, entry.name);
    if (entry.isDirectory()) found.push(...distFiles(extensions, absolutePath));
    else if (extensions.some((extension) => entry.name.endsWith(extension))) found.push(absolutePath);
  }

  return found;
}

/** The built /_astro/*.js chunks whose source contains the marker string. */
export function chunksContaining(marker) {
  const astroDir = resolve(distDir, '_astro');
  return readdirSync(astroDir)
    .filter((name) => name.endsWith('.js'))
    .map((name) => resolve(astroDir, name))
    .filter((file) => readFileSync(file, 'utf8').includes(marker));
}

/** Resolve a script URL or import specifier to a file in dist/, or null (third-party, bare or missing). */
function resolveSpecifier(specifier, fromDirectory) {
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(specifier)) return null;
  if (!specifier.startsWith('/') && !specifier.startsWith('./') && !specifier.startsWith('../')) return null;
  const path = specifier.split(/[?#]/)[0];
  const target = path.startsWith('/') ? resolve(distDir, `.${path}`) : resolve(fromDirectory, path);
  return target.startsWith(distDir) && existsSync(target) ? target : null;
}

function edgesIn(source, pattern, fromDirectory) {
  const targets = [];
  for (const [, , specifier] of source.matchAll(pattern)) {
    const target = resolveSpecifier(specifier, fromDirectory);
    if (target) targets.push(target);
  }
  return targets;
}

export function staticImports(absolutePath) {
  return edgesIn(readFileSync(absolutePath, 'utf8'), STATIC_IMPORT, dirname(absolutePath));
}

export function dynamicImports(absolutePath) {
  return edgesIn(readFileSync(absolutePath, 'utf8'), DYNAMIC_IMPORT, dirname(absolutePath));
}

/** Every file reachable from the entries through static imports (entries included). */
export function staticClosure(entries) {
  const seen = new Set();
  const queue = [...entries];

  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (/\.m?js$/.test(file)) queue.push(...staticImports(file));
  }

  return seen;
}

/** Every file reachable from the entries through static or dynamic imports (entries included). */
export function fullClosure(entries) {
  const seen = new Set();
  const queue = [...entries];

  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (/\.m?js$/.test(file)) queue.push(...staticImports(file), ...dynamicImports(file));
  }

  return seen;
}

/**
 * The scripts a built page loads before any dynamic import() runs: every first-party
 * <script src> and modulepreload, every inline type="module" script, and their static imports.
 * `pagePath` is the page's path inside dist/ (for example 'writing/index.html').
 */
export function pageScripts(html, pagePath) {
  const pageDirectory = dirname(resolve(distDir, pagePath));
  const entries = [];
  const moduleEntries = [];
  const inlineModules = [];

  for (const [, attributes, body] of html.matchAll(SCRIPT_ELEMENT)) {
    const isModule = /\btype="module"/.test(attributes);
    const src = attributes.match(/\bsrc="([^"]+)"/)?.[1];

    if (src) {
      const target = resolveSpecifier(src, pageDirectory);
      if (target) {
        entries.push(target);
        if (isModule) moduleEntries.push(target);
      }
    } else if (isModule) {
      inlineModules.push(body);
      entries.push(...edgesIn(body, STATIC_IMPORT, pageDirectory));
    }
  }

  for (const [, href] of html.matchAll(MODULEPRELOAD)) {
    const target = resolveSpecifier(href, pageDirectory);
    if (target) entries.push(target);
  }

  return {
    files: staticClosure(entries),
    moduleFiles: staticClosure(moduleEntries),
    inlineModules,
  };
}

/** gzip -9 bytes of the page's JS before idle: external files plus inline module scripts. */
export function pageJsGzip(html, pagePath) {
  const { files, inlineModules } = pageScripts(html, pagePath);
  let total = 0;
  for (const file of files) total += fileGzipSize(file);
  for (const body of inlineModules) total += gzipSize(Buffer.from(body));
  return { files, inlineModules, total };
}
