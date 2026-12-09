import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');

const requiredFiles = [
  'index.html',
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
  about,
  seriesIndex,
  aiSeries,
  topThirty,
  percy,
  rss,
  sitemap,
  robots
].join('\n');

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
    'Home page includes generated Astro asset paths for cards',
    home.includes('/_astro/')
  ],
  [
    'Home page leads with the writing index',
    home.includes('<h1 id="writing-heading"') &&
      home.includes('>Writing</h1>') &&
      !home.includes('class="about-avatar"')
  ],
  [
    'Home page includes client-side post search',
    home.includes('data-post-search') &&
      home.includes('>Search writing</summary>') &&
      home.includes('placeholder="Search all essays"')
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
    'Home page lists earlier writing in a year-grouped archive',
    home.includes('id="post-archive-heading"') &&
      home.includes('/posts/improving-your-visual-review-with-percy/')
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
    home.includes('href="/" aria-current="page"') && about.includes('href="/about/" aria-current="page"')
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
  ]
];

for (const [description, passed] of assertions) {
  if (!passed) {
    throw new Error(`Static output verification failed: ${description}`);
  }
}

console.log('Static output verification passed.');
