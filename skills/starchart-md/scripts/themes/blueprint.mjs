// Blueprint: a cyanotype drawing. White line on Prussian blue, graph-paper ground,
// monospace capitals, and a title block with labelled cells along the foot.

const BLUE = '#113c75';
const WHITE = '#f4f8ff';
const MONO = '"IBM Plex Mono","Noto Sans Arabic","Noto Sans JP",ui-monospace,"SF Mono",Menlo,monospace';

export default {
  id: 'blueprint',
  label: 'Blueprint',
  mood: 'White line on Prussian blue, graph paper, monospace, a title block. Technical and exact.',
  fonts: ['IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;1,400'],
  css: `
.theme-blueprint{--sky:#0e3568;--sky-in:#134282;--star:#ffffff;--line:rgba(244,248,255,.8);--grid:rgba(244,248,255,.42);--grid-ink:rgba(244,248,255,.75);--label:#ffffff;--rim:${WHITE};--rim-w:2.2;--accent:#ffd66b;--label-weight:500;--card-weight:600;
  --label-font:${MONO};--num-font:${MONO};--card-font:${MONO};--inset:8mm;--pad-x:0mm;--pad-y:0mm;
  background-color:${BLUE};background-image:linear-gradient(rgba(244,248,255,.075) calc(var(--k)*.2mm),transparent calc(var(--k)*.2mm)),linear-gradient(90deg,rgba(244,248,255,.075) calc(var(--k)*.2mm),transparent calc(var(--k)*.2mm));background-size:calc(var(--k)*5mm) calc(var(--k)*5mm);
  color:${WHITE};font-family:${MONO}}
.theme-blueprint .sc-frame{border:calc(var(--k)*.4mm) solid ${WHITE};background:${BLUE}}
.theme-blueprint .sc-head{text-align:start;padding:calc(var(--k)*6mm) calc(var(--k)*7mm) calc(var(--k)*5mm);border-bottom:calc(var(--k)*.25mm) solid ${WHITE}}
.theme-blueprint .sc-title{font-size:1.7em;font-weight:600;line-height:1.2;text-transform:uppercase;letter-spacing:.14em}
.theme-blueprint .sc-dedication{margin-top:.7em;font-size:.82em;line-height:1.5;letter-spacing:.05em;opacity:.86}
.theme-blueprint .sc-dedication span::before{content:"// "}
.theme-blueprint .sc-chart{padding:calc(var(--k)*3mm) calc(var(--k)*4mm)}
.theme-blueprint .sc-foot{display:grid;grid-template-columns:1.1fr 1.3fr 1.1fr;text-align:start;border-top:calc(var(--k)*.25mm) solid ${WHITE};font-size:calc(var(--scale,1)*.84em);line-height:1.4;text-transform:uppercase;letter-spacing:.06em}
.theme-blueprint .sc-foot p{padding:calc(var(--k)*3mm) calc(var(--k)*4mm) calc(var(--k)*3.4mm);min-width:0}
.theme-blueprint .sc-foot p+p{border-inline-start:calc(var(--k)*.25mm) solid ${WHITE}}
.theme-blueprint .sc-foot p::before{content:attr(data-label);display:block;margin-bottom:.5em;font-size:.68em;letter-spacing:.24em;opacity:.7}
`,
};
