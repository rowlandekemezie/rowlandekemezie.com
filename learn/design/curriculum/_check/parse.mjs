// Parser for the curriculum track files. Pure Node 22, no dependencies.
// Shared by validate.mjs (the content check) and overview.mjs (the numbers in README.md).

import { readFileSync, existsSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

export const CHECK_DIR = dirname(fileURLToPath(import.meta.url))
export const CURRICULUM_DIR = join(CHECK_DIR, "..")
export const DESIGN_DIR = join(CURRICULUM_DIR, "..")

// Track ids and phases are fixed by 00-brief.md. A specialism track (decision S1) names its host:
// the track whose boss exam covers its lessons while fewer than 3 of them are on the learner's path
// (decision S3).
export const TRACKS = [
  { id: "start", phase: 0 },
  { id: "math", phase: 1 },
  { id: "code", phase: 1 },
  { id: "ml", phase: 2 },
  { id: "dl", phase: 3 },
  { id: "tf", phase: 4 },
  { id: "llm", phase: 4 },
  { id: "eng", phase: 5 },
  { id: "evals", phase: 5 },
  { id: "sec", phase: 5, host: "eng" },
  { id: "gen", phase: 6 },
  { id: "mm", phase: 6 },
  { id: "rl", phase: 6 },
  { id: "sys", phase: 7 },
  { id: "inf", phase: 7, host: "sys" },
  { id: "safety", phase: 8 },
  { id: "research", phase: 8 },
  { id: "career", phase: 9 },
]
export const TRACK_IDS = new Set(TRACKS.map((t) => t.id))
export const PHASE_OF = Object.fromEntries(TRACKS.map((t) => [t.id, t.phase]))
export const PATHS = ["spine", "elite", "elective"]

// Fields every lesson carries, by normalised label. "Worked prediction" is accepted for "Lab".
export const REQUIRED_FIELDS = [
  "Path", "Promise", "Minutes", "Prerequisites", "Objectives", "Hook", "Socratic sequence",
  "Outline", "Lab", "Practice", "Review cards", "Build", "Sources",
]
const FIELD_ALIASES = { "Worked prediction": "Lab" }

// Practice kinds a learner answers by recognising the right option (learning-system.md §3.2).
export const RECOGNITION_KINDS = new Set(["choice", "multi", "cloze"])

// The labels track files write in [brackets], mapped to the item kinds of learning-system.md §3.2.
// A label not listed here is reported (practice-label) and the item counts as non-recognition.
export const PRACTICE_KINDS = {
  "choice": "choice",
  "multi": "multi", "multi-select": "multi", "multiple choice, several answers": "multi",
  "numeric": "numeric", "derivation-to-number": "numeric",
  "ordering": "ordering",
  "cloze": "cloze",
  "predict-output": "predictOutput", "predictoutput": "predictOutput",
  "find-the-bug": "findBug", "findbug": "findBug",
  "derivation": "derivation",
  "design": "design", "short design": "design", "short design answer": "design", "free recall": "design",
}
export const ITEM_KINDS = new Set(Object.values(PRACTICE_KINDS))

const LESSON_ID = /^[a-z]+\.[a-z0-9]+(?:-[a-z0-9]+)*$/

const FIELD_LINE = /^- ([A-Z][A-Za-z -]*?)(?: \([^)]*\))?:(?:\s+(.*))?$/
const ITEM_START = /^ {1,3}(?:(\d+)\.|[-*])\s+(.*)$/

function stripParens(s) {
  let prev
  do {
    prev = s
    s = s.replace(/\([^()]*\)/g, " ")
  } while (s !== prev)
  return s
}

// Split a field body (array of {n, text}) into list items. Continuation lines join the item.
function items(bodyLines) {
  const out = []
  let cur = null
  for (const { n, text } of bodyLines) {
    const m = ITEM_START.exec(text)
    if (m) {
      cur = { line: n, num: m[1] ? Number(m[1]) : null, text: m[2] }
      out.push(cur)
    } else if (cur && text.trim() !== "") {
      cur.text += " " + text.trim()
    }
  }
  return out
}

export function minutesFromBuild(text) {
  const t = text.trim()
  const min = /\(~\s*([\d,]+)\s*min\)/.exec(t)
  if (min) return { minutes: Number(min[1].replace(/,/g, "")), format: "min" }
  if (/^none\b/i.test(t)) return { minutes: 0, format: "none" }
  const est = /Est\.\s*([\d.]+)\s*h\b/.exec(t)
  if (est) return { minutes: Math.round(Number(est[1]) * 60), format: "est-h" }
  return { minutes: null, format: "missing" }
}

function parseObjectiveTags(s) {
  // "O1", "O1, O3", "O1–O3", "O2-O4", "O1, O2–O3"
  const tags = new Set()
  for (const part of s.split(/[,;]/)) {
    const range = /O(\d+)\s*[–-]\s*O?(\d+)/.exec(part)
    if (range) {
      for (let i = Number(range[1]); i <= Number(range[2]); i++) tags.add("O" + i)
      continue
    }
    const one = /O(\d+)/.exec(part)
    if (one) tags.add("O" + one[1])
  }
  return [...tags]
}

export function loadLabIds() {
  const file = join(DESIGN_DIR, "labs.md")
  const text = readFileSync(file, "utf8")
  const ids = new Map() // id -> { tier, line }
  const lines = text.split("\n")
  lines.forEach((l, i) => {
    // §1 table rows: | 12 | `roofline` | `RooflineLab` | Title | 1 | ...
    const row = /^\| *\d+ *\| *`([a-z0-9-]+)` *\| *`[A-Za-z]+` *\|[^|]*\| *(\d) *\|/.exec(l)
    if (row && !ids.has(row[1])) ids.set(row[1], { tier: Number(row[2]), line: i + 1 })
    // Spec headings: ### 5.13 `batching-sim` — ...
    const h = /^### \d+\.\d+ `([a-z0-9-]+)`/.exec(l)
    if (h && !ids.has(h[1])) ids.set(h[1], { tier: null, line: i + 1 })
  })
  return ids
}

// Lab references in a Lab field: known lab ids anywhere, plus the field's first code span when
// it looks like a lab id (`some-lab` (`question`) ...). Later unknown spans are question,
// challenge or mode ids, so they are not treated as labs.
export function labRefs(text, knownLabs) {
  const refs = []
  const add = (id) => { if (!refs.includes(id)) refs.push(id) }
  const tokens = [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1])
  const first = /^(?:Worked prediction\b[^`]*)?`([a-z][a-z0-9]*(?:-[a-z0-9]+)+)`/.exec(text.trim())
  if (first && !/^Worked prediction/.test(text.trim())) add(first[1])
  for (const t of tokens) if (knownLabs.has(t)) add(t)
  return refs
}

// The question, challenge or mode ids named right after a lab: `lab` (`q`), challenge `q`, mode `q`.
export function labQuestions(text) {
  const qs = []
  const id = "`([a-z][a-z0-9]*(?:-[a-z0-9]+)*)`"
  for (const re of [
    new RegExp(`\\(${id}`, "g"),                                  // `lab` (`question`)
    new RegExp(`(?:challenges?|mode,?)\\s+${id}`, "gi"),          // challenge `x`, new mode, `x`
    new RegExp(`\\bThen (?:the )?${id}`, "g"),                    // Then `x`: ...
    new RegExp(`${id}\\s+(?:challenge|question)\\b`, "g"),         // `x` challenge
    new RegExp(`\\band ${id}\\s*\\(`, "g"),                       // ... and `x` (details)
  ]) for (const m of text.matchAll(re)) qs.push(m[1])
  return [...new Set(qs)].filter((q) => !q.includes("."))
}

// Modes and controls named in words: "`lab` in eigen mode", "`lab` (context control)",
// "with its PPO clip controls", "with a GAE λ slider".
export function labModes(text) {
  const ms = []
  for (const m of text.matchAll(/\bin ([A-Za-z0-9 -]{2,30}?) mode\b/g)) ms.push(`${m[1].trim()} mode`)
  for (const m of text.matchAll(/^`[a-z0-9-]+` \(([a-z][a-z -]{2,30})\)/g)) ms.push(m[1].trim())
  for (const m of text.matchAll(/\bwith (?:its |the |a )?([A-Za-z0-9 λ-]{2,30}?) (controls?|slider|timeline|mode)\b/g)) ms.push(`${m[1].trim()} ${m[2]}`)
  return [...new Set(ms)].filter((m) => !/^(proposed|new|tier)/.test(m))
}

export function parseTrack(trackId) {
  const file = join(CURRICULUM_DIR, `${trackId}.md`)
  const rel = `curriculum/${trackId}.md`
  if (!existsSync(file)) return { id: trackId, file, rel, missing: true, lessons: [], lines: [] }
  const raw = readFileSync(file, "utf8")
  const lines = raw.split("\n")
  const track = {
    id: trackId, file, rel, missing: false, lines, lessons: [],
    h1: null, h1Id: null, header: null, headerLine: null, sections: [],
    exam: null, capstone: null, sourcesLines: new Set(),
  }

  // H1 and header line.
  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const h1 = /^# (.*?)\s*\(`([^`]+)`\)\s*$/.exec(lines[i])
    if (h1 && !track.h1) { track.h1 = h1[1]; track.h1Id = h1[2] }
    const hd = /^Phase:\s*(\d+)\s*·\s*Lessons:\s*(\d+)\s*·\s*Core hours:\s*([\d.]+)\s*·\s*Spine hours:\s*([\d.]+)/.exec(lines[i])
    if (hd && !track.header) {
      track.header = { phase: Number(hd[1]), lessons: Number(hd[2]), core: Number(hd[3]), spine: Number(hd[4]) }
      track.headerLine = i + 1
    }
  }

  // Level-2 sections.
  lines.forEach((l, i) => {
    if (/^## /.test(l)) track.sections.push({ title: l.slice(3).trim(), line: i + 1 })
  })
  track.sections.forEach((s, k) => {
    s.end = k + 1 < track.sections.length ? track.sections[k + 1].line - 1 : lines.length
    s.text = lines.slice(s.line, s.end).join("\n")
  })

  // Lessons: "### `id` — Title" inside "## Lessons".
  const lessonsSec = track.sections.find((s) => /^Lessons\b/.test(s.title))
  if (lessonsSec) {
    const starts = []
    for (let i = lessonsSec.line; i < lessonsSec.end; i++) {
      const h = /^### `([^`]+)`\s*(?:—|-|–)\s*(.*)$/.exec(lines[i])
      if (h) starts.push({ i, id: h[1], title: h[2].trim() })
      else if (/^### /.test(lines[i])) starts.push({ i, id: null, title: lines[i].slice(4).trim(), malformed: true })
    }
    starts.forEach((s, k) => {
      const end = k + 1 < starts.length ? starts[k + 1].i : lessonsSec.end
      track.lessons.push(parseLesson(trackId, lines, s, end, track))
    })
  }

  // Boss exam and capstone.
  const examSec = track.sections.find((s) => /^Boss exam/.test(s.title))
  if (examSec) {
    const fmt = /- Format:([\s\S]*?)(?:\n- [A-Z]|$)/.exec(examSec.text)
    const t = fmt ? fmt[1] : examSec.text
    let minutes = null
    const hm = /(\d+)\s*hours?\s*(\d+)\s*minutes?/.exec(t)
    const m = /(\d+)\s*minutes?\b/.exec(t)
    if (hm) minutes = Number(hm[1]) * 60 + Number(hm[2])
    else if (m) minutes = Number(m[1])
    let tasks = 0
    for (const x of t.matchAll(/(\d+)-minute\s+(?:coding|applied)\s+task/g)) tasks += Number(x[1])
    track.exam = { line: examSec.line, minutes: minutes === null ? null : minutes + tasks }
  }
  const capSec = track.sections.find((s) => /^Capstone/.test(s.title))
  if (capSec) {
    const none = /^\s*None\b/.test(capSec.text)
    const h = /\babout\s+(\d+)\s*(?:h\b|hours)/i.exec(capSec.text)
    const phase = /Phase (\d)/.exec(capSec.title + " " + capSec.text.slice(0, 200))
    track.capstone = {
      line: capSec.line, none, hours: h ? Number(h[1]) : null,
      phase: phase ? Number(phase[1]) : PHASE_OF[trackId],
    }
  }
  // A specialism's own capstone (decision S4): "## Track capstone". It is not the phase's capstone.
  const trackCap = track.sections.find((s) => /^Track capstone/.test(s.title))
  if (trackCap) {
    const h = /\babout\s+(\d+)\s*(?:h\b|hours)/i.exec(trackCap.text)
    track.trackCapstone = { line: trackCap.line, hours: h ? Number(h[1]) : null }
  }
  return track
}

function parseLesson(trackId, lines, s, end, track) {
  const lesson = {
    id: s.id, title: s.title, line: s.i + 1, track: trackId, malformedHeading: !!s.malformed,
    fields: new Map(), duplicateFields: [],
  }
  let cur = null
  for (let i = s.i + 1; i < end; i++) {
    const text = lines[i]
    const f = FIELD_LINE.exec(text)
    if (f) {
      const label = FIELD_ALIASES[f[1]] ?? f[1]
      cur = { label, rawLabel: f[1], line: i + 1, first: f[2] ?? "", body: [] }
      if (lesson.fields.has(label)) lesson.duplicateFields.push({ label, line: i + 1 })
      else lesson.fields.set(label, cur)
      continue
    }
    if (cur) cur.body.push({ n: i + 1, text })
  }
  for (const f of lesson.fields.values()) {
    f.text = [f.first, ...f.body.map((b) => b.text.trim())].join(" ").replace(/\s+/g, " ").trim()
    f.items = items(f.body)
    if (f.label === "Sources") {
      track.sourcesLines.add(f.line)
      for (const b of f.body) track.sourcesLines.add(b.n)
    }
  }

  const get = (k) => lesson.fields.get(k)
  lesson.path = get("Path")?.text.split(/[\s.,;]/)[0].toLowerCase() ?? null

  const mins = get("Minutes")?.text ?? ""
  const rp = /read\s+(\d+)\s*·\s*practice\s+(\d+)/.exec(mins)
  const bm = /build\s+(\d+)/.exec(mins)
  const build = get("Build") ? minutesFromBuild(get("Build").text) : { minutes: null, format: "missing" }
  lesson.minutes = {
    read: rp ? Number(rp[1]) : null,
    practice: rp ? Number(rp[2]) : null,
    build: bm ? Number(bm[1]) : build.minutes,
    buildFormat: build.format,
  }
  const { read, practice, build: b } = lesson.minutes
  lesson.minutes.total = read !== null && practice !== null && b !== null ? read + practice + b : null

  const pre = get("Prerequisites")
  lesson.prereqs = pre ? [...pre.text.matchAll(/`([^`]+)`/g)].map((m) => m[1]) : []
  lesson.prereqLine = pre?.line ?? lesson.line

  lesson.objectives = (get("Objectives")?.items ?? [])
    .map((it) => {
      // "O1: text" or "O1 (`slug`): text"
      const m = /^(O\d+)(?:\s*\([^)]*\))?\s*[:.]\s*(.*)$/.exec(it.text)
      return m ? { id: m[1], text: m[2], line: it.line } : { id: null, text: it.text, line: it.line }
    })

  lesson.steps = (get("Socratic sequence")?.items ?? []).filter((it) => it.num !== null)
  lesson.practice = (get("Practice")?.items ?? []).filter((it) => it.num !== null).map((it) => {
    const k = /^\[([^\]]+)\]\s*(?:\(([^)]*O\d[^)]*)\))?/.exec(it.text)
    return {
      ...it,
      kind: k ? k[1].trim().toLowerCase() : null,
      objectives: k && k[2] ? parseObjectiveTags(k[2]) : [],
    }
  })
  lesson.cards = (get("Review cards")?.items ?? []).filter((it) => it.num === null)
  lesson.labText = get("Lab")?.text ?? ""
  lesson.labField = get("Lab")
  lesson.validId = !!s.id && LESSON_ID.test(s.id)
  return lesson
}

export function loadAll() {
  const tracks = TRACKS.map((t) => parseTrack(t.id))
  const lessons = tracks.flatMap((t) => t.lessons)
  const byId = new Map()
  for (const l of lessons) if (l.id && !byId.has(l.id)) byId.set(l.id, l)
  return { tracks, lessons, byId }
}

// ---------- graph ----------

export function buildGraph(lessons, byId) {
  const deps = new Map() // id -> prerequisite ids that exist
  const dependants = new Map()
  for (const l of lessons) { if (l.id) { deps.set(l.id, []); dependants.set(l.id, []) } }
  for (const l of lessons) {
    if (!l.id) continue
    for (const p of l.prereqs) {
      if (byId.has(p) && p !== l.id) {
        if (!deps.get(l.id).includes(p)) deps.get(l.id).push(p)
        if (!dependants.get(p).includes(l.id)) dependants.get(p).push(l.id)
      }
    }
  }
  return { deps, dependants }
}

export function findCycles(deps) {
  const WHITE = 0, GREY = 1, BLACK = 2
  const color = new Map([...deps.keys()].map((k) => [k, WHITE]))
  const stack = []
  const cycles = []
  const visit = (u) => {
    color.set(u, GREY); stack.push(u)
    for (const v of deps.get(u)) {
      if (color.get(v) === GREY) cycles.push([...stack.slice(stack.indexOf(v)), v])
      else if (color.get(v) === WHITE) visit(v)
    }
    stack.pop(); color.set(u, BLACK)
  }
  for (const k of deps.keys()) if (color.get(k) === WHITE) visit(k)
  return cycles
}

export function reachableFrom(root, dependants) {
  const seen = new Set()
  if (!dependants.has(root)) return seen
  const q = [root]
  seen.add(root)
  while (q.length) {
    const u = q.shift()
    for (const v of dependants.get(u)) if (!seen.has(v)) { seen.add(v); q.push(v) }
  }
  return seen
}

export function ancestors(id, deps, memo = new Map()) {
  if (memo.has(id)) return memo.get(id)
  const out = new Set()
  memo.set(id, out)
  for (const p of deps.get(id) ?? []) {
    out.add(p)
    for (const a of ancestors(p, deps, memo)) out.add(a)
  }
  return out
}

export function descendants(id, dependants, memo = new Map()) {
  if (memo.has(id)) return memo.get(id)
  const out = new Set()
  memo.set(id, out)
  for (const c of dependants.get(id) ?? []) {
    out.add(c)
    for (const d of descendants(c, dependants, memo)) out.add(d)
  }
  return out
}

// ---------- voice ----------

export function loadVoiceRules() {
  // The banned list is restated here from 02-voice.md "Banned"; context-dependent words
  // (figurative senses) are warnings, because a lint cannot tell the technical sense apart.
  const words = [
    "delve", "delves", "delving", "tapestry", "realm", "realms", "embark", "embarks", "unlock", "unlocks",
    "unlocking", "unleash", "unleashes", "empower", "empowers", "elevate", "elevates", "seamless",
    "seamlessly", "cutting-edge", "game-changer", "game-changing", "revolutionize", "revolutionise",
    "revolutionized", "revolutionised", "paradigm shift", "crucial", "crucially", "pivotal", "vital",
    "myriad", "plethora", "intricate", "meticulous", "meticulously", "foster", "fosters", "holistic",
    "synergy", "supercharge", "supercharges", "demystify", "demystifies", "deep dive", "dive in",
    "buckle up",
  ]
  const contextual = [
    ["landscape", "banned when figurative"], ["journey", "banned for learning"],
    ["leverage", "banned as a verb"], ["leverages", "banned as a verb"], ["leveraging", "banned as a verb"],
    ["robust", "banned unless the technical sense"], ["robustly", "banned unless the technical sense"],
    ["navigate", "banned when figurative"], ["navigating", "banned when figurative"],
    ["magic", "banned for anything explainable"], ["magical", "banned for anything explainable"],
    ["harness", "banned as a verb; 'eval harness' is a technical noun"],
    ["harnesses", "banned as a verb"], ["harnessing", "banned as a verb"],
  ]
  const phrases = [
    /\bIn today's\b/, /\bIn the world of\b/i, /\bHave you ever wondered\b/i, /(?:^|[.!?]\s+|^\s*[-*]\s+)Imagine\b/,
    /\bLet's explore\b/i, /\bLet's dive\b/i, /\bIn this lesson,? we will\b/i, /\bIt's no secret\b/i,
    /\bIt's important to note\b/i, /\bIt is important to note\b/i, /\bIt's worth noting\b/i,
    /\bIt is worth noting\b/i, /\bnot just [^.,;]{1,40}, but\b/i, /\bisn't just\b/i, /\bis not just\b/i,
    /\bWhether you're\b/i, /\bIn conclusion\b/i, /\bAt the end of the day\b/i, /\bThe key takeaway\b/i,
    /\bThis is where [^.]{1,40} comes in\b/i,
  ]
  // Rule 10: "Never 'simply', 'just', 'easy', 'obviously', 'of course'." Errors. "easily" is not in
  // the rule's list, so it is a warning to check by eye.
  const rule10 = ["simply", "obviously", "of course", "just", "easy"]
  contextual.push(["easily", "close to rule 10's \"easy\": check it does not tell the reader something is easy"])
  return { words, contextual, phrases, rule10 }
}

// Remove code spans, math and URLs so the lint reads prose only.
export function proseOnly(line) {
  return line
    .replace(/`[^`]*`/g, " ")
    .replace(/\$\$[^$]*\$\$/g, " ")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
}
