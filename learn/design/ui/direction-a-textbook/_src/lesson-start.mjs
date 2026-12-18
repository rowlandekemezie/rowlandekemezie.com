import { head, foot, page, icon, st } from "./lib.mjs";
import { lessonCss, railSteps, chapterMini, lessonHeader, q1Text } from "./lesson.mjs";

const opt = (l, t, attrs = "") => `<li class="opt"${attrs}><span class="opt__l">${l}</span><span>${t}</span></li>`;
const ghost = () => {
  const w = [100, 97, 99, 94, 98, 61, 0, 100, 96, 99, 98, 72, -1, 100, 95, 98, 66];
  return `<div class="ghost" aria-hidden="true">${w.map((x) => (x === 0 ? `<i class="gh-h"></i>` : x === -1 ? `<i style="height:4.2em;width:100%;margin-block:.6em;background:color-mix(in oklab,var(--rule) 45%,var(--paper))"></i>` : `<i style="width:${x}%"></i>`)).join("")}</div>`;
};

export function lessonStartPage() {
  const body = `
${head({ crumbs: [{ t: "Contents", href: "map.html" }, { t: "5 Transformers", href: "track.html" }, { t: "5.3 Scaled dot-product attention" }] })}
<main class="book lesson">
  <nav class="rail" aria-label="In this lesson"><div class="rail__stick">
    <span class="label">In this lesson</span>
    ${railSteps("start")}
    <div class="rail__meta"><span>22 minutes core</span><span class="label" style="margin:0">Chapter 5</span>${chapterMini()}</div>
  </div></nav>
  ${lessonHeader("started 09:01", `<div class="grp"><span class="label">How questions work</span>Answer before you read on. The text after a question is written for the answer you give, and a wrong answer gets a second question, not a mark.</div>
    <div class="grp tutor" style="margin-top:var(--s5)"><div class="tutor__head"><span class="label">Tutor</span><span class="id">off by default</span></div>
      <p>The tutor discusses Q1 once you have committed an answer. Until then it can restate the question but not answer it.</p>
      <div class="tutor__input"><span>Ask about the setup of Q1…</span><kbd>↵</kbd></div></div>`)}
  <article class="prose">
    <section class="qa" id="q1" data-state="open" aria-labelledby="q1-q">
      <div class="qa__turn"><span class="qa__mark">Q1</span><p id="q1-q">${q1Text}</p>
        <ol class="opts opts--row" role="radiogroup" aria-labelledby="q1-q">${opt("a", "The")}${opt("b", "trophy", " data-pending")}${opt("c", "suitcase")}${opt("d", "too")}</ol></div>
      <div class="qa__commit qa__commit--sticky">
        <button class="btn btn--pen">Commit (b) trophy<span class="k">↵</span></button>
        <button class="btn btn--quiet">${icon("eye")}Show me</button>
        <span class="hint">Show me is free and recorded. The question comes back in review.</span>
      </div>
    </section>
    <div class="fold" role="region" aria-label="Rest of the lesson, opens after you answer">
      <span class="fold__tab">${icon("lock")}Opens when you commit an answer</span>
      ${ghost()}
      <p class="fold__note">Under the fold: four more questions, four sections, a lab and five practice items. Each part opens when you answer the question before it.</p>
    </div>
  </article>

</main>
${foot()}`;
  return page({ title: "5.3 Scaled dot-product attention · Margin", body, css: lessonCss + `.book.lesson > .prose { min-height: 0; }
/* On one column the question comes straight after the title; the lesson's furniture follows the fold. */
@media (max-width: 1023px) { .book.lesson > .lesson__aside { order: 3; padding-top: var(--s5); } .book.lesson > .prose { order: 2; } }` });
}
