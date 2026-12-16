import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');

function assert(description, passed) {
  if (!passed) {
    throw new Error(`Agent readiness verification failed: ${description}`);
  }
}

function read(relativePath) {
  const absolutePath = resolve(distDir, relativePath);
  assert(`build contains ${relativePath}`, existsSync(absolutePath));
  return readFileSync(absolutePath, 'utf8');
}

function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const home = read('index.html');
const writing = read('writing/index.html');
const projects = read('projects/index.html');
const notFoundHtml = read('404.html');
const about = read('about/index.html');
const contact = read('contact/index.html');
const privacy = read('privacy/index.html');
const developers = read('developers/index.html');
const openapiText = read('openapi.json');
const llms = read('llms.txt');
const agents = read('agents.md');
const markdownHome = read('_agent/home.md');
const samplePostSlug = 'external-systems-lie';
const samplePostHtml = read(`posts/${samplePostSlug}/index.html`);
const samplePostMarkdown = read(`posts/${samplePostSlug}.md`);
const aboutMarkdown = read('about.md');
const CONTENT_SIGNAL = 'ai-train=no, search=yes, ai-input=yes';
const robots = read('robots.txt');
const sitemap = read('sitemap.xml');
const workerSource = read('_worker.js');
const headers = read('_headers');

// The gateway's own <main> must carry the text; the footer no longer counts.
const homeMain = home.slice(home.indexOf('<main'), home.indexOf('</main>') + '</main>'.length);
assert('homepage contains at least 500 visible characters', home.includes('<main') && visibleText(homeMain).length >= 500);
assert('homepage has one clear H1', (home.match(/<h1\b/gi) ?? []).length === 1);
assert('homepage H1 is the gateway name', home.includes('<h1 id="gateway-heading">Rowland I. Ekemezie</h1>'));
assert(
  'writing index H1',
  writing.includes('<h1 id="writing-heading"') &&
    writing.includes('>Writing</h1>') &&
    (writing.match(/<h1\b/gi) ?? []).length === 1
);
assert('homepage declares lang=en', home.includes('<html lang="en">'));
assert(
  'homepage has canonical metadata',
  home.includes('<link rel="canonical" href="https://rowlandekemezie.com/">')
);
assert('homepage has Open Graph type', home.includes('<meta property="og:type" content="website">'));
assert(
  'homepage has Open Graph image',
  home.includes('<meta property="og:image" content="https://rowlandekemezie.com/social/card.png">')
);
assert('homepage exposes Organization JSON-LD', home.includes('"@type":"Organization"'));
assert('Organization schema has contactPoint', home.includes('"contactPoint"'));
assert('Organization schema has PostalAddress', home.includes('"@type":"PostalAddress"'));
for (const [name, html] of [
  ['writing', writing],
  ['projects', projects],
  ['about', about],
  ['contact', contact]
]) {
  assert(
    `Organization JSON-LD stays on the homepage, not on ${name}`,
    !html.includes('"@type":"Organization"') && !html.includes('"contactPoint"')
  );
}
assert('homepage links developer resources', home.includes('href="/developers/"'));
assert('homepage links canonical about page', home.includes('href="/about/"'));
assert(
  'worker permanently redirects the legacy about path',
  workerSource.includes("url.pathname === '/pages/about'") &&
    workerSource.includes("url.pathname = '/about/'") &&
    workerSource.includes('Response.redirect(url.toString(), 301)')
);
assert(
  'worker preserves legacy tag links with canonical redirects',
  workerSource.includes("'software-engineering': 'software-architecture'") &&
    workerSource.includes("'visual-testing': 'software-quality'") &&
    workerSource.includes('url.pathname = `/tags/${canonicalTag}/`')
);
assert('homepage links contact page', home.includes('href="/contact/"'));
assert('homepage links privacy page', home.includes('href="/privacy/"'));
assert('browser 404 links the sitemap', notFoundHtml.includes('href="/sitemap.xml"'));
assert('browser 404 links llms.txt', notFoundHtml.includes('href="/llms.txt"'));
assert('browser 404 links developer resources', notFoundHtml.includes('href="/developers/"'));

for (const [name, html] of [
  ['about', about],
  ['contact', contact],
  ['privacy', privacy]
]) {
  assert(`${name} trust page has at least 500 visible characters`, visibleText(html).length >= 500);
}

assert('developer page names Rowland', developers.includes('Rowland I. Ekemezie developer resources'));
assert('developer page links OpenAPI', developers.includes('href="/openapi.json"'));
assert('developer page links llms.txt', developers.includes('href="/llms.txt"'));
assert('developer page documents profile API', developers.includes('/api/v1/profile'));
assert('developer page documents Markdown negotiation', developers.includes('Accept: text/markdown'));

const openapi = JSON.parse(openapiText);
const profileOperation = openapi.paths?.['/api/v1/profile']?.get;
const successResponse = profileOperation?.responses?.['200'];
const successSchema = successResponse?.content?.['application/json']?.schema;
assert('OpenAPI uses version 3.1.0', openapi.openapi === '3.1.0');
assert('OpenAPI uses the same origin as the served specification', openapi.servers?.[0]?.url === '/');
assert('OpenAPI declares the API unauthenticated by default', Array.isArray(openapi.security) && openapi.security.length === 0);
assert('OpenAPI publishes getPublicProfile operation', profileOperation?.operationId === 'getPublicProfile');
assert('OpenAPI operation has a description', profileOperation?.description?.length > 40);
assert('profile operation explicitly requires no authentication', Array.isArray(profileOperation?.security) && profileOperation.security.length === 0);
assert(
  'OpenAPI success response has an inline typed schema',
  successSchema?.type === 'object' &&
    Boolean(successSchema?.properties?.name) &&
    Boolean(successSchema?.properties?.resources)
);
assert('OpenAPI documents RateLimit-Limit', Boolean(successResponse?.headers?.['RateLimit-Limit']));
assert('OpenAPI documents RateLimit-Policy', Boolean(successResponse?.headers?.['RateLimit-Policy']));
assert(
  'OpenAPI defines a typed problem response',
  openapi.components?.responses?.ProblemResponse?.content?.['application/problem+json']?.schema?.$ref ===
    '#/components/schemas/ProblemDetails'
);
assert('OpenAPI error schema includes code', Boolean(openapi.components?.schemas?.ProblemDetails?.properties?.code));
assert('OpenAPI error schema includes message', Boolean(openapi.components?.schemas?.ProblemDetails?.properties?.message));
assert('OpenAPI error schema includes hint', Boolean(openapi.components?.schemas?.ProblemDetails?.properties?.hint));

assert('llms.txt identifies the site', llms.startsWith('# Rowland I. Ekemezie'));
assert('llms.txt includes when-to-use guidance', llms.includes('## When to use this site'));
assert('llms.txt links OpenAPI', llms.includes('https://rowlandekemezie.com/openapi.json'));
assert('llms.txt links developer resources', llms.includes('https://rowlandekemezie.com/developers/'));
assert('agent instructions use Markdown heading', agents.startsWith('# Agent instructions'));
assert('agent instructions describe public API', agents.includes('GET /api/v1/profile'));
assert('Markdown homepage has meaningful content', markdownHome.length >= 500);
assert('Markdown homepage starts with a clear H1', markdownHome.startsWith('# Rowland I. Ekemezie'));
assert(
  'Markdown homepage links the writing and projects pages',
  markdownHome.includes('https://rowlandekemezie.com/writing/') &&
    markdownHome.includes('https://rowlandekemezie.com/projects/')
);
assert(
  'llms.txt links the writing and projects pages',
  llms.includes('https://rowlandekemezie.com/writing/') && llms.includes('https://rowlandekemezie.com/projects/')
);
// _agent/home.md is static, so every essay it lists must still be a built page.
for (const [, path] of markdownHome.matchAll(/\(https:\/\/rowlandekemezie\.com(\/posts\/[^)\s]+\/)\)/g)) {
  assert(`Markdown homepage essay link ${path} resolves to a built page`, existsSync(resolve(distDir, `.${path}index.html`)));
}

for (const userAgent of [
  'ChatGPT-User',
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'PerplexityBot',
  'DeepSeekBot',
  'Applebot-Extended',
  'ora-agent'
]) {
  assert(`robots.txt explicitly allows ${userAgent}`, robots.includes(`User-agent: ${userAgent}\nAllow: /`));
}

for (const path of ['/about/', '/contact/', '/privacy/', '/developers/']) {
  assert(
    `sitemap contains ${path}`,
    sitemap.includes(`<loc>https://rowlandekemezie.com${path}</loc>`)
  );
}

assert('static headers vary on Accept', headers.includes('Vary: Accept, Accept-Encoding'));
assert('worker exposes text/markdown', workerSource.includes('text/markdown; charset=utf-8'));
assert('worker exposes problem+json', workerSource.includes('application/problem+json; charset=utf-8'));
assert('worker exposes the versioned profile API', workerSource.includes("'/api/v1/profile'"));
assert('worker exposes RateLimit-Limit', workerSource.includes("'RateLimit-Limit'"));
assert('worker has agent-recovery 404 guidance', workerSource.includes('# Page not found'));

const workerFactory = new Function(
  `${workerSource.replace('export default', 'const worker =')}\nreturn worker;`
);
const worker = workerFactory();
const fakeEnv = {
  ASSETS: {
    async fetch(request) {
      const path = new URL(request.url).pathname;
      const isHead = request.method === 'HEAD';

      if (path === '/_agent/home.md') {
        return new Response(isHead ? null : markdownHome, {
          status: 200,
          headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
        });
      }

      if (path === `/posts/${samplePostSlug}.md`) {
        return new Response(isHead ? null : samplePostMarkdown, {
          status: 200,
          headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
        });
      }

      if (path === '/about.md') {
        return new Response(isHead ? null : aboutMarkdown, {
          status: 200,
          headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
        });
      }

      if (path === '/about/') {
        return new Response(isHead ? null : about, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }

      if (path === `/posts/${samplePostSlug}/`) {
        return new Response(isHead ? null : samplePostHtml, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }

      if (path === '/') {
        return new Response(isHead ? null : home, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }

      return new Response(isHead ? null : notFoundHtml, {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
  }
};

const markdownResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/', {
    headers: { Accept: 'text/markdown' }
  }),
  fakeEnv
);
assert('Accept: text/markdown returns 200', markdownResponse.status === 200);
assert(
  'Accept: text/markdown returns Markdown content type',
  markdownResponse.headers.get('Content-Type') === 'text/markdown; charset=utf-8'
);
assert('negotiated response Vary includes Accept', markdownResponse.headers.get('Vary')?.includes('Accept'));
assert(
  'negotiated response Vary includes Accept-Encoding',
  markdownResponse.headers.get('Vary')?.includes('Accept-Encoding')
);
assert('negotiated Markdown contains homepage H1', (await markdownResponse.text()).startsWith('# Rowland I. Ekemezie'));

const browserResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/', {
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    }
  }),
  fakeEnv
);
assert('normal browser Accept receives HTML', browserResponse.headers.get('Content-Type')?.startsWith('text/html'));

const weightedHtmlResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/', {
    headers: { Accept: 'text/markdown;q=0.2, text/html;q=1' }
  }),
  fakeEnv
);
assert('Accept q-values prefer HTML when requested', weightedHtmlResponse.headers.get('Content-Type')?.startsWith('text/html'));

const unacceptableResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/', {
    headers: { Accept: 'application/json' }
  }),
  fakeEnv
);
assert('unsupported homepage representation returns 406', unacceptableResponse.status === 406);

assert('essay Markdown starts with its title', samplePostMarkdown.startsWith('# External Systems Lie'));
assert(
  'essay Markdown names its canonical URL',
  samplePostMarkdown.includes(`Canonical URL: https://rowlandekemezie.com/posts/${samplePostSlug}/`)
);
assert('essay Markdown carries the article body', samplePostMarkdown.includes('## The payment that moved backwards'));
assert('essay Markdown has no page chrome', !/<(nav|script|form)\b/i.test(samplePostMarkdown));
assert('essay Markdown has no unresolved local image paths', !/\]\(\.\//.test(samplePostMarkdown));
assert(
  'essay HTML advertises its Markdown alternate',
  samplePostHtml.includes(`<link rel="alternate" type="text/markdown" href="/posts/${samplePostSlug}.md">`)
);
assert('static headers vary essays on Accept', headers.includes('/posts/*\n  Vary: Accept, Accept-Encoding'));

const postMarkdownResponse = await worker.fetch(
  new Request(`https://rowlandekemezie.com/posts/${samplePostSlug}/`, {
    headers: { Accept: 'text/markdown' }
  }),
  fakeEnv
);
assert('essay Accept: text/markdown returns 200', postMarkdownResponse.status === 200);
assert(
  'essay Accept: text/markdown returns Markdown content type',
  postMarkdownResponse.headers.get('Content-Type') === 'text/markdown; charset=utf-8'
);
assert('negotiated essay Vary includes Accept', postMarkdownResponse.headers.get('Vary')?.includes('Accept'));
assert('negotiated essay body is the essay', (await postMarkdownResponse.text()).startsWith('# External Systems Lie'));

const postBrowserResponse = await worker.fetch(
  new Request(`https://rowlandekemezie.com/posts/${samplePostSlug}/`, {
    headers: { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' }
  }),
  fakeEnv
);
assert('essay browser request receives HTML', postBrowserResponse.headers.get('Content-Type')?.startsWith('text/html'));
assert('essay HTML response Vary includes Accept', postBrowserResponse.headers.get('Vary')?.includes('Accept'));

assert('robots.txt states the AI-use terms', robots.includes(`Content-Signal: ${CONTENT_SIGNAL}`));
assert('negotiated homepage Markdown carries Content-Signal', markdownResponse.headers.get('Content-Signal') === CONTENT_SIGNAL);
assert('negotiated essay Markdown carries Content-Signal', postMarkdownResponse.headers.get('Content-Signal') === CONTENT_SIGNAL);
assert('essay HTML does not carry Content-Signal', !postBrowserResponse.headers.has('Content-Signal'));

const directPostMarkdownResponse = await worker.fetch(
  new Request(`https://rowlandekemezie.com/posts/${samplePostSlug}.md`),
  fakeEnv
);
assert(
  'direct essay .md request carries Content-Signal',
  directPostMarkdownResponse.status === 200 && directPostMarkdownResponse.headers.get('Content-Signal') === CONTENT_SIGNAL
);

assert('About Markdown starts with the author name', aboutMarkdown.startsWith('# Rowland I. Ekemezie'));
assert('About Markdown carries the How I work section', aboutMarkdown.includes('## How I work'));
assert('About Markdown does not expose the email address', !aboutMarkdown.includes('@'));
assert('About HTML advertises its Markdown alternate', about.includes('<link rel="alternate" type="text/markdown" href="/about.md">'));
assert('static headers vary About on Accept', headers.includes('/about/\n  Vary: Accept, Accept-Encoding'));

const aboutMarkdownResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/about/', { headers: { Accept: 'text/markdown' } }),
  fakeEnv
);
assert(
  'About Accept: text/markdown returns Markdown',
  aboutMarkdownResponse.status === 200 &&
    aboutMarkdownResponse.headers.get('Content-Type') === 'text/markdown; charset=utf-8' &&
    aboutMarkdownResponse.headers.get('Content-Signal') === CONTENT_SIGNAL
);
const aboutBrowserResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/about/', {
    headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }
  }),
  fakeEnv
);
assert(
  'About browser request receives HTML that varies on Accept',
  aboutBrowserResponse.headers.get('Content-Type')?.startsWith('text/html') &&
    aboutBrowserResponse.headers.get('Vary')?.includes('Accept')
);

const missingPostResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/posts/essay-that-does-not-exist/', {
    headers: { Accept: 'text/markdown' }
  }),
  fakeEnv
);
assert('missing essay in Markdown keeps HTTP 404', missingPostResponse.status === 404);

const agentNotFoundResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/path-that-does-not-exist', {
    headers: { 'User-Agent': 'ora-agent' }
  }),
  fakeEnv
);
const agentNotFound = await agentNotFoundResponse.text();
assert('agent 404 keeps real HTTP 404 status', agentNotFoundResponse.status === 404);
assert('agent 404 Markdown carries Content-Signal', agentNotFoundResponse.headers.get('Content-Signal') === CONTENT_SIGNAL);
assert(
  'agent 404 returns Markdown',
  agentNotFoundResponse.headers.get('Content-Type') === 'text/markdown; charset=utf-8'
);
assert('agent 404 points to sitemap', agentNotFound.includes('[Sitemap](https://rowlandekemezie.com/sitemap.xml)'));
assert('agent 404 points to llms.txt', agentNotFound.includes('[llms.txt](https://rowlandekemezie.com/llms.txt)'));
assert('agent 404 points to developer resources', agentNotFound.includes('[Developer resources](https://rowlandekemezie.com/developers/)'));
assert('agent 404 points to the writing index', agentNotFound.includes('[Writing](https://rowlandekemezie.com/writing/)'));
assert('agent 404 points to projects', agentNotFound.includes('[Projects](https://rowlandekemezie.com/projects/)'));

const wildcardNotFoundResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/another-missing-path', {
    headers: { Accept: '*/*' }
  }),
  fakeEnv
);
assert('wildcard 404 receives recoverable Markdown', wildcardNotFoundResponse.headers.get('Content-Type') === 'text/markdown; charset=utf-8');

const browserNotFoundResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/browser-missing-path', {
    headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }
  }),
  fakeEnv
);
assert('browser 404 keeps the HTML design', browserNotFoundResponse.status === 404 && browserNotFoundResponse.headers.get('Content-Type')?.startsWith('text/html'));

const profileResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/api/v1/profile', {
    headers: { Accept: 'application/json' }
  }),
  fakeEnv
);
const profile = await profileResponse.json();
assert('profile API returns 200 JSON', profileResponse.status === 200 && profile.name === 'Rowland I. Ekemezie');
assert('profile API returns RateLimit-Limit', profileResponse.headers.get('RateLimit-Limit') === '120');
assert('profile API returns RateLimit-Policy', profileResponse.headers.get('RateLimit-Policy') === '120;w=60');
assert('profile API points writing at the writing index', profile.resources?.writing === 'https://rowlandekemezie.com/writing/');
assert('profile API links the projects page', profile.resources?.projects === 'https://rowlandekemezie.com/projects/');
const resourceSchema = openapi.components?.schemas?.ResourceLinks;
assert(
  'profile API resources match the OpenAPI ResourceLinks schema',
  Object.keys(profile.resources ?? {}).every((key) => key in (resourceSchema?.properties ?? {})) &&
    (resourceSchema?.required ?? []).every((key) => typeof profile.resources?.[key] === 'string')
);

const methodErrorResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/api/v1/profile', { method: 'POST' }),
  fakeEnv
);
const methodError = await methodErrorResponse.json();
assert('profile API rejects writes with 405', methodErrorResponse.status === 405);
assert(
  'profile API errors are problem+json',
  methodErrorResponse.headers.get('Content-Type') === 'application/problem+json; charset=utf-8'
);
assert('profile API errors expose code', methodError.code === 'METHOD_NOT_ALLOWED');
assert('profile API errors expose message', typeof methodError.message === 'string' && methodError.message.length > 0);
assert('profile API errors expose hint', typeof methodError.hint === 'string' && methodError.hint.length > 0);

const missingApiResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/api/v1/missing'),
  fakeEnv
);
const missingApi = await missingApiResponse.json();
assert('unknown API resource returns JSON 404', missingApiResponse.status === 404);
assert('unknown API resource exposes stable code', missingApi.code === 'RESOURCE_NOT_FOUND');

const subscribeCompatibilityResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'person@example.com' })
  }),
  fakeEnv
);
const subscribeCompatibility = await subscribeCompatibilityResponse.json();
assert(
  'newsletter API keeps the existing error property for the frontend',
  typeof subscribeCompatibility.error === 'string'
);

const subscribeCrossOriginResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify({ email: 'person@example.com' })
  }),
  fakeEnv
);
assert('newsletter API rejects cross-origin posts', subscribeCrossOriginResponse.status === 403);

const subscribeHoneypotResponse = await worker.fetch(
  new Request('https://rowlandekemezie.com/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://rowlandekemezie.com' },
    body: JSON.stringify({ email: 'person@example.com', website: 'https://spam.example' })
  }),
  { ...fakeEnv, KIT_API_KEY: 'test', KIT_FORM_ID: '1' }
);
assert('newsletter API silently accepts honeypot submissions', subscribeHoneypotResponse.status === 200);
assert('newsletter API creates subscribers as inactive for double opt-in', workerSource.includes("state: 'inactive'"));

for (const [from, to] of [
  ['https://www.rowlandekemezie.com/about/', 'https://rowlandekemezie.com/about/'],
  ['https://rowlandekemezie.com/page/2/', 'https://rowlandekemezie.com/writing/'],
  ['https://rowlandekemezie.com/tag/react/', 'https://rowlandekemezie.com/tags/web-development/'],
  ['https://rowlandekemezie.com/tag/react/page/2/', 'https://rowlandekemezie.com/tags/web-development/'],
  ['https://rowlandekemezie.com/category/software/', 'https://rowlandekemezie.com/categories/software/']
]) {
  const redirect = await worker.fetch(new Request(from), fakeEnv);
  assert(`${from} redirects permanently`, redirect.status === 301 && redirect.headers.get('Location') === to);
}

const htmlAssetResponse = await worker.fetch(new Request('https://rowlandekemezie.com/missing-page/', {
  headers: { Accept: 'text/html' }
}), fakeEnv);
assert('non-negotiated routes do not add Vary: Accept', !htmlAssetResponse.headers.get('Vary')?.includes('Accept'));

console.log('Agent readiness verification passed.');
