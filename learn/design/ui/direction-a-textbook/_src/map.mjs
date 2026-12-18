import { head, foot, page, icon, st, fmtMin } from "./lib.mjs";
import { chapters, parts, stateOf, lessonId, route, byId, stats } from "./data.mjs";
import { arcMap, arcMapV } from "./figs.mjs";

export function mapPage() {
  const routeIdx = Object.fromEntries(route.map((id, i) => [id, i + 1]));
  const routeMin = route.reduce((a, id) => a + byId[id].min, 0);
  const mk = (p) => (p === "e" ? `<span class="mk" title="elite path">*</span>` : p === "x" ? `<span class="mk" title="elective">†</span>` : "");
  const chapterBlock = (c) => {
    const part = parts.find((p) => p.chapters.includes(c.n));
    const total = c.lessons.reduce((a, l) => a + l.min, 0);
    return `<section class="chap" aria-labelledby="ch${c.n}">
      <h3 id="ch${c.n}"><span class="chn">${c.n}</span><span>${c.name}</span><span class="cht">${fmtMin(total)}</span></h3>
      <ol class="toc">${c.lessons.map((l, i) => {
        const id = lessonId(c, l), s = stateOf(id), ri = routeIdx[id];
        return `<li${ri ? ' data-route' : ""}${l.slug === "rlhf" ? " data-target" : ""}><span>${st(s.s, s.r)}</span><span class="no">${c.n}.${i + 1}</span><span class="t lead-dots"><a href="#">${l.title}</a>${mk(l.path)}${ri ? `<span class="ri">${ri}</span>` : ""}</span><span class="min">${l.min}</span></li>`;
      }).join("")}</ol></section>`;
  };
  const partBlock = (p) => `<div class="part"><p class="part__t"><span class="label">${p.roman ? "Part " + p.roman : "Start"}</span>${p.roman ? `<span>${p.name}</span>` : ""}</p>${p.chapters.map((n) => chapterBlock(chapters[n])).join("")}</div>`;
  const css = `
.map__head { grid-row: 1; padding-top: var(--s7); }
.map__head .lead { margin-top: var(--s3); max-width: 34em; }
.map__tools { grid-row: 1; align-self: end; display: grid; gap: var(--s3); justify-items: start; font-size: var(--fs-small); }
.search { display: flex; align-items: center; gap: var(--s1); width: 100%; border: var(--hair) solid var(--rule-strong); border-radius: var(--r1); padding: 0.4em 0.6em; color: var(--ink-3); background: var(--paper-raised); }
.search span { flex: 1; }
.fig-map { margin-top: var(--s6) !important; border-top: var(--rule-heavy) solid var(--ink); padding-top: var(--s4); }
.fig-map .legend { margin-top: var(--s3); }
.map-v { display: none; }
.contents { margin-top: var(--s7); display: grid; grid-template-columns: minmax(0, 1fr) 19rem; gap: var(--s6); }
.contents__cols { columns: 3 14.5rem; column-gap: var(--s6); column-rule: var(--hair) solid var(--rule); }
.part { margin-bottom: var(--s4); }
.part__t { break-after: avoid; }
.part__t { display: flex; gap: 0.6em; align-items: baseline; padding-bottom: var(--s1); border-bottom: var(--hair) solid var(--ink); margin-bottom: var(--s2); font-size: var(--fs-small); }
.part__t .label { color: var(--ink); }
.chap { break-inside: avoid; margin-bottom: var(--s4); }
.chap h3 { display: grid; grid-template-columns: 1.6rem 1fr auto; align-items: baseline; font-size: var(--fs-body); font-weight: 620; margin-bottom: 0.2em; }
.chn { color: var(--ink-3); font-weight: 400; font-variant-numeric: lining-nums; }
.cht { font-size: var(--fs-micro); font-family: var(--font-mono); color: var(--ink-3); font-weight: 400; }
.chap .toc li { grid-template-columns: 1rem 2.3rem minmax(0, 1fr) auto; font-size: var(--fs-small); padding-block: 0.16em; }
.chap .toc .no { font-size: 0.86em; }
.toc li[data-route] .t a { color: var(--pen); font-weight: 560; }
.toc li[data-target] .t a { text-decoration: underline; text-decoration-color: var(--pen); text-decoration-thickness: 1.5px; }
.ri { font-family: var(--font-mono); font-size: 0.68rem; color: var(--on-pen); background: var(--pen); border-radius: 50%; width: 1.15rem; height: 1.15rem; display: inline-grid; place-items: center; margin-left: 0.4em; flex: none; transform: translateY(-0.1em); }
.routep { position: sticky; top: calc(var(--header-h) + var(--s4)); align-self: start; border-top: var(--rule-heavy) solid var(--pen); padding-top: var(--s3); font-size: var(--fs-small); }
.routep h2 { font-size: var(--fs-h3); margin: 0.2em 0 0.3em; }
.routep .label { display: block; }
.routep .sum { color: var(--ink-2); }
.routep ol { list-style: none; padding: 0; margin: var(--s3) 0; border-left: 2px solid var(--pen); }
.routep ol li { padding: 0.3em 0 0.3em var(--s3); position: relative; display: grid; grid-template-columns: 2.4rem 1fr auto; gap: 0.3em; }
.routep ol li::before { content: ""; position: absolute; left: -6px; top: 0.75em; width: 10px; height: 10px; border-radius: 50%; background: var(--paper); border: 2px solid var(--pen); }
.routep ol li:last-child::before { background: var(--pen); }
.routep .no { color: var(--ink-3); font-variant-numeric: lining-nums; }
.routep .min { color: var(--ink-3); font-variant-numeric: lining-nums tabular-nums; }
.routep .have { font-size: var(--fs-caption); color: var(--ink-3); line-height: var(--lh-note); margin-top: var(--s2); }
@media (max-width: 1023px) {
  .map__tools { grid-row: auto; margin-top: var(--s4); }
  .map-h { display: none; } .map-v { display: block; }
  .contents { grid-template-columns: minmax(0, 1fr); }
  .routep { position: static; order: -1; }
  .contents__cols { columns: 1; }
}
`;
  const body = `
${head({ current: "map" })}
<main class="book">
  <header class="map__head span-all" style="grid-column: rail-start / main-end">
    <p class="kicker"><span class="label">Contents</span><span class="id">${stats.chapters} chapters · ${stats.total} lessons</span></p>
    <h1>Everything, in the order you need it</h1>
    <p class="lead">Ink marks what you have mastered, and fades as your predicted recall falls. Pick any lesson and the map draws the shortest route to it from where you are.</p>
  </header>
  <div class="map__tools in-margin">
    <div class="seg seg--text" role="radiogroup" aria-label="Path"><button role="radio" aria-checked="false">Spine</button><button role="radio" aria-checked="true" data-active>Elite path</button><button role="radio" aria-checked="false">Everything</button></div>
    <div class="search">${icon("search")}<span>Find a lesson</span><kbd>/</kbd></div>
  </div>
  <figure class="fig fig-map span-all" aria-labelledby="mapcap">
    <div class="map-h">${arcMap({ width: 1344, progress: true, route, idp: "mm" })}</div>
    <div class="map-v">${arcMapV({ progress: true, idp: "mmv" })}</div>
    <div class="legend">
      <span>${st("mastered")} mastered</span><span>${st("mastered", 0.55)} recall fading</span><span>${st("due", 0.8)} due for review</span><span>${st("learned")} learned, not yet mastered</span><span>${st("current")} next</span><span>${st("new")} not started</span>
      <span><svg width="22" height="10" aria-hidden="true"><path d="M1 5h20" stroke="var(--pen)" stroke-width="2"/></svg> your route</span>
      <span class="faint" id="mapcap">Large dots: spine · small: elite path (*) · dashed: elective (†)</span>
    </div>
  </figure>
  <div class="contents span-all">
    <div class="contents__cols">${parts.map(partBlock).join("")}</div>
    <aside class="routep" aria-labelledby="route-h">
      <span class="label">Route to</span>
      <h2 id="route-h">6.6 RLHF</h2>
      <p class="sum">${route.length} lessons you have not mastered, ${fmtMin(routeMin)} core reading. Everything else it needs, you already know.</p>
      <ol>${route.map((id) => { const l = byId[id]; return `<li><span class="no">${l.no}</span><span>${l.title.split(":")[0]}</span><span class="min">${l.min}</span></li>`; }).join("")}</ol>
      <div class="actions"><a class="btn btn--pen" href="lesson-start.html">Start the route at 5.4</a></div>
      <p class="have">Already covered on the way: 1.10 Entropy, 1.11 KL divergence, 4.4 Optimizers, 4.5 Normalization, 4.6 Residuals, and 11 more.</p>
    </aside>
  </div>
</main>
${foot()}`;
  return page({ title: "Contents · Margin", body, css });
}
