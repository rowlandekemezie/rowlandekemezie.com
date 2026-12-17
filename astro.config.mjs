import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import agentDocs from "./src/integrations/agent-docs.mjs";
import rehypeLeadImage from "./src/lib/rehype-lead-image.mjs";

export default defineConfig({
  integrations: [mdx(), agentDocs()],
  redirects: {
    "/pages/about": "/about"
  },
  devToolbar: {
    enabled: false
  },
  markdown: {
    shikiConfig: {
      transformers: [
        {
          // github-dark's comment grey #6A737D is about 3.1:1 on --code-bg, below WCAG AA for
          // text (AT-11). #959DA5, github-dark's lighter grey, is above 5:1 on both themes.
          span(node) {
            const style = node.properties?.style;
            if (typeof style === "string") node.properties.style = style.replace(/#6A737D/gi, "#959DA5");
          }
        }
      ]
    },
    processor: unified({
      rehypePlugins: [
        rehypeSlug,
        [rehypeAutolinkHeadings, { behavior: "append" }],
        // Lead image eager, srcset and sizes on every prose image (DESIGN-2.md F13).
        rehypeLeadImage
      ]
    })
  },
  site: "https://rowlandekemezie.com"
});
