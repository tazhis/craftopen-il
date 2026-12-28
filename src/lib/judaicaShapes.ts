import { withSolids } from './solids';
import { DxfWriter, svgPathToPolylines } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type JudaicaShapeId =
  | 'star-of-david'
  | 'hamsa'
  | 'pomegranate'
  | 'israel-map'
  | 'chai'
  | 'dove';

export type JudaicaDetailLevel = 'minimal' | 'ornate';
export type JudaicaMaterialId = 'birch' | 'walnut-gold' | 'black-gold' | 'lightburn';

export const JUDAICA_SHAPES: Array<{ id: JudaicaShapeId; label: string; desc: string }> = [
  { id: 'hamsa', label: 'חמסה', desc: 'קווים סימטריים עם פיליגרי בוטני ומדליון' },
  { id: 'star-of-david', label: 'מגן דוד', desc: 'כוכב דו-משולשי שזור עם סריג פנימי' },
  { id: 'pomegranate', label: 'רימון', desc: 'כתר וגרעיני ברכה לראש השנה ומתנות' },
  { id: 'israel-map', label: 'מפת ישראל', desc: 'צללית גיאומטרית עם הכנרת, ים המלח וירושלים' },
  { id: 'chai', label: 'חי', desc: 'מדליון רדיאלי עם קרני פיליגרי' },
  { id: 'dove', label: 'יונת שלום', desc: 'צללית יונה עם נוצות כנף ועלה זית' },
];

export const JUDAICA_MATERIALS: Array<{
  id: JudaicaMaterialId;
  label: string;
  base: string;
  base2: string;
  rimFill: string;
  engrave: string;
  stroke: string;
  swatch: string;
}> = [
  {
    id: 'birch',
    label: 'דיקט ליבנה',
    base: '#E8CFA6',
    base2: '#D8B785',
    rimFill: '#C59A62',
    engrave: '#3A2112',
    stroke: '#7D5128',
    swatch: '#E1C498',
  },
  {
    id: 'walnut-gold',
    label: 'אגוז + זהב',
    base: '#5E3A24',
    base2: '#3B2315',
    rimFill: '#D4A438',
    engrave: '#F4DA8E',
    stroke: '#26150C',
    swatch: '#50311E',
  },
  {
    id: 'black-gold',
    label: 'אקריליק שחור + זהב',
    base: '#1E293B',
    base2: '#0B1120',
    rimFill: '#D4A438',
    engrave: '#F2D27C',
    stroke: '#B88728',
    swatch: '#0F172A',
  },
  {
    id: 'lightburn',
    label: 'שכבות LightBurn',
    base: '#FFFFFF',
    base2: '#FFFFFF',
    rimFill: 'none',
    engrave: '#000000',
    stroke: '#FF0000',
    swatch: '#FFFFFF',
  },
];

export const BLESSING_PRESETS: Array<{
  id: string;
  label: string;
  shape: JudaicaShapeId;
  text: string;
}> = [
  {
    id: 'home',
    label: 'ברכת הבית',
    shape: 'hamsa',
    text: 'בזה השער לא יבוא צער\nבזאת הדירה לא תבוא צרה\nבזה המקום תהי ברכה ושלום',
  },
  {
    id: 'business',
    label: 'ברכת העסק',
    shape: 'hamsa',
    text: 'בברכת הצלחה\nפרנסה טובה\nשפע ושמחה',
  },
  {
    id: 'peace',
    label: 'שלום על ישראל',
    shape: 'dove',
    text: 'שלום על ישראל\nעם ישראל חי',
  },
  {
    id: 'family',
    label: 'משפחת כהן',
    shape: 'pomegranate',
    text: 'משפחת כהן\nשנה של ברכה ושפע',
  },
  {
    id: 'jerusalem',
    label: 'אם אשכחך ירושלים',
    shape: 'star-of-david',
    text: 'אם אשכחך\nירושלים',
  },
];

export interface JudaicaConfig {
  shape: JudaicaShapeId;
  sizeMm: number;
  text: string;
  fontId: string;
  fontSizeMm: number;
  addHole: boolean;
  holeDiameterMm: number;
  addInnerBorder: boolean;
  detailLevel?: JudaicaDetailLevel;
  twoLayerMode?: boolean;
  previewMaterial?: JudaicaMaterialId;
}

export interface JudaicaResult {
  svgLaser: string;
  svgPreview: string;
  dxf: string;
  widthMm: number;
  heightMm: number;
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

function starPoly(cx: number, cy: number, r: number, offsetDeg = -90): string {
  return (
    [0, 1, 2]
      .map((i) => {
        const a = ((offsetDeg + i * 120) * Math.PI) / 180;
        return `${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
      })
      .join(' ') + ' Z'
  );
}

interface ShapeGeom {
  d: string;
  hole: [number, number];
  innerWindowD: string;
  simpleBorderD: string[];
  ornateStrokeD: string[];
  ornateFillD: string[];
  textCenterY: number;
  maxTextW: number;
}

function buildShapeGeom(shape: JudaicaShapeId, w: number, h: number): ShapeGeom {
  const cx = w / 2;
  const cy = h / 2;
  const s = Math.min(w, h) * 0.44;

  switch (shape) {
    case 'star-of-david': {
      const pts: string[] = [];
      for (let i = 0; i < 12; i++) {
        const a = ((-90 + i * 30) * Math.PI) / 180;
        const r = i % 2 === 0 ? s : s * 0.58;
        pts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
      }
      const hex = (r: number) =>
        Array.from({ length: 6 }, (_, i) => {
          const a = ((-90 + i * 60) * Math.PI) / 180;
          return `${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
        }).join(' ') + ' Z';
      const innerWindowD = hex(s * 0.48);
      const ornateStrokeD = [
        starPoly(cx, cy, s * 0.90, -90),
        starPoly(cx, cy, s * 0.90, 90),
        starPoly(cx, cy, s * 0.72, -90),
        starPoly(cx, cy, s * 0.72, 90),
        hex(s * 0.54),
      ];
      const ornateFillD: string[] = [];
      for (let i = 0; i < 6; i++) {
        const a = ((-90 + i * 60) * Math.PI) / 180;
        const px = cx + Math.cos(a) * (s * 0.76);
        const py = cy + Math.sin(a) * (s * 0.76);
        ornateFillD.push(
          `M ${n(px - 1.4)} ${n(py)} A 1.4 1.4 0 1 0 ${n(px + 1.4)} ${n(py)} A 1.4 1.4 0 1 0 ${n(px - 1.4)} ${n(py)} Z`
        );
      }
      return {
        d: `${pts.join(' ')} Z`,
        hole: [cx, cy - s * 0.84],
        innerWindowD,
        simpleBorderD: [innerWindowD],
        ornateStrokeD,
        ornateFillD,
        textCenterY: cy + 0.5,
        maxTextW: s * 0.82,
      };
    }

    case 'hamsa': {
      const rx = s * 0.88;
      const ry = s * 0.96;
      const d = [
        `M ${n(cx)} ${n(cy + ry)}`,
        `C ${n(cx + rx * 0.42)} ${n(cy + ry)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.34)}`,
        `C ${n(cx + rx * 0.98)} ${n(cy + ry * 0.22)}, ${n(cx + rx * 1.04)} ${n(cy - ry * 0.08)}, ${n(cx + rx * 0.90)} ${n(cy - ry * 0.16)}`,
        `C ${n(cx + rx * 0.78)} ${n(cy - ry * 0.22)}, ${n(cx + rx * 0.68)} ${n(cy - ry * 0.06)}, ${n(cx + rx * 0.60)} ${n(cy + ry * 0.02)}`,
        `L ${n(cx + rx * 0.58)} ${n(cy - ry * 0.52)}`,
        `C ${n(cx + rx * 0.58)} ${n(cy - ry * 0.74)}, ${n(cx + rx * 0.34)} ${n(cy - ry * 0.74)}, ${n(cx + rx * 0.34)} ${n(cy - ry * 0.52)}`,
        `L ${n(cx + rx * 0.34)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx + rx * 0.22)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx + rx * 0.20)} ${n(cy - ry * 0.80)}`,
        `C ${n(cx + rx * 0.20)} ${n(cy - ry * 1.06)}, ${n(cx - rx * 0.20)} ${n(cy - ry * 1.06)}, ${n(cx - rx * 0.20)} ${n(cy - ry * 0.80)}`,
        `L ${n(cx - rx * 0.22)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx - rx * 0.34)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx - rx * 0.34)} ${n(cy - ry * 0.52)}`,
        `C ${n(cx - rx * 0.34)} ${n(cy - ry * 0.74)}, ${n(cx - rx * 0.58)} ${n(cy - ry * 0.74)}, ${n(cx - rx * 0.58)} ${n(cy - ry * 0.52)}`,
        `L ${n(cx - rx * 0.60)} ${n(cy + ry * 0.02)}`,
        `C ${n(cx - rx * 0.68)} ${n(cy - ry * 0.06)}, ${n(cx - rx * 0.78)} ${n(cy - ry * 0.22)}, ${n(cx - rx * 0.90)} ${n(cy - ry * 0.16)}`,
        `C ${n(cx - rx * 1.04)} ${n(cy - ry * 0.08)}, ${n(cx - rx * 0.98)} ${n(cy + ry * 0.22)}, ${n(cx - rx * 0.68)} ${n(cy + ry * 0.34)}`,
        `C ${n(cx - rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx - rx * 0.42)} ${n(cy + ry)}, ${n(cx)} ${n(cy + ry)} Z`,
      ].join(' ');
      const palmR = rx * 0.52;
      const palmCy = cy + ry * 0.36;
      const innerWindowD = `M ${n(cx - palmR)} ${n(palmCy)} A ${n(palmR)} ${n(palmR)} 0 1 0 ${n(cx + palmR)} ${n(palmCy)} A ${n(palmR)} ${n(palmR)} 0 1 0 ${n(cx - palmR)} ${n(palmCy)} Z`;
      const eyeY = cy - ry * 0.12;
      const ew = rx * 0.26;
      const eh = ry * 0.12;
      const ornateStrokeD = [
        innerWindowD,
        `M ${n(cx - palmR * 0.87)} ${n(palmCy)} A ${n(palmR * 0.87)} ${n(palmR * 0.87)} 0 1 0 ${n(cx + palmR * 0.87)} ${n(palmCy)} A ${n(palmR * 0.87)} ${n(palmR * 0.87)} 0 1 0 ${n(cx - palmR * 0.87)} ${n(palmCy)} Z`,
        // Protective Eye Medallion
        `M ${n(cx - ew)} ${n(eyeY)} Q ${n(cx)} ${n(eyeY - eh * 1.4)} ${n(cx + ew)} ${n(eyeY)} Q ${n(cx)} ${n(eyeY + eh * 1.4)} ${n(cx - ew)} ${n(eyeY)} Z`,
        // Botanical palm scrollwork
        `M ${n(cx - rx * 0.52)} ${n(cy + ry * 0.02)} Q ${n(cx - rx * 0.46)} ${n(cy - ry * 0.25)} ${n(cx - rx * 0.30)} ${n(cy - ry * 0.12)}`,
        `M ${n(cx + rx * 0.52)} ${n(cy + ry * 0.02)} Q ${n(cx + rx * 0.46)} ${n(cy - ry * 0.25)} ${n(cx + rx * 0.30)} ${n(cy - ry * 0.12)}`,
        // Decorative wrist filigree bands
        `M ${n(cx - rx * 0.28)} ${n(cy + ry * 0.86)} Q ${n(cx)} ${n(cy + ry * 0.94)} ${n(cx + rx * 0.28)} ${n(cy + ry * 0.86)}`,
        // Finger vertical accents
        `M ${n(cx - rx * 0.46)} ${n(cy - ry * 0.52)} L ${n(cx - rx * 0.46)} ${n(cy - ry * 0.26)}`,
        `M ${n(cx + rx * 0.46)} ${n(cy - ry * 0.52)} L ${n(cx + rx * 0.46)} ${n(cy - ry * 0.26)}`,
      ];
      const ornateFillD = [
        // Eye iris
        `M ${n(cx - eh * 0.58)} ${n(eyeY)} A ${n(eh * 0.58)} ${n(eh * 0.58)} 0 1 0 ${n(cx + eh * 0.58)} ${n(eyeY)} A ${n(eh * 0.58)} ${n(eh * 0.58)} 0 1 0 ${n(cx - eh * 0.58)} ${n(eyeY)} Z`,
      ];
      // Dots around palm ring
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const dx = cx + Math.cos(a) * (palmR * 0.93);
        const dy = palmCy + Math.sin(a) * (palmR * 0.93);
        ornateFillD.push(
          `M ${n(dx - 0.8)} ${n(dy)} A 0.8 0.8 0 1 0 ${n(dx + 0.8)} ${n(dy)} A 0.8 0.8 0 1 0 ${n(dx - 0.8)} ${n(dy)} Z`
        );
      }
      return {
        d,
        hole: [cx, cy - ry * 0.84],
        innerWindowD,
        simpleBorderD: [innerWindowD],
        ornateStrokeD,
        ornateFillD,
        textCenterY: palmCy,
        maxTextW: palmR * 1.30,
      };
    }

    case 'pomegranate': {
      const r = s * 0.82;
      const d = [
        `M ${n(cx)} ${n(cy + r * 1.12)}`,
        `C ${n(cx - r * 1.18)} ${n(cy + r * 0.85)}, ${n(cx - r * 1.12)} ${n(cy - r * 0.48)}, ${n(cx - r * 0.32)} ${n(cy - r * 0.64)}`,
        `L ${n(cx - r * 0.44)} ${n(cy - r * 1.12)}`,
        `L ${n(cx - r * 0.14)} ${n(cy - r * 0.88)}`,
        `L ${n(cx)} ${n(cy - r * 1.2)}`,
        `L ${n(cx + r * 0.14)} ${n(cy - r * 0.88)}`,
        `L ${n(cx + r * 0.44)} ${n(cy - r * 1.12)}`,
        `L ${n(cx + r * 0.32)} ${n(cy - r * 0.64)}`,
        `C ${n(cx + r * 1.12)} ${n(cy - r * 0.48)}, ${n(cx + r * 1.18)} ${n(cy + r * 0.85)}, ${n(cx)} ${n(cy + r * 1.12)} Z`,
      ].join(' ');
      const innerWindowD = `M ${n(cx - r * 0.62)} ${n(cy + r * 0.18)} A ${n(r * 0.62)} ${n(r * 0.62)} 0 1 0 ${n(cx + r * 0.62)} ${n(cy + r * 0.18)} A ${n(r * 0.62)} ${n(r * 0.62)} 0 1 0 ${n(cx - r * 0.62)} ${n(cy + r * 0.18)} Z`;
      const ornateStrokeD = [
        innerWindowD,
        `M ${n(cx - r * 0.72)} ${n(cy + r * 0.18)} A ${n(r * 0.72)} ${n(r * 0.72)} 0 1 0 ${n(cx + r * 0.72)} ${n(cy + r * 0.18)} A ${n(r * 0.72)} ${n(r * 0.72)} 0 1 0 ${n(cx - r * 0.72)} ${n(cy + r * 0.18)} Z`,
        // Calyx collar line
        `M ${n(cx - r * 0.28)} ${n(cy - r * 0.66)} Q ${n(cx)} ${n(cy - r * 0.50)} ${n(cx + r * 0.28)} ${n(cy - r * 0.66)}`,
      ];
      // Symmetrical seed clusters inside lower arc
      const ornateFillD: string[] = [];
      for (const deg of [45, 65, 90, 115, 135, -135, -115, -65, -45]) {
        const a = (deg * Math.PI) / 180;
        const sx = cx + Math.cos(a) * (r * 0.80);
        const sy = cy + r * 0.18 + Math.sin(a) * (r * 0.78);
        ornateFillD.push(
          `M ${n(sx - 1.5)} ${n(sy)} Q ${n(sx)} ${n(sy - 2.3)} ${n(sx + 1.5)} ${n(sy)} Q ${n(sx)} ${n(sy + 2.3)} ${n(sx - 1.5)} ${n(sy)} Z`
        );
      }
      return {
        d,
        hole: [cx, cy - r * 0.94],
        innerWindowD,
        simpleBorderD: [innerWindowD],
        ornateStrokeD,
        ornateFillD,
        textCenterY: cy + r * 0.18,
        maxTextW: r * 1.05,
      };
    }

    case 'israel-map': {
      const pts: Array<[number, number]> = [
        [0.14, -1.0],
        [0.34, -0.94],
        [0.24, -0.68],
        [0.18, -0.44],
        [0.26, -0.22],
        [0.16, 0.08],
        [0.12, 0.42],
        [-0.08, 0.98],
        [-0.16, 0.96],
        [-0.36, 0.24],
        [-0.44, 0.04],
        [-0.32, -0.18],
        [-0.18, -0.42],
        [-0.12, -0.66],
        [0.02, -0.96],
      ];
      const d =
        pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${n(cx + px * s)} ${n(cy + py * s)}`).join(' ') + ' Z';
      // Kinneret, Dead Sea, Jerusalem star
      const ornateStrokeD = [
        `M ${n(cx + 0.18 * s)} ${n(cy - 0.66 * s)} Q ${n(cx + 0.25 * s)} ${n(cy - 0.60 * s)} ${n(cx + 0.19 * s)} ${n(cy - 0.50 * s)} Q ${n(cx + 0.12 * s)} ${n(cy - 0.58 * s)} ${n(cx + 0.18 * s)} ${n(cy - 0.66 * s)} Z`,
        `M ${n(cx + 0.12 * s)} ${n(cy - 0.08 * s)} L ${n(cx + 0.14 * s)} ${n(cy + 0.22 * s)} L ${n(cx + 0.06 * s)} ${n(cy + 0.24 * s)} L ${n(cx + 0.05 * s)} ${n(cy - 0.06 * s)} Z`,
        starPoly(cx - 0.03 * s, cy - 0.12 * s, s * 0.075, -90),
        starPoly(cx - 0.03 * s, cy - 0.12 * s, s * 0.075, 90),
      ];
      return {
        d,
        hole: [cx + 0.12 * s, cy - 0.85 * s],
        innerWindowD: d,
        simpleBorderD: [],
        ornateStrokeD,
        ornateFillD: [],
        textCenterY: cy + s * 0.12,
        maxTextW: s * 0.56,
      };
    }

    case 'chai': {
      const r = s * 0.95;
      const d = `M ${n(cx - r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx + r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx - r)} ${n(cy)} Z`;
      const ir = r * 0.78;
      const innerWindowD = `M ${n(cx - ir)} ${n(cy)} A ${n(ir)} ${n(ir)} 0 1 0 ${n(cx + ir)} ${n(cy)} A ${n(ir)} ${n(ir)} 0 1 0 ${n(cx - ir)} ${n(cy)} Z`;
      const ornateStrokeD = [
        innerWindowD,
        `M ${n(cx - r * 0.88)} ${n(cy)} A ${n(r * 0.88)} ${n(r * 0.88)} 0 1 0 ${n(cx + r * 0.88)} ${n(cy)} A ${n(r * 0.88)} ${n(r * 0.88)} 0 1 0 ${n(cx - r * 0.88)} ${n(cy)} Z`,
      ];
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        ornateStrokeD.push(
          `M ${n(cx + Math.cos(a) * ir)} ${n(cy + Math.sin(a) * ir)} L ${n(cx + Math.cos(a) * r * 0.88)} ${n(cy + Math.sin(a) * r * 0.88)}`
        );
      }
      return {
        d,
        hole: [cx, cy - r * 0.91],
        innerWindowD,
        simpleBorderD: [innerWindowD],
        ornateStrokeD,
        ornateFillD: [],
        textCenterY: cy + 1,
        maxTextW: ir * 1.45,
      };
    }

    case 'dove': {
      const d = [
        `M ${n(cx - s * 0.95)} ${n(cy + s * 0.15)}`,
        `Q ${n(cx - s * 0.42)} ${n(cy - s * 0.12)} ${n(cx - s * 0.2)} ${n(cy - s * 0.82)}`,
        `Q ${n(cx + s * 0.15)} ${n(cy - s * 0.65)} ${n(cx + s * 0.18)} ${n(cy - s * 0.2)}`,
        `Q ${n(cx + s * 0.6)} ${n(cy - s * 0.56)} ${n(cx + s * 0.92)} ${n(cy - s * 0.14)}`,
        `Q ${n(cx + s * 0.82)} ${n(cy + s * 0.08)} ${n(cx + s * 0.62)} ${n(cy + s * 0.24)}`,
        `Q ${n(cx + s * 0.24)} ${n(cy + s * 0.72)} ${n(cx - s * 0.35)} ${n(cy + s * 0.48)}`,
        `L ${n(cx - s * 0.98)} ${n(cy + s * 0.62)}`,
        `Q ${n(cx - s * 0.7)} ${n(cy + s * 0.35)} ${n(cx - s * 0.95)} ${n(cy + s * 0.15)} Z`,
      ].join(' ');
      const ornateStrokeD = [
        // Layered wing feathers
        `M ${n(cx - s * 0.38)} ${n(cy + s * 0.02)} Q ${n(cx - s * 0.18)} ${n(cy - s * 0.44)} ${n(cx - s * 0.06)} ${n(cy - s * 0.58)}`,
        `M ${n(cx - s * 0.24)} ${n(cy + s * 0.06)} Q ${n(cx - s * 0.05)} ${n(cy - s * 0.36)} ${n(cx + s * 0.05)} ${n(cy - s * 0.50)}`,
        `M ${n(cx - s * 0.10)} ${n(cy + s * 0.10)} Q ${n(cx + s * 0.04)} ${n(cy - s * 0.24)} ${n(cx + s * 0.10)} ${n(cy - s * 0.34)}`,
        // Tail feathers
        `M ${n(cx - s * 0.78)} ${n(cy + s * 0.38)} L ${n(cx - s * 0.56)} ${n(cy + s * 0.32)}`,
        // Olive branch in beak
        `M ${n(cx + s * 0.88)} ${n(cy - s * 0.10)} Q ${n(cx + s * 1.05)} ${n(cy + s * 0.12)} ${n(cx + s * 0.92)} ${n(cy + s * 0.38)}`,
      ];
      const ornateFillD = [
        `M ${n(cx + s * 0.60 - 1.1)} ${n(cy - s * 0.22)} A 1.1 1.1 0 1 0 ${n(cx + s * 0.60 + 1.1)} ${n(cy - s * 0.22)} A 1.1 1.1 0 1 0 ${n(cx + s * 0.60 - 1.1)} ${n(cy - s * 0.22)} Z`,
        // Olive leaves
        `M ${n(cx + s * 0.96)} ${n(cy + s * 0.06)} Q ${n(cx + s * 1.10)} ${n(cy + s * 0.02)} ${n(cx + s * 1.08)} ${n(cy + s * 0.14)} Q ${n(cx + s * 0.98)} ${n(cy + s * 0.16)} ${n(cx + s * 0.96)} ${n(cy + s * 0.06)} Z`,
        `M ${n(cx + s * 0.94)} ${n(cy + s * 0.24)} Q ${n(cx + s * 1.08)} ${n(cy + s * 0.20)} ${n(cx + s * 1.05)} ${n(cy + s * 0.32)} Q ${n(cx + s * 0.96)} ${n(cy + s * 0.34)} ${n(cx + s * 0.94)} ${n(cy + s * 0.24)} Z`,
      ];
      return {
        d,
        hole: [cx + s * 0.05, cy - s * 0.48],
        innerWindowD: d,
        simpleBorderD: [],
        ornateStrokeD,
        ornateFillD,
        textCenterY: cy + s * 0.24,
        maxTextW: s * 0.92,
      };
    }
  }
}

export async function generateJudaicaShape(config: JudaicaConfig): Promise<JudaicaResult> {
  const size = Math.max(40, Math.min(350, config.sizeMm));
  const singleW = size;
  const singleH = size * 1.1;
  const twoLayer = Boolean(config.twoLayerMode);
  const gap = twoLayer ? 12 : 0;
  const totalW = twoLayer ? singleW * 2 + gap : singleW;
  const totalH = singleH;

  const detail: JudaicaDetailLevel = config.detailLevel ?? 'ornate';
  const matId: JudaicaMaterialId = config.previewMaterial ?? 'walnut-gold';
  const mat = JUDAICA_MATERIALS.find((m) => m.id === matId) ?? JUDAICA_MATERIALS[0];

  const geom = buildShapeGeom(config.shape, singleW, singleH);
  const font = await loadFont(config.fontId);

  // Multi-line Hebrew blessing text centering
  const effectiveRaw = config.shape === 'chai' && !config.text.trim() ? 'חי' : config.text.trim();
  const lines = effectiveRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const baseFontSize = config.shape === 'chai' ? size * 0.42 : config.fontSizeMm;
  const lineGap = (lines.length > 1 ? Math.min(baseFontSize, geom.maxTextW * 0.145) : baseFontSize) * 1.32;
  const startY = geom.textCenterY - ((lines.length - 1) * lineGap) / 2;

  const textPaths: string[] = [];
  lines.forEach((line, i) => {
    const isOuterLine = lines.length > 2 && (i === 0 || i === lines.length - 1);
    const tp = textToSvgPath(font, line, {
      fontSizeMm: lines.length > 1 ? Math.min(baseFontSize, geom.maxTextW * 0.135) : baseFontSize,
      x: singleW / 2,
      y: startY + i * lineGap,
      align: 'center',
      verticalAlign: 'middle',
      maxWidthMm: isOuterLine ? geom.maxTextW * 0.86 : geom.maxTextW,
    });
    if (tp.d) textPaths.push(tp.d);
  });

  const holeR = config.addHole ? Math.max(0.8, config.holeDiameterMm / 2) : 0;
  if (twoLayer && geom.innerWindowD===geom.d) {
    geom.innerWindowD=await withSolids(({CrossSection:C},keep)=>{
      const outer=keep(C.nonZero(svgPathToPolylines(geom.d,16).map(p=>p.points)));
      let inset=keep(outer.offset(-Math.max(1.6,size*.035),'Round'));
      if(holeR>0) {
        const pad=keep(keep(C.circle(holeR+2,48)).translate(geom.hole));
        inset=keep(inset.subtract(pad));
      }
      const loops=inset.toPolygons();
      if(!loops.length) throw new Error('אין מקום לחלון פנימי');
      return loops.map(loop=>'M '+loop.map(([x,y])=>n(x)+' '+n(y)).join(' L ')+' Z').join(' ');
    });
  }
  const activeBorderStrokes = config.addInnerBorder
    ? detail === 'ornate'
      ? geom.ornateStrokeD
      : geom.simpleBorderD
    : [];
  const activeBorderFills = config.addInnerBorder && detail === 'ornate' ? geom.ornateFillD : [];

  const dxf = new DxfWriter();
  dxf.addSvgPath(geom.d, 'CUT', totalH, 10);
  if (holeR > 0) dxf.addCircle(geom.hole[0], totalH - geom.hole[1], holeR, 'CUT');
  for (const s of activeBorderStrokes) dxf.addSvgPath(s, 'ENGRAVE', totalH, 10);
  for (const f of activeBorderFills) dxf.addSvgPath(f, 'ENGRAVE', totalH, 8);
  for (const tp of textPaths) dxf.addSvgPath(tp, 'ENGRAVE', totalH, 6);

  // Layer 2 (cutout rim frame) placed cleanly beside Layer 1 in two-layer shadow-frame mode
  if (twoLayer) {
    const ox = singleW + gap;
    dxf.addSvgPath(translatePath(geom.d, ox, 0), 'CUT', totalH, 10);
    if (geom.innerWindowD !== geom.d) {
      dxf.addSvgPath(translatePath(geom.innerWindowD, ox, 0), 'CUT', totalH, 10);
    }
    if (holeR > 0) dxf.addCircle(geom.hole[0] + ox, totalH - geom.hole[1], holeR, 'CUT');
  }

  const buildSvg = (isLaser: boolean) => {
    const isWire = !isLaser && matId === 'lightburn';
    const defs =
      !isLaser && !isWire
        ? `<defs>
    <linearGradient id="co-jud-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${mat.base}" />
      <stop offset="100%" stop-color="${mat.base2}" />
    </linearGradient>
    <filter id="co-jud-shadow" x="-8%" y="-8%" width="118%" height="120%">
      <feDropShadow dx="1.2" dy="2.2" stdDeviation="2.0" flood-color="#0F172A" flood-opacity="0.28"/>
    </filter>
  </defs>`
        : '';

    const cutFill = isLaser || isWire ? 'none' : 'url(#co-jud-bg)';
    const cutStroke = isLaser || isWire ? '#FF0000' : mat.stroke;
    const engStroke = isLaser || isWire ? '#000000' : mat.engrave;
    const engFill = isLaser || isWire ? '#000000' : mat.engrave;
    const rimPathD = `${geom.d} ${geom.innerWindowD !== geom.d ? geom.innerWindowD : ''}`;

    const layer2Svg = twoLayer
      ? `<g id="layer-cut-rim" transform="translate(${n(singleW + gap)} 0)" ${!isLaser && !isWire ? 'filter="url(#co-jud-shadow)"' : ''}>
    <path d="${rimPathD}" fill="${isLaser || isWire ? 'none' : mat.rimFill}" fill-rule="evenodd" stroke="${cutStroke}" stroke-width="${isLaser ? '0.2' : '0.5'}" />
    ${holeR > 0 ? `<circle cx="${n(geom.hole[0])}" cy="${n(geom.hole[1])}" r="${n(holeR)}" fill="${isLaser ? 'none' : '#FFFFFF'}" stroke="${cutStroke}" stroke-width="${isLaser ? '0.2' : '0.45'}" />` : ''}
    ${!isLaser ? `<text x="${n(singleW / 2)}" y="${n(singleH - 2)}" text-anchor="middle" font-size="4.4" font-weight="700" fill="#475569">שכבה 2 · מסגרת קדמית</text>` : ''}
  </g>`
      : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW)}mm" height="${n(totalH)}mm" viewBox="${isLaser ? `0 0 ${n(totalW)} ${n(totalH)}` : `-4 -5 ${n(totalW + 8)} ${n(totalH + 10)}`}">
  <title>CraftOpen Judaica - ${config.shape}</title>
  ${defs}
  ${!isLaser ? `<rect x="-4" y="-5" width="${n(totalW + 8)}" height="${n(totalH + 10)}" fill="${isWire ? '#FFFFFF' : '#F8F6F2'}" />` : ''}
  <g id="layer-cut" ${!isLaser && !isWire ? 'filter="url(#co-jud-shadow)"' : ''} fill="${cutFill}" stroke="${cutStroke}" stroke-width="${isLaser ? '0.2' : '0.55'}" stroke-linejoin="round">
    <path d="${geom.d}" />
    ${holeR > 0 ? `<circle cx="${n(geom.hole[0])}" cy="${n(geom.hole[1])}" r="${n(holeR)}" fill="${isLaser ? 'none' : '#FFFFFF'}" />` : ''}
  </g>
  <g id="layer-engrave">
    ${activeBorderStrokes.map((d) => `<path d="${d}" fill="none" stroke="${engStroke}" stroke-width="${isLaser ? '0.24' : '0.48'}" stroke-linecap="round" stroke-linejoin="round" opacity="${isLaser ? '1' : '0.9'}" />`).join('\n    ')}
    ${activeBorderFills.map((d) => `<path d="${d}" fill="${engFill}" stroke="none" opacity="${isLaser ? '1' : '0.92'}" />`).join('\n    ')}
    ${textPaths.map((d) => `<path d="${d}" fill="${engFill}" stroke="none" />`).join('\n    ')}
  </g>
  ${!isLaser && twoLayer ? `<text x="${n(singleW / 2)}" y="${n(singleH - 2)}" text-anchor="middle" font-size="4.4" font-weight="700" fill="#475569">שכבה 1 · גב חרוט</text>` : ''}
  ${layer2Svg}
</svg>`;
  };

  return {
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
    widthMm: totalW,
    heightMm: Math.round(totalH * 10) / 10,
  };
}

function translatePath(d: string, dx: number, dy: number): string {
  const tokenRe = /([MLQCAZ])|(-?\d*\.?\d+)/g;
  const tokens: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(d)) !== null) tokens.push(m[0]);
  const out: string[] = [];
  let cmd = '';
  let i = 0;
  while (i < tokens.length) {
    if (/^[A-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      out.push(cmd);
      continue;
    }
    if (cmd === 'M' || cmd === 'L') {
      out.push(n(parseFloat(tokens[i++]) + dx), n(parseFloat(tokens[i++]) + dy));
    } else if (cmd === 'Q') {
      out.push(
        n(parseFloat(tokens[i++]) + dx),
        n(parseFloat(tokens[i++]) + dy),
        n(parseFloat(tokens[i++]) + dx),
        n(parseFloat(tokens[i++]) + dy)
      );
    } else if (cmd === 'C') {
      out.push(
        n(parseFloat(tokens[i++]) + dx),
        n(parseFloat(tokens[i++]) + dy),
        n(parseFloat(tokens[i++]) + dx),
        n(parseFloat(tokens[i++]) + dy),
        n(parseFloat(tokens[i++]) + dx),
        n(parseFloat(tokens[i++]) + dy)
      );
    } else if (cmd === 'A') {
      out.push(
        tokens[i++],
        tokens[i++],
        tokens[i++],
        tokens[i++],
        tokens[i++],
        n(parseFloat(tokens[i++]) + dx),
        n(parseFloat(tokens[i++]) + dy)
      );
    } else {
      out.push(tokens[i++]);
    }
  }
  return out.join(' ');
}
