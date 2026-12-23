import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type KeychainShape =
  | 'pill'
  | 'rounded-rect'
  | 'hamsa'
  | 'star-of-david'
  | 'heart'
  | 'pomegranate'
  | 'arch'
  | 'name-bubble';

export type TagMotif =
  | 'none'
  | 'heart'
  | 'star'
  | 'star-of-david'
  | 'crown'
  | 'hamsa-eye'
  | 'leaf';

export type PreviewMaterialId = 'birch' | 'walnut' | 'acrylic-gold' | 'leather' | 'wireframe';

export interface KeychainShapeSpec {
  id: KeychainShape;
  label: string;
  defaultWidthMm: number;
  defaultHeightMm: number;
  /** Natural width/height aspect ratio lock for non-distorting outlines */
  aspectRatio?: number;
  isHorizontal: boolean;
}

export const KEYCHAIN_SHAPES: KeychainShapeSpec[] = [
  { id: 'pill', label: 'כמוסה', defaultWidthMm: 64, defaultHeightMm: 22, isHorizontal: true },
  { id: 'rounded-rect', label: 'מלבן מעוגל', defaultWidthMm: 62, defaultHeightMm: 24, isHorizontal: true },
  { id: 'name-bubble', label: 'בועת שם', defaultWidthMm: 62, defaultHeightMm: 24, isHorizontal: true },
  { id: 'hamsa', label: 'חמסה', defaultWidthMm: 42, defaultHeightMm: 54, aspectRatio: 42 / 54, isHorizontal: false },
  { id: 'star-of-david', label: 'מגן דוד', defaultWidthMm: 46, defaultHeightMm: 46, aspectRatio: 1, isHorizontal: false },
  { id: 'heart', label: 'לב', defaultWidthMm: 44, defaultHeightMm: 40, aspectRatio: 44 / 40, isHorizontal: false },
  { id: 'pomegranate', label: 'רימון', defaultWidthMm: 42, defaultHeightMm: 50, aspectRatio: 42 / 50, isHorizontal: false },
  { id: 'arch', label: 'קשת', defaultWidthMm: 38, defaultHeightMm: 52, aspectRatio: 38 / 52, isHorizontal: false },
];

export const TAG_MOTIFS: Array<{ id: TagMotif; label: string }> = [
  { id: 'none', label: 'ללא' },
  { id: 'heart', label: 'לב' },
  { id: 'star', label: 'כוכב' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'crown', label: 'כתר' },
  { id: 'hamsa-eye', label: 'עין' },
  { id: 'leaf', label: 'עלה' },
];

export const PREVIEW_MATERIALS: Array<{
  id: PreviewMaterialId;
  label: string;
  base: string;
  base2: string;
  stroke: string;
  engrave: string;
  innerBorder: string;
  swatch: string;
}> = [
  {
    id: 'birch',
    label: 'דיקט ליבנה',
    base: '#E8CFA6',
    base2: '#D9B987',
    stroke: '#8A5A2B',
    engrave: '#3B2314',
    innerBorder: '#6F4520',
    swatch: '#DFC092',
  },
  {
    id: 'walnut',
    label: 'אגוז טבעי',
    base: '#6E462F',
    base2: '#4E2F1E',
    stroke: '#2A1810',
    engrave: '#F4DFB2',
    innerBorder: '#D4A85E',
    swatch: '#5E3B27',
  },
  {
    id: 'acrylic-gold',
    label: 'אקריליק שחור + זהב',
    base: '#1F2937',
    base2: '#0B1120',
    stroke: '#D4A438',
    engrave: '#F0CF7A',
    innerBorder: '#D4A438',
    swatch: '#111827',
  },
  {
    id: 'leather',
    label: 'עור קוניאק',
    base: '#9D5B34',
    base2: '#753F21',
    stroke: '#402110',
    engrave: '#F5E1BE',
    innerBorder: '#D7B37F',
    swatch: '#8A4E2B',
  },
  {
    id: 'wireframe',
    label: 'שכבות LightBurn',
    base: '#FFFFFF',
    base2: '#FFFFFF',
    stroke: '#FF0000',
    engrave: '#000000',
    innerBorder: '#0000FF',
    swatch: '#FFFFFF',
  },
];

export const BATCH_LIST_PRESETS: Array<{
  id: string;
  label: string;
  namesText: string;
  subtitle: string;
  shape: KeychainShape;
  motif: TagMotif;
  material: PreviewMaterialId;
}> = [
  {
    id: 'bar-mitzvah',
    label: 'מזכרות בר מצווה',
    namesText: 'יוסף כהן\nדניאל לוי\nאורי מזרחי\nאיתן אברהם\nנועם פרידמן\nיובל שטרן\nעומר ביטון\nאריאל דהן',
    subtitle: 'בר מצווה · תשפ״ז',
    shape: 'hamsa',
    motif: 'hamsa-eye',
    material: 'birch',
  },
  {
    id: 'school-tags',
    label: 'תגי תיק לכיתה',
    namesText: '1. נועה\n2. אורי\n3. תמר\n4. יובל\n5. עומר\n6. מאיה\n7. איתן\n8. שירה\n9. רוני\n10. איתי',
    subtitle: 'כיתה א׳2',
    shape: 'name-bubble',
    motif: 'star',
    material: 'acrylic-gold',
  },
  {
    id: 'wedding-seating',
    label: 'הושבה לחתונה',
    namesText: 'משפחת כהן\nמשפחת לוי\nמיכל ואבי\nדנה וגלעד\nשירה ורועי\nיעל ותום\nעדי ועידו\nטל ואמיר',
    subtitle: 'שולחן הכבוד',
    shape: 'arch',
    motif: 'leaf',
    material: 'walnut',
  },
];

export interface BatchConfig {
  namesText: string;
  shape: KeychainShape;
  tagWidthMm: number;
  tagHeightMm: number;
  holeDiameterMm: number;
  gapMm: number;
  bedWidthMm: number;
  bedHeightMm: number;
  fontId: string;
  fontSizeMm: number;
  subtitle?: string;
  addInnerBorder?: boolean;
  motif?: TagMotif;
  previewMaterial?: PreviewMaterialId;
}

export interface BatchResult {
  count: number;
  sheetsNeeded: number;
  utilizationPct: number;
  totalWidthMm: number;
  totalHeightMm: number;
  svgLaser: string;
  svgPreview: string;
  dxf: string;
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

export function getShapeDefaultDims(shape: KeychainShape): { width: number; height: number } {
  const spec = KEYCHAIN_SHAPES.find((s) => s.id === shape) ?? KEYCHAIN_SHAPES[0];
  return { width: spec.defaultWidthMm, height: spec.defaultHeightMm };
}

/** Strips leading list numbers such as "1. נועה", "12) אורי", "- דנה". */
export function cleanNameEntry(raw: string): string {
  return raw.replace(/^\s*(?:\d+\s*[.)\-–:]\s*|[-•*]\s*)/, '').trim();
}

/** Computes a non-distorted fitted box centered inside `(x, y, w, h)`. */
function fitAspectBox(
  shape: KeychainShape,
  x: number,
  y: number,
  w: number,
  h: number
): { bx: number; by: number; bw: number; bh: number } {
  const spec = KEYCHAIN_SHAPES.find((s) => s.id === shape);
  const ratio = spec?.aspectRatio;
  if (!ratio) return { bx: x, by: y, bw: w, bh: h };
  let bw = w;
  let bh = bw / ratio;
  if (bh > h) {
    bh = h;
    bw = bh * ratio;
  }
  return {
    bx: x + (w - bw) / 2,
    by: y + (h - bh) / 2,
    bw,
    bh,
  };
}

function buildTagOutlineRaw(
  shape: KeychainShape,
  x: number,
  y: number,
  w: number,
  h: number
): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (shape) {
    case 'pill': {
      const r = Math.min(w, h) / 2;
      return `M ${n(x + r)} ${n(y)} L ${n(x + w - r)} ${n(y)} A ${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)} L ${n(x + r)} ${n(y + h)} A ${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)} Z`;
    }
    case 'rounded-rect': {
      const r = Math.min(w, h) * 0.22;
      return `M ${n(x + r)} ${n(y)} L ${n(x + w - r)} ${n(y)} Q ${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + r)} L ${n(x + w)} ${n(y + h - r)} Q ${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)} L ${n(x + r)} ${n(y + h)} Q ${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - r)} L ${n(x)} ${n(y + r)} Q ${n(x)} ${n(y)} ${n(x + r)} ${n(y)} Z`;
    }
    case 'name-bubble': {
      // Sleek organic rounded pill contour with integrated right hanging ear
      const bodyR = h * 0.44;
      const bodyRight = x + w - h * 0.30;
      const earCy = y + h / 2;
      const earR = h * 0.28;
      const bodyLeft = x + h * 0.04;
      return [
        `M ${n(bodyLeft + bodyR)} ${n(y + h * 0.06)}`,
        `L ${n(bodyRight - bodyR * 0.8)} ${n(y + h * 0.06)}`,
        `Q ${n(bodyRight)} ${n(y + h * 0.06)} ${n(bodyRight)} ${n(earCy - earR * 0.85)}`,
        `A ${n(earR)} ${n(earR)} 0 0 1 ${n(bodyRight)} ${n(earCy + earR * 0.85)}`,
        `Q ${n(bodyRight)} ${n(y + h * 0.94)} ${n(bodyRight - bodyR * 0.8)} ${n(y + h * 0.94)}`,
        `L ${n(bodyLeft + bodyR)} ${n(y + h * 0.94)}`,
        `A ${n(bodyR)} ${n(bodyR)} 0 0 1 ${n(bodyLeft + bodyR)} ${n(y + h * 0.06)} Z`,
      ].join(' ');
    }
    case 'star-of-david': {
      const r = Math.min(w, h) * 0.49;
      const pts: string[] = [];
      for (let i = 0; i < 12; i++) {
        const a = ((-90 + i * 30) * Math.PI) / 180;
        const rad = i % 2 === 0 ? r : r * 0.58;
        pts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * rad)} ${n(cy + Math.sin(a) * rad)}`);
      }
      return `${pts.join(' ')} Z`;
    }
    case 'hamsa': {
      // Symmetrical 5-finger Hamsa drawn inside aspect-locked box
      const rx = w * 0.48;
      const ry = h * 0.49;
      return [
        `M ${n(cx)} ${n(cy + ry)}`,
        `C ${n(cx + rx * 0.44)} ${n(cy + ry)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.34)}`,
        `C ${n(cx + rx * 0.98)} ${n(cy + ry * 0.22)}, ${n(cx + rx * 1.04)} ${n(cy - ry * 0.08)}, ${n(cx + rx * 0.90)} ${n(cy - ry * 0.16)}`,
        `C ${n(cx + rx * 0.78)} ${n(cy - ry * 0.22)}, ${n(cx + rx * 0.68)} ${n(cy - ry * 0.06)}, ${n(cx + rx * 0.60)} ${n(cy + ry * 0.02)}`,
        `L ${n(cx + rx * 0.58)} ${n(cy - ry * 0.52)}`,
        `C ${n(cx + rx * 0.58)} ${n(cy - ry * 0.74)}, ${n(cx + rx * 0.34)} ${n(cy - ry * 0.74)}, ${n(cx + rx * 0.34)} ${n(cy - ry * 0.52)}`,
        `L ${n(cx + rx * 0.34)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx + rx * 0.22)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx + rx * 0.20)} ${n(cy - ry * 0.80)}`,
        `C ${n(cx + rx * 0.20)} ${n(cy - ry * 1.04)}, ${n(cx - rx * 0.20)} ${n(cy - ry * 1.04)}, ${n(cx - rx * 0.20)} ${n(cy - ry * 0.80)}`,
        `L ${n(cx - rx * 0.22)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx - rx * 0.34)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx - rx * 0.34)} ${n(cy - ry * 0.52)}`,
        `C ${n(cx - rx * 0.34)} ${n(cy - ry * 0.74)}, ${n(cx - rx * 0.58)} ${n(cy - ry * 0.74)}, ${n(cx - rx * 0.58)} ${n(cy - ry * 0.52)}`,
        `L ${n(cx - rx * 0.60)} ${n(cy + ry * 0.02)}`,
        `C ${n(cx - rx * 0.68)} ${n(cy - ry * 0.06)}, ${n(cx - rx * 0.78)} ${n(cy - ry * 0.22)}, ${n(cx - rx * 0.90)} ${n(cy - ry * 0.16)}`,
        `C ${n(cx - rx * 1.04)} ${n(cy - ry * 0.08)}, ${n(cx - rx * 0.98)} ${n(cy + ry * 0.22)}, ${n(cx - rx * 0.68)} ${n(cy + ry * 0.34)}`,
        `C ${n(cx - rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx - rx * 0.44)} ${n(cy + ry)}, ${n(cx)} ${n(cy + ry)} Z`,
      ].join(' ');
    }
    case 'heart': {
      return [
        `M ${n(cx)} ${n(y + h * 0.95)}`,
        `C ${n(x - w * 0.06)} ${n(y + h * 0.62)}, ${n(x + w * 0.02)} ${n(y + h * 0.04)}, ${n(cx)} ${n(y + h * 0.29)}`,
        `C ${n(x + w * 0.98)} ${n(y + h * 0.04)}, ${n(x + w * 1.06)} ${n(y + h * 0.62)}, ${n(cx)} ${n(y + h * 0.95)} Z`,
      ].join(' ');
    }
    case 'pomegranate': {
      const r = Math.min(w, h) * 0.44;
      const pcy = cy + h * 0.05;
      return [
        `M ${n(cx)} ${n(pcy + r * 0.98)}`,
        `C ${n(cx - r * 1.15)} ${n(pcy + r * 0.76)}, ${n(cx - r * 1.10)} ${n(pcy - r * 0.45)}, ${n(cx - r * 0.30)} ${n(pcy - r * 0.58)}`,
        `L ${n(cx - r * 0.40)} ${n(pcy - r * 1.06)}`,
        `L ${n(cx - r * 0.14)} ${n(pcy - r * 0.84)}`,
        `L ${n(cx)} ${n(pcy - r * 1.12)}`,
        `L ${n(cx + r * 0.14)} ${n(pcy - r * 0.84)}`,
        `L ${n(cx + r * 0.40)} ${n(pcy - r * 1.06)}`,
        `L ${n(cx + r * 0.30)} ${n(pcy - r * 0.58)}`,
        `C ${n(cx + r * 1.10)} ${n(pcy - r * 0.45)}, ${n(cx + r * 1.15)} ${n(pcy + r * 0.76)}, ${n(cx)} ${n(pcy + r * 0.98)} Z`,
      ].join(' ');
    }
    case 'arch': {
      const r = w / 2;
      const archY = y + Math.min(h * 0.45, r);
      return `M ${n(x + 2)} ${n(y + h)} L ${n(x)} ${n(archY)} A ${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(archY)} L ${n(x + w - 2)} ${n(y + h)} Q ${n(x + w - 2)} ${n(y + h)} ${n(cx)} ${n(y + h)} Z`;
    }
  }
}

export function buildTagOutline(shape: KeychainShape, x: number, y: number, w: number, h: number): string {
  const f = fitAspectBox(shape, x, y, w, h);
  return buildTagOutlineRaw(shape, f.bx, f.by, f.bw, f.bh);
}

function buildInnerBorderPath(shape: KeychainShape, x: number, y: number, w: number, h: number): string {
  const f = fitAspectBox(shape, x, y, w, h);
  const cx = f.bx + f.bw / 2;
  const cy = f.by + f.bh / 2;
  if (shape === 'pill' || shape === 'rounded-rect' || shape === 'name-bubble') {
    const pad = 1.9;
    return buildTagOutlineRaw(
      shape === 'name-bubble' ? 'pill' : shape,
      f.bx + pad,
      f.by + pad,
      Math.max(8, f.bw - (shape === 'name-bubble' ? h * 0.34 : pad * 2)),
      Math.max(6, f.bh - pad * 2)
    );
  }
  if (shape === 'arch') {
    const pad = 2.6;
    const iw = f.bw - pad * 2;
    const ih = f.bh - pad * 2;
    return buildTagOutlineRaw('arch', f.bx + pad, f.by + pad, iw, ih);
  }
  if (shape === 'star-of-david') {
    const r = Math.min(f.bw, f.bh) * 0.255;
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const a = ((-90 + i * 60) * Math.PI) / 180;
      pts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
    }
    return `${pts.join(' ')} Z`;
  }
  if (shape === 'hamsa') {
    const rx = f.bw * 0.24;
    const ry = f.bh * 0.20;
    const pcy = cy + f.bh * 0.16;
    return `M ${n(cx - rx)} ${n(pcy)} A ${n(rx)} ${n(ry)} 0 1 0 ${n(cx + rx)} ${n(pcy)} A ${n(rx)} ${n(ry)} 0 1 0 ${n(cx - rx)} ${n(pcy)} Z`;
  }
  if (shape === 'pomegranate') {
    const r = Math.min(f.bw, f.bh) * 0.28;
    const pcy = cy + f.bh * 0.11;
    return `M ${n(cx - r)} ${n(pcy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx + r)} ${n(pcy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx - r)} ${n(pcy)} Z`;
  }
  // Heart inner contour
  const s = 0.78;
  return buildTagOutlineRaw(
    'heart',
    cx - (f.bw * s) / 2,
    cy - (f.bh * s) / 2 + 0.8,
    f.bw * s,
    f.bh * s
  );
}

function buildMotifPath(motif: TagMotif, cx: number, cy: number, size: number): { stroke: string[]; fill: string[] } {
  const s = size / 2;
  switch (motif) {
    case 'none':
      return { stroke: [], fill: [] };
    case 'heart':
      return {
        stroke: [],
        fill: [
          `M ${n(cx)} ${n(cy + s * 0.85)} C ${n(cx - s * 1.15)} ${n(cy + s * 0.15)}, ${n(cx - s * 0.85)} ${n(cy - s * 0.95)}, ${n(cx)} ${n(cy - s * 0.28)} C ${n(cx + s * 0.85)} ${n(cy - s * 0.95)}, ${n(cx + s * 1.15)} ${n(cy + s * 0.15)}, ${n(cx)} ${n(cy + s * 0.85)} Z`,
        ],
      };
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const a = ((-90 + i * 36) * Math.PI) / 180;
        const r = i % 2 === 0 ? s : s * 0.44;
        pts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
      }
      return { stroke: [], fill: [`${pts.join(' ')} Z`] };
    }
    case 'star-of-david': {
      const tri = (offsetDeg: number) =>
        [0, 1, 2]
          .map((i) => {
            const a = ((offsetDeg + i * 120) * Math.PI) / 180;
            return `${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * s)} ${n(cy + Math.sin(a) * s)}`;
          })
          .join(' ') + ' Z';
      return { stroke: [tri(-90), tri(90)], fill: [] };
    }
    case 'crown':
      return {
        stroke: [],
        fill: [
          `M ${n(cx - s * 0.9)} ${n(cy + s * 0.55)} L ${n(cx - s)} ${n(cy - s * 0.35)} L ${n(cx - s * 0.42)} ${n(cy + s * 0.08)} L ${n(cx)} ${n(cy - s * 0.65)} L ${n(cx + s * 0.42)} ${n(cy + s * 0.08)} L ${n(cx + s)} ${n(cy - s * 0.35)} L ${n(cx + s * 0.9)} ${n(cy + s * 0.55)} Z`,
        ],
      };
    case 'hamsa-eye':
      return {
        stroke: [
          `M ${n(cx - s * 1.15)} ${n(cy)} Q ${n(cx)} ${n(cy - s * 0.95)} ${n(cx + s * 1.15)} ${n(cy)} Q ${n(cx)} ${n(cy + s * 0.95)} ${n(cx - s * 1.15)} ${n(cy)} Z`,
        ],
        fill: [
          `M ${n(cx - s * 0.36)} ${n(cy)} A ${n(s * 0.36)} ${n(s * 0.36)} 0 1 0 ${n(cx + s * 0.36)} ${n(cy)} A ${n(s * 0.36)} ${n(s * 0.36)} 0 1 0 ${n(cx - s * 0.36)} ${n(cy)} Z`,
        ],
      };
    case 'leaf':
      return {
        stroke: [`M ${n(cx - s * 0.7)} ${n(cy + s * 0.7)} Q ${n(cx)} ${n(cy)} ${n(cx + s * 0.7)} ${n(cy - s * 0.7)}`],
        fill: [],
      };
  }
}

export async function generateBatchKeychains(config: BatchConfig): Promise<BatchResult> {
  const names = config.namesText
    .split(/\r?\n|,|;/)
    .map(cleanNameEntry)
    .filter(Boolean);
  const safeNames = names.length > 0 ? names : ['נועה'];

  const font = await loadFont(config.fontId);
  const spec = KEYCHAIN_SHAPES.find((s) => s.id === config.shape) ?? KEYCHAIN_SHAPES[0];
  const baseTw = Math.max(18, config.tagWidthMm);
  const baseTh = Math.max(14, config.tagHeightMm);
  const gap = Math.max(1.5, config.gapMm);
  const bedW = Math.max(baseTw + gap * 2, config.bedWidthMm);
  const bedH = Math.max(baseTh + gap * 2, config.bedHeightMm);
  const holeR = Math.max(0, config.holeDiameterMm / 2);
  const motif: TagMotif = config.motif ?? 'none';
  const showBorder = config.addInnerBorder ?? true;
  const matId: PreviewMaterialId = config.previewMaterial ?? 'birch';
  const mat = PREVIEW_MATERIALS.find((m) => m.id === matId) ?? PREVIEW_MATERIALS[0];

  const cutPaths: string[] = [];
  const innerBorders: string[] = [];
  const holes: Array<{ cx: number; cy: number; r: number }> = [];
  const engraveFillPaths: string[] = [];
  const engraveStrokePaths: string[] = [];

  // For `name-bubble`, measure dynamic per-tag widths so every word gets a snug contour
  const itemWidths = safeNames.map((name) => {
    if (config.shape !== 'name-bubble') return baseTw;
    const m = textToSvgPath(font, name, {
      fontSizeMm: config.fontSizeMm,
      x: 0,
      y: 0,
      align: 'center',
    });
    const extraMotif = motif !== 'none' ? 8 : 0;
    const earSpace = holeR > 0 ? holeR * 2 + 10 : 8;
    return Math.max(38, Math.min(bedW - gap * 2, m.widthMm + earSpace + extraMotif + 12));
  });

  // Simple row-packing nesting (handles variable widths for `name-bubble` too!)
  let curX = gap;
  let curY = gap;
  let maxRowBottom = gap;
  let totalArea = 0;

  safeNames.forEach((name, idx) => {
    const cellW = itemWidths[idx];
    const cellH = baseTh;
    if (curX + cellW + gap > bedW && curX > gap) {
      curX = gap;
      curY = maxRowBottom + gap;
    }

    const f = fitAspectBox(config.shape, curX, curY, cellW, cellH);
    cutPaths.push(buildTagOutlineRaw(config.shape, f.bx, f.by, f.bw, f.bh));
    if (showBorder) {
      innerBorders.push(buildInnerBorderPath(config.shape, curX, curY, cellW, cellH));
    }

    const isHorizontal = spec.isHorizontal;
    const hx =
      config.shape === 'name-bubble'
        ? f.bx + f.bw - Math.max(4.4, holeR + 2.4)
        : isHorizontal
        ? f.bx + f.bw - Math.max(4.8, holeR + 2.8)
        : f.bx + f.bw / 2;
    const hy = isHorizontal
      ? f.by + f.bh / 2
      : config.shape === 'hamsa'
      ? f.by + f.bh * 0.12
      : config.shape === 'star-of-david'
      ? f.by + f.bh * 0.15
      : config.shape === 'pomegranate'
      ? f.by + f.bh * 0.19
      : f.by + Math.max(5.0, holeR + 2.8);
    if (holeR > 0.4) holes.push({ cx: hx, cy: hy, r: holeR });

    const motifSpace = motif !== 'none' && isHorizontal ? 7.5 : 0;
    const rightReserve = holeR > 0 ? holeR * 2 + (config.shape === 'name-bubble' ? 8 : 6.5) : 4;
    const textCx = isHorizontal
      ? f.bx + (f.bw - rightReserve + motifSpace * 0.4) / 2
      : f.bx + f.bw / 2;
    const textCy = isHorizontal
      ? config.subtitle?.trim()
        ? f.by + f.bh * 0.42
        : f.by + f.bh / 2
      : config.shape === 'hamsa'
      ? f.by + f.bh * 0.65
      : config.shape === 'pomegranate'
      ? f.by + f.bh * 0.60
      : config.shape === 'heart'
      ? f.by + f.bh * 0.50
      : f.by + f.bh * 0.54;
    const maxTextW = isHorizontal
      ? Math.max(12, f.bw - rightReserve - motifSpace - 8)
      : f.bw * (config.shape === 'hamsa' ? 0.50 : config.shape === 'star-of-david' ? 0.48 : 0.66);

    const tp = textToSvgPath(font, name, {
      fontSizeMm: isHorizontal ? config.fontSizeMm : Math.min(config.fontSizeMm, f.bw * 0.21),
      x: textCx,
      y: textCy,
      align: 'center',
      verticalAlign: 'middle',
      maxWidthMm: maxTextW,
    });
    if (tp.d) engraveFillPaths.push(tp.d);

    if (config.subtitle?.trim()) {
      const sp = textToSvgPath(font, config.subtitle.trim(), {
        fontSizeMm: Math.max(2.5, (isHorizontal ? config.fontSizeMm : f.bw * 0.16) * 0.44),
        x: textCx,
        y: isHorizontal
          ? f.by + f.bh * 0.72
          : config.shape === 'hamsa'
          ? f.by + f.bh * 0.80
          : f.by + f.bh * 0.74,
        align: 'center',
        verticalAlign: 'middle',
        maxWidthMm: Math.max(10, maxTextW * 0.92),
      });
      if (sp.d) engraveFillPaths.push(sp.d);
    }

    if (motif !== 'none') {
      const mx = isHorizontal ? f.bx + (config.shape === 'name-bubble' ? 6.2 : 6.8) : f.bx + f.bw / 2;
      const my = isHorizontal
        ? f.by + f.bh / 2
        : config.shape === 'hamsa'
        ? f.by + f.bh * 0.44
        : config.shape === 'pomegranate'
        ? f.by + f.bh * 0.42
        : f.by + f.bh * 0.34;
      const mSize = isHorizontal ? Math.min(7.2, f.bh * 0.32) : Math.min(6.4, f.bw * 0.16);
      const mp = buildMotifPath(motif, mx, my, mSize);
      engraveFillPaths.push(...mp.fill);
      engraveStrokePaths.push(...mp.stroke);
    }

    totalArea += f.bw * f.bh;
    curX += cellW + gap;
    if (curY + cellH > maxRowBottom) maxRowBottom = curY + cellH;
  });

  const viewH = Math.max(bedH, maxRowBottom + gap);
  const sheetsNeeded = Math.max(1, Math.ceil((maxRowBottom + gap) / bedH));
  const utilizationPct = Math.min(
    100,
    Math.round((totalArea / (bedW * bedH * sheetsNeeded)) * 1000) / 10
  );

  const dxf = new DxfWriter();
  for (const cp of cutPaths) dxf.addSvgPath(cp, 'CUT', viewH, 10);
  for (const h of holes) dxf.addCircle(h.cx, viewH - h.cy, h.r, 'CUT');
  for (const ib of innerBorders) dxf.addSvgPath(ib, 'SCORE', viewH, 8);
  for (const ep of engraveFillPaths) dxf.addSvgPath(ep, 'ENGRAVE', viewH, 6);
  for (const sp of engraveStrokePaths) dxf.addSvgPath(sp, 'ENGRAVE', viewH, 8);

  const buildSvg = (isLaser: boolean) => {
    const isWire = !isLaser && matId === 'wireframe';
    const defs =
      !isLaser && !isWire
        ? `<defs>
    <linearGradient id="co-tag-mat" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${mat.base}" />
      <stop offset="100%" stop-color="${mat.base2}" />
    </linearGradient>
    <filter id="co-tag-shadow" x="-6%" y="-6%" width="114%" height="118%">
      <feDropShadow dx="0.6" dy="1.0" stdDeviation="0.9" flood-color="#0F172A" flood-opacity="0.22"/>
    </filter>
    <filter id="co-tag-grain" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.12 0.85" numOctaves="2" result="n"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 0.08 0" in="n" result="g"/>
      <feComposite operator="over" in="g" in2="SourceGraphic"/>
    </filter>
  </defs>`
        : '';

    const cutFill = isLaser || isWire ? 'none' : 'url(#co-tag-mat)';
    const cutStroke = isLaser || isWire ? '#FF0000' : mat.stroke;
    const engraveFill = isLaser || isWire ? '#000000' : mat.engrave;
    const borderStroke = isLaser ? '#0000FF' : mat.innerBorder;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(bedW)}mm" height="${n(viewH)}mm" viewBox="0 0 ${n(bedW)} ${n(viewH)}">
  <title>CraftOpen Batch Keychains (${safeNames.length} items)</title>
  ${defs}
  ${
    !isLaser
      ? `<rect x="0" y="0" width="${n(bedW)}" height="${n(viewH)}" fill="${isWire ? '#FFFFFF' : '#F6F4EF'}" stroke="#CBD5E1" stroke-width="0.6" stroke-dasharray="3 2" />`
      : ''
  }
  <g id="layer-cut" ${!isLaser && !isWire ? 'filter="url(#co-tag-shadow)"' : ''} fill="${cutFill}" stroke="${cutStroke}" stroke-width="${isLaser ? '0.2' : isWire ? '0.45' : '0.48'}">
    ${cutPaths.map((d) => `<path d="${d}" />`).join('\n    ')}
    ${holes.map((h) => `<circle cx="${n(h.cx)}" cy="${n(h.cy)}" r="${n(h.r)}" fill="${isLaser ? 'none' : isWire ? '#FFFFFF' : '#F6F4EF'}" />`).join('\n    ')}
  </g>
  ${
    innerBorders.length > 0
      ? `<g id="layer-score" fill="none" stroke="${borderStroke}" stroke-width="${isLaser ? '0.2' : '0.36'}" stroke-dasharray="${matId === 'leather' ? '1.6 1.0' : 'none'}" opacity="${isLaser ? '1' : '0.78'}">
    ${innerBorders.map((d) => `<path d="${d}" />`).join('\n    ')}
  </g>`
      : ''
  }
  <g id="layer-engrave">
    ${engraveFillPaths.map((d) => `<path d="${d}" fill="${engraveFill}" stroke="none" />`).join('\n    ')}
    ${engraveStrokePaths.map((d) => `<path d="${d}" fill="none" stroke="${engraveFill}" stroke-width="${isLaser ? '0.25' : '0.42'}" stroke-linecap="round" stroke-linejoin="round" />`).join('\n    ')}
  </g>
</svg>`;
  };

  return {
    count: safeNames.length,
    sheetsNeeded,
    utilizationPct,
    totalWidthMm: bedW,
    totalHeightMm: viewH,
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
  };
}
