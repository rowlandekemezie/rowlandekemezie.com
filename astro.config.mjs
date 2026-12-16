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
