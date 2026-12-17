import katex from "katex"
import type { Plugin } from "vite"

type MathNode = string | [string, Record<string, string>, Array<MathNode>]

const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#x27|#39|nbsp);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: "\"", "#x27": "'", "#39": "'", nbsp: "\u00a0" } as Record<string, string>)[e]!)

/** Parses KaTeX's well-formed HTML output into a tree. */
export const parseMarkup = (html: string): MathNode => {
  const root: [string, Record<string, string>, Array<MathNode>] = ["#root", {}, []]
  const stack = [root]
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const top = stack[stack.length - 1]!
    if (m[5] !== undefined) { top[2].push(decode(m[5])); continue }
    const [, close, tag, rawAttrs, selfClose] = m
    if (close) { stack.pop(); continue }
    const attrs: Record<string, string> = {}
    for (const a of rawAttrs!.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) attrs[a[1]!] = decode(a[2] ?? "")
    const node: [string, Record<string, string>, Array<MathNode>] = [tag!, attrs, []]
    top[2].push(node)
    if (!selfClose) stack.push(node)
  }
  if (root[2].length !== 1) throw new Error("expected one root element")
  return root[2][0]!
}

/** Typesets `$..$` inline code and ```math blocks of compiled Markdown modules at build time. */
export const mathPlugin = (): Plugin => ({
  name: "school:math",
  enforce: "post",
  transform(code, id) {
    if (!id.endsWith(".md")) return null
    const table: Record<string, MathNode> = {}
    const add = (tex: string, display: boolean) => {
      const key = (display ? "D:" : "I:") + tex
      if (key in table) return
      const html = katex.renderToString(tex, { displayMode: display, output: "html", throwOnError: true, strict: "error" })
      table[key] = parseMarkup(html)
    }
    const first = code.split("\n", 1)[0]!
    if (!first.startsWith("export default ")) throw new Error(`unexpected Markdown module format in ${id}`)
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk)
      if (node === null || typeof node !== "object") return
      const n = node as Record<string, unknown>
      if (n._tag === "InlineCode" && typeof n.value === "string") {
        const mm = /^\$(.+)\$$/s.exec(n.value)
        if (mm) add(mm[1]!, false)
      }
      if (n._tag === "CodeBlock" && n.language === "math" && typeof n.value === "string") add(n.value, true)
      Object.values(n).forEach(walk)
    }
    walk(JSON.parse(first.slice("export default ".length)))
    return { code: code + `\nexport const math = ${JSON.stringify(table)}\n`, map: null }
  }
})
