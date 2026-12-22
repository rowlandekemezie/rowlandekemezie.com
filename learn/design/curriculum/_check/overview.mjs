#!/usr/bin/env node
// Computes the numbers in curriculum/README.md from the track files.
//
//   node learn/design/curriculum/_check/overview.mjs           print every generated block
//   node learn/design/curriculum/_check/overview.mjs --write   rewrite the blocks in README.md
//
// README.md holds prose plus blocks fenced by <!-- overview:NAME --> ... <!-- /overview:NAME -->.
// --write replaces only the inside of each block, so the prose stays hand-written and the numbers
// never drift from the track files.

import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import {
  TRACKS, PHASE_OF, CURRICULUM_DIR, CHECK_DIR, loadAll, buildGraph, descendants,
} from "./parse.mjs"

const { tracks, lessons, byId } = loadAll()
const { deps, dependants } = buildGraph(lessons, byId)
const trackOf = Object.fromEntries(tracks.map((t) => [t.id, t]))
const h = (min) => (min / 60).toFixed(1)
const code = (s) => "`" + s + "`"

// ---------- hours ----------
const sumMin = (ls) => ls.reduce((a, l) => a + (l.minutes.total ?? 0), 0)
const isSpine = (l) => l.path === "spine"
const isElite = (l) => l.path === "spine" || l.path === "elite"

// Capstone hours: from the track file; phases whose track file gives none fall back to the
// phases 6–9 summary table, and the block says so.
const summary69 = readFileSync(join(CURRICULUM_DIR, "phases-6-9-summary.md"), "utf8")
const capFallback = Object.fromEntries([...summary69.matchAll(/Phase (\d): ~(\d+) h/g)].map((m) => [Number(m[1]), Number(m[2])]))
const capstones = []
for (const t of tracks) {
  if (!t.capstone || t.capstone.none) continue
  const fromFile = t.capstone.hours
  capstones.push({
    phase: t.capstone.phase, track: t.id, hours: fromFile ?? capFallback[t.capstone.phase] ?? null,
    source: fromFile !== null ? "track file" : "phases-6-9-summary.md",
  })
}
capstones.sort((a, b) => a.phase - b.phase)
const capHours = capstones.reduce((a, c) => a + (c.hours ?? 0), 0)

// Boss exam minutes by rule (learning-system.md §6.3): 40 minutes an exam, two exams above 12
// lessons on the path. A specialism with fewer than 3 lessons on the path has no exam of its own:
// its lessons count in its host's exam (decision S3). Phase 0 has a 10-minute check (decision I9).
const EXAM_MIN = 40
function examMinutes(keep) {
  const n = Object.fromEntries(tracks.map((t) => [t.id, t.lessons.filter(keep).length]))
  for (const t of TRACKS) if (t.host && n[t.id] < 3) { n[t.host] += n[t.id]; n[t.id] = 0 }
  return Object.fromEntries(TRACKS.map((t) => [t.id, t.phase === 0 ? 10 : n[t.id] === 0 ? 0 : n[t.id] > 12 ? 2 * EXAM_MIN : EXAM_MIN]))
}
const sumVals = (o) => Object.values(o).reduce((a, x) => a + x, 0)
const spineExams = examMinutes(isSpine)
const examMin = sumVals(spineExams)
const eliteExamMin = sumVals(examMinutes(isElite))
const allExamMin = sumVals(examMinutes(() => true))
const trackCapHours = tracks.reduce((a, t) => a + (t.trackCapstone?.hours ?? 0), 0)

function trackRow(t) {
  const n = (p) => t.lessons.filter((l) => l.path === p).length
  const cap = capstones.find((c) => c.track === t.id)
  return {
    phase: PHASE_OF[t.id], id: t.id, title: t.h1,
    counts: [t.lessons.length, n("spine"), n("elite"), n("elective")],
    spine: sumMin(t.lessons.filter(isSpine)), elite: sumMin(t.lessons.filter(isElite)), all: sumMin(t.lessons),
    exam: spineExams[t.id],
    cap: t.trackCapstone ? `its own, ~${t.trackCapstone.hours} h, on its role route` : cap ? `Phase ${cap.phase}, ~${cap.hours} h${cap.source === "track file" ? "" : "*"}` : (t.capstone?.none && !capstones.some((c) => c.phase === PHASE_OF[t.id]) ? "none (decision C1)" : "—"),
  }
}
const rows = tracks.map(trackRow)
const total = {
  counts: [0, 1, 2, 3].map((i) => rows.reduce((a, r) => a + r.counts[i], 0)),
  spine: rows.reduce((a, r) => a + r.spine, 0), elite: rows.reduce((a, r) => a + r.elite, 0),
  all: rows.reduce((a, r) => a + r.all, 0),
}

function blockTracks() {
  const out = []
  out.push("| Phase | Track | Lessons | Spine / elite / elective | Spine h | Elite path h | All h | Boss exam | Capstone |")
  out.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
  for (const r of rows) {
    out.push(`| ${r.phase} | ${code(r.id)} ${r.title} | ${r.counts[0]} | ${r.counts[1]} / ${r.counts[2]} / ${r.counts[3]} | ${h(r.spine)} | ${h(r.elite)} | ${h(r.all)} | ${r.exam ? `${r.exam} min` : `in ${code(TRACKS.find((t) => t.id === r.id).host)}'s`} | ${r.cap} |`)
  }
  out.push(`| | **All** | **${total.counts[0]}** | **${total.counts[1]} / ${total.counts[2]} / ${total.counts[3]}** | **${h(total.spine)}** | **${h(total.elite)}** | **${h(total.all)}** | **${h(examMin)} h** | **~${capHours} h** |`)
  out.push("")
  out.push("By phase:")
  out.push("")
  out.push("| Phase | Tracks | Lessons | Spine h | Elite path h | All h | Exams | Capstone |")
  out.push("| --- | --- | --- | --- | --- | --- | --- | --- |")
  for (let p = 0; p <= 9; p++) {
    const rs = rows.filter((r) => r.phase === p)
    const cap = capstones.find((c) => c.phase === p)
    out.push(`| ${p} | ${rs.map((r) => code(r.id)).join(", ")} | ${rs.reduce((a, r) => a + r.counts[0], 0)} | ${h(rs.reduce((a, r) => a + r.spine, 0))} | ${h(rs.reduce((a, r) => a + r.elite, 0))} | ${h(rs.reduce((a, r) => a + r.all, 0))} | ${rs.reduce((a, r) => a + (r.exam ?? 0), 0)} min | ${cap ? `~${cap.hours} h${cap.source === "track file" ? "" : "*"}` : "none (decision C1)"} |`)
  }
  const fallback = capstones.filter((c) => c.source !== "track file").map((c) => c.phase)
  if (fallback.length) {
    out.push("")
    out.push(`\\* The capstone sections for phases ${fallback.join(", ")} give no time estimate, so these hours come from \`phases-6-9-summary.md\`.`)
  }
  return out.join("\n")
}

// ---------- time ----------
function blockTime() {
  const spineTotal = total.spine / 60 + examMin / 60 + capHours
  const eliteTotal = total.elite / 60 + eliteExamMin / 60 + capHours
  const allTotal = total.all / 60 + allExamMin / 60 + capHours + trackCapHours
  const at = (hours, perDay) => {
    const days = hours / perDay
    return `${Math.round(days)} days, about ${(days / 30.44).toFixed(1)} months`
  }
  const out = []
  out.push("| Path | Lessons h | Boss exams h | Capstones h | Total h | At 1 h a day | At 2 h a day |")
  out.push("| --- | --- | --- | --- | --- | --- | --- |")
  out.push(`| Spine: zero to job-ready | ${h(total.spine)} | ${h(examMin)} | ${capHours} | ${spineTotal.toFixed(0)} | ${at(spineTotal, 1)} | ${at(spineTotal, 2)} |`)
  out.push(`| Elite: zero to frontier | ${h(total.elite)} | ${h(eliteExamMin)} | ${capHours} | ${eliteTotal.toFixed(0)} | ${at(eliteTotal, 1)} | ${at(eliteTotal, 2)} |`)
  out.push(`| Everything, electives included | ${h(total.all)} | ${h(allExamMin)} | ${capHours + trackCapHours} | ${allTotal.toFixed(0)} | ${at(allTotal, 1)} | ${at(allTotal, 2)} |`)
  return out.join("\n")
}

// ---------- order ----------
// Lead order: phases in order, tracks in the brief's order within a phase, lessons in file order.
const lead = tracks.flatMap((t) => t.lessons).filter((l) => l.id)
const leadIdx = new Map(lead.map((l, i) => [l.id, i]))

// The order rule (decision C2: computed from the graph, never "finish track X first").
// 1. Phases in order. No lesson requires a lesson from a later phase (checked below), so this
//    never breaks a prerequisite.
// 2. In a phase the summaries declare interleaved where the graph does not force it, the tracks
//    advance together: the next lesson is the first ready one, in file order, from the track the
//    learner is least far through (ties: the brief's track order).
// 3. Everywhere else, prerequisites when first needed: walk the tracks in the brief's order and each track in file
//    order; before a lesson, place every prerequisite not yet placed, depth-first. A track then
//    interleaves with another exactly where a prerequisite edge forces it.
// Phase 1 (`math`, `code`) and Phase 5 (`eng`, `evals`) both interleave through their edges under
// rule 3: math lessons from `math.eigen` on require `code.numpy` (decision I5). Rule 2 is kept for
// any future phase whose summary asks for interleaving the graph does not force; none does now.
export const INTERLEAVED = {}

export function pathOrder(keep, depsMap = deps) {
  const placed = new Set()
  const order = []
  const place = (id) => {
    if (placed.has(id)) return
    placed.add(id)
    const pre = [...(depsMap.get(id) ?? [])].sort((a, b) => leadIdx.get(a) - leadIdx.get(b))
    for (const p of pre) place(p)
    order.push(id)
  }
  for (let phase = 0; phase <= 9; phase++) {
    const ts = tracks.filter((t) => PHASE_OF[t.id] === phase)
      .map((t) => ({ id: t.id, ls: t.lessons.filter((l) => l.id && keep(l)) }))
    if (INTERLEAVED[phase]) {
      const ready = (l) => (depsMap.get(l.id) ?? []).every((q) => placed.has(q))
      for (;;) {
        const cands = ts.map((t, k) => ({
          k, frac: t.ls.filter((l) => placed.has(l.id)).length / t.ls.length,
          next: t.ls.find((l) => !placed.has(l.id) && ready(l)),
        })).filter((c) => c.next)
        if (!cands.length) break
        cands.sort((a, b) => a.frac - b.frac || a.k - b.k)
        placed.add(cands[0].next.id)
        order.push(cands[0].next.id)
      }
    }
    for (const t of ts) for (const l of t.ls) place(l.id)
  }
  return order
}

function isTopo(order, depsMap = deps) {
  const pos = new Map(order.map((id, i) => [id, i]))
  const bad = []
  for (const id of order) for (const p of depsMap.get(id) ?? []) {
    if (!pos.has(p)) bad.push(`${id} needs ${p}, which is not in the order`)
    else if (pos.get(p) > pos.get(id)) bad.push(`${id} comes before its prerequisite ${p}`)
  }
  return bad
}

// The interleaved spine orders written in the phase summaries are fixtures (decision C2).
function summaryOrder(file) {
  const text = readFileSync(join(CURRICULUM_DIR, file), "utf8")
  const sec = /## The spine path, in recommended order([\s\S]*?)(?:\n## |\nThe graph|\nEntry from)/.exec(text)
  if (!sec) return null
  // Only the numbered list; the paragraph above it mentions ids out of order.
  const list = sec[1].split("\n").filter((l, i, a) => /^\d+\. /.test(l) || (/^\s{2,}\S/.test(l) && a.slice(0, i).some((x) => /^\d+\. /.test(x)))).join("\n")
  const spine = []
  for (const m of list.matchAll(/(◆|◇)?`([a-z]+\.[a-z0-9-]+)`/g)) {
    if (!m[1] && byId.has(m[2]) && !spine.includes(m[2])) spine.push(m[2])
  }
  return spine
}

function fixtureReport() {
  const out = []
  for (const file of ["phases-0-3-summary.md", "phases-4-5-summary.md"]) {
    const order = summaryOrder(file)
    if (!order) { out.push(`- \`${file}\`: no spine order found.`); continue }
    // Prerequisites outside the fixture's phases count as already done.
    const phases = new Set(order.map((id) => PHASE_OF[byId.get(id).track]))
    const scoped = new Map(order.map((id) => [id, (deps.get(id) ?? []).filter((p) => phases.has(PHASE_OF[byId.get(p).track]))]))
    const bad = isTopo(order, scoped)
    const expected = lessons.filter((l) => isSpine(l) && phases.has(PHASE_OF[l.track])).map((l) => l.id)
    const missing = expected.filter((id) => !order.includes(id))
    const extra = order.filter((id) => !byId.get(id) || !isSpine(byId.get(id)))
    const verdict = bad.length === 0 && missing.length === 0 && extra.length === 0
    const computed = pathOrder(isSpine).filter((id) => phases.has(PHASE_OF[byId.get(id).track]))
    const same = computed.filter((id, i) => order[i] === id).length
    out.push(`- \`${file}\`: ${order.length} spine lessons; ${verdict ? "respects every prerequisite and lists every spine lesson of its phases" : "does not match the graph"}.` +
      (bad.length ? ` Violations: ${bad.join("; ")}.` : "") +
      (missing.length ? ` Missing: ${missing.map(code).join(", ")}.` : "") +
      (extra.length ? ` Not spine: ${extra.map(code).join(", ")}.` : "") +
      ` The computed order above puts ${same} of ${computed.length} lessons in the same position.`)
  }
  return out
}

function blockOrder() {
  const spine = pathOrder(isSpine)
  const elite = pathOrder(isElite)
  const out = []
  const bad = isTopo(spine)
  const inversions = lessons.flatMap((l) => (deps.get(l.id) ?? []).filter((p) => PHASE_OF[byId.get(p).track] > PHASE_OF[l.track]).map((p) => `${l.id} needs ${p}`))
  out.push(`Spine: ${spine.length} lessons. ${bad.length ? "ORDER INVALID: " + bad.join("; ") : "Every lesson comes after all its prerequisites."} ${inversions.length ? "Lessons that need a later phase: " + inversions.join("; ") + "." : "No lesson needs a lesson from a later phase."}`)
  out.push("")
  for (let p = 0; p <= 9; p++) {
    const ids = spine.filter((id) => PHASE_OF[byId.get(id).track] === p)
    if (!ids.length) continue
    out.push(`${p}. **Phase ${p}.** ${ids.map(code).join(", ")}.${examsAfter(ids)}`)
  }
  out.push("")
  const eliteOnly = elite.filter((id) => byId.get(id).path === "elite")
  out.push(`Elite path: the spine plus ${eliteOnly.length} lessons. Each ◆ lesson slots in after the spine lesson shown:`)
  out.push("")
  for (const id of eliteOnly) {
    const i = elite.indexOf(id)
    const prev = elite.slice(0, i).reverse().find((x) => byId.get(x).path === "spine") ?? null
    const pre = deps.get(id).map(code).join(", ")
    out.push(`- ◆${code(id)} after ${prev ? code(prev) : "the start"} (requires ${pre})`)
  }
  out.push("")
  const electives = lessons.filter((l) => l.path === "elective")
  out.push(`Electives (${electives.length}), any time after their prerequisites: ${electives.map((l) => `◇${code(l.id)}`).join(", ")}.`)
  out.push("")
  out.push("The orders written in the phase summaries, checked against the graph:")
  out.push("")
  out.push(...fixtureReport())
  return out.join("\n")
}

// Name the boss exams and capstones that fall due once a phase's lessons are placed.
function examsAfter(ids) {
  const p = PHASE_OF[byId.get(ids[0]).track]
  const ts = tracks.filter((t) => PHASE_OF[t.id] === p && spineExams[t.id]).map((t) => code(t.id))
  const cap = capstones.find((c) => c.phase === p)
  const parts = []
  if (ts.length) parts.push(`boss exam${ts.length > 1 ? "s" : ""} ${ts.join(", ")}`)
  if (cap) parts.push(`the Phase ${p} capstone (in ${code(cap.track + ".md")})`)
  return parts.length ? ` Then ${parts.join(" and ")}.` : ""
}

// ---------- roles ----------
function roles() {
  const career = readFileSync(join(CURRICULUM_DIR, "career.md"), "utf8")
  const map = /Role → capstones to lead with:([^\n]*)/.exec(career)
  const table = [...career.matchAll(/^\s*\| (ML engineer|AI engineer|Research engineer|Research scientist|Applied scientist|AI security engineer|Inference engineer) \| ([^|]*)\| ([^|]*)\|/gm)]
  const hiredFor = Object.fromEntries(table.map((m) => [m[1], m[3].trim()]))
  const out = []
  if (!map) return out
  for (const m of map[1].matchAll(/(ML engineer|AI engineer|Research engineer|Research scientist|Applied scientist|AI security engineer|Inference engineer):(.*?)\.(?=\s|$)/g)) {
    const phases = [...m[2].matchAll(/Phase (\d)/g)].map((x) => Number(x[1]))
    // Tracks: the spine of every track in the capstone phases and in career, plus every track
    // those spines need through the prerequisite graph.
    // A specialist role (decision S5) also takes every lesson of its specialism track and any lesson
    // named after "with".
    const special = [...m[2].matchAll(/`([a-z]+)` track capstone/g)].map((x) => x[1])
    const named = [...m[2].matchAll(/`([a-z]+\.[a-z0-9-]+)`/g)].map((x) => x[1])
    const seed = lessons.filter((l) => special.includes(l.track) || named.includes(l.id)
      || (isSpine(l) && (phases.includes(PHASE_OF[l.track]) || l.track === "career")))
    const need = new Set(seed.map((l) => l.id))
    const stack = [...need]
    while (stack.length) for (const p of deps.get(stack.pop()) ?? []) if (!need.has(p)) { need.add(p); stack.push(p) }
    // A track reached only through a named lesson contributes those lessons, not its whole spine, and has
    // no exam: the named lesson joins the specialism's (decision S3).
    const partial = new Set(named.map((id) => byId.get(id)?.track).filter((t) => t && !phases.includes(PHASE_OF[t])))
    const trackIds = TRACKS.map((t) => t.id).filter((t) => [...need].some((id) => byId.get(id).track === t))
    const skipped = TRACKS.map((t) => t.id).filter((t) => !trackIds.includes(t))
    const onRoute = (l) => need.has(l.id) || (isSpine(l) && trackIds.includes(l.track) && !partial.has(l.track))
    const lessonMin = sumMin(lessons.filter(onRoute))
    const exams = examMinutes(onRoute)
    const exam = trackIds.reduce((a, t) => a + (partial.has(t) ? 0 : exams[t]), 0)
    const cap = phases.reduce((a, p) => a + (capstones.find((c) => c.phase === p)?.hours ?? 0), 0)
      + special.reduce((a, t) => a + (trackOf[t].trackCapstone?.hours ?? 0), 0)
    out.push({ role: m[1], phases, special, count: lessons.filter(onRoute).length, extra: /original extension/.test(m[2]), hiredFor: hiredFor[m[1]], trackIds, skipped, lessonMin, exam, cap })
  }
  return out
}

function blockRoles() {
  const out = []
  const eliteOnly = lessons.filter((l) => l.path === "elite")
  const byTrack = TRACKS.map((t) => [t.id, sumMin(eliteOnly.filter((l) => l.track === t.id))]).filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1])
  out.push(`The elite path adds ${eliteOnly.length} lessons and ${h(sumMin(eliteOnly))} h over the spine; the most in ${byTrack.slice(0, 3).map(([t, m]) => `${code(t)} (${h(m)} h)`).join(", ")}.`)
  out.push("")
  out.push("| Role | Hired for | Capstones to lead with | Tracks skipped on the way | Lessons h | Exams h | Capstones h | Total h |")
  out.push("| --- | --- | --- | --- | --- | --- | --- | --- |")
  for (const r of roles()) {
    const total = r.lessonMin / 60 + r.exam / 60 + r.cap
    out.push(`| ${r.role} | ${r.hiredFor ?? ""} | ${[...r.special.map((t) => `${code(t)} track`), ...r.phases.map((p) => `Phase ${p}`)].join(", ")}${r.extra ? " (Phase 8 with an original extension)" : ""} | ${r.skipped.length ? r.skipped.map(code).join(", ") : "none"} | ${h(r.lessonMin)} | ${h(r.exam)} | ${r.cap} | ${total.toFixed(0)} |`)
  }
  return out.join("\n")
}

// ---------- graph ----------
function blockGraph() {
  const memo = new Map()
  const stats = lessons.filter((l) => l.id).map((l) => ({
    id: l.id, path: l.path, direct: dependants.get(l.id).length, all: descendants(l.id, dependants, memo).size,
  }))
  const out = []
  const top = stats.filter((s) => !s.id.startsWith("start.")).sort((a, b) => b.all - a.all || b.direct - a.direct).slice(0, 12)
  out.push(`Edges: ${[...deps.values()].reduce((a, d) => a + d.length, 0)} prerequisite links among ${stats.length} lessons. \`start.map\` precedes all ${stats.length - 2} lessons after Phase 0, so it is left out below.`)
  out.push("")
  out.push("| Lesson | Path | Lessons that depend on it, directly | ... at any distance |")
  out.push("| --- | --- | --- | --- |")
  for (const s of top) out.push(`| ${code(s.id)} | ${s.path} | ${s.direct} | ${s.all} |`)
  out.push("")
  const mostDirect = stats.filter((s) => !s.id.startsWith("start.")).sort((a, b) => b.direct - a.direct).slice(0, 6)
  out.push(`Most direct dependants: ${mostDirect.map((s) => `${code(s.id)} (${s.direct})`).join(", ")}.`)
  out.push("")

  // Longest chain, by lessons and by minutes.
  const order = pathOrder(() => true)
  const best = new Map()
  const bestMin = new Map()
  for (const id of order) {
    let b = { len: 1, prev: null }
    let bm = { min: byId.get(id).minutes.total ?? 0, prev: null }
    for (const p of deps.get(id)) {
      if (best.get(p).len + 1 > b.len) b = { len: best.get(p).len + 1, prev: p }
      const cand = bestMin.get(p).min + (byId.get(id).minutes.total ?? 0)
      if (cand > bm.min) bm = { min: cand, prev: p }
    }
    best.set(id, b)
    bestMin.set(id, bm)
  }
  const chain = (map, end) => { const c = []; for (let x = end; x; x = map.get(x).prev) c.unshift(x); return c }
  const endLen = [...best.entries()].sort((a, b) => b[1].len - a[1].len)[0][0]
  const endMin = [...bestMin.entries()].sort((a, b) => b[1].min - a[1].min)[0][0]
  const c1 = chain(best, endLen)
  const c2 = chain(bestMin, endMin)
  out.push(`Longest prerequisite chain: ${c1.length} lessons, from ${code(c1[0])} to ${code(c1.at(-1))}:`)
  out.push("")
  out.push(c1.map(code).join(" → "))
  out.push("")
  const same = c1.join() === c2.join()
  out.push(`Longest chain by minutes: ${h(bestMin.get(endMin).min)} h over ${c2.length} lessons${same ? ", the same chain." : `, ending at ${code(c2.at(-1))}:`}`)
  if (!same) { out.push(""); out.push(c2.map(code).join(" → ")) }
  return out.join("\n")
}

// ---------- validator ----------
function blockCheck() {
  const r = spawnSync(process.execPath, [join(CHECK_DIR, "validate.mjs"), "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  const data = JSON.parse(r.stdout)
  const counts = new Map()
  for (const f of data.findings) {
    const k = `${f.severity}|${f.code}`
    if (!counts.has(k)) counts.set(k, new Map())
    const per = counts.get(k)
    const file = f.file.replace("curriculum/", "").replace(".md", "")
    per.set(file, (per.get(file) ?? 0) + 1)
  }
  const out = []
  out.push(`${data.lessons} lessons; ${data.errors} errors, ${data.warnings} warnings.`)
  out.push("")
  out.push("| Check | Severity | Count | Where |")
  out.push("| --- | --- | --- | --- |")
  for (const [k, per] of [...counts].sort((a, b) => a[0].localeCompare(b[0]))) {
    const [sev, c] = k.split("|")
    const n = [...per.values()].reduce((a, x) => a + x, 0)
    out.push(`| \`${c}\` | ${sev} | ${n} | ${[...per].map(([f, x]) => `${f} ${x}`).join(", ")} |`)
  }
  return out.join("\n")
}

// ---------- main ----------
const blocks = { tracks: blockTracks, time: blockTime, order: blockOrder, roles: blockRoles, graph: blockGraph, check: blockCheck }

if (process.argv.includes("--write")) {
  const file = join(CURRICULUM_DIR, "README.md")
  if (!existsSync(file)) { console.error("README.md not found"); process.exit(1) }
  let text = readFileSync(file, "utf8")
  for (const [name, fn] of Object.entries(blocks)) {
    const re = new RegExp(`(<!-- overview:${name} -->)[\\s\\S]*?(<!-- /overview:${name} -->)`)
    if (!re.test(text)) { console.error(`README.md has no block "${name}"`); continue }
    const body = fn()
    text = text.replace(re, (_, a, b) => `${a}\n${body}\n${b}`)
  }
  writeFileSync(file, text)
  console.log("README.md blocks rewritten")
} else {
  for (const [name, fn] of Object.entries(blocks)) console.log(`\n<!-- overview:${name} -->\n${fn()}\n<!-- /overview:${name} -->`)
}
