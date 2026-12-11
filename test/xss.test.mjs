// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderChart, renderPreview } from '../skills/starchart-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/starchart-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/starchart-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text></svg><b onmouseover=alert(1)>name</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const base = () => ({ title: 'T', date: '2019-06-21', time: '22:30', timezone: 'UTC', place: { name: 'P', lat: 41.55, lon: -8.42 } });
/** Put a value in a field; "place.name" reaches into the place. */
function withField(field, value) {
  const doc = base();
  if (field === 'place.name') doc.place.name = value;
  else doc[field] = value;
  return doc;
}
// Every free-text field. The date and the time must parse before a chart exists, so they cannot carry text.
const FIELDS = ['title', 'dedication', 'dateLabel', 'place.name', 'lang'];

/** The only <script> in a page is the fit script; the only <svg> is the chart; no tag carries an on* handler. */
function assertSafe(html, label, charts = 1) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  assert.equal((html.match(/<svg\b/gi) || []).length, charts, `${label}: one svg per chart`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b)\b/i, `${label}: injected tag`);
}

test('attack strings in every field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FIELDS) {
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) assertSafe(renderChart(withField(field, attack), { theme, paper }), `${field}/${theme}/${paper}: ${attack}`);
      }
    }
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderChart(withField('lang', 'en" onload="alert(1)'));
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('the chart label for screen readers is escaped', () => {
  const html = renderChart(withField('place.name', '"><svg onload=alert(1)>'));
  assert.match(html, /aria-label="Star chart: the sky above &quot;&gt;&lt;svg onload=alert\(1\)&gt; on /);
});

test('preview escapes too', () => {
  const doc = { ...base(), title: ATTACKS[0], dedication: ATTACKS[1], dateLabel: ATTACKS[2], place: { name: ATTACKS[3], lat: 0, lon: 0 } };
  assertSafe(renderPreview(doc, { themes: THEME_IDS }), 'preview', THEME_IDS.length);
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', 'svg', ' ', '\n', '- ', 'مرحبا', 'שלום', '星', '🌟', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261205;
  const CASES = 120;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { ...base(), title: text(12), dedication: text(24), dateLabel: text(8), place: { name: text(10), lat: r() * 180 - 90, lon: r() * 360 - 180 } };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderChart(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
