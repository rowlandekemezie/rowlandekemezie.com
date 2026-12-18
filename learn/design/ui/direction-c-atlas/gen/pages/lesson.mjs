import { head, bar, tabbar, sprite, ic } from "../lib.mjs";
import * as P from "../lesson-parts.mjs";

export default function lessonPage() {
  return `${head("Tokenization")}
<body class="p-lesson">
${sprite()}
${bar("map")}
${P.locator({ status: `<span class="know">${ic("check", "sm")}Read · 6 of 6 questions</span> · practice 3 of 5` })}
<div class="l-grid">
  ${P.rail("done")}
  <main class="l-main" id="main">
    ${P.header()}
    <div class="l-body">
      <div class="lane">${P.q1("done")}<div class="margin">${P.NOTES.gage}</div></div>
      <div class="lane"><div class="lane-main">${P.q2()}${P.q3()}</div><div class="margin">${P.tutor()}</div></div>
      <div class="lane wide"><section class="step is-detour lab-step" aria-label="Lab 1">
        <p class="q-label"><span class="wp wp-detour" aria-hidden="true">4</span><span>Q4 · Which pair merges first, predicted before you touched the lab</span></p>
        <p>Here is one way to choose units from data. Start from single characters. Count every pair of neighbouring symbols in the training text and add the most frequent pair to the vocabulary as a new symbol. Repeat. The corpus below has four words with their counts.</p>
        ${P.lab("revealed")}
      </section></div>
      <div class="lane">${P.q5()}<div class="margin">${P.NOTES.ties}</div></div>
      <div class="lane">${P.q6()}<div class="margin">${P.NOTES.utf8}</div></div>
      <div class="lane">${P.budget()}<div class="margin"></div></div>
      <div class="lane wide">${P.practice()}</div>
      <div class="lane wide">${P.cards()}</div>
      <div class="lane wide">${P.sources()}</div>
      <div class="lane wide">${P.whereNext()}</div>
    </div>
  </main>
</div>
<button class="fab-tutor" aria-label="Ask the tutor">${ic("tutor")}<span>Ask the tutor</span></button>
${tabbar("map")}
</body></html>`;
}
