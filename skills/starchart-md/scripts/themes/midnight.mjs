// Midnight: the whole sheet is the night. A thin modern sans, wide tracking,
// white stars with a blue cast, and one line of facts along the foot.

const INK = '#e9eefb';
const ICE = '#9cc4ff';
const SANS = '"Outfit","Noto Sans Arabic","Noto Sans JP","Avenir Next",system-ui,sans-serif';

export default {
  id: 'midnight',
  label: 'Midnight',
  mood: 'A full-bleed dark sheet, thin modern sans, ice-blue lines. Calm and modern.',
  fonts: ['Outfit:wght@200;300;400;500'],
  css: `
.theme-midnight{--sky:#0a111f;--sky-in:#132038;--star:#ffffff;--milky:#a9c8ff;--milky-glow:.12;--line:rgba(156,196,255,.55);--grid:rgba(156,196,255,.24);--grid-ink:rgba(156,196,255,.6);--label:#cfe0ff;--rim:#7f96bd;--rim-w:1.6;--accent:${ICE};--ring-ink:#8ea4c9;--card-ink:#ffffff;--card-weight:300;--label-weight:400;
  --label-font:${SANS};--num-font:${SANS};--card-font:${SANS};--inset:0mm;--pad-x:13mm;--pad-y:17mm;
  background:#04070d radial-gradient(90% 60% at 50% 46%,#0d1626 0,#070b14 70%,#04070d 100%);color:${INK};font-family:${SANS}}
.theme-midnight .sc-title{font-size:2.3em;font-weight:200;line-height:1.2;text-transform:uppercase;letter-spacing:.44em;padding-inline-start:.44em}
.theme-midnight .sc-dedication{margin-top:1em;font-size:.92em;font-weight:300;line-height:1.5;letter-spacing:.12em;color:#a9bbdc}
.theme-midnight .sc-chart{margin:1em 0 1.2em}
.theme-midnight .sc-foot{display:flex;align-items:baseline;justify-content:space-between;gap:1.6em;border-top:calc(var(--k)*.2mm) solid rgba(156,196,255,.4);padding-top:1.3em;font-size:calc(var(--scale,1)*.78em);font-weight:400;line-height:1.5;text-transform:uppercase;letter-spacing:.24em}
.theme-midnight .sc-when{flex:1 1 0;text-align:start}
.theme-midnight .sc-place{flex:1.2 1 0;text-align:center;color:#ffffff}
.theme-midnight .sc-coords{flex:1 1 0;text-align:end;color:${ICE}}
`,
};
