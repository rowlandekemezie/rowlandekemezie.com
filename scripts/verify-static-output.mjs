import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { chunksContaining, distFiles, distRelative, pageScripts } from './dist-modules.mjs';

const distDir = resolve(process.cwd(), 'dist');

const requiredFiles = [
  'index.html',
  '404.html',
  'writing/index.html',
  'projects/index.html',
  'logos/logo-1024.png',
  'logos/logo-48.png',
  'social/card.png',
  'rss.xml',
  'robots.txt',
  'sitemap.xml',
  'post-search.json',
  'about/index.html',
  'pages/about/index.html',
  'series/index.html',
  'series/ai-and-professional-practice/index.html',
  'tags/index.html',
  'tags/software-architecture/index.html',
  'categories/index.html',
  'categories/software/index.html',
  'posts/top-30-things-i-learnt-at-gitstart/index.html',
  'posts/improving-your-visual-review-with-percy/index.html'
];

for (const relativePath of requiredFiles) {
  const absolutePath = resolve(distDir, relativePath);

  if (!existsSync(absolutePath)) {
    throw new Error(`Missing expected build artifact: ${relativePath}`);
  }
}

const home = readFileSync(resolve(distDir, 'index.html'), 'utf8');
const writing = readFileSync(resolve(distDir, 'writing', 'index.html'), 'utf8');
const projects = readFileSync(resolve(distDir, 'projects', 'index.html'), 'utf8');
const notFound = readFileSync(resolve(distDir, '404.html'), 'utf8');
const cdnPost = readFileSync(
  resolve(distDir, 'posts', 'building-a-cdn-on-s3-compatible-object-storage', 'index.html'),
  'utf8'
);
const ajaxPost = readFileSync(
  resolve(distDir, 'posts', 'handling-ajax-in-your-react-application-with-agility', 'index.html'),
  'utf8'
);
const about = readFileSync(
  resolve(distDir, 'about', 'index.html'),
  'utf8'
);
const legacyAbout = readFileSync(
  resolve(distDir, 'pages', 'about', 'index.html'),
  'utf8'
);
const tagIndex = readFileSync(resolve(distDir, 'tags', 'index.html'), 'utf8');
const seriesIndex = readFileSync(
  resolve(distDir, 'series', 'index.html'),
  'utf8'
);
const aiSeries = readFileSync(
  resolve(distDir, 'series', 'ai-and-professional-practice', 'index.html'),
  'utf8'
);
const topThirty = readFileSync(
  resolve(distDir, 'posts', 'top-30-things-i-learnt-at-gitstart', 'index.html'),
  'utf8'
);
const percy = readFileSync(
  resolve(
    distDir,
    'posts',
    'improving-your-visual-review-with-percy',
    'index.html'
  ),
  'utf8'
);
const rss = readFileSync(resolve(distDir, 'rss.xml'), 'utf8');
const sitemap = readFileSync(resolve(distDir, 'sitemap.xml'), 'utf8');
const robots = readFileSync(resolve(distDir, 'robots.txt'), 'utf8');
const postSearch = readFileSync(resolve(distDir, 'post-search.json'), 'utf8');
const builtOutput = [
  home,
  writing,
  projects,
  about,
  seriesIndex,
  aiSeries,
  topThirty,
  percy,
  rss,
  sitemap,
  robots
].join('\n');

// The gateway at / and the realm pages (docs/portal/DESIGN.md 9.1 and 9.2).
const homeMain = home.slice(home.indexOf('<main'), home.indexOf('</main>') + '</main>'.length);
const startTags = (html) => html.match(/<[a-z][a-z0-9-]*\b[^>]*>/gi) ?? [];
const hasAttribute = (tag, name) => new RegExp(`\\s${name}(?=[\\s=>])`).test(tag);
const attributeValue = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const realmLinkTags = startTags(home).filter(
  (tag) => /^<a\s/.test(tag) && hasAttribute(tag, 'data-realm-link')
);
const realmLinkIds = realmLinkTags.map((tag) => attributeValue(tag, 'data-realm-link'));
const realmLinkHrefs = realmLinkTags.map((tag) => attributeValue(tag, 'href'));
const worldTag = startTags(home).find((tag) => hasAttribute(tag, 'data-world'));
const enterTag = startTags(home).find((tag) => /^<a\s/.test(tag) && hasAttribute(tag, 'data-portal-enter'));
const speculationRulesJson = home.match(/<script type="speculationrules">([\s\S]*?)<\/script>/)?.[1];
let speculationRules = null;
try {
  speculationRules = speculationRulesJson ? JSON.parse(speculationRulesJson) : null;
} catch {
  speculationRules = null;
}
const prefetchUrls = (speculationRules?.prefetch ?? []).flatMap((rule) => rule.urls ?? []);

const htmlFiles = distFiles(['.html']);
const htmlByPath = new Map(htmlFiles.map((file) => [distRelative(file), readFileSync(file, 'utf8')]));
const pagesWith = (predicate) =>
  [...htmlByPath].filter(([, html]) => predicate(html)).map(([path]) => path).sort();

// Chunks are found by the marker strings the portal modules carry (5.1).
const bootChunks = chunksContaining('rowland-portal-boot');
const engineChunks = chunksContaining('rowland-portal-engine');
const portalChunkNames = [...bootChunks, ...engineChunks].map((file) => basename(file));
const shipsPortal = (html, path) => {
  const { files } = pageScripts(html, path);
  return (
    portalChunkNames.some((name) => html.includes(name)) ||
    [...bootChunks, ...engineChunks].some((file) => files.has(file))
  );
};
const homeModuleGraph = pageScripts(home, 'index.html').moduleFiles;
// The engine ships only on the gateway and the two realm pages that carry the world in a column
// or band (DESIGN-2.md 2.3 amendment 2 and 11.2). Every other page is checked.
const portalPages = ['index.html', 'writing/index.html', 'projects/index.html'];
const pagesShippingPortal = [...htmlByPath]
  .filter(([path, html]) => !portalPages.includes(path) && shipsPortal(html, path))
  .map(([path]) => path);
// A realm page that carries the world markup must also load the boot chunk, or the world would
// stay a poster for every visitor.
const realmPagesMissingBoot = portalPages
  .filter((path) => path !== 'index.html' && htmlByPath.has(path))
  .filter((path) => /\sdata-world[\s>=]/.test(htmlByPath.get(path)))
  .filter((path) => !bootChunks.every((file) => pageScripts(htmlByPath.get(path), path).moduleFiles.has(file)));

// Search loads on intent: no page may reference the palette chunk statically (DESIGN-2.md 11.2).
const paletteChunks = distFiles(['.js'], resolve(distDir, '_astro')).filter((file) =>
  basename(file).startsWith('search-palette.')
);
const pagesReferencingPalette = [...htmlByPath]
  .filter(([path, html]) => {
    const { files } = pageScripts(html, path);
    return paletteChunks.some((file) => files.has(file) || html.includes(basename(file)));
  })
  .map(([path]) => path);

// Mermaid is loaded by the MermaidRenderer chunk, which only posts with a mermaid block may reference.
const mermaidChunks = distFiles(['.js'], resolve(distDir, '_astro')).filter((file) =>
  basename(file).startsWith('MermaidRenderer.')
);
const referencesMermaid = (html, path) => {
  const { files } = pageScripts(html, path);
  return mermaidChunks.some((file) => files.has(file) || html.includes(basename(file)));
};
const hasMermaidBlock = (html) =>
  html.includes('data-language="mermaid"') || html.includes('class="language-mermaid');
const mermaidPosts = [
  'posts/building-a-cdn-on-s3-compatible-object-storage/index.html',
  'posts/building-integration-systems-that-survive-reality/index.html',
  'posts/integrations-start-where-api-documentation-ends/index.html'
];
const pagesReferencingMermaid = [...htmlByPath]
  .filter(([path, html]) => referencesMermaid(html, path))
  .map(([path]) => path)
  .sort();
const pagesWithMermaidBlocks = pagesWith(hasMermaidBlock);

// The global stylesheet is the one every page links; the reduced-motion View Transition rule lives there.
const linkedStylesheets = (html) =>
  [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g)].map((match) => match[1]);
const globalCss = linkedStylesheets(percy)
  .filter((href) => linkedStylesheets(home).includes(href))
  .map((href) => readFileSync(resolve(distDir, `.${href}`), 'utf8'))
  .join('\n');

// Public text outputs that must never carry an owner TODO.
const textOutputs = distFiles(['.html', '.md', '.txt', '.xml', '.json']);
const filesWithOwnerTodos = textOutputs
  .filter((file) => readFileSync(file, 'utf8').includes('TODO(owner)'))
  .map(distRelative);
// Banned strings in any built text file, scripts included (DESIGN-2.md 0.2 and 11.2): the private
// deployment host and the unconfirmed projects.
const BANNED = /TODO\(owner\)|workers\.dev|instaxiv|marginalia|isomorphism\.xyz/i;
const filesWithBannedStrings = distFiles(['.html', '.md', '.txt', '.xml', '.json', '.js', '.mjs', '.css', '.svg', '.webmanifest'])
  .filter((file) => BANNED.test(readFileSync(file, 'utf8')))
  .map(distRelative);

const assertions = [
  [
    'Home page includes the favicon asset path',
    home.includes('/icons/favicon.svg')
  ],
  [
    'Home page does not reference a missing rowland.jpeg asset',
    !home.includes('/rowland.jpeg')
  ],
  [
    'Built archive output links to the imported GitStart article',
    builtOutput.includes('/posts/top-30-things-i-learnt-at-gitstart/')
  ],
  [
    'Home page does not leak raw frontmatter image paths',
    !home.includes('src="./images/')
  ],
  [
    'Home page loads hashed Astro assets',
    home.includes('/_astro/') &&
      bootChunks.length > 0 &&
      bootChunks.every((file) => homeModuleGraph.has(file))
  ],
  [
    'Writing index leads with the writing heading',
    writing.includes('<h1 id="writing-heading"') &&
      writing.includes('>Writing</h1>') &&
      !writing.includes('class="about-avatar"')
  ],
  [
    'Home page links every realm from its realm links',
    ['/writing/', '/projects/', '/about/', '/contact/'].every((href) => realmLinkHrefs.includes(href))
  ],
  [
    'Writing index includes client-side post search',
    writing.includes('data-post-search') &&
      writing.includes('>Search writing</summary>') &&
      writing.includes('placeholder="Search all essays"')
  ],
  [
    'Home page leaves post search to the writing index',
    !home.includes('data-post-search')
  ],
  [
    'Writing index does not repeat a read call to action for every post',
    !writing.includes('class="post-card-read"') && !writing.includes('>Read...</a>')
  ],
  [
    'Home page does not repeat a read call to action for every post',
    !home.includes('class="post-card-read"') && !home.includes('>Read...</a>')
  ],
  [
    'Post search catalog includes article metadata',
    postSearch.includes('Improving your Visual Review with Percy') &&
      postSearch.includes('/posts/improving-your-visual-review-with-percy/')
  ],
  [
    'Writing index lists earlier writing in a year-grouped archive',
    writing.includes('id="post-archive-heading"') &&
      writing.includes('/posts/improving-your-visual-review-with-percy/')
  ],
  [
    'Paginated archive pages are no longer generated',
    !existsSync(resolve(distDir, 'page')) && !sitemap.includes('/page/')
  ],
  [
    'Pages include a skip link to the main content',
    home.includes('class="skip-link" href="#main"') && home.includes('id="main"')
  ],
  [
    'Primary navigation marks the current page',
    writing.includes('href="/writing/" aria-current="page"') &&
      projects.includes('href="/projects/" aria-current="page"') &&
      about.includes('href="/about/" aria-current="page"') &&
      home.includes('class="site-brand" href="/" aria-current="page"')
  ],
  [
    'Posts without their own image fall back to the branded social card',
    cdnPost.includes('<meta property="og:image" content="https://rowlandekemezie.com/social/card.png">') &&
      cdnPost.includes('<meta name="twitter:card" content="summary_large_image">')
  ],
  [
    'Shared post titles leave the site name to og:site_name',
    cdnPost.includes('<meta property="og:title" content="How Far Can You Get Building a CDN on Top of S3-Compatible Object Storage?">')
  ],
  [
    'Article end links to newer and older essays',
    percy.includes('id="keep-reading-heading"')
  ],
  [
    'Archived posts show an archived note',
    ajaxPost.includes('class="archived-note"') && !topThirty.includes('class="archived-note"')
  ],
  [
    'Article dates use machine-readable time elements',
    topThirty.includes('<time datetime="')
  ],
  [
    '404 page is noindex and has no canonical URL',
    notFound.includes('<meta name="robots" content="noindex">') && !notFound.includes('rel="canonical"')
  ],
  [
    'Sitemap lists the about page exactly once',
    sitemap.split('<loc>https://rowlandekemezie.com/about/</loc>').length === 2
  ],
  [
    'Build output contains no Google Tag Manager script',
    !builtOutput.includes('googletagmanager.com')
  ],
  [
    'About page is published under /about/',
    about.includes(
      'Engineering leader, systems builder, and product-minded technologist'
    )
  ],
  [
    'Legacy About URL redirects to the canonical page',
    legacyAbout.includes('http-equiv="refresh"') &&
      legacyAbout.includes('/about')
  ],
  [
    'About page keeps an email contact link placeholder',
    about.includes('data-email-link')
  ],
  [
    'About page does not expose the raw contact email in HTML',
    !about.includes('hello@rowlandekemezie.com')
  ],
  [
    'About page owns the profile portrait and social links',
    about.includes('class="about-avatar"') &&
      about.includes('class="about-socials"')
  ],
  [
    'Series index is published under /series/',
    seriesIndex.includes('<h1>Series</h1>')
  ],
  [
    'Series detail page includes the seeded AI series title',
    aiSeries.includes('AI and Professional Practice')
  ],
  [
    'Top 30 article exposes article Open Graph metadata',
    topThirty.includes('<meta property="og:type" content="article">')
  ],
  [
    'Top 30 article exposes BlogPosting JSON-LD',
    topThirty.includes('"@type":"BlogPosting"')
  ],
  [
    'Top 30 article uses the canonical imported post URL',
    topThirty.includes(
      'https://rowlandekemezie.com/posts/top-30-things-i-learnt-at-gitstart/'
    )
  ],
  [
    'Top 30 article offers a direct email reply',
    topThirty.includes('data-article-reply') &&
      topThirty.includes('data-email-link') &&
      topThirty.includes('Reply by email')
  ],
  [
    'Top 30 article no longer loads Disqus',
    !topThirty.includes('disqus.com') && !topThirty.includes('disqus_thread')
  ],
  [
    'Top 30 article does not leak raw frontmatter image paths',
    !topThirty.includes('src="./images/')
  ],
  [
    'Top 30 article links its heading anchors',
    topThirty.includes(
      'href="#1-problem--patience-its-hard-to-solve-a-problem-you-dont-fully-understand"'
    )
  ],
  [
    'Percy article preserves heading self-links',
    percy.includes('href="#the-problem"') &&
      percy.includes('aria-hidden="true"')
  ],
  [
    'Percy article includes the in-page table of contents',
    percy.includes('data-article-toc') &&
      percy.includes('aria-label="On this page"') &&
      percy.includes('data-heading-id="the-problem"')
  ],
  [
    'Percy article keeps the imported repository link',
    percy.includes('https://github.com/rowlandekemezie/rowlandekemezie.com')
  ],
  [
    'Percy article uses generated Astro asset paths',
    percy.includes('/_astro/')
  ],
  [
    'RSS contains the site feed title',
    rss.includes('<title>Rowland I. Ekemezie</title>')
  ],
  [
    'RSS contains the imported GitStart post URL',
    rss.includes(
      'https://rowlandekemezie.com/posts/top-30-things-i-learnt-at-gitstart/'
    )
  ],
  [
    'Sitemap contains the site root URL',
    sitemap.includes('<loc>https://rowlandekemezie.com/</loc>')
  ],
  [
    'Sitemap contains the about page URL',
    sitemap.includes('<loc>https://rowlandekemezie.com/about/</loc>') &&
      !sitemap.includes('<loc>https://rowlandekemezie.com/pages/about/</loc>')
  ],
  [
    'Sitemap contains the imported GitStart post URL',
    sitemap.includes(
      '<loc>https://rowlandekemezie.com/posts/top-30-things-i-learnt-at-gitstart/</loc>'
    )
  ],
  [
    'Sitemap contains the software architecture tag URL',
    sitemap.includes(
      '<loc>https://rowlandekemezie.com/tags/software-architecture/</loc>'
    )
  ],
  [
    'Tag index exposes the curated ten-topic taxonomy',
    (tagIndex.match(/href="\/tags\/[^"]+\/"/g) ?? []).length === 10 &&
      tagIndex.includes('Engineering Leadership') &&
      tagIndex.includes('Software Quality')
  ],
  [
    'Sitemap contains the AI series URL',
    sitemap.includes(
      '<loc>https://rowlandekemezie.com/series/ai-and-professional-practice/</loc>'
    )
  ],
  [
    'Robots references the canonical sitemap URL',
    robots.includes('Sitemap: https://rowlandekemezie.com/sitemap.xml')
  ],
  [
    'Build output contains no Cloudflare email protection rewrite paths',
    !builtOutput.includes('/cdn-cgi/l/email-protection')
  ],
  [
    'Build output contains no Universal Analytics identifier',
    !builtOutput.includes('UA-')
  ],
  [
    'Build output contains no Google Analytics embed assets',
    !builtOutput.includes('google-analytics.com')
  ],
  [
    'Home has no canvas in server HTML',
    !home.includes('<canvas')
  ],
  [
    'Home main has at least 3 essay links',
    (homeMain.match(/href="\/posts\//g) ?? []).length >= 3
  ],
  [
    'Home exposes the world contract',
    Boolean(worldTag) &&
      worldTag.includes('data-portal-state="poster"') &&
      home.includes('id="gateway"') &&
      home.includes('id="realms"') &&
      home.includes('id="realms-heading"') &&
      ['writing', 'projects', 'about', 'contact'].every((id) => realmLinkIds.includes(id)) &&
      realmLinkIds.length === 4 &&
      Boolean(enterTag) &&
      attributeValue(enterTag, 'href') === '#realms'
  ],
  [
    'Home prefetches realm pages',
    home.includes('type="speculationrules"') &&
      ['/writing/', '/projects/', '/about/'].every((url) => prefetchUrls.includes(url)) &&
      !('prerender' in (speculationRules ?? {})) &&
      pagesWith((html) => html.includes('type="speculationrules"')).join() === 'index.html'
  ],
  [
    'Engine never ships on reading pages',
    bootChunks.length > 0 &&
      engineChunks.length > 0 &&
      pagesShippingPortal.length === 0
  ],
  [
    'Realm pages with a world load the boot chunk',
    realmPagesMissingBoot.length === 0
  ],
  [
    'Search palette loads on intent only',
    paletteChunks.length <= 1 && pagesReferencingPalette.length === 0
  ],
  [
    'No banned strings shipped',
    filesWithBannedStrings.length === 0
  ],
  [
    'Mermaid loads only where needed',
    mermaidChunks.length === 1 &&
      mermaidPosts.every((path) => pagesReferencingMermaid.includes(path)) &&
      !pagesReferencingMermaid.includes('index.html') &&
      !pagesReferencingMermaid.includes('posts/improving-your-visual-review-with-percy/index.html') &&
      pagesReferencingMermaid.join() === pagesWithMermaidBlocks.join()
  ],
  [
    'Post chrome kept',
    percy.includes('data-scroll-progress') &&
      percy.includes('data-scroll-top') &&
      percy.includes('class="skip-link"') &&
      percy.includes('data-theme-toggle') &&
      percy.includes('data-subscribe-form')
  ],
  [
    'No owner TODOs shipped',
    filesWithOwnerTodos.length === 0
  ],
  [
    'Sitemap lists the realm pages',
    sitemap.split('<loc>https://rowlandekemezie.com/writing/</loc>').length === 2 &&
      sitemap.split('<loc>https://rowlandekemezie.com/projects/</loc>').length === 2
  ],
  [
    '404 links the writing index',
    notFound.includes('<a href="/writing/">Writing index</a>') &&
      !notFound.includes('<a href="/">Writing index</a>')
  ],
  [
    'Projects page lists confirmed projects only',
    projects.includes('id="object-edge"') &&
      projects.includes('id="swfactory"') &&
      projects.includes('id="proofworks"') &&
      !/instaxiv|marginalia|isomorphism/i.test(projects) &&
      projects.includes('id="written-heading"')
  ],
  [
    'Reduced-motion paths exist',
    bootChunks.length > 0 &&
      bootChunks.every((file) => {
        const source = readFileSync(file, 'utf8');
        return (
          source.includes('prefers-reduced-motion') &&
          source.includes('saveData') &&
          source.includes('deviceMemory')
        );
      }) &&
      // The opt-in is inline in <head> on every page; Chromium drops it at random from external CSS.
      requiredFiles
        .filter((file) => file.endsWith('.html'))
        .every((file) => {
          const html = readFileSync(resolve(distDir, file), 'utf8');
          if (html.includes('http-equiv="refresh"')) return true; // redirect stub, no layout
          return html.split('</head>')[0].includes('<style>@view-transition{navigation:auto}</style>');
        }) &&
      /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)\s*\{[^@]*?::view-transition-group\(\*\)\s*\{\s*animation:\s*none\s*[;}]/.test(globalCss)
  ]
];

for (const [description, passed] of assertions) {
  if (!passed) {
    const detail = {
      'Mermaid loads only where needed': `pages referencing the MermaidRenderer chunk: ${pagesReferencingMermaid.join(', ') || 'none'}; pages with a mermaid block: ${pagesWithMermaidBlocks.join(', ') || 'none'}`,
      'No owner TODOs shipped': `files: ${filesWithOwnerTodos.join(', ')}`,
      'Home prefetches realm pages': `pages with speculation rules: ${pagesWith((html) => html.includes('type="speculationrules"')).join(', ')}`,
      'Home exposes the world contract': `realm links: ${realmLinkIds.join(', ')}`,
      'Engine never ships on reading pages': `pages: ${pagesShippingPortal.join(', ')}`,
      'Realm pages with a world load the boot chunk': `pages: ${realmPagesMissingBoot.join(', ')}`,
      'Search palette loads on intent only': `pages: ${pagesReferencingPalette.join(', ')}`,
      'No banned strings shipped': `files: ${filesWithBannedStrings.join(', ')}`
    }[description];
    throw new Error(`Static output verification failed: ${description}${detail ? ` (${detail})` : ''}`);
  }
}

console.log('Static output verification passed.');
