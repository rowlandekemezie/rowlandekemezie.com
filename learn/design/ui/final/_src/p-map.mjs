// Map (arc diagram + full contents as links), Track (Transformers), the lesson-state legend.
import { head, foot, page, icon, lg, rm, legend, NAME, stateOfLesson, md, esc, STATE_NAME, fmtMin } from "./lib.mjs";
import { TRACKS, T, L, S, CURRENT, totals, trackState, EXAMS, fmtDate, SPINE, MASTERED, lastReviewedDays, K } from "./data.mjs";
import { arcMap, arcMapV } from "./figs.mjs";

const mapCss = `
.mapfig { margin-top: var(--s5); }
.arcmap--v { display: none; }
@media (max-width: 600px) { .mapfig .figscroll { display: none; } .arcmap--v { display: block; width: 100%; max-width: 330px; height: auto; } }
.contents { margin-top: var(--s7); columns: 2 26rem; column-gap: var(--s6); }
.ctrack { break-inside: avoid; margin-bottom: var(--s5); }
.ctrack h2 { font-size: var(--fs-h3); display: flex; gap: var(--s2); align-items: baseline; flex-wrap: wrap; padding-bottom: var(--s1); border-bottom: var(--hair) solid var(--ink); }
.ctrack h2 a { text-decoration: none; display: inline-flex; align-items: center; min-height: var(--target-min); }
.ctrack h2 .meta { margin-left: auto; font-size: var(--fs-caption); color: var(--ink-3); font-weight: 400; font-variant-numeric: lining-nums; }
.lessons { list-style: none; padding: 0; margin: 0; }
.lessons li { display: grid; grid-template-columns: 1.3rem minmax(0, 1fr) auto; column-gap: 0.45rem; align-items: center; border-bottom: var(--hair) solid var(--rule); font-size: var(--fs-small); }
.lessons li a { text-decoration: none; display: inline-flex; align-items: center; min-height: var(--target-min); padding-block: 0.2em; line-height: 1.3; }
.lessons li a:hover { text-decoration: underline; text-decoration-color: var(--rule-strong); }
.lessons li[data-cur] a { color: var(--pen); font-weight: 600; }
.lessons .min { color: var(--ink-3); font-size: var(--fs-caption); font-variant-numeric: lining-nums tabular-nums; white-space: nowrap; }
.lessons .sub { display: block; font-size: var(--fs-caption); color: var(--ink-3); }
.lessons .tag { margin-left: 0.4em; }
.examline { font-size: var(--fs-caption); color: var(--ink-2); padding: var(--s1) 0; }
`;

const lessonRow = (l, { detail = false } = {}) => {
  const s = S[l.id], st = stateOfLesson(s), cur = l.id === CURRENT;
  const sub = [];
  if (s.fading) sub.push(`fading · last reviewed ${lastReviewedDays(l.id)} days ago`);
  if (st === "proved") sub.push("proved in placement, Monday 14 December");
  if (st === "completed") sub.push(`Completed. One objective still needs a correct answer: ${md(s.missing).replace(/\.$/, "")}.`);
  if (st === "opened") sub.push("opened, not finished");
  if (cur) sub.push("next on your path");
  if (detail) sub.push(`${l.objectives} objectives${l.lab ? " · lab" : ""}${l.build ? ` · build about ${fmtMin(l.build)}` : ""}`);
  return `<li${cur ? " data-cur" : ""}>${lg(st, { fading: s.fading })}<span><a href="${cur ? "lesson-start.html" : "track.html"}">${md(l.title)}</a>${l.path !== "spine" ? `<span class="tag">${l.path}</span>` : ""}${sub.length ? `<span class="sub">${sub.join(" · ")}</span>` : ""}</span><span class="min">${l.read + l.practice} min</span></li>`;
};

// Specialism tracks: on the spine path their lessons are examined with the host track (decision S3).
const HOST = { sec: ["eng", "AI security engineer"], inf: ["sys", "inference engineer"] };
const examLine = (t) => {
  if (HOST[t.id]) return `The spine lessons here are part of the ${T[HOST[t.id][0]].name} exam. The electives are the ${HOST[t.id][1]}'s route.`;
  const e = EXAMS[t.id];
  if (t.id === "start") return "No exam: this track teaches how the school works.";
  if (e?.passed) return `Exam passed ${fmtDate(e.passed)}${e.failed ? ", at the second attempt" : ""}.`;
  const scope = [t, ...TRACKS.filter((x) => HOST[x.id]?.[0] === t.id)].flatMap((x) => x.lessons);
  const left = scope.filter((l) => l.path === "spine" && !["learned", "retained", "mastered"].includes(S[l.id].state));
  return left.length ? `Exam: learn ${left.length} more lessons to take it.` : "Exam available.";
};

export function mapPage() {
  const body = `
${head({ current: "map" })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Map</span></p>
    <h1>${totals.lessons} lessons in ${totals.tracks} tracks</h1>
    <p class="lead" style="margin-top:var(--s3)">The spine is ${totals.spine} lessons, about ${totals.hoursSpine} hours with builds. ${totals.elite} elite and ${totals.elective} elective lessons go further. You are in ${T.tf.name}; ${MASTERED} spine lessons are mastered.</p></header>
  <figure class="span-all mapfig" aria-labelledby="map-cap">
    <div class="figscroll">${arcMap()}</div>
    ${arcMapV()}
    <figcaption class="fig__cap" id="map-cap" style="max-width:none">${legend()}<span style="display:block;margin-top:var(--s1)">Tracks in study order, left to right. An arc joins a track to a later track whose lessons use it. Nothing locks: a lesson whose prerequisites you have not learned warns you and opens anyway. Every lesson is listed below as a link.</span></figcaption>
  </figure>
  <section class="span-all contents" aria-label="All lessons">
    ${TRACKS.map((t) => { const ts = trackState(t.id); return `<section class="ctrack" aria-labelledby="t-${t.id}"><h2 id="t-${t.id}"><a href="track.html">${t.name}</a><span class="meta">phase ${t.phase} · ${ts.done} of ${ts.of} spine learned</span></h2>
      <p class="examline">${examLine(t)}</p><ol class="lessons">${t.lessons.map((l) => lessonRow(l)).join("")}</ol></section>`; }).join("")}
  </section>
</main>
${foot()}`;
  return page({ title: `Map · ${NAME}`, body, css: mapCss });
}

export function trackPage() {
  const t = T.tf, ts = trackState("tf");
  const spineLeft = t.lessons.filter((l) => l.path === "spine" && !["learned", "retained", "mastered"].includes(S[l.id].state));
  const mins = t.lessons.filter((l) => l.path === "spine").reduce((a, l) => a + l.read + l.practice + l.build, 0);
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: t.name }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Phase ${t.phase} · track</span></p>
    <h1>${t.name}</h1>
    <p class="lead" style="margin-top:var(--s3)">${t.lessons.length} lessons: ${ts.of} on the spine, about ${Math.round(mins / 60)} hours with builds. You have learned ${ts.done}; Attention is next.</p></header>
  <div style="margin-top:var(--s6)">
    <div class="block-head"><h2 class="h3">Lessons</h2><span class="meta">in order</span></div>
    <ol class="lessons" style="margin-top:var(--s1)">${t.lessons.map((l) => lessonRow(l, { detail: true })).join("")}</ol>
    ${legend()}
  </div>
  <aside class="in-margin side" style="margin-top:var(--s6)" aria-label="Exam and proving">
    <div><span class="label">Exam</span><p>${K.EXAM_ITEMS} questions, about 40 minutes. Learn ${spineLeft.length} more lessons to take this exam: ${spineLeft.map((l) => md(l.title)).join("; ")}.</p></div>
    <div><span class="label">Prove a track</span><p>One block of at least three questions per lesson, no hints, no feedback until the end; about 2–3 minutes a lesson. You proved the first lesson on Monday 14 December; the second did not pass, so the lessons after it were not tested. You can retest it: the 24 hours have passed.</p><p><a class="arrow-link" href="prove.html">Prove the rest</a></p></div>
    <div><span class="label">Capstone, phase ${t.phase}</span><p>One project for the phase, scored on a 0–3 rubric. <a href="capstone.html">Read the brief</a></p></div>
  </aside>
</main>
${foot()}`;
  return page({ title: `${t.name} · ${NAME}`, body, css: mapCss });
}

export function legendPage() {
  const rows = [
    ["unseen", "Not opened", "No event touches the lesson."],
    ["opened", "Opened", "You opened it."],
    ["completed", "Completed", "You reached the end, but an objective still has no correct first answer in practice. The lesson says which."],
    ["learned", "Learned", "Every objective has a correct first answer in practice, at most one hint, no solution shown."],
    ["proved", "Proved", "Learned by passing its block in placement instead of reading it. Hatched to show where the evidence came from."],
    ["retained", "Retained", `Learned, and every objective answered correctly again at least ${K.RETAIN_GAP} days later. Self-graded reviews count.`],
    ["mastered", "Mastered", `Every objective has a graded answer with no hints at least ${K.MASTER_GAP} days after learning. Self-grading alone never makes a lesson mastered.`],
  ];
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: "Key" }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Key</span></p><h1>What the marks mean</h1>
    <p class="lead" style="margin-top:var(--s3)">One set of marks for lessons on the Map, Track, Today and Progress. The amount of the circle filled is the level; shape carries it, so it reads the same without colour.</p></header>
  <section class="span-lead" style="margin-top:var(--s6)" aria-labelledby="lk">
    <h2 id="lk" class="h3">Lesson states</h2>
    <table class="tbl" style="margin-top:var(--s2)"><thead><tr><th>Mark</th><th>State</th><th>When</th></tr></thead><tbody>
    ${rows.map(([s, n, w]) => `<tr><td>${lg(s, { label: false, cls: "lg" })}</td><td>${n}</td><td>${w}</td></tr>`).join("")}
    <tr><td>${lg("mastered", { fading: true, label: false })}</td><td>Fading (a flag)</td><td>Retained or better, and an objective’s predicted recall is under 70% or its last review was a lapse not yet recovered. The level stays; the dashed ring goes when a review brings recall back.</td></tr>
    <tr><td>${lg("next", { label: false })}</td><td>Next</td><td>The next lesson on your path.</td></tr></tbody></table>
  </section>
  <section class="span-lead" style="margin-top:var(--s6)" aria-labelledby="rk">
    <h2 id="rk" class="h3">How a question went</h2>
    <p class="caption" style="margin-top:var(--s1)">Beside each question in a lesson and in “Your answers this week”. Questions in a lesson are never graded; these marks are a record, not a score.</p>
    <table class="tbl" style="margin-top:var(--s2)"><thead><tr><th>Mark</th><th>Meaning</th></tr></thead><tbody>
      <tr><td>${rm("first")}</td><td>Right at the first answer</td></tr><tr><td>${rm("follow")}</td><td>Right after a follow-up question (the loop is the detour)</td></tr>
      <tr><td>${rm("exhausted")}</td><td>Revealed after two follow-ups</td></tr><tr><td>${rm("shown")}</td><td>Shown with Show me</td></tr><tr><td>${rm("open")}</td><td>Open</td></tr></tbody></table>
  </section>
</main>
${foot()}`;
  return page({ title: `Key · ${NAME}`, body });
}

export const PAGES = { map: mapPage, track: trackPage, legend: legendPage };
