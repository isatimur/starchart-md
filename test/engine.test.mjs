// Engine tests: validation, rendering, labels, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, PLACE_REQUIRED, PLACE_NAME_LIMIT } from '../skills/starchart-md/scripts/lib/validate.mjs';
import { renderChart, renderPreview, previewThemes, formatDate, formatCoords } from '../skills/starchart-md/scripts/lib/render.mjs';
import { computeSky, R } from '../skills/starchart-md/scripts/lib/sky.mjs';
import { GRATICULES } from '../skills/starchart-md/scripts/lib/chart.mjs';
import { textDir, langDir, esc } from '../skills/starchart-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER } from '../skills/starchart-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME, PREVIEW_COUNT } from '../skills/starchart-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'The night we met', date: '2019-06-21', time: '22:30', timezone: 'Europe/Lisbon', place: { name: 'Vila Serena', lat: 41.55, lon: -8.42 } };

test('there are at least five examples, every one is valid, and every theme is used', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)), { errors: [], warnings: [] }, f);
  assert.deepEqual([...new Set(examples.map((f) => load(f).theme))].sort(), [...THEME_IDS].sort());
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  for (const key of REQUIRED) {
    const doc = { ...base };
    delete doc[key];
    assert.match(validate(doc).errors.join(), new RegExp(`"${key}" is required`), key);
  }
  assert.match(validate({ ...base, title: '   ' }).errors.join(), /"title" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a6' }).errors.join(), /"paper" is "a6"/);
  assert.match(validate({ ...base, graticule: 'hex' }).errors.join(), /"graticule" is "hex"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, dedication: 5 }).errors.join(), /"dedication" must be text/);
  assert.match(validate({ ...base, starNames: 'yes' }).errors.join(), /"starNames" must be true or false/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: date, time, zone and place', () => {
  assert.match(validate({ ...base, date: '2019-02-30' }).errors.join(), /use a real date/);
  assert.match(validate({ ...base, date: '21 June 2019' }).errors.join(), /YYYY-MM-DD/);
  assert.match(validate({ ...base, time: '10pm' }).errors.join(), /HH:MM/);
  assert.match(validate({ ...base, date: '1200-01-01' }).errors.join(), /accurate from 1600 to 2400/);
  assert.match(validate({ ...base, timezone: 'Lisbon time' }).errors.join(), /"timezone" is "Lisbon time"/);
  assert.match(validate({ ...base, place: 'Braga' }).errors.join(), /"place" is required/);
  assert.match(validate({ ...base, place: { name: 'X', lat: 91, lon: 0 } }).errors.join(), /"place.lat"/);
  assert.match(validate({ ...base, place: { name: 'X', lat: 0, lon: '8W' } }).errors.join(), /"place.lon"/);
  assert.match(validate({ ...base, place: { name: '', lat: 0, lon: 0 } }).errors.join(), /"place.name" is required/);
  assert.match(validate({ ...base, place: { name: 'X', lat: 0, lon: 0, country: 'PT' } }).errors.join(), /unknown field "place.country"/);
  assert.match(validate({ ...base, place: { name: 'x'.repeat(PLACE_NAME_LIMIT + 1), lat: 0, lon: 0 } }).errors.join(), /"place.name" has 81 characters/);
});

test('validate warns when the Sun is up or the sky is in twilight', () => {
  assert.match(validate({ ...base, time: '13:00' }).warnings.join(), /the Sun is up/);
  assert.match(validate({ ...base, time: '21:45' }).warnings.join(), /twilight/);
  assert.deepEqual(validate({ ...base, time: '01:00' }).warnings, []);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, title: '🌟'.repeat(80) }).errors, []);
  assert.equal(validate({ ...base, title: '🌟'.repeat(81) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/starchart-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/starchart-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/starchart-md.schema.json to skills/starchart-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.equal(schema.properties.theme.default, DEFAULT_THEME);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.equal(schema.properties.paper.default, DEFAULT_PAPER);
  assert.deepEqual(schema.properties.graticule.enum, GRATICULES);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(schema.properties.place.required, PLACE_REQUIRED);
  assert.equal(schema.properties.place.properties.name.maxLength, PLACE_NAME_LIMIT);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('papers: A3, A4, US Letter, 50x70 and a 30 cm square', () => {
  assert.deepEqual(PAPER_IDS.slice().sort(), ['50x70', 'a3', 'a4', 'letter', 'square']);
  assert.deepEqual([PAPERS.square.w, PAPERS.square.h], [300, 300]);
  assert.deepEqual([PAPERS['50x70'].w, PAPERS['50x70'].h], [500, 700]);
});

test('render: one poster, the right page size, theme CSS, fit script, caption', () => {
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const html = renderChart(base, { theme, paper });
      const p = PAPERS[paper];
      assert.ok(html.includes(`@page{size:${p.w}mm ${p.h}mm;margin:0}`));
      assert.equal((html.match(/<article class="sc-poster /g) || []).length, 1);
      assert.equal((html.match(/<svg /g) || []).length, 1);
      assert.match(html, new RegExp(`class="sc-poster theme-${theme} paper-${paper}"`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>The night we met<\/title>/);
      assert.match(html, /June 21, 2019/);
      assert.match(html, /22:30/);
      assert.match(html, /41\.55° N/);
      assert.match(html, /8\.42° W/);
      assert.match(html, />Vila Serena</);
    }
  }
});

test('render: the chart has stars, lines, names, a rim and the four cardinal points', () => {
  const html = renderChart(base);
  assert.ok((html.match(/<circle cx=/g) || []).length > 1200);
  assert.match(html, /<path class="sc-line" d="M/);
  assert.match(html, /<text class="sc-name"[^>]*>URSA MAJOR<\/text>/);
  for (const letter of ['N', 'E', 'S', 'W']) assert.match(html, new RegExp(`<text class="sc-card"[^>]*>${letter}</text>`));
  assert.match(html, /<circle class="sc-rim" r="1000"\/>/);
  // East is on the left of a sky chart: the E sits at negative x.
  assert.match(html, /<text class="sc-card" x="-\d+" y="0">E<\/text>/);
  assert.doesNotMatch(html, /sc-star-name" x/);
});

test('render: graticule, lines, names and star names follow the document', () => {
  assert.match(renderChart(base), /class="sc-grid" r="/);
  assert.match(renderChart({ ...base, graticule: 'equatorial' }), /class="sc-ecliptic"/);
  assert.match(renderChart({ ...base, graticule: 'equatorial' }), /class="sc-equator"/);
  const bare = renderChart({ ...base, graticule: 'none', lines: false, names: false });
  assert.doesNotMatch(bare, /class="sc-grid"|class="sc-equator"|<text class="sc-name"/);
  assert.match(bare, /<path class="sc-line" d=""\/>/);
  assert.match(renderChart({ ...base, starNames: true }), /<text class="sc-star-name"[^>]*>Vega<\/text>/);
});

test('labels never overlap each other, and stay inside the horizon', () => {
  const docs = examples.map(load).concat([
    { ...base, starNames: true },
    { ...base, date: '2024-01-15', time: '21:00', starNames: true },
    { ...base, place: { name: 'Equator', lat: 0, lon: 0 }, starNames: true },
    { ...base, place: { name: 'South', lat: -70, lon: 120 }, starNames: true },
  ]);
  for (const doc of docs) {
    const sky = computeSky(doc);
    const all = [...sky.labels, ...sky.starLabels];
    assert.ok(sky.labels.length >= 12, `${doc.title}: ${sky.labels.length} constellation names`);
    for (let i = 0; i < all.length; i++) {
      const a = all[i].box;
      for (const [x, y] of [[a.x0, a.y0], [a.x1, a.y1], [a.x0, a.y1], [a.x1, a.y0]]) assert.ok(Math.hypot(x, y) < R, `${all[i].text} is inside the horizon`);
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j].box;
        assert.ok(!(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1), `${doc.title}: "${all[i].text}" overlaps "${all[j].text}"`);
      }
    }
  }
});

test('the same input gives the same output', () => {
  assert.equal(renderChart(base), renderChart(base));
});

test('render: options override the document; unknown theme throws', () => {
  assert.match(renderChart({ ...base, theme: 'midnight' }), /theme-midnight/);
  assert.match(renderChart({ ...base, theme: 'midnight' }, { theme: 'almanac' }), /class="sc-poster theme-almanac /);
  assert.throws(() => renderChart(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderChart(base, { paper: 'a6' }), /unknown paper/);
  assert.doesNotMatch(renderChart(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderChart(base), /fonts\.googleapis/);
});

test('preview: three themes by default, the document theme first; any list on request', () => {
  assert.equal(PREVIEW_COUNT, 3);
  assert.deepEqual(previewThemes(base), THEME_IDS.slice(0, 3));
  assert.equal(previewThemes({ ...base, theme: 'gallery' })[0], 'gallery');
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="preview">/g) || []).length, 3);
  for (const id of THEME_IDS.slice(0, 3)) assert.ok(html.includes(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: THEME_IDS }).match(/<figure/g) || []).length, THEME_IDS.length);
  // Each chart keeps its own gradient and clip ids.
  assert.equal(new Set(html.match(/id="sc-sky-[a-z]+"/g)).size, 3);
});

test('dates and coordinates', () => {
  assert.equal(formatDate('2019-06-21', 'en'), 'June 21, 2019');
  assert.equal(formatDate('2019-06-21', 'en-GB'), '21 June 2019');
  assert.match(formatDate('2019-06-21', 'pt'), /junho/);
  assert.equal(formatDate('2019-06-21', 'not a tag'), 'June 21, 2019');
  assert.deepEqual(formatCoords(41.55, -8.42), ['41.55° N', '8.42° W']);
  assert.deepEqual(formatCoords(-41.2, 174.9), ['41.20° S', '174.90° E']);
  assert.match(renderChart({ ...base, dateLabel: 'Midsummer night' }), /<span class="sc-date" dir="auto">Midsummer night<\/span>/);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { ...base, title: 'ليلة لقائنا', dedication: 'تحت هذه النجوم', place: { name: 'واحة النخيل', lat: 24.5, lon: 46.6 }, lang: 'ar' };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderChart(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 class="sc-title" dir="rtl">ليلة لقائنا<\/h1>/);
  assert.match(html, /<p class="sc-place" dir="rtl" data-label="Place">واحة النخيل<\/p>/);
  // Coordinates stay left to right, and tracking never splits joined Arabic letters.
  assert.match(html, /<p class="sc-coords" data-label="Position" dir="ltr">/);
  assert.match(html, /\.sc-poster \[dir="rtl"\]\{letter-spacing:0!important/);
  const jp = renderChart({ ...base, title: '出会った夜', place: { name: '星見ヶ丘', lat: 35, lon: 135.8 }, lang: 'ja' });
  assert.match(jp, /<h1 class="sc-title" dir="ltr">出会った夜<\/h1>/);
  assert.match(jp, /2019年6月21日/);
  assert.match(renderChart({ ...base, title: 'Ночь, когда мы встретились — Zoë & Søren' }), /Ночь, когда мы встретились — Zoë &amp; Søren/);
});

test('every theme has an id, label, mood, fonts and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  assert.equal(new Set(THEME_IDS.map((id) => THEMES[id].fonts.join())).size, 5, 'each theme has its own type');
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length > 0);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});

test('milky way: drawn by default, deterministic, above the horizon only, and optional', () => {
  const on = computeSky(base);
  assert.ok(on.milky && on.milky.dots.length > 500, 'dots are drawn');
  assert.ok(on.milky.dots.every(([x, y]) => Math.hypot(x, y) <= R * 1.001), 'every dot is inside the horizon');
  assert.deepEqual(computeSky(base).milky.dots, on.milky.dots);
  assert.match(renderChart(base), /class="sc-milky"/);
  assert.doesNotMatch(renderChart({ ...base, milkyWay: false }), /class="sc-milky"/);
  assert.deepEqual(validate({ ...base, milkyWay: 'yes' }).errors, ['"milkyWay" must be true or false']);
});
