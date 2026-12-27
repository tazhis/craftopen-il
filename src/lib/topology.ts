export const families = ['Gyroid', 'Diamond', 'Schwarz P', 'I-WP'] as const;
export const envelopes = ['קובייה', 'גליל', 'כדור', 'כלי פתוח'] as const;
export const layouts = ['זיז', 'גשר', 'תושבת'] as const;

export const fields = {
  size: [48, 140, 1], height: [40, 144, 1], periods: [2, 5, 1], fill: [25, 75, 1],
  gradient: [-30, 30, 1], twist: [-90, 90, 5], phase: [0, 360, 5],
  span: [85, 180, 1], rise: [45, 100, 1], thickness: [3, 20, 1],
  bore: [3, 8, 0.5], beam: [2, 6, 0.2], angle: [-180, 180, 5],
  x: [0, 8, 1], y: [0, 4, 1], layout: [0, 2, 1], envelope: [0, 3, 1],
  family: [0, 3, 1], prune: [2, 22, 1],
} as const;

export type Settings = Record<keyof typeof fields, number> & {
  mode: 'lattice' | 'truss'; sheet: boolean; fine: boolean;
};

export const initial: Settings = {
  mode: 'lattice', family: 0, envelope: 0, size: 72, height: 72, periods: 3, fill: 43,
  sheet: true, gradient: 0, twist: 0, phase: 0, fine: false,
  span: 120, rise: 64, thickness: 8, bore: 5, beam: 4, angle: -90, x: 8, y: 2, layout: 0, prune: 7,
};

export const samples: { name: string; settings: Settings; color: string }[] = [
  { name: 'מבוך', settings: initial, color: '#0A9A91' },
  { name: 'אלמוג', settings: { ...initial, family: 1, envelope: 2, sheet: false, fill: 38, twist: 40 }, color: '#ED7749' },
  { name: 'אגרטל', settings: { ...initial, family: 2, envelope: 3, size: 80, height: 96, periods: 4, gradient: -18, twist: 60, sheet: false }, color: '#CBA557' },
  { name: 'מגדל', settings: { ...initial, family: 3, envelope: 1, height: 104, periods: 3, sheet: false, twist: -30 }, color: '#77A5D6' },
  { name: 'זרוע', settings: { ...initial, mode: 'truss' }, color: '#14A398' },
  { name: 'גשר', settings: { ...initial, mode: 'truss', layout: 1, x: 4, y: 0, rise: 54 }, color: '#D78E38' },
  { name: 'תושבת', settings: { ...initial, mode: 'truss', layout: 2, x: 7, y: 4, angle: -60, span: 100, rise: 82 }, color: '#8399BD' },
];

export function projectFromLink(raw: string) {
  if (raw.length > 1500) return;
  try {
    const { settings: c, color } = JSON.parse(raw);
    if (!['lattice','truss'].includes(c.mode) || typeof c.sheet !== 'boolean' || typeof c.fine !== 'boolean'
      || typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) return;
    const settings: Settings = { ...initial, mode: c.mode, sheet: c.sheet, fine: c.fine };
    for (const k of Object.keys(fields) as (keyof typeof fields)[]) {
      const [lo, hi, step] = fields[k];
      const n = c[k];
      if (!Number.isFinite(n) || n < lo || n > hi || Math.abs(Math.round((n-lo)/step)*step + lo - n) > 1e-6) return;
      settings[k] = n;
    }
    return { settings, color };
  } catch { return; }
}

export function envelopeHeight(c: Settings) {
  return c.envelope === 0 || c.envelope === 2 ? c.size : c.height;
}

export type Point = [number, number];
export function pins(layout: number): Point[] {
  return layout === 0 ? [[0,0],[0,4]] : layout === 1 ? [[0,0],[8,0]] : [[0,0],[4,0]];
}

export interface ModelData {
  positions: Float32Array;
  indices: Uint32Array;
  genus: number;
  volume: number;
  discarded: number;
  bars: number;
  members: { a: Point; b: Point; width: number }[];
  height: number;
  step: number;
}
export interface SectionData { path: string; width: number; depth: number; z: number; portion: number }
