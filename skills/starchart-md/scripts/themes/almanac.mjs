// Almanac: an engraved plate from an old star atlas. Ink stars on parchment,
// a double rule, Fell types cut in the 1600s, and red for the names.

const INK = '#2a1c11';
const RED = '#84281a';
const FELL = '"IM Fell English","Noto Naskh Arabic","Noto Serif JP","Hoefler Text",Georgia,serif';
const FELL_SC = '"IM Fell English SC","IM Fell English","Noto Naskh Arabic","Noto Serif JP","Hoefler Text",Georgia,serif';

export default {
  id: 'almanac',
  label: 'Almanac',
  mood: 'Ink stars on parchment, a double rule, old Fell type, red names. Antique and light on ink.',
  fonts: ['IM+Fell+English:ital@0;1', 'IM+Fell+English+SC'],
  css: `
.theme-almanac{--sky:#f3e9cf;--sky-in:#f8f0dc;--star:${INK};--milky-glow:.06;--milky-dots:.5;--line:rgba(60,38,20,.62);--grid:rgba(60,38,20,.42);--grid-ink:rgba(60,38,20,.8);--label:${RED};--star-label:${INK};--rim:${INK};--rim-w:4.5;--accent:${RED};--card-ink:${RED};--card-weight:400;--label-weight:400;
  --label-font:${FELL_SC};--num-font:${FELL};--card-font:${FELL_SC};--inset:8mm;--pad-x:5mm;--pad-y:9mm;
  background:radial-gradient(115% 85% at 50% 42%,#efe3c6 0,#e6d7b5 68%,#d9c79f 100%);color:${INK};font-family:${FELL}}
.theme-almanac .sc-frame{border:calc(var(--k)*1.3mm) double ${INK};outline:calc(var(--k)*.2mm) solid ${INK};outline-offset:calc(var(--k)*1.2mm)}
.theme-almanac .sc-halo{display:none}
.theme-almanac .sc-title{font-family:${FELL_SC};font-size:2.6em;font-weight:400;line-height:1.1;letter-spacing:.07em}
.theme-almanac .sc-dedication{display:flex;align-items:center;justify-content:center;gap:1em;margin-top:.55em;font-style:italic;font-size:1.12em;line-height:1.35}
.theme-almanac .sc-dedication::before,.theme-almanac .sc-dedication::after{content:"";flex:none;width:.42em;height:.42em;transform:rotate(45deg);background:${RED}}
.theme-almanac .sc-chart{margin:.2em 0}
.theme-almanac .sc-when{font-family:${FELL_SC};font-size:1.42em;line-height:1.2;letter-spacing:.08em}
.theme-almanac .sc-place{margin-top:.35em;font-style:italic;font-size:1.14em;line-height:1.3}
.theme-almanac .sc-coords{margin-top:.5em;font-size:.84em;letter-spacing:.1em;color:${RED}}
`,
};
