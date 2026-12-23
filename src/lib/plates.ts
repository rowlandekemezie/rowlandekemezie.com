// One plate per essay in the stack (DESIGN-2.md F2): plate 0 is the oldest published essay, the
// newest is N - 1. The hub link and the /writing/ world carry N and plateData; each /writing/ row
// carries its plateIndex (RealmWorld.astro); lines.ts uses plateIndex for a line's plate.
import { getPostPath, parsePostDate, type PostEntry } from './content';

/** Every published post, oldest first; ties by route path. Plate i is index i. */
export function platePosts(posts: readonly PostEntry[]): PostEntry[] {
  return posts
    .filter((post) => !post.data.draft)
    .map((post) => ({ post, path: getPostPath(post), time: parsePostDate(post.data.date).getTime() }))
    .sort((a, b) => a.time - b.time || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map(({ post }) => post);
}

/** The plate index of the post at `path` (a route such as `/posts/the-alignment-tax/`), or −1. */
export function plateIndex(posts: readonly PostEntry[], path: string): number {
  return platePosts(posts).findIndex((post) => getPostPath(post) === path);
}

/** Per plate: 1 for a series post, plus 4 for an archived one. */
export function plateData(posts: readonly PostEntry[]): number[] {
  return platePosts(posts).map((post) => (post.data.series ? 1 : 0) + (post.data.archived ? 4 : 0));
}
