// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html          every example in its own theme and paper
//   site/examples/<first>-<theme>.html    the first example in every theme (A4)
//   site/shots/<theme>.jpg                a screenshot of the first example per theme
//   site/shots/example-<example>.jpg      a screenshot of every example
//   site/examples/<first>-letter.html     the first example in the default theme on US Letter
//   site/shots/hero.jpg                   that page, large, for the hero
//   site/sitemap.xml                      the home page plus every example page
// Run: npm run site            (shots need Playwright and skill-kit; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderChart } from '../skills/starchart-md/scripts/lib/render.mjs';
import { validate } from '../skills/starchart-md/scripts/lib/validate.mjs';
import { THEME_IDS, DEFAULT_THEME } from '../skills/starchart-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/starchart-md/';
const FIRST = 'night-we-met';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const out = path.join(exDir, `${name}.html`);
  writeFileSync(out, renderChart(doc));
  pages.push({ out, shot: `example-${name}.jpg`, width: 720 });
  if (name === FIRST) {
    for (const theme of THEME_IDS) {
      const themed = path.join(exDir, `${name}-${theme}.html`);
      writeFileSync(themed, renderChart(doc, { theme, paper: 'a4' }));
      pages.push({ out: themed, shot: `${theme}.jpg`, width: 720 });
    }
    // The hero shows the default theme on US Letter: the squarer sheet sits better beside the headline.
    const hero = path.join(exDir, `${name}-letter.html`);
    writeFileSync(hero, renderChart(doc, { theme: DEFAULT_THEME, paper: 'letter' }));
    pages.push({ out: hero, shot: 'hero.jpg', width: 1280 });
  }
}
console.log(`rendered ${new Set(pages.map((p) => p.out)).size} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { withBrowser } = await import('skill-kit');
  await withBrowser(async ({ page, open }) => {
    for (const p of pages) {
      await open(p.out);
      // Posters differ in size (A4 to 50 x 70 cm): zoom each one to the same pixel width.
      await page.evaluate((width) => {
        const poster = document.querySelector('.sc-poster');
        document.body.style.zoom = String(width / poster.getBoundingClientRect().width);
        window.dispatchEvent(new Event('load'));
      }, p.width / 2);
      const fit = await page.evaluate(() => document.documentElement.dataset.fit);
      if (fit !== 'ok') throw new Error(`${p.out}: the text does not fit the page`);
      await (await page.$('.sc-poster')).screenshot({ path: path.join(shotDir, p.shot), type: 'jpeg', quality: 88 });
      console.log(`shot site/shots/${p.shot}`);
    }
  }, { viewport: { width: 1400, height: 1400 }, deviceScaleFactor: 2 });
}
