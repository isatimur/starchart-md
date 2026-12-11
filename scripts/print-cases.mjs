// What `npm run print-check` prints. The kit (skill-kit) does the rest:
// it opens each case in Chromium, prints it to PDF, and checks the page count and the text scale.
// Every example x theme x paper must print on one page, with a large chart and no clipped text.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderChart } from '../skills/starchart-md/scripts/lib/render.mjs';
import { validate } from '../skills/starchart-md/scripts/lib/validate.mjs';
import { PAPER_IDS } from '../skills/starchart-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/starchart-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// A long title and dedication in a narrow script: the hardest text the limits allow.
const LONG = {
  title: 'The night the whole family watched the Perseids from the old orchard wall',
  dedication: 'For Wilhelmina, Bartholomew, Seraphina and Maximilian, who stayed awake until the very last meteor crossed the summer sky',
  date: '2021-08-12',
  time: '23:45',
  timezone: 'Europe/Vienna',
  place: { name: 'Sankt Florian am Hohenwald, Upper Styria, in the old orchard', lat: 47.4, lon: 14.9 },
  starNames: true,
};

export function* cases() {
  const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
  const docs = examples.map((file) => [path.basename(file, '.json'), JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'))]);
  docs.push(['long-text', LONG]);
  for (const [name, doc] of docs) {
    const { errors } = validate(doc);
    if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        yield { name: `${name}-${theme}-${paper}`, html: renderChart(doc, { theme, paper }), pages: 1 };
      }
    }
  }
}

/** The chart is large, round and on the page; the heading and the caption are not clipped. */
export async function measure(page) {
  const r = await page.evaluate(() => {
    const poster = document.querySelector('.sc-poster').getBoundingClientRect();
    const disc = document.querySelector('.sc-disc').getBoundingClientRect();
    const inside = (el) => {
      const b = el.getBoundingClientRect();
      // A theme may hide a part (gallery has no degree ring): a hidden part has no box.
      if (b.width === 0 && b.height === 0) return true;
      return b.left >= poster.left - 0.5 && b.right <= poster.right + 0.5 && b.top >= poster.top - 0.5 && b.bottom <= poster.bottom + 0.5;
    };
    const text = [...document.querySelectorAll('.sc-title,.sc-dedication,.sc-foot p,.sc-card,.sc-az')];
    const outside = text.filter((el) => !inside(el)).length;
    const chart = document.querySelector('.sc-chart').getBoundingClientRect();
    const over = [...document.querySelectorAll('.sc-head,.sc-foot')].filter((el) => {
      const b = el.getBoundingClientRect();
      return b.bottom > chart.top + 0.5 && b.top < chart.bottom - 0.5;
    }).length;
    return { ratio: disc.width / Math.min(poster.width, poster.height), round: Math.abs(disc.width - disc.height) < 0.5, outside, over };
  });
  const ok = r.ratio >= 0.5 && r.round && r.outside === 0 && r.over === 0;
  return { ok, note: `disc ${(r.ratio * 100).toFixed(0)}% of the short side${r.outside ? `, ${r.outside} text outside the page` : ''}${r.over ? ', text over the chart' : ''}` };
}

// Below this the fit script has shrunk the text too far to read.
export const minScale = 0.7;
