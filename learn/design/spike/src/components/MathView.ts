import type { Html } from "effect/ui/html"

/** A node of precompiled KaTeX output: text, or [tag, attributes, children]. */
export type MathNode = string | readonly [string, Readonly<Record<string, string>>, ReadonlyArray<MathNode>]
export type MathTable = Readonly<Record<string, MathNode>>

const render = <M>(h: Html.H<M>, node: MathNode): any => {
  if (typeof node === "string") return node
  const [tag, attrs, children] = node
  const builder = (h as any)[tag]
  if (builder === undefined) throw new Error(`MathView: no builder for <${tag}>`)
  let el = builder
  for (const [k, v] of Object.entries(attrs)) {
    el = k === "class" ? el.class(v) : el.attr(k, v)
  }
  return children.length > 0 ? el.children(children.map((c) => render(h, c))) : el
}

export const MathView = <M>(h: Html.H<M>, table: MathTable | undefined, tex: string, display: boolean) => {
  const key = (display ? "D:" : "I:") + tex
  const tree = table?.[key]
  if (tree === undefined) return h.code.class("math-missing").children(tex)
  return display ? h.div.class("math-display").children(render(h, tree) as string) : h.span.class("math-inline").children(render(h, tree) as string)
}
