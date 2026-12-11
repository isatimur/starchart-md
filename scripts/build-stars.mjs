// Build the star data the engine ships with.
//   node scripts/build-stars.mjs <path to heasarc_bsc5p.tdat>
// Source: Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991),
// table "bsc5p" from NASA HEASARC:
//   https://heasarc.gsfc.nasa.gov/FTP/heasarc/dbase/tdat_files/heasarc_bsc5p.tdat.gz
// The catalogue is in the public domain. This script reads it as data only.
// Output (inside the skill, so the skill carries its own sky):
//   data/stars.json           [hr, ra, dec, vmag] for every star of magnitude 5.5 or brighter,
//                             plus fainter stars that a stick figure uses. J2000, degrees.
//   data/constellations.json  the hand-written stick figures as HR numbers, and star names.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIGURES, STAR_NAMES } from './data/figures.mjs';

const MAG_LIMIT = 5.5;
const MAX_SEGMENT_DEG = 26;
const src = process.argv[2];
if (!src) {
  console.error('usage: node scripts/build-stars.mjs <heasarc_bsc5p.tdat>');
  process.exit(2);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'skills', 'starchart-md', 'scripts', 'data');

const text = readFileSync(src, 'utf8');
const fields = /^line\[1\] = (.+)$/m.exec(text)[1].trim().split(/\s+/);
const col = Object.fromEntries(fields.map((f, i) => [f, i]));
const rows = text.slice(text.indexOf('<DATA>') + 7, text.indexOf('<END>')).split('\n').filter(Boolean).map((l) => l.split('|'));

const stars = [];
for (const r of rows) {
  const hr = Number(r[col.hr]);
  const ra = Number(r[col.ra]);
  const dec = Number(r[col.dec]);
  const mag = Number(r[col.vmag]);
  // Fourteen catalogue entries are novae and clusters with no position.
  if (!hr || r[col.ra] === '' || r[col.vmag] === '' || !Number.isFinite(ra + dec + mag)) continue;
  const alt = r[col.alt_name];
  let bayer = null;
  if (alt.length >= 7) {
    const con = alt.slice(-3);
    const greek = alt.slice(-7, -4).trim();
    const num = alt.slice(-4, -3).trim();
    if (/^[A-Z][a-z]{1,2}$/.test(greek)) bayer = { greek, num, con };
  }
  stars.push({ hr, ra, dec, mag, bayer });
}

/** Find a star by designation: "Alp Ori", "Pi3 Ori". Without a number, the brightest wins. */
function find(designation) {
  const m = /^([A-Z][a-z]{1,2})(\d?) ([A-Za-z]{3})$/.exec(designation);
  if (!m) throw new Error(`bad designation "${designation}"`);
  const [, greek, num, con] = m;
  const hits = stars
    .filter((s) => s.bayer && s.bayer.greek === greek && s.bayer.con === con && (num === '' || s.bayer.num === num))
    .sort((a, b) => a.mag - b.mag);
  if (!hits.length) throw new Error(`no star "${designation}" in the catalogue`);
  return hits[0];
}

const rad = Math.PI / 180;
function separation(a, b) {
  const c = Math.sin(a.dec * rad) * Math.sin(b.dec * rad) + Math.cos(a.dec * rad) * Math.cos(b.dec * rad) * Math.cos((a.ra - b.ra) * rad);
  return Math.acos(Math.min(1, Math.max(-1, c))) / rad;
}

const used = new Set();
const constellations = [];
for (const [abbr, fig] of Object.entries(FIGURES)) {
  const lines = [];
  const push = (a, b, label) => {
    const d = separation(a, b);
    if (d > MAX_SEGMENT_DEG) throw new Error(`${abbr}: ${label} is ${d.toFixed(1)} degrees long; check the figure`);
    lines.push([a.hr, b.hr]);
    used.add(a.hr);
    used.add(b.hr);
  };
  for (const chain of fig.chains) {
    const names = chain.split(' ').map((n) => (n.includes('|') ? n : `${n} ${abbr}`));
    for (let i = 0; i + 1 < names.length; i++) push(find(names[i]), find(names[i + 1]), `${names[i]} to ${names[i + 1]}`);
  }
  for (const pair of fig.extra || []) {
    const [a, b] = pair.split('|');
    push(find(a), find(b), pair);
  }
  constellations.push({ id: abbr, name: fig.name, lines });
}

const names = Object.entries(STAR_NAMES).map(([d, name]) => [find(d).hr, name]).sort((a, b) => a[0] - b[0]);
for (const [hr] of names) used.add(hr);

const kept = stars.filter((s) => s.mag <= MAG_LIMIT || used.has(s.hr)).sort((a, b) => a.mag - b.mag);
const round = (x, n) => Number(x.toFixed(n));
mkdirSync(outDir, { recursive: true });
writeFileSync(
  path.join(outDir, 'stars.json'),
  JSON.stringify({
    source: 'Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991), via NASA HEASARC table bsc5p',
    url: 'https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html',
    licence: 'Public domain',
    epoch: 'J2000',
    limit: MAG_LIMIT,
    fields: ['hr', 'ra_deg', 'dec_deg', 'vmag'],
    stars: kept.map((s) => [s.hr, round(s.ra, 3), round(s.dec, 3), round(s.mag, 2)]),
  }).replace('"stars":[', '"stars":[\n').replace(/\],\[/g, '],\n[') + '\n',
);
writeFileSync(
  path.join(outDir, 'constellations.json'),
  JSON.stringify({
    source: 'Stick figures written for starchart-md as pairs of HR numbers (Yale Bright Star Catalogue). MIT licence.',
    constellations,
    names,
  }).replace(/\{"id"/g, '\n{"id"') + '\n',
);
console.log(`stars: ${kept.length} (limit ${MAG_LIMIT}); constellations: ${constellations.length}; lines: ${constellations.reduce((n, c) => n + c.lines.length, 0)}; names: ${names.length}`);
