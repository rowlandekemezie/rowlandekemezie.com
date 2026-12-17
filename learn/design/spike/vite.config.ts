import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import { markdown } from "effect/ui/html/MarkdownVite"
import { defineConfig } from "vite"
import { LessonFrontmatter, LessonInlineIslands, LessonIslands } from "./src/islands.ts"
import { mathPlugin } from "./vite-math.ts"

export default defineConfig({
  base: process.env.BASE ?? "/",
  plugins: [
    markdown({ islands: LessonIslands, inlineIslands: LessonInlineIslands, frontmatter: LessonFrontmatter }),
    mathPlugin(),
    htmlServer({ entry: "/src/entry.server.ts" })
  ]
})
