// Paper sizes in millimetres, portrait.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  a3: { w: 297, h: 420, label: 'A3' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
  '50x70': { w: 500, h: 700, label: '50 x 70 cm' },
  square: { w: 300, h: 300, label: 'Square 30 x 30 cm' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';
