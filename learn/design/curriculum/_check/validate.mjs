#!/usr/bin/env node
// Content check for the curriculum track files (learn/design/curriculum/*.md).
// Node 22, no dependencies. Exits 1 if any error is found.
//
//   node learn/design/curriculum/_check/validate.mjs            all findings, grouped by check
//   node learn/design/curriculum/_check/validate.mjs --summary  counts only
//   node learn/design/curriculum/_check/validate.mjs --json     machine-readable findings
//   node learn/design/curriculum/_check/validate.mjs --only=socratic-wrong,lab-unknown
//
// What it checks, and where each rule comes from:
//   ids, prerequisites, cross-references, cycles, reachability    01-outcomes.md §2, 00-brief.md
//   spine never depends on elite or elective                        01-outcomes.md §2
//   file order respects prerequisites within a track                track files ("in prerequisite order")
//   required fields, 3–7 Socratic steps with expected/wrong/follow-up   01-outcomes.md §3, learning-system.md §2.1
//   ≥ 3 practice items, at least half non-recognition                01-outcomes.md §5, learning-system.md §3.2
//     ([labels] map to §3.2 kinds via PRACTICE_KINDS in parse.mjs; an unmapped label is a warning)
//   ≥ 4 review cards                                                 01-outcomes.md §4
//   every objective tested by a practice item                        01-outcomes.md §2, §11
//   Build "(~N min)" or "none"; Sources present                       phases summaries, decisions.md C4
//   lab ids exist in labs.md; named question ids exist in that lab's spec (warning)   decisions.md C16
//   header hours = sum of lesson minutes (within 0.1 h)              decisions.md C4
//   banned words and constructions, rule 10 words included, outside Sources, code, a learner's
//     quoted wrong answer (after "Wrong:" or "Distractors:") and the FSRS grade name Easy
//                                                                    02-voice.md, decisions.md C5

import {
  TRACKS, TRACK_IDS, PHASE_OF, PATHS, REQUIRED_FIELDS, RECOGNITION_KINDS, PRACTICE_KINDS,
  loadAll, loadLabIds, labRefs, labQuestions, buildGraph, findCycles, reachableFrom, loadVoiceRules, proseOnly,
  DESIGN_DIR,
} from "./parse.mjs"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const args = new Set(process.argv.slice(2))
const only = [...args].find((a) => a.startsWith("--only="))?.slice(7).split(",")

// Each check has a code, a severity and a one-line description for the summary.
const CHECKS = {
  "track-missing": ["error", "track file missing"],
  "header": ["error", "H1 id, phase or header line wrong or missing"],
  "header-lessons": ["error", "header lesson count differs from the lessons in the file"],
  "header-hours": ["error", "header hours differ from the sum of lesson minutes by more than 0.1 h"],
  "id-format": ["error", "lesson id is not <track>.<slug>"],
  "id-duplicate": ["error", "lesson id used twice"],
  "prereq-unresolved": ["error", "prerequisite id does not exist"],
  "xref-unresolved": ["error", "cross-reference to a lesson id that does not exist"],
  "cycle": ["error", "prerequisite cycle"],
  "unreachable": ["error", "lesson not reachable from start.method"],
  "spine-off-spine": ["error", "spine lesson requires an elite or elective lesson"],
  "file-order": ["error", "prerequisite in the same track appears later in the file"],
  "phase-order": ["error", "lesson requires a lesson from a later phase"],
  "field-missing": ["error", "required field missing"],
  "field-duplicate": ["error", "field given twice"],
  "path-invalid": ["error", "Path is not spine, elite or elective"],
  "minutes": ["error", "Minutes not 'read N · practice M', or lesson minutes cannot be computed"],
  "read-limit": ["error", "reading over 25 minutes (01-outcomes.md §2: longer topics split)"],
  "objectives": ["error", "no objectives, or an objective without an O<n> id"],
  "socratic-count": ["error", "Socratic sequence does not have 3–7 steps"],
  "socratic-expected": ["error", "Socratic step without an expected answer (→)"],
  "socratic-wrong": ["error", "Socratic step without an anticipated wrong answer (Wrong:)"],
  "socratic-followup": ["error", "anticipated wrong answer without a follow-up question"],
  "practice-count": ["error", "fewer than 3 practice items"],
  "practice-kind": ["error", "practice item without a [kind]"],
  "practice-label": ["warning", "[kind] label that does not map to a learning-system.md §3.2 item kind"],
  "practice-recognition": ["error", "more than half the practice items are recognition (choice, multi-select, cloze)"],
  "objective-untagged": ["error", "practice items carry no (O<n>) tags, so objective coverage cannot be checked"],
  "objective-untested": ["error", "objective not tested by any practice item"],
  "practice-tag-unknown": ["error", "practice item tags an objective the lesson does not have"],
  "cards-count": ["error", "fewer than 4 review cards"],
  "build-format": ["error", "Build does not end with '(~N min)' and is not 'none'"],
  "sources": ["error", "Sources empty"],
  "lab-unknown": ["error", "lab id not in labs.md"],
  "voice-banned": ["error", "banned word, opener or construction (02-voice.md) outside Sources"],
  "voice-punctuation": ["error", "exclamation mark or emoji in prose"],
  "voice-context": ["warning", "word banned only in a figurative or non-technical sense: check the sense"],
  "voice-rule10": ["error", "02-voice.md rule 10 word (simply, just, easy, obviously, of course)"],
  "lab-predict": ["warning", "Lab field does not say what the learner predicts first"],
  "lab-question": ["warning", "question or challenge id not found in that lab's spec in labs.md"],
  "capstone-hours": ["warning", "capstone section gives no time estimate"],
}

const findings = []
function report(code, rel, line, lesson, msg) {
  if (only && !only.includes(code)) return
  findings.push({ code, severity: CHECKS[code][0], file: rel, line, lesson: lesson ?? null, msg })
}

const { tracks, lessons, byId } = loadAll()
const knownLabs = loadLabIds()
// The text of one lab's spec in labs.md: from its "### N.N `id`" heading to the next heading.
const labsText = readFileSync(join(DESIGN_DIR, "labs.md"), "utf8")
const specCache = new Map()
function labSpec(id) {
  if (!specCache.has(id)) {
    const m = labsText.match(new RegExp("^### [0-9.]+ `" + id + "`[^\\n]*\\n([\\s\\S]*?)(?=^##)", "m"))
    specCache.set(id, m ? m[1] : "")
  }
  return specCache.get(id)
}

// ---------- per track ----------
for (const t of tracks) {
  if (t.missing) { report("track-missing", t.rel, 0, null, `${t.id}.md not found`); continue }
  if (t.h1Id !== t.id) report("header", t.rel, 1, null, `H1 names \`${t.h1Id}\`, expected \`${t.id}\``)
  if (!t.header) {
    report("header", t.rel, 2, null, "no 'Phase: N · Lessons: N · Core hours: X · Spine hours: Y' line")
  } else {
    if (t.header.phase !== PHASE_OF[t.id]) report("header", t.rel, t.headerLine, null, `phase ${t.header.phase}, expected ${PHASE_OF[t.id]} (00-brief.md)`)
    if (t.header.lessons !== t.lessons.length) report("header-lessons", t.rel, t.headerLine, null, `header says ${t.header.lessons} lessons, file has ${t.lessons.length}`)
    const sum = (ls) => ls.reduce((a, l) => a + (l.minutes.total ?? 0), 0)
    const core = sum(t.lessons) / 60
    const spine = sum(t.lessons.filter((l) => l.path === "spine")) / 60
    const incomplete = t.lessons.filter((l) => l.minutes.total === null).map((l) => l.id)
    const note = incomplete.length ? ` (minutes missing for ${incomplete.join(", ")})` : ""
    if (Math.abs(core - t.header.core) > 0.1 + 1e-9) report("header-hours", t.rel, t.headerLine, null, `Core hours ${t.header.core}, lessons sum to ${core.toFixed(2)} h${note}`)
    if (Math.abs(spine - t.header.spine) > 0.1 + 1e-9) report("header-hours", t.rel, t.headerLine, null, `Spine hours ${t.header.spine}, spine lessons sum to ${spine.toFixed(2)} h${note}`)
  }
  if (t.capstone && !t.capstone.none && t.capstone.hours === null) report("capstone-hours", t.rel, t.capstone.line, null, "no 'about N h' estimate in the capstone section")
}

// ---------- ids ----------
const seen = new Map()
for (const l of lessons) {
  const t = tracks.find((x) => x.id === l.track)
  if (l.malformedHeading) { report("id-format", t.rel, l.line, null, `lesson heading is not "### \`id\` — Title": "${l.title}"`); continue }
  if (!l.validId || l.id.split(".")[0] !== l.track) report("id-format", t.rel, l.line, l.id, `\`${l.id}\` is not \`${l.track}.<slug>\` (slug: lowercase letters, digits, hyphens)`)
  if (seen.has(l.id)) report("id-duplicate", t.rel, l.line, l.id, `also at ${seen.get(l.id)}`)
  else seen.set(l.id, `${t.rel}:${l.line}`)
}

// ---------- graph ----------
const { deps, dependants } = buildGraph(lessons, byId)
for (const l of lessons) {
  if (!l.id) continue
  const t = tracks.find((x) => x.id === l.track)
  const pre = l.fields.get("Prerequisites")
  if (pre && l.prereqs.length === 0 && l.id !== "start.method" && !/^(none|—|-)/i.test(pre.text)) {
    report("prereq-unresolved", t.rel, pre.line, l.id, `Prerequisites lists no lesson ids: "${pre.text.slice(0, 60)}"`)
  }
  for (const p of l.prereqs) {
    if (!byId.has(p)) report("prereq-unresolved", t.rel, l.prereqLine, l.id, `\`${p}\` does not exist`)
    else if (p === l.id) report("cycle", t.rel, l.prereqLine, l.id, "lists itself as a prerequisite")
  }
}
for (const c of findCycles(deps)) {
  const l = byId.get(c[0])
  report("cycle", `curriculum/${l.track}.md`, l.line, l.id, c.join(" → "))
}
const reach = reachableFrom("start.method", dependants)
if (!byId.has("start.method")) report("unreachable", "curriculum/start.md", 1, null, "`start.method` does not exist")
for (const l of lessons) {
  if (l.id && byId.has("start.method") && !reach.has(l.id)) {
    report("unreachable", `curriculum/${l.track}.md`, l.line, l.id, "no prerequisite chain leads here from `start.method`")
  }
}
for (const l of lessons) {
  if (!l.id || l.path !== "spine") continue
  for (const p of deps.get(l.id) ?? []) {
    const q = byId.get(p)
    if (q.path !== "spine") report("spine-off-spine", `curriculum/${l.track}.md`, l.prereqLine, l.id, `requires \`${p}\` (${q.path})`)
  }
}
for (const l of lessons) {
  if (!l.id) continue
  for (const p of deps.get(l.id) ?? []) {
    const q = byId.get(p)
    if (PHASE_OF[q.track] > PHASE_OF[l.track]) report("phase-order", `curriculum/${l.track}.md`, l.prereqLine, l.id, `requires \`${p}\` (Phase ${PHASE_OF[q.track]})`)
  }
}
for (const t of tracks) {
  const pos = new Map(t.lessons.map((l, i) => [l.id, i]))
  t.lessons.forEach((l, i) => {
    for (const p of l.prereqs) {
      if (pos.has(p) && pos.get(p) > i) report("file-order", t.rel, l.prereqLine, l.id, `\`${p}\` comes later in the file`)
    }
  })
}

// Cross-references: every code span shaped like a lesson id, anywhere in a track file.
// `evals.md` and `math.py` are file names, not lesson ids.
const FILE_EXT = new Set(["md", "py", "json", "jsonl", "ts", "js", "mjs", "txt", "csv", "yaml", "yml", "toml", "ipynb"])
for (const t of tracks) {
  t.lines.forEach((line, i) => {
    for (const m of line.matchAll(/`([a-z]+)\.([a-z0-9]+(?:-[a-z0-9]+)*)`/g)) {
      if (!TRACK_IDS.has(m[1]) || FILE_EXT.has(m[2])) continue
      const id = `${m[1]}.${m[2]}`
      if (!byId.has(id)) {
        const owner = t.lessons.filter((l) => l.line <= i + 1).at(-1)
        report("xref-unresolved", t.rel, i + 1, owner?.id ?? null, `\`${id}\` does not exist`)
      }
    }
  })
}

// ---------- lesson content ----------
for (const l of lessons) {
  if (!l.id) continue
  const rel = `curriculum/${l.track}.md`
  for (const f of REQUIRED_FIELDS) if (!l.fields.has(f)) report("field-missing", rel, l.line, l.id, `no "${f}:" field`)
  for (const d of l.duplicateFields) report("field-duplicate", rel, d.line, l.id, `"${d.label}:" given twice`)
  if (l.fields.has("Path") && !PATHS.includes(l.path)) report("path-invalid", rel, l.fields.get("Path").line, l.id, `"${l.fields.get("Path").text}"`)

  const m = l.minutes
  if (l.fields.has("Minutes") && (m.read === null || m.practice === null)) report("minutes", rel, l.fields.get("Minutes").line, l.id, `"${l.fields.get("Minutes").text}"`)

  if ((m.read ?? 0) > 25) report("read-limit", rel, l.fields.get("Minutes").line, l.id, `read ${m.read}`)

  if (l.fields.has("Objectives")) {
    if (l.objectives.length === 0) report("objectives", rel, l.fields.get("Objectives").line, l.id, "no objectives listed")
    for (const o of l.objectives) if (!o.id) report("objectives", rel, o.line, l.id, `objective without an O<n> id: "${o.text.slice(0, 50)}"`)
  }

  if (l.fields.has("Socratic sequence")) {
    const n = l.steps.length
    if (n < 3 || n > 7) report("socratic-count", rel, l.fields.get("Socratic sequence").line, l.id, `${n} steps`)
    for (const s of l.steps) {
      const arrow = s.text.indexOf("→")
      const wrong = s.text.indexOf("Wrong:")
      const wrongs = (s.text.match(/Wrong:/g) ?? []).length
      const follows = (s.text.match(/Follow-up:/g) ?? []).length
      if (arrow < 0 || (wrong >= 0 && arrow > wrong)) report("socratic-expected", rel, s.line, l.id, `step ${s.num} has no expected answer before its wrong answer`)
      if (wrongs === 0) report("socratic-wrong", rel, s.line, l.id, `step ${s.num} has no "Wrong:"`)
      else if (follows < wrongs) report("socratic-followup", rel, s.line, l.id, `step ${s.num}: ${wrongs} wrong answer(s), ${follows} follow-up(s)`)
    }
  }

  if (l.fields.has("Practice")) {
    const items = l.practice
    const line = l.fields.get("Practice").line
    if (items.length < 3) report("practice-count", rel, line, l.id, `${items.length} items`)
    for (const it of items) {
      if (!it.kind) report("practice-kind", rel, it.line, l.id, `item ${it.num} has no [kind]`)
      else if (!PRACTICE_KINDS[it.kind]) report("practice-label", rel, it.line, l.id, `item ${it.num}: [${it.kind}]`)
    }
    const rec = items.filter((it) => RECOGNITION_KINDS.has(PRACTICE_KINDS[it.kind])).length
    if (items.length && rec > items.length / 2) report("practice-recognition", rel, line, l.id, `${rec} of ${items.length} are recognition`)
    const tagged = items.filter((it) => it.objectives.length)
    const objIds = new Set(l.objectives.map((o) => o.id).filter(Boolean))
    if (tagged.length === 0 && objIds.size) {
      report("objective-untagged", rel, line, l.id, `${items.length} items, ${objIds.size} objectives, no tags`)
    } else {
      const covered = new Set(tagged.flatMap((it) => it.objectives))
      for (const o of objIds) if (!covered.has(o)) report("objective-untested", rel, line, l.id, `${o} has no practice item`)
      for (const it of tagged) for (const o of it.objectives) if (!objIds.has(o)) report("practice-tag-unknown", rel, it.line, l.id, `item ${it.num} tags ${o}`)
    }
  }

  if (l.fields.has("Review cards") && l.cards.length < 4) report("cards-count", rel, l.fields.get("Review cards").line, l.id, `${l.cards.length} cards`)

  if (l.fields.has("Build")) {
    const f = l.minutes.buildFormat
    const b = l.fields.get("Build")
    if (f === "est-h") report("build-format", rel, b.line, l.id, `uses "Est. N h" (${l.minutes.build} min); write "(~${l.minutes.build} min)"`)
    else if (f === "missing") report("build-format", rel, b.line, l.id, "no \"(~N min)\" and not \"none\"")
  }

  if (l.fields.has("Sources") && l.fields.get("Sources").text.length < 8) report("sources", rel, l.fields.get("Sources").line, l.id, `"${l.fields.get("Sources").text}"`)

  if (l.labField) {
    for (const id of labRefs(l.labText, knownLabs)) {
      if (!knownLabs.has(id)) report("lab-unknown", rel, l.labField.line, l.id, `\`${id}\``)
    }
    if (!/predict/i.test(l.labText)) report("lab-predict", rel, l.labField.line, l.id, l.labText.slice(0, 70))
    const refs = labRefs(l.labText, knownLabs).filter((id) => knownLabs.has(id))
    for (const q of labQuestions(l.labText)) {
      if (knownLabs.has(q) || refs.length === 0) continue
      if (!refs.some((id) => labSpec(id).includes("`" + q + "`")))
        report("lab-question", rel, l.labField.line, l.id, `\`${q}\` (lab ${refs.map((r) => "`" + r + "`").join(", ")})`)
    }
  }
}

// ---------- voice ----------
const voice = loadVoiceRules()
const wordRe = (w) => new RegExp(`(?<![\\w-])${w.replace(/[-]/g, "[-‐]").replace(/ /g, "\\s+")}(?![\\w-])`, "i")
const banned = voice.words.map((w) => [w, wordRe(w)])
const contextual = voice.contextual.map(([w, why]) => [w, wordRe(w), why])
const rule10 = voice.rule10.map((w) => [w, wordRe(w)])
// Emoji shown as pictures by default, or forced by U+FE0F. Text symbols such as ↔ and ✓ pass.
const emoji = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u
// What the voice lint skips besides Sources and code: a learner's quoted wrong answer (after
// "Wrong:", and the quoted options after "Distractors:") is the learner's words, not ours, and may
// run over several lines; the FSRS grade name Easy is a button label.
function makeMasker() {
  let ctx = null // "wrong" | "distractors" | null
  let inQ = false
  return function mask(line) {
    if (/^\s*(?:\d+\.|[-*])\s/.test(line)) { ctx = null; inQ = false }
    let out = ""
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (!inQ) {
        if (line.startsWith("Wrong:", i)) ctx = "wrong"
        else if (/^Distractors?:/.test(line.slice(i, i + 13))) ctx = "distractors"
        else if (c === "→" && ctx === "wrong") ctx = null
      }
      if (ctx && (c === '"' || c === "“" || c === "”")) { inQ = c === "“" ? true : c === "”" ? false : !inQ; out += " "; continue }
      out += inQ ? " " : c
    }
    // Easy as a grade: capitalised mid-sentence ("press Easy"), or beside the other grade names.
    const grades = out.match(/\b(?:Again|Hard|Good|Easy)\b/g) ?? []
    if (grades.length >= 2) out = out.replace(/\bEasy\b/g, "    ")
    else out = out.replace(/([a-z,;:(] *)Easy\b/g, (m, pre) => pre + "    ")
    return out
  }
}
for (const t of tracks) {
  let fence = false
  const lintable = makeMasker()
  t.lines.forEach((raw, i) => {
    if (/^\s*```/.test(raw)) { fence = !fence; return }
    if (fence || t.sourcesLines.has(i + 1)) return
    const line = lintable(proseOnly(raw))
    const owner = t.lessons.filter((l) => l.line <= i + 1).at(-1)?.id ?? null
    for (const [w, re] of banned) if (re.test(line)) report("voice-banned", t.rel, i + 1, owner, `"${w}"`)
    for (const re of voice.phrases) {
      const m = re.exec(line)
      if (m) report("voice-banned", t.rel, i + 1, owner, `"${m[0].trim().slice(0, 50)}"`)
    }
    if (/[A-Za-z)"'”’][!](?=\s|$)/.test(line)) report("voice-punctuation", t.rel, i + 1, owner, "exclamation mark")
    if (emoji.test(line)) report("voice-punctuation", t.rel, i + 1, owner, `emoji "${emoji.exec(line)[0]}"`)
    for (const [w, re, why] of contextual) if (re.test(line)) report("voice-context", t.rel, i + 1, owner, `"${w}": ${why}`)
    for (const [w, re] of rule10) if (re.test(line)) report("voice-rule10", t.rel, i + 1, owner, `"${w}"`)
  })
}

// ---------- output ----------
const errors = findings.filter((f) => f.severity === "error")
const warnings = findings.filter((f) => f.severity === "warning")

if (args.has("--json")) {
  console.log(JSON.stringify({ lessons: lessons.length, errors: errors.length, warnings: warnings.length, findings }, null, 2))
  process.exit(errors.length ? 1 : 0)
}

const files = TRACKS.map((t) => t.id)
const byCode = new Map()
for (const f of findings) {
  if (!byCode.has(f.code)) byCode.set(f.code, [])
  byCode.get(f.code).push(f)
}

if (!args.has("--summary")) {
  for (const [code, list] of byCode) {
    const [sev, desc] = CHECKS[code]
    console.log(`\n${sev.toUpperCase()} ${code} (${list.length}): ${desc}`)
    for (const f of list) console.log(`  ${f.file}:${f.line}${f.lesson ? ` ${f.lesson}` : ""}  ${f.msg}`)
  }
}

// Summary: counts per check and per track.
const short = (s) => s.padStart(6)
console.log(`\nSummary: ${tracks.length} track files, ${lessons.length} lessons, ${errors.length} errors, ${warnings.length} warnings`)
console.log(`${"check".padEnd(22)}${files.map((f) => short(f.slice(0, 5))).join("")}  total`)
for (const code of Object.keys(CHECKS)) {
  const list = byCode.get(code)
  if (!list) continue
  const row = files.map((f) => list.filter((x) => x.file === `curriculum/${f}.md`).length)
  console.log(`${(CHECKS[code][0] === "warning" ? "~" : " ") + code.padEnd(21)}${row.map((n) => short(n ? String(n) : ".")).join("")}  ${list.length}`)
}
console.log("(~ = warning; warnings do not fail the check)")
process.exit(errors.length ? 1 : 0)
