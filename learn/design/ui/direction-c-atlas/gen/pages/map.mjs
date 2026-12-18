import * as D from "../data.mjs";
import * as M from "../map.mjs";
import { head, bar, tabbar, sprite, ic, glyph, fmtH } from "../lib.mjs";

export default function mapPage() {
  const sel = D.byId[D.SELECTED];
  const route = D.routeTo(D.SELECTED);
  const focus = new Set([D.SELECTED, ...sel.prereqs, ...D.LESSONS.filter((l) => l.prereqs.includes(D.SELECTED)).map((l) => l.id), ...route]);
  const field = M.renderField({ id: "fld", here: D.HERE, selected: D.SELECTED, route, prereqsOf: D.SELECTED, view: [-22, -22, 1164, 894], uncY: 660 });
  const routeMin = route.reduce((s, id) => s + (id === D.HERE ? 13 * 2.4 : D.studyMin(D.byId[id])), 0);
  const stops = route.map((id, i) => {
    const l = D.byId[id];
    const st = D.state(id);
    const sub = id === D.HERE ? "You are here · 13 min of reading left" : `${l.core} min core${l.lab ? " · lab" : ""}`;
    return `<li class="stop${id === D.HERE ? " is-here" : ""}${id === D.SELECTED ? " is-dest" : ""}">${glyph(st)}<div><b>${l.title}</b><span>${sub}</span></div></li>`;
  }).join("");
  const needs = sel.prereqs.map((p) => { const st = D.DUE.includes(p) ? "due" : D.state(p); const l = D.byId[p]; return `<li>${glyph(st)}<span>${l.title}</span><em>${st === "due" ? `fading · R ${D.R(p).toFixed(2)}` : st === "open" ? "on your route" : st === "mastered" ? "mastered" : st}</em></li>`; }).join("");
  return `${head("Map")}
<body class="p-map">
${sprite()}
${bar("map")}
<main class="mapview">
  <aside class="mapside" aria-label="Selected place">
    <nav class="zoomcrumb" aria-label="Zoom">
      <a href="#">Field</a>${ic("right", "sm")}<a href="track.html">Transformers</a>${ic("right", "sm")}<span aria-current="location">Attention</span>
    </nav>
    <article class="place">
      <p class="place-kicker"><span class="shield">TF</span> Transformers · place 3 of 8 · grid ${M.gridRef(D.SELECTED)}</p>
      <h1 class="place-title">Attention</h1>
      <p class="place-dek">Each token scores every earlier token and takes a weighted mix of what they carry. The cost grows with the square of the length.</p>
      <dl class="facts">
        <div><dt>Core</dt><dd>${sel.core} min</dd></div>
        <div><dt>Lab</dt><dd>Attention</dd></div>
        <div><dt>Depth</dt><dd>${sel.depth}</dd></div>
        <div><dt>Path</dt><dd class="spine">Spine</dd></div>
      </dl>
      <section class="directions" aria-labelledby="dir-h">
        <h2 id="dir-h" class="caps">Route from you</h2>
        <ol class="stops">${stops}</ol>
        <p class="route-sum"><b>${route.length - 1} places to go</b> · about ${fmtH(routeMin)} with practice</p>
        <p class="route-note">${glyph("due")} <span>On the way: <b>Softmax</b> is fading. One review card refreshes it before you need it.</span></p>
        <div class="row gap"><a class="btn" href="lesson.html">${ic("route")}Follow this route</a><a class="btn secondary" href="#">Preview Attention</a></div>
      </section>
      <section class="nbhood" aria-labelledby="nb-h">
        <h2 id="nb-h" class="caps">Neighbourhood</h2>
        ${M.renderNeighbourhood(D.SELECTED, { w: 312, h: 150 })}
      </section>
    </article>
  </aside>
  <section class="mapcanvas" aria-label="The field">
    <div class="maptools">
      <div class="seg" role="radiogroup" aria-label="View"><button role="radio" aria-checked="true">Plan</button><button role="radio" aria-checked="false">Relief</button><button role="radio" aria-checked="false">${ic("list", "sm")}List</button></div>
      <button class="btn sm secondary">${ic("layers", "sm")}Layers</button>
      <span class="spacer"></span>
      <p class="mt-sum"><b>The field</b> · 101 places · <span class="know">31 charted</span> · <span class="due">6 fading</span> · 69 still to survey</p>
    </div>
    <div class="zoomctl" role="group" aria-label="Zoom"><button class="iconbtn" aria-label="Zoom in">${ic("plus")}</button><button class="iconbtn" aria-label="Zoom out">${ic("minus")}</button><button class="iconbtn" aria-label="Go to where you are">${ic("locate")}</button></div>
    <div class="mapsvg">${field}</div>
    ${legend()}
    <div class="cartouche">
      <p class="c-title">The field of AI</p>
      <p>Sheet 1 · 16 regions</p>
      <p>Contour: 1 prerequisite</p>
    </div>
    <div class="sheet-phone" aria-hidden="true">
      <div class="grab"></div>
      <p class="place-kicker"><span class="shield">TF</span> Transformers · 3 of 8</p>
      <p class="sp-title">Attention</p>
      <p class="sp-sub">2 places from you · about ${fmtH(routeMin)}</p>
      <div class="row gap"><a class="btn sm" href="#">${ic("route", "sm")}Route</a><a class="btn sm secondary" href="#">Preview</a></div>
    </div>
  </section>
</main>
${tabbar("map")}
</body></html>`;
}

export function legend(open = true) {
  return `<details class="legend"${open ? " open" : ""}>
  <summary><span class="caps">Key</span></summary>
  <div class="lg-grid">
    <div class="lg-col">
      <p class="lg-h">Places</p>
      <p>${glyph("mastered")} Mastered</p>
      <p>${glyph("learned")} Learned, check pending</p>
      <p>${glyph("progress")} In progress</p>
      <p>${glyph("open")} Open to you</p>
      <p>${glyph("locked")} Needs earlier places</p>
      <p>${glyph("due")} Fading: review due</p>
    </div>
    <div class="lg-col">
      <p class="lg-h">Roads and marks</p>
      <p><svg class="lg-sw" viewBox="0 0 28 8"><path d="M1 4H27" style="stroke:var(--map-spine-casing);stroke-width:4.6"/><path d="M1 4H27" style="stroke:var(--map-spine);stroke-width:2.6"/></svg> Spine to job-ready</p>
      <p><svg class="lg-sw" viewBox="0 0 28 8"><path d="M1 4H27" style="stroke:var(--map-road);stroke-width:1.2"/></svg> Elite path</p>
      <p><svg class="lg-sw" viewBox="0 0 28 8"><path d="M1 4H27" style="stroke:var(--map-road-elective);stroke-width:1;stroke-dasharray:3 2.5"/></svg> Elective</p>
      <p><svg class="lg-sw" viewBox="0 0 28 8"><path d="M1 4H27" style="stroke:var(--map-route);stroke-width:1.5;stroke-dasharray:4 3"/></svg> Prerequisite</p>
      <p><svg class="lg-sw" viewBox="0 0 28 12"><path d="M8 2l5.6 9.5H2.4z" style="fill:var(--map-paper);stroke:var(--map-node-open);stroke-width:1.2"/><rect x="17" y="3" width="8" height="8" style="fill:var(--map-paper);stroke:var(--map-node-open);stroke-width:1.2"/></svg> Boss exam, capstone</p>
      <p><svg class="lg-sw" viewBox="0 0 28 12"><path d="M4 6c6-6 14 6 20 0" style="fill:none;stroke:var(--map-contour-index);stroke-width:1"/></svg> One prerequisite step</p>
    </div>
  </div>
  <div class="lg-wash">
    <p class="lg-h">What you know · how well you still know it</p>
    <div class="wash-scale"><span style="--a:var(--map-wash-full)"></span><span style="--a:var(--map-wash-mid)"></span><span style="--a:var(--map-wash-low)"></span><span style="--a:var(--map-wash-faint)"></span><span class="none"></span></div>
    <div class="wash-ticks"><span>0.95</span><span>0.87</span><span>0.77</span><span>&lt;0.70</span><span>not yet</span></div>
  </div>
</details>`;
}
