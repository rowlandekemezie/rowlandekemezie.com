import { head, sprite, ic, MARK } from "../lib.mjs";
import * as P from "../lesson-parts.mjs";

export default function labPage() {
  return `${head("Lab 1 · BPE tokenizer")}
<body class="p-lab">
${sprite()}
<header class="bar lab-top">
  <a class="wordmark" href="today.html">${MARK}<span>Charted</span></a>
  <span class="lab-crumb"><span class="shield">TF</span> Tokenization <span class="muted">·</span> Lab 1 of 1</span>
  <span class="spacer"></span>
  <span class="muted lab-esc"><kbd>Esc</kbd> back to the lesson</span>
</header>
<main class="lab-stage">
  ${P.lab("predict", { full: true })}
  <aside class="lab-side">
    <p class="caps muted">What this lab is for</p>
    <p class="lab-insight">One insight: a merge saves as many tokens as the pair occurs, so the first merges buy the most and each later one buys less.</p>
    <p class="caps muted">How to use it</p>
    <ol class="lab-how"><li>Commit a prediction. The controls unlock.</li><li>Step one merge at a time and watch the corpus length.</li><li>Edit the corpus and predict again.</li></ol>
    <p class="caps muted">Keyboard</p>
    <dl class="keys"><div><dt><kbd>1</kbd>–<kbd>6</kbd></dt><dd>Pick a pair</dd></div><div><dt><kbd>Enter</kbd></dt><dd>Commit</dd></div><div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Step a merge</dd></div><div><dt><kbd>Space</kbd></dt><dd>Play, pause</dd></div><div><dt><kbd>E</kbd></dt><dd>Edit the corpus</dd></div></dl>
    <p class="muted lab-a11y">Screen readers hear each merge as it happens: the pair, its count and the new corpus length.</p>
  </aside>
</main>
</body></html>`;
}
