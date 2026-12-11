// Render a chart document to one self-contained HTML file.
// The output is print-ready: @page matches the paper. The chart takes the room
// the text leaves; a small inline script shrinks long text so the chart stays large
// (data-fit="ok" on <html>).

import { esc, langDir, textDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME, PREVIEW_COUNT } from '../themes/index.mjs';
import { computeSky } from './sky.mjs';
import { chartSvg } from './chart.mjs';
import { parseDateTime } from './astro.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9d9d4;min-height:100vh;display:flex;flex-wrap:wrap;gap:40px;justify-content:center;align-items:flex-start;padding:40px 16px}
.sc-poster{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;font-size:calc(var(--k) * 10pt);
  box-shadow:0 1px 2px rgba(0,0,0,.1),0 18px 44px rgba(0,0,0,.2);overflow-wrap:anywhere}
.sc-frame{position:absolute;inset:calc(var(--k) * var(--inset,10mm));display:flex;flex-direction:column;align-items:center;
  padding:calc(var(--k) * var(--pad-y,11mm)) calc(var(--k) * var(--pad-x,12mm))}
.sc-head,.sc-foot{flex:none;width:100%;text-align:center;font-size:calc(var(--scale,1) * 1em)}
.sc-chart{flex:1 1 0;min-height:0;width:100%;display:flex;justify-content:center;align-items:center}
.sc-svg{display:block;width:100%;height:100%;overflow:visible}
.sc-poster [dir="rtl"]{letter-spacing:0!important}
.sc-sep{white-space:pre}
.sc-disc{stroke:none}
.sc-sky-in{stop-color:var(--sky-in,var(--sky))}
.sc-sky-out{stop-color:var(--sky)}
.sc-grid,.sc-equator,.sc-ecliptic{fill:none;stroke:var(--grid);stroke-width:1.6;stroke-dasharray:1.5 8;stroke-linecap:round}
.sc-equator{stroke-dasharray:none;stroke-width:1.3}
.sc-ecliptic{stroke:var(--accent,var(--grid));stroke-dasharray:10 9;stroke-width:1.5}
.sc-grid-num{fill:var(--grid-ink,var(--grid));font-size:24px;text-anchor:middle;font-family:var(--num-font,inherit);letter-spacing:.04em}
.sc-line{fill:none;stroke:var(--line);stroke-width:2.1;stroke-linecap:round}
.sc-milky-glow{fill:none;stroke:var(--milky,var(--star));stroke-width:210;stroke-linecap:round;stroke-linejoin:round;opacity:var(--milky-glow,.1)}
.sc-milky-dots{fill:var(--milky,var(--star));opacity:var(--milky-dots,1)}
.sc-star{fill:var(--star)}
.sc-halo{fill:var(--star);opacity:.14}
.sc-name,.sc-star-name{text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:var(--sky);stroke-width:7px;stroke-linejoin:round}
.sc-name{fill:var(--label);font-family:var(--label-font,inherit);letter-spacing:.14em;font-weight:var(--label-weight,500)}
.sc-star-name{fill:var(--star-label,var(--label));font-family:var(--star-font,var(--label-font,inherit));font-style:italic;stroke-width:5px}
.sc-rim{fill:none;stroke:var(--rim);stroke-width:var(--rim-w,3.5)}
.sc-rim-outer{fill:none;stroke:var(--rim);stroke-width:1.2}
.sc-tick{fill:none;stroke:var(--rim);stroke-width:1.5}
.sc-tick-card{stroke-width:2.4}
.sc-az{fill:var(--ring-ink,var(--rim));font-size:31px;text-anchor:middle;dominant-baseline:central;font-family:var(--num-font,inherit);letter-spacing:.03em}
.sc-card{fill:var(--card-ink,var(--rim));font-size:58px;text-anchor:middle;dominant-baseline:central;font-family:var(--card-font,inherit);font-weight:var(--card-weight,600)}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{width:var(--page-w);height:var(--page-h)}
  body{background:none;padding:0;display:block;min-height:0}
  .sc-poster{box-shadow:none}
}`;

// Shrink the heading and caption in small steps until the chart is large enough.
// Runs again after web fonts load and before printing. Sets data-fit on <html> for the checks.
const FIT_SCRIPT = `(function(){function fit(){var bad=0;document.querySelectorAll('.sc-poster').forEach(function(p){var c=p.querySelector('.sc-chart'),f=p.querySelector('.sc-frame');if(!c||!f)return;var need=Math.min(p.clientWidth*0.74,p.clientHeight*0.56),s=1;p.style.setProperty('--scale','1');while(c.clientHeight<need&&s>0.6){s=Math.round((s-0.04)*100)/100;p.style.setProperty('--scale',String(s));}p.setAttribute('data-scale',String(s));if(c.clientHeight<need*0.9||f.scrollHeight>f.clientHeight+1)bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** The date in the document's language: "June 21, 2024". Falls back to English, then to the ISO date. */
export function formatDate(date, lang = 'en') {
  const p = parseDateTime(date, '00:00');
  if (!p) return String(date ?? '');
  const d = new Date(0);
  d.setUTCFullYear(p.y, p.mo - 1, p.day);
  for (const tag of [lang, 'en']) {
    try {
      return new Intl.DateTimeFormat(tag, { dateStyle: 'long', timeZone: 'UTC' }).format(d);
    } catch {
      /* try English */
    }
  }
  return date;
}

/** "41.55° N" and "8.42° W". */
export function formatCoords(lat, lon) {
  const part = (v, pos, neg) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? neg : pos}`;
  return [part(lat, 'N', 'S'), part(lon, 'E', 'W')];
}

const text = (tag, cls, value, extra = '') => `<${tag} class="${cls}" dir="${textDir(value)}"${extra}>${esc(value)}</${tag}>`;

/** One poster. Every user string is escaped here; the SVG holds no user text. */
function poster(doc, theme, paper, sky, uid) {
  // The type and the frame scale with the paper: A4 is 1.
  const k = (Math.min(paper.w, paper.h * 0.72) / 210).toFixed(4);
  const when = doc.dateLabel || formatDate(doc.date, doc.lang || 'en');
  const [lat, lon] = formatCoords(doc.place.lat, doc.place.lon);
  const svg = chartSvg(doc.lines === false ? { ...sky, lines: [] } : sky, {
    graticule: doc.graticule || 'altaz',
    uid,
    label: `Star chart: the sky above ${doc.place.name} on ${when} at ${doc.time}, with ${sky.stars.length} stars`,
  });
  return `<article class="sc-poster theme-${theme.id} paper-${esc(paper.id)}" style="--w:${paper.w}mm;--h:${paper.h}mm;--k:${k}">
<div class="sc-frame">
<header class="sc-head">${text('h1', 'sc-title', doc.title)}${doc.dedication ? `<p class="sc-dedication"><span dir="${textDir(doc.dedication)}">${esc(doc.dedication)}</span></p>` : ''}</header>
<div class="sc-chart">${svg}</div>
<footer class="sc-foot"><p class="sc-when" data-label="Date"><span><span class="sc-date" dir="auto">${esc(when)}</span><span class="sc-sep"> · </span><span class="sc-time">${esc(doc.time)}</span></span></p>${text('p', 'sc-place', doc.place.name, ' data-label="Place"')}<p class="sc-coords" data-label="Position" dir="ltr"><span><span class="sc-lat">${lat}</span><span class="sc-sep"> · </span><span class="sc-lon">${lon}</span></span></p></footer>
</div>
</article>`;
}

function page({ doc, themes, paper, body, webfonts }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${paper.w}mm ${paper.h}mm;margin:0}
:root{--page-w:${paper.w}mm;--page-h:${paper.h}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

const withId = (id, table) => ({ id, ...table[id] });

/** Render one print-ready chart. Options override the document's theme and paper. */
export function renderChart(doc, { theme, paper, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const id = paper || doc.paper || DEFAULT_PAPER;
  pickPaper(id);
  const p = withId(id, PAPERS);
  return page({ doc, themes: [t], paper: p, body: poster(doc, t, p, computeSky(doc), t.id), webfonts });
}

/** The themes a preview shows when the user names none: the document's theme first, then the next ones. */
export function previewThemes(doc) {
  const first = THEME_IDS.includes(doc.theme) ? doc.theme : DEFAULT_THEME;
  return [first, ...THEME_IDS.filter((id) => id !== first)].slice(0, PREVIEW_COUNT);
}

/** Render the same chart in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes, paper, webfonts = true } = {}) {
  const list = (themes || previewThemes(doc)).map(pickTheme);
  const id = paper || doc.paper || DEFAULT_PAPER;
  pickPaper(id);
  const p = withId(id, PAPERS);
  const sky = computeSky(doc);
  const body = list
    .map((t) => `<figure class="preview">${poster(doc, t, p, sky, t.id)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ doc, themes: list, paper: p, body, webfonts });
}
