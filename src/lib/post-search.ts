export interface SearchPost {
  date: string;
  href: string;
  text: string;
  title: string;
}

export interface PostSearchCatalog {
  posts: SearchPost[];
}

const FIELDS = ['date', 'href', 'text', 'title'] as const;

// Each field present and a string: the same test as `'date' in value && typeof value.date ===
// 'string'` for every field, in fewer bytes of the /writing/ page script (JS before idle).
function isSearchPost(value: unknown): value is SearchPost {
  return typeof value === 'object' && value !== null && FIELDS.every((key) => typeof (value as Record<string, unknown>)[key] === 'string');
}

export function parsePostSearchCatalog(value: unknown): PostSearchCatalog {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('posts' in value) ||
    !Array.isArray(value.posts) ||
    !value.posts.every(isSearchPost)
  ) {
    throw new Error('Invalid post search catalog');
  }

  return { posts: value.posts };
}
