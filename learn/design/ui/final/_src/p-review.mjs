// Review in focus mode, the session that reaches the budget, review edges (leech, mixed set, item card).
import { head, foot, page, icon, lg, NAME, md, esc, momentNote, tex } from "./lib.mjs";
import { L, T, S, QUEUE, R, recall, lastReviewedDays } from "./data.mjs";
import { refreshBar, f2 } from "./figs.mjs";

const reviewCss = `
.rv { max-width: 44rem; margin: 0 auto; padding: var(--s5) var(--gutter) var(--s6); }
.rv__meta { display: flex; flex-wrap: wrap; gap: var(--s1) var(--s3); align-items: center; font-size: var(--fs-caption); color: var(--ink-3); }
.rv__front { font-size: var(--fs-h3); line-height: 1.45; margin-top: var(--s3); text-wrap: pretty; }
.rv__you { margin-top: var(--s3); }
.rv__back { margin-top: var(--s3); padding-top: var(--s3); border-top: var(--hair) solid var(--rule); }
.rv__back .label, .rv__you .label { display: block; margin-bottom: 0.2em; }
.rv__grades { margin-top: var(--s4); }
.rv__grades .refresh { margin-top: var(--s2); }
.rv__foot { margin-top: var(--s4); display: flex; flex-wrap: wrap; gap: var(--s1) var(--s4); font-size: var(--fs-caption); color: var(--ink-3); }
.rv__foot a, .rv__foot button { color: var(--ink-2); }
.summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: var(--rule-heavy) solid var(--ink); margin-top: var(--s4); }
.summary div { padding: var(--s2) var(--s2) var(--s2) 0; border-bottom: var(--hair) solid var(--rule); }
.summary b { display: block; font-size: var(--fs-h2); font-weight: 400; font-variant-numeric: lining-nums; }
@media (max-width: 600px) {
  .rv { padding-top: var(--s3); }
  .rv__front { font-size: var(--fs-body); }
  .rv__grades { position: sticky; bottom: 0; background: var(--paper); padding: var(--s2) 0 var(--s2); border-top: var(--hair) solid var(--rule); }
  .rv__grades .refresh { display: none; }
  .rprog .ticks { display: none; }
  .summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}`;

const rhead = (i, n, done = []) => `
<a class="skip" href="#main">Skip to the card</a>
<header class="rhead"><div class="rhead__in">
  <a class="wordmark" href="today.html" aria-label="${NAME}, back to Today"><svg class="wordmark__glyph" viewBox="0 0 20 20" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="17" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 1.5v17" stroke="currentColor" stroke-width="1.2"/><circle cx="15.75" cy="8.5" r="1.6" fill="var(--pen)"/></svg></a>
  <div class="rprog"><span class="ticks" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i${k < i - 1 ? ` data-r="${done[k] || "good"}"` : k === i - 1 ? " data-cur" : ""}></i>`).join("")}</span><span class="small num">Card ${i} of ${n}</span></div>
  <a class="btn btn--quiet" href="today.html">End session</a>
</div></header>`;

const GRADES = [["Again", "1", "10 min", "Wrong or blank"], ["Hard", "2", "3 d", "Right after effort, or with a gap"], ["Good", "3", "9 d", "Right"], ["Easy", "4", "24 d", "Right at once; I could explain it"]];
const grades = (pressed = "") => `<div class="grades" role="group" aria-label="How did you do?">${GRADES.map(([g, k, ivl, d]) => `<button class="grade" type="button"${pressed === g ? ' aria-pressed="true"' : ""}><b>${g === "Easy" ? "Easy" : g}<kbd>${k}</kbd></b><span class="ivl">next in ${ivl}</span><span class="desc">${d}</span></button>`).join("")}</div>`;

export function reviewPage() {
  const card = QUEUE[3], l = L[card.id], now = R(card.id);
  const body = `
${rhead(4, QUEUE.length, ["good", "hard", "good"])}
<main class="rv" id="main">
  <h1 class="vh">Review, card 4 of ${QUEUE.length}</h1>
  <p class="rv__meta"><span class="card-kind">recall</span><span>${lg(S[card.id].state, { fading: S[card.id].fading })} ${md(l.title)}</span><span>${T[l.track].short}</span><span>last seen ${lastReviewedDays(card.id)} days ago</span></p>
  <p class="rv__front">${esc(card.front)}</p>
  <div class="rv__you"><span class="label">You typed, before the answer</span><p class="wrote" style="font-size:var(--fs-small)">The backward pass sends one output’s gradient to all inputs at once, so the number of inputs doesn’t add passes.</p></div>
  <div class="rv__back"><span class="label">Answer</span><p>One backward pass carries the gradient of one output to every input, at a small constant multiple of the forward pass’s cost. Forward mode needs one pass per input instead, which is why training (one loss, millions of weights) uses reverse mode.</p>
    <p class="caption" style="margin-top:var(--s1)">From “${md(l.title)}”, §2. <a href="lesson.html">Open the lesson</a></p></div>
  <section class="rv__grades" aria-label="Grade your answer">
    ${grades()}
    ${refreshBar(now, 0.99)}
    <p class="caption" style="margin-top:var(--s1)">This card refreshes: Good takes its predicted recall from ${f2(now)} to 0.99 and its next review to 9 days.</p>
  </section>
  <p class="rv__foot"><span>Grade by your typed answer, not by how familiar the answer looks.</span><button class="linkbtn" type="button">Suspend</button><button class="linkbtn" type="button">Report this card</button><a href="keys.html">Keys <kbd>?</kbd></a></p>
</main>`;
  return page({ title: `Review · ${NAME}`, body, css: reviewCss, live: "Answer shown. Grade it: 1 Again, 2 Hard, 3 Good, 4 Easy." });
}

export function reviewDonePage() {
  const body = `
${rhead(15, 15, Array(15).fill("good").map((g, i) => ([2, 9].includes(i) ? "again" : g)))}
<main class="rv" id="main">
  ${momentNote("State shown: Monday 21 December, 27 cards due, budget 15 minutes reached after 15 cards.")}
  <h1 class="h2">Done for today’s budget</h1>
  <p class="lead" style="margin-top:var(--s2)">Done for today’s budget. 12 more are due.</p>
  <div class="actions" style="margin-top:var(--s4)"><a class="btn btn--lg" href="review.html">Keep going (12 cards, about 4 min)</a><a class="btn btn--pen btn--lg" href="today.html">Back to Today<span class="k">↵</span></a></div>
  <div class="summary" aria-label="This session"><div><span class="label">Again</span><b>2</b></div><div><span class="label">Hard</span><b>3</b></div><div><span class="label">Good</span><b>9</b></div><div><span class="label">Easy</span><b>1</b></div></div>
  <p class="caption" style="margin-top:var(--s2)">15 cards in 15 minutes. The 12 left stay due; tomorrow’s queue takes the lowest predicted recall first. Leaving them costs nothing but a little recall.</p>
  <h2 class="h3" style="margin-top:var(--s6)">When the queue empties inside the budget</h2>
  <div class="banner" style="margin-top:var(--s2)">${icon("check")}<p>Done for today. Next review tomorrow: 21 cards.</p></div>
</main>`;
  return page({ title: `Review done · ${NAME}`, body, css: reviewCss, live: "Done for today’s budget. 12 more are due." });
}

export function reviewStatesPage() {
  const body = `
${head({ crumbs: [{ t: "Today", href: "today.html" }, { t: "Review edges" }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">States</span></p><h1>Review edges</h1>
    <p class="lead" style="margin-top:var(--s3)">A card forgotten six times, a graded item inside review, and the weekly mixed set.</p></header>
  <div class="span-lead" style="margin-top:var(--s6);display:grid;gap:var(--s6)">
    <section aria-labelledby="r1"><h2 id="r1" class="h3">A leech, on Today</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">The card is suspended and a Repair task replaces it.</p>
      <div class="banner" data-tone="pen">${icon("reset")}<div><p><b>Repair: why attention divides by √d.</b> This card has been forgotten 6 times. Rereading its source usually fixes that faster than more reviews. (5 min)</p>
        <ol class="small" style="margin:var(--s2) 0 0;padding-left:1.2em"><li>Reread §2 of “Attention is a soft dictionary lookup”.</li><li>Answer its question again: the spread of q·k.</li><li>Answer the card. It starts again as a new card.</li></ol>
        <div class="actions"><a class="btn btn--pen" href="lesson.html#s2">Start the repair</a><button class="btn btn--quiet" type="button">Report this card</button><button class="btn btn--quiet" type="button">Leave it suspended</button></div></div></div></section>
    <section aria-labelledby="r2"><h2 id="r2" class="h3">An item card inside review, answered wrong</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">Item cards are marked by the school, not by you. The answer is checked, then the card is scheduled from that mark.</p>
      <div class="ex" style="border-top:var(--rule-heavy) solid var(--ink)">
        <div class="ex__head"><span class="card-kind">item</span><span class="ex__obj">${md(L["math.kl"].title)}</span></div>
        <p>${esc(QUEUE[6].front)}</p>
        <div class="attempt"><span class="n">you</span><input class="blank" data-state="wrong" value="0.51" aria-label="Your answer" readonly><span class="faint small">bits</span></div>
        <div class="fb" data-tone="wrong" style="margin-top:var(--s3)">${icon("cross")}<div><p><span class="fb__t">Not 0.51.</span> That is KL(P‖Q) in nats, with the natural log: 0.5 ln(0.5/0.9) + 0.5 ln(0.5/0.1) = 0.51. In bits, divide by ln 2: 0.74.</p></div></div>
        <p class="caption" style="margin-top:var(--s2)">Counted as Again. Next review in 10 minutes, then tomorrow.</p>
      </div></section>
    <section aria-labelledby="r3"><h2 id="r3" class="h3">The mixed set, offered on Today</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">Every seven learning days, once ten objectives are practised.</p>
      <div class="banner">${icon("info")}<div><p><b>Mixed set: 12 graded questions from every track you have practised, about 15–20 minutes.</b> Half come from your weakest objectives, half from objectives practised at least a week ago. A question that is also a card due this week counts as that card’s review.</p>
        <div class="actions"><a class="btn" href="#">Start the mixed set</a><a class="btn btn--quiet" href="#">Not today</a></div></div></div></section>
  </div>
</main>
${foot()}`;
  return page({ title: `Review edges · ${NAME}`, body });
}

export const PAGES = { review: reviewPage, "review-done": reviewDonePage, "states-review": reviewStatesPage };
