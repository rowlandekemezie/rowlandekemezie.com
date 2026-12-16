/**
 * Prose images on reading pages (DESIGN-2.md F13).
 *
 * - The first image in a post's prose is usually the first thing a reader sees, so it loads
 *   eagerly at high priority, with a column-sized `srcset` and a `sizes` that matches the prose
 *   column, so a phone downloads a 728 px file instead of the original.
 * - Every later image stays lazy. It gets the same `srcset` only when `laterImages` is true.
 *   That is off by default: on an image-heavy post (Percy, 17 screenshots) the extra markup is
 *   about 2.3 KB, which its unchanged HTML budget (34,000 B) cannot hold. Turning it on is a
 *   budget decision for the owner (DESIGN-2.md AT-72 and section 11).
 *
 * Astro's image service makes the files: it drops any width above the original and adds the
 * original back as the largest candidate, so a small image is never enlarged.
 * Runs before Astro's own image step, which passes these properties to `getImage`.
 */
// 728 covers a 412 px phone at DPR 1.75 (721 device px) and the 42rem column at 1x; 1456 at 2x.
export const PROSE_IMAGE_WIDTHS = [728, 1456];
// The prose column never draws an image wider than 42rem; below 48rem it spans the viewport.
export const PROSE_IMAGE_SIZES = '(min-width:48rem) 42rem,100vw';

export default function rehypeLeadImage({ laterImages = false } = {}) {
  const responsive = (properties) => {
    properties.widths ??= PROSE_IMAGE_WIDTHS;
    properties.sizes ??= PROSE_IMAGE_SIZES;
  };

  return (tree) => {
    let lead = true;

    const visit = (node) => {
      if (node.type === 'element' && node.tagName === 'img') {
        const properties = (node.properties ??= {});

        if (lead) {
          properties.loading = 'eager';
          properties.fetchpriority = 'high';
          responsive(properties);
          lead = false;
        } else {
          properties.loading = 'lazy';
          delete properties.fetchpriority;
          delete properties.fetchPriority;
          if (laterImages) responsive(properties);
        }
      }

      for (const child of node.children ?? []) visit(child);
    };

    visit(tree);
  };
}
