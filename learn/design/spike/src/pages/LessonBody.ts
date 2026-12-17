import { Schema } from "effect"
import { Html, Markdown } from "effect/ui/html"
import { LessonIslands } from "../islands.ts"
import { SoftmaxLab } from "../labs/SoftmaxLab.ts"
import { MathView } from "../components/MathView.ts"
import lesson, { frontmatter, math } from "../content/attention.md"

export const LessonBody = Html.component({
  name: "LessonBody",
  model: Schema.Struct({}),
  message: Schema.Never
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.article.class("prose").children(
      h.h1(frontmatter?.title ?? ""),
      Markdown.view(h, Markdown.decodeDocument(lesson), {
        views: {
          InlineCode: (h, node) => {
            const m = /^\$(.+)\$$/s.exec(node.value)
            return m ? MathView(h, math, m[1]!, false) : h.code(node.value)
          },
          CodeBlock: (h, node) =>
            node.language._tag === "Some" && node.language.value === "math"
              ? MathView(h, math, node.value, true)
              : h.pre.attr("data-language", node.language._tag === "Some" ? node.language.value : "text").children(h.code(node.value))
        },
        islands: Markdown.islandsFor(LessonIslands, {
          SoftmaxLab: (h, { logits }, _c, occurrence) => SoftmaxLab(h, { key: `softmax-${occurrence}`, props: { logits } })
        })
      })
    )
})
