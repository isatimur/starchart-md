// Observatory: a navy sky on cream paper inside one gold hairline.
// Spaced serif capitals for the words, a quiet geometric sans for the numbers.
// All sizes scale with --k (A4 is 1), so the poster fills any paper.

const NAVY = '#141f3b';
const GOLD = '#bd9a4c';
const CREAM = '#f6efdc';
const SERIF = '"Cormorant Garamond","Cormorant","Noto Naskh Arabic","Noto Serif JP","Times New Roman",serif';
const SANS = '"Jost","Noto Sans Arabic","Noto Sans JP","Century Gothic",system-ui,sans-serif';

export default {
  id: 'observatory',
  label: 'Observatory',
  mood: 'Navy sky on cream paper, one gold hairline, spaced serif capitals. Classic and warm.',
  fonts: ['Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500', 'Jost:wght@400;500'],
  css: `
.theme-observatory{--sky:#0d1730;--sky-in:#1b2b50;--star:#f6e3b4;--milky:#e8c677;--milky-glow:.16;--line:rgba(232,198,119,.66);--grid:rgba(246,239,220,.3);--grid-ink:rgba(246,239,220,.62);--label:#f1dfae;--rim:${NAVY};--accent:${GOLD};--ring-ink:#333d5c;
  --label-font:${SANS};--num-font:${SANS};--card-font:${SERIF};--inset:8mm;--pad-x:3mm;--pad-y:13mm;
  background:radial-gradient(130% 95% at 28% 8%,#f8f2e3 0,#eee5d1 62%,#e5dac2 100%);color:${NAVY};font-family:${SERIF}}
.theme-observatory .sc-frame{border:calc(var(--k)*.32mm) solid ${GOLD}}
.theme-observatory .sc-title{font-size:2.55em;font-weight:600;line-height:1.14;text-transform:uppercase;letter-spacing:.32em;padding-inline-start:.32em}
.theme-observatory .sc-dedication{display:flex;align-items:center;justify-content:center;gap:1.3em;margin-top:1em;font-family:${SANS};font-size:.78em;line-height:1.5;text-transform:uppercase;letter-spacing:.3em}
.theme-observatory .sc-dedication::before,.theme-observatory .sc-dedication::after{content:"";flex:0 0 3.6em;height:calc(var(--k)*.3mm);background:${GOLD}}
.theme-observatory .sc-chart{margin:.3em 0 .2em}
.theme-observatory .sc-when{display:flex;align-items:center;justify-content:center;gap:1.4em;font-size:1.6em;font-weight:600;line-height:1.2;text-transform:uppercase;letter-spacing:.3em}
.theme-observatory .sc-when::before,.theme-observatory .sc-when::after{content:"";flex:0 0 3em;height:calc(var(--k)*.3mm);background:${GOLD}}
.theme-observatory .sc-place{margin-top:.75em;font-family:${SANS};font-size:.84em;line-height:1.4;text-transform:uppercase;letter-spacing:.32em}
.theme-observatory .sc-coords{margin-top:.6em;font-family:${SANS};font-size:.68em;letter-spacing:.24em;color:#8a6c2c}
`,
};
