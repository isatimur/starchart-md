// Draw the sky model as one inline SVG. The SVG holds no user text: every label
// is a constellation name, a star name, a compass letter or a number.
// Colours and type come from the theme through CSS variables on the poster.

import { R, LABEL_SIZE, STAR_NAME_SIZE } from './sky.mjs';
import { esc } from './text.mjs';

const RAD = Math.PI / 180;
const n = (x) => String(Math.round(x * 10) / 10);
/** Half the view box: the horizon plus room for the degree ring and the compass letters. */
export const VIEW = 1150;
export const GRATICULES = ['altaz', 'equatorial', 'none'];

/** Chart point for an azimuth at a distance from the centre. North is up, east is left. */
const onRing = (az, dist) => [-dist * Math.sin(az * RAD), -dist * Math.cos(az * RAD)];

function altAzGrid() {
  const out = [];
  for (const alt of [20, 40, 60, 80]) {
    const r = R * Math.tan(((90 - alt) / 2) * RAD);
    out.push(`<circle class="sc-grid" r="${n(r)}"/>`);
    const [x, y] = onRing(15, r);
    out.push(`<text class="sc-grid-num" x="${n(x)}" y="${n(y - 7)}">${alt}°</text>`);
  }
  const inner = R * Math.tan(5 * RAD);
  for (let az = 0; az < 360; az += 30) {
    const [x0, y0] = onRing(az, inner);
    const [x1, y1] = onRing(az, R);
    out.push(`<path class="sc-grid" d="M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}"/>`);
  }
  return out.join('');
}

/** A curve on the sky as SVG path data; it lifts the pen while the curve is far below the horizon. */
function skyPath(points) {
  let d = '';
  let pen = false;
  for (const p of points) {
    if (p.alt < -12) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${n(p.x)} ${n(p.y)}`;
    pen = true;
  }
  return d;
}

function equatorialGrid(sky) {
  const out = [];
  const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
  for (const dec of range(-80, 80, 20)) {
    const d = skyPath(range(0, 360, 3).map((ra) => sky.placeOfDate(ra, dec)));
    if (d) out.push(`<path class="${dec === 0 ? 'sc-equator' : 'sc-grid'}" d="${d}"/>`);
  }
  for (const ra of range(0, 330, 30)) {
    const d = skyPath(range(-80, 80, 4).map((dec) => sky.placeOfDate(ra, dec)));
    if (d) out.push(`<path class="sc-grid" d="${d}"/>`);
  }
  // The ecliptic: the path of the Sun, and near it the Moon and the planets.
  const eps = 23.4393 * RAD;
  const ecl = range(0, 360, 3).map((lon) => {
    const l = lon * RAD;
    return sky.placeOfDate(Math.atan2(Math.cos(eps) * Math.sin(l), Math.cos(l)) / RAD, Math.asin(Math.sin(eps) * Math.sin(l)) / RAD);
  });
  out.push(`<path class="sc-ecliptic" d="${skyPath(ecl)}"/>`);
  return out.join('');
}

function ring() {
  const out = [`<circle class="sc-rim" r="${R}"/>`, `<circle class="sc-rim-outer" r="${R + 16}"/>`];
  let ticks = '';
  for (let az = 0; az < 360; az += 10) {
    if (az % 90 === 0) continue;
    const [x0, y0] = onRing(az, R + 16);
    const [x1, y1] = onRing(az, R + (az % 30 === 0 ? 34 : 25));
    ticks += `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`;
  }
  out.push(`<path class="sc-tick" d="${ticks}"/>`);
  for (let az = 30; az < 360; az += 30) {
    if (az % 90 === 0) continue;
    const [x, y] = onRing(az, R + 70);
    out.push(`<text class="sc-az" x="${n(x)}" y="${n(y)}">${az}°</text>`);
  }
  for (const [az, letter] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
    const [x0, y0] = onRing(az, R + 16);
    const [x1, y1] = onRing(az, R + 40);
    out.push(`<path class="sc-tick sc-tick-card" d="M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}"/>`);
    const [x, y] = onRing(az, R + 92);
    out.push(`<text class="sc-card" x="${n(x)}" y="${n(y)}">${letter}</text>`);
  }
  return out.join('');
}

/**
 * The chart as an SVG string.
 * `uid` keeps gradient and clip ids apart when one page holds several charts.
 */
export function chartSvg(sky, { graticule = 'altaz', uid = 'a', label = 'Star chart' } = {}) {
  const stars = sky.stars.map((s) => `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="${n(s.r)}"/>`).join('');
  const halos = sky.stars.filter((s) => s.mag < 1.6).map((s) => `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="${n(s.r * 2.5)}"/>`).join('');
  const lines = sky.lines.map(([a, b, c, d]) => `M${n(a)} ${n(b)}L${n(c)} ${n(d)}`).join('');
  const names = sky.labels.map((l) => `<text class="sc-name" x="${n(l.x)}" y="${n(l.y)}">${esc(l.text.toUpperCase())}</text>`).join('');
  const starNames = sky.starLabels.map((l) => `<text class="sc-star-name" x="${n(l.x)}" y="${n(l.y)}">${esc(l.text)}</text>`).join('');
  let milky = '';
  if (sky.milky) {
    const glow = skyPath(sky.milky.plane);
    const dots = sky.milky.dots.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('');
    milky = `<g class="sc-milky">${glow ? `<path class="sc-milky-glow" d="${glow}" filter="url(#sc-blur-${uid})"/>` : ''}<g class="sc-milky-dots">${dots}</g></g>`;
  }
  const grid = graticule === 'altaz' ? altAzGrid() : graticule === 'equatorial' ? equatorialGrid(sky) : '';
  return `<svg class="sc-svg" viewBox="${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="sc-sky-${uid}" r="0.5"><stop class="sc-sky-in" offset="0"/><stop class="sc-sky-out" offset="1"/></radialGradient><filter id="sc-blur-${uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="46"/></filter><clipPath id="sc-clip-${uid}"><circle r="${R}"/></clipPath></defs>
<circle class="sc-disc" r="${R}" fill="url(#sc-sky-${uid})"/>
<g clip-path="url(#sc-clip-${uid})">${milky}<g class="sc-graticule">${grid}</g><path class="sc-line" d="${lines}"/><g class="sc-halo">${halos}</g><g class="sc-star">${stars}</g></g>
<g class="sc-names" font-size="${LABEL_SIZE}">${names}</g><g class="sc-star-names" font-size="${STAR_NAME_SIZE}">${starNames}</g>
<g class="sc-ring">${ring()}</g>
</svg>`;
}
