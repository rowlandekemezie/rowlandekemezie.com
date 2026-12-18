#!/usr/bin/env node
// Builds the lesson-to-lab map in labs.md §8 from the track files (decision C16: the track files
// are the source of truth for which lesson uses which lab).
//
//   node learn/design/curriculum/_check/labmap.mjs           print the generated blocks
//   node learn/design/curriculum/_check/labmap.mjs --write   rewrite them in labs.md
//
// labs.md §8 holds hand-written prose plus blocks fenced by <!-- labmap:NAME --> markers.

import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { DESIGN_DIR, loadAll, loadLabIds, labRefs, labQuestions, labModes } from "./parse.mjs"

const { tracks, lessons } = loadAll()
const labs = loadLabIds()
const code = (s) => "`" + s + "`"

// Ids the track files use that labs.md does not specify, and what labs.md says about each.
// Hand-maintained: the lead decides each one (see §8, "Lab ids without a spec").
export const UNSPECIFIED = {
  "bayes-update": "retired seed id; §2 renamed it `base-rate`",
  "regression-fit": "retired seed id; §2 merged it into `gradient-descent-3d` and `decision-boundary`",
  "signal-propagation": "§2 folded it into `training-doctor`",
  "broadcast-visualizer": "§2 cut it in favour of predict-the-shape practice items",
  "pca-3d": "no spec; `linear-transform` (`pca-axis`) covers PCA in 2D",
  "threshold-explorer": "no spec; `base-rate` (`roc-or-pr`) covers thresholds, PR and ROC",
  "svd-compress": "no spec",
  "sampling-distribution": "no spec",
  "float-precision": "no spec",
  "boosting-stepper": "no spec",
}

function describe(l) {
  const text = l.labText
  const refs = labRefs(text, labs)
  const worked = /^Worked prediction/i.test(text) || (l.labField?.rawLabel === "Worked prediction")
  const qs = labQuestions(text).filter((q) => !labs.has(q) && !refs.includes(q))
  const modes = labModes(text)
  const parts = []
  for (const r of refs) {
    const tier = labs.get(r)?.tier
    parts.push(code(r) + (tier === 3 ? " (tier 3)" : "") + (labs.has(r) ? "" : " (no spec)"))
  }
  let what = parts.join(", ")
  const detail = [...qs.map(code), ...modes]
  if (detail.length) what += `: ${detail.join(", ")}`
  let kind
  if (worked && refs.length) kind = "worked prediction, and revisits " + what
  else if (worked) kind = "worked prediction"
  else if (refs.length) kind = what
  else kind = /^none\b/i.test(text) ? "none" : "worked prediction"
  return { refs, worked: worked || !refs.length, kind }
}

const rows = lessons.filter((l) => l.id).map((l) => ({ l, ...describe(l) }))

function blockLessons() {
  const out = []
  out.push("| Track | Lesson | Path | Lab and question or mode, or worked prediction |")
  out.push("| --- | --- | --- | --- |")
  for (const r of rows) out.push(`| ${r.l.track} | ${code(r.l.id)} | ${r.l.path} | ${r.kind} |`)
  return out.join("\n")
}

function blockLabs() {
  const use = new Map()
  for (const r of rows) for (const id of r.refs) {
    if (!use.has(id)) use.set(id, [])
    use.get(id).push(r.l.id)
  }
  const out = []
  out.push("| Lab | Tier | Lessons that use it | Count |")
  out.push("| --- | --- | --- | --- |")
  for (const [id, info] of labs) {
    const ls = use.get(id) ?? []
    out.push(`| ${code(id)} | ${info.tier ?? "?"} | ${ls.length ? ls.map(code).join(", ") : "**none**"} | ${ls.length} |`)
  }
  const unknown = [...use.keys()].filter((id) => !labs.has(id))
  for (const id of unknown) {
    const ls = use.get(id)
    out.push(`| ${code(id)} | no spec | ${ls.map(code).join(", ")} | ${ls.length} |`)
  }
  const unused = [...labs.keys()].filter((id) => !use.has(id))
  const worked = rows.filter((r) => r.worked).length
  const withLab = rows.filter((r) => r.refs.some((id) => labs.has(id))).length
  out.push("")
  out.push(`${rows.length} lessons: ${withLab} use a specified lab, ${rows.filter((r) => r.refs.length && r.refs.every((id) => !labs.has(id))).length} use only an id with no spec, ${worked} use a worked prediction (${rows.filter((r) => r.worked && r.refs.length).length} of them also revisit a lab). ` +
    `Labs in this document used by no lesson: ${unused.length ? unused.map(code).join(", ") : "none"}. ` +
    `Ids used by lessons with no spec here: ${unknown.length ? unknown.map(code).join(", ") : "none"}.`)
  return out.join("\n")
}

function blockUnspecified() {
  const use = new Map()
  for (const r of rows) for (const id of r.refs) if (!labs.has(id)) {
    if (!use.has(id)) use.set(id, [])
    use.get(id).push(r.l.id)
  }
  const out = []
  out.push("| Id in the track files | Lessons | What this document says |")
  out.push("| --- | --- | --- |")
  for (const [id, ls] of use) out.push(`| ${code(id)} | ${ls.map(code).join(", ")} | ${UNSPECIFIED[id] ?? "no spec"} |`)
  if (!use.size) out.push("| — | — | Every lab id in the track files has a spec. |")
  return out.join("\n")
}

const blocks = { lessons: blockLessons, labs: blockLabs, unspecified: blockUnspecified }

if (process.argv.includes("--write")) {
  const file = join(DESIGN_DIR, "labs.md")
  let text = readFileSync(file, "utf8")
  for (const [name, fn] of Object.entries(blocks)) {
    const re = new RegExp(`(<!-- labmap:${name} -->)[\\s\\S]*?(<!-- /labmap:${name} -->)`)
    if (!re.test(text)) { console.error(`labs.md has no block "${name}"`); continue }
    const body = fn()
    text = text.replace(re, (_, a, b) => `${a}\n${body}\n${b}`)
  }
  writeFileSync(file, text)
  console.log("labs.md §8 blocks rewritten")
} else {
  for (const [name, fn] of Object.entries(blocks)) console.log(`\n<!-- labmap:${name} -->\n${fn()}\n<!-- /labmap:${name} -->`)
}
