import { head, bar, tabbar, sprite, ic } from "../lib.mjs";
import * as P from "../lesson-parts.mjs";

export default function lessonStart() {
  return `${head("Tokenization")}
<body class="p-lesson is-start">
${sprite()}
${bar("map")}
${P.locator({ status: "Q1 of 6 · about 22 min" })}
<div class="l-grid">
  ${P.rail("start")}
  <main class="l-main" id="main">
    ${P.header()}
    <div class="l-body">
      <div class="lane">${P.q1("open-picked")}<div class="margin"><aside class="tutor-closed"><p class="note-h">${ic("tutor", "sm")}Tutor</p><p>Stuck on a question? The tutor answers with questions about this lesson, and never with the answer to a step you have not committed.</p><button class="btn sm secondary">Turn on the tutor</button><p class="muted tc-sub">Needs your API key. Nothing is sent until you turn it on.</p></aside></div></div>
      <div class="lane"><div class="fold" role="note">
        <p class="fold-h">The rest of this lesson opens as you answer.</p>
        <p class="muted">Five more questions lead to the idea, with a lab at the fourth. Your answers are kept; the explanation after each one depends on them. <b>Show me</b> skips a question and is recorded, so the step returns in review.</p>
        <ol class="fold-route">
          <li><span class="wp wp-ahead">2</span>The other extreme</li>
          <li><span class="wp wp-ahead">3</span>What length costs</li>
          <li><span class="wp wp-ahead">4</span>Lab: which pair merges first</li>
          <li><span class="wp wp-ahead">5</span>An unseen word, after 50,000 merges</li>
          <li><span class="wp wp-ahead">6</span>A smaller alphabet</li>
          <li><span class="wp wp-ahead idea">·</span>Practice, 5 items · 4 review cards</li>
        </ol>
      </div><div class="margin"></div></div>
    </div>
  </main>
</div>
${tabbar("map")}
</body></html>`;
}
