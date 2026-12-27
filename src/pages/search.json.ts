import type { APIRoute } from 'astro';
import { getPostPath, getPublishedPosts, groupPostsBySeries, groupPostsByTag } from '../lib/content';
import { projects } from '../lib/projects';
import { kebabCase, seriesRoute, site, tagRoute } from '../lib/site';
import type { SearchEntry, SearchIndex } from '../scripts/search-palette';

// The Search index (DESIGN-2.md F7), fetched once by src/scripts/search-palette.ts on the first open.
// Shape: { pages, posts, series, projects, tags }, each a list of { t: label, h: href } (posts add d and g).
// Every label is an existing site string: page names as the header and footer show them, post,
// series and tag names from the collection, project names from projects.ts.
const pages: SearchEntry[] = [
  { t: site.title, h: '/' },
  { t: 'Writing', h: '/writing/' },
  { t: 'Projects', h: '/projects/' },
  { t: 'About', h: '/about/' },
  { t: 'Contact', h: '/contact/' },
  { t: 'Series', h: '/series/' },
  { t: 'Tags', h: '/tags/' },
  { t: 'Developer resources', h: '/developers/' },
  { t: 'Privacy', h: '/privacy/' },
];

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const index = {
    pages,
    posts: posts.map((post) => ({
      t: post.data.title,
      h: getPostPath(post),
      d: post.data.date.slice(0, 10),
      g: post.data.tags,
    })),
    series: groupPostsBySeries(posts).map((series) => ({ t: series.title, h: seriesRoute(series.slug) })),
    projects: projects.map((project) => ({ t: project.name, h: `/projects/#${kebabCase(project.name)}` })),
    tags: groupPostsByTag(posts).map(([tag]) => ({ t: tag, h: tagRoute(tag) })),
  } satisfies SearchIndex;

  return new Response(JSON.stringify(index), {
    headers: {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
