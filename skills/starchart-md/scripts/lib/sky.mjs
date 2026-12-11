// The sky model: which stars, lines and labels a chart shows, and where.
// Everything here is plain numbers; lib/chart.mjs turns the model into SVG.
// Chart units: the horizon is a circle of radius R around (0, 0); y points down the page.

import { readFileSync } from 'node:fs';
import { localToUtc, julianDay, lst, precessor, horizontal, project } from './astro.mjs';

export const R = 1000;
const RAD = Math.PI / 180;
const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const CATALOGUE = load('stars.json');
const FIGURES = load('constellations.json');
export const STAR_COUNT = CATALOGUE.stars.length;
export const CONSTELLATIONS = FIGURES.constellations;
export const STAR_NAMES = new Map(FIGURES.names);

export const LABEL_SIZE = 33;
export const STAR_NAME_SIZE = 24;

/** Radius of a star's dot in chart units. Each magnitude step shrinks the dot by a quarter. */
export function starRadius(mag) {
  return Math.max(1.9, 11 * 10 ** (-0.13 * mag));
}

/** Rough altitude of the Sun in degrees (Meeus chapter 25, low accuracy). Enough to say "it is daytime". */
export function sunAltitude(jd, lat, lonEast) {
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) / RAD;
  return horizontal(ra, dec, lst(jd, lonEast), lat).alt;
}

/** Where a segment from an inside point a to an outside point b meets the horizon circle. */
function clipToHorizon(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const A = dx * dx + dy * dy;
  const B = 2 * (a[0] * dx + a[1] * dy);
  const C = a[0] * a[0] + a[1] * a[1] - R * R;
  const t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
  return [a[0] + dx * t, a[1] + dy * t];
}

const boxesTouch = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** The box a label of `chars` characters takes when centred on (x, y). Wide on purpose. */
export function labelBox(x, y, chars, size, spacing) {
  const w = chars * size * (0.66 + spacing) + size * 0.5;
  const h = size * 1.15;
  return { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
}

function insideHorizon(box, limit) {
  return [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].every(([x, y]) => Math.hypot(x, y) <= limit);
}

/**
 * Compute the sky for a chart document.
 * Returns { jd, lst, sunAlt, stars, lines, labels, starLabels, visible, toChart }.
 */
/** Galactic coordinates (degrees) to equatorial J2000. */
function galacticToEquatorial(l, b) {
  const ra0 = 192.85948 * RAD;
  const dec0 = 27.12825 * RAD;
  const l0 = 122.93192 * RAD;
  const L = l * RAD;
  const B = b * RAD;
  const sinDec = Math.sin(B) * Math.sin(dec0) + Math.cos(B) * Math.cos(dec0) * Math.cos(l0 - L);
  const ra = ra0 + Math.atan2(Math.cos(B) * Math.sin(l0 - L), Math.sin(B) * Math.cos(dec0) - Math.cos(B) * Math.sin(dec0) * Math.cos(l0 - L));
  return [(((ra / RAD) % 360) + 360) % 360, Math.asin(sinDec) / RAD];
}

/** A seeded generator: the same chart always draws the same Milky Way. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The Milky Way as a band of fine dots along the galactic plane, thickest toward Sagittarius,
 * plus the plane itself as a path for a soft glow. Dots below the horizon are dropped.
 */
function milkyWay(place) {
  const rand = seeded(20260);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const dots = [];
  for (let i = 0; i < 9000 && dots.length < 3200; i++) {
    const l = rand() * 360;
    const wrap = Math.min(l, 360 - l);
    const weight = 0.3 + 0.7 * Math.exp(-((wrap / 60) ** 2));
    if (rand() > weight) continue;
    const b = gauss() * (4.5 + 5 * weight);
    const [ra, dec] = galacticToEquatorial(l, b);
    const p = place(ra, dec);
    if (p.alt < 1) continue;
    const core = Math.exp(-((b / (3 + 3 * weight)) ** 2));
    dots.push([Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round((0.9 + rand() * 1.5) * 10) / 10, Math.round((0.18 + 0.6 * core * weight + rand() * 0.15) * 100) / 100]);
  }
  const plane = [];
  for (let l = 0; l <= 360; l += 2) {
    const [ra, dec] = galacticToEquatorial(l, 0);
    plane.push({ ...place(ra, dec), weight: 0.3 + 0.7 * Math.exp(-((Math.min(l, 360 - l) / 60) ** 2)) });
  }
  return { dots, plane };
}

export function computeSky(doc) {
  const { lat, lon } = doc.place;
  const jd = julianDay(localToUtc(doc.date, doc.time, doc.timezone));
  const lstDeg = lst(jd, lon);
  const toDate = precessor(jd);

  /** Equatorial J2000 -> chart point with altitude. */
  const place = (ra, dec) => {
    const [ra1, dec1] = toDate(ra, dec);
    const h = horizontal(ra1, dec1, lstDeg, lat);
    const [x, y] = project(Math.max(h.alt, -80), h.az);
    return { x: x * R, y: y * R, alt: h.alt, az: h.az };
  };
  /** Equatorial of date -> chart point, for the graticule. */
  const placeOfDate = (ra, dec) => {
    const h = horizontal(ra, dec, lstDeg, lat);
    const [x, y] = project(Math.max(h.alt, -80), h.az);
    return { x: x * R, y: y * R, alt: h.alt };
  };

  const byHr = new Map();
  const stars = [];
  for (const [hr, ra, dec, mag] of CATALOGUE.stars) {
    const p = { hr, mag, r: starRadius(mag), ...place(ra, dec) };
    byHr.set(hr, p);
    if (p.alt >= 0) stars.push(p);
  }

  const lines = [];
  const figures = [];
  for (const con of CONSTELLATIONS) {
    const members = new Set(con.lines.flat());
    const up = [...members].map((hr) => byHr.get(hr)).filter((s) => s.alt >= 0);
    const segs = [];
    for (const [ha, hb] of con.lines) {
      const a = byHr.get(ha);
      const b = byHr.get(hb);
      if (a.alt < 0 && b.alt < 0) continue;
      let p = [a.x, a.y];
      let q = [b.x, b.y];
      let gapP = a.r + 7;
      let gapQ = b.r + 7;
      if (a.alt < 0) { p = clipToHorizon(q, p); gapP = 0; }
      if (b.alt < 0) { q = clipToHorizon(p, q); gapQ = 0; }
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len - gapP - gapQ < 6) continue;
      const ux = (q[0] - p[0]) / len;
      const uy = (q[1] - p[1]) / len;
      segs.push([p[0] + ux * gapP, p[1] + uy * gapP, q[0] - ux * gapQ, q[1] - uy * gapQ]);
    }
    lines.push(...segs);
    figures.push({ id: con.id, name: con.name, total: members.size, up, segs });
  }

  // Things a label must stay clear of: star dots down to magnitude 4.6 and points along every line.
  const obstacles = stars.filter((s) => s.mag <= 4.6).map((s) => ({ x: s.x, y: s.y, pad: s.r + 3 }));
  for (const [x0, y0, x1, y1] of lines) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12));
    for (let i = 0; i <= n; i++) obstacles.push({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n, pad: 4 });
  }
  const placed = [];
  const free = (box) =>
    insideHorizon(box, R * 0.975) &&
    !placed.some((b) => boxesTouch(box, b)) &&
    !obstacles.some((o) => o.x > box.x0 - o.pad && o.x < box.x1 + o.pad && o.y > box.y0 - o.pad && o.y < box.y1 + o.pad);
  const settle = (cx, cy, chars, size, spacing, steps) => {
    for (const [dx, dy] of steps) {
      const box = labelBox(cx + dx, cy + dy, chars, size, spacing);
      if (free(box)) {
        placed.push(box);
        return { x: cx + dx, y: cy + dy, box };
      }
    }
    return null;
  };
  const ring = [[0, 0]];
  for (const d of [36, 64, 92, 120, 150, 180, 215, 250, 290]) {
    for (let k = 0; k < 16; k++) ring.push([d * Math.sin(k * 22.5 * RAD) * 1.25, d * Math.cos(k * 22.5 * RAD)]);
  }

  const labels = [];
  const visible = [];
  const wanted = figures
    .filter((f) => f.up.length >= 2 && f.up.length / f.total >= 0.6)
    .sort((a, b) => b.up.length - a.up.length || a.name.localeCompare(b.name));
  for (const f of wanted) {
    visible.push(f.name);
    if (doc.names === false) continue;
    const cx = f.up.reduce((s, p) => s + p.x, 0) / f.up.length;
    const cy = f.up.reduce((s, p) => s + p.y, 0) / f.up.length;
    // A name stays with its figure: it may move just past the edge of the figure, no further.
    const reach = Math.max(175, 95 + Math.max(...f.up.map((p) => Math.hypot(p.x - cx, p.y - cy))));
    const spot = settle(cx, cy, [...f.name].length, LABEL_SIZE, 0.14, ring.filter(([dx, dy]) => Math.hypot(dx / 1.25, dy) <= reach));
    if (spot) labels.push({ id: f.id, text: f.name, ...spot });
  }

  const starLabels = [];
  if (doc.starNames === true) {
    for (const s of stars) {
      const name = STAR_NAMES.get(s.hr);
      if (!name) continue;
      const half = ([...name].length * STAR_NAME_SIZE * 0.6) / 2 + STAR_NAME_SIZE * 0.25;
      const off = s.r + 12;
      const steps = [[half + off, 2], [-(half + off), 2], [0, off + 14], [0, -(off + 14)], [half + off, 26], [half + off, -22], [-(half + off), 26], [-(half + off), -22]];
      const spot = settle(s.x, s.y, [...name].length, STAR_NAME_SIZE, -0.06, steps);
      if (spot) starLabels.push({ hr: s.hr, text: name, ...spot });
    }
  }

  const milky = doc.milkyWay === false ? null : milkyWay(place);
  return { jd, lst: lstDeg, sunAlt: sunAltitude(jd, lat, lon), stars, lines, labels, starLabels, visible: visible.sort(), byHr, placeOfDate, milky };
}
