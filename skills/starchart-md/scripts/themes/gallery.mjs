// Gallery: a black disc on a white sheet, the title beneath it in a high-contrast italic.
// No frame and no degree ring: the print a gallery would hang.

const INK = '#111113';
const DIDONE = '"Bodoni Moda","Noto Naskh Arabic","Noto Serif JP","Didot","Bodoni 72",Georgia,serif';
const SANS = '"DM Sans","Noto Sans Arabic","Noto Sans JP","Helvetica Neue",system-ui,sans-serif';

export default {
  id: 'gallery',
  label: 'Gallery',
  mood: 'A black disc on a white sheet, the title below in a Didone italic. Minimal and bold.',
  fonts: ['Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600', 'DM+Sans:wght@400;500'],
  css: `
.theme-gallery{--sky:#0b0b0d;--sky-in:#17171b;--star:#ffffff;--line:rgba(255,255,255,.5);--grid:rgba(255,255,255,.22);--grid-ink:rgba(255,255,255,.55);--label:#ececec;--rim:${INK};--rim-w:0;--accent:#d8c08a;--card-ink:#7a7a80;--card-weight:500;--label-weight:500;
  --label-font:${SANS};--num-font:${SANS};--card-font:${SANS};--inset:0mm;--pad-x:15mm;--pad-y:15mm;
  background:#f9f8f4;color:${INK};font-family:${SANS}}
.theme-gallery .sc-chart{order:0}
.theme-gallery .sc-head{order:1;margin-top:.9em}
.theme-gallery .sc-foot{order:2}
.theme-gallery .sc-az,.theme-gallery .sc-tick,.theme-gallery .sc-rim-outer{display:none}
.theme-gallery .sc-card{font-size:30px;letter-spacing:.1em}
.theme-gallery .sc-title{font-family:${DIDONE};font-style:italic;font-size:2.9em;font-weight:500;line-height:1.1;letter-spacing:-.005em}
.theme-gallery .sc-dedication{margin-top:1em;font-size:.8em;line-height:1.5;text-transform:uppercase;letter-spacing:.28em;color:#55555b}
.theme-gallery .sc-foot{margin-top:1.5em;font-size:calc(var(--scale,1)*.7em);line-height:1.5;text-transform:uppercase;letter-spacing:.26em;color:#3a3a40}
.theme-gallery .sc-foot::before{content:"";display:block;width:3.4em;height:calc(var(--k)*.35mm);background:${INK};margin:0 auto 1.4em}
.theme-gallery .sc-foot p{display:inline}
.theme-gallery .sc-foot p+p::before{content:"·";margin:0 .7em}
`,
};
