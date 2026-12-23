import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type JudaicaShapeId = 'star-of-david' | 'hamsa' | 'pomegranate' | 'israel-map' | 'chai' | 'dove';

export const JUDAICA_SHAPES: Array<{ id: JudaicaShapeId; label: string; desc: string }> = [
  { id: 'star-of-david', label: 'מגן דוד', desc: 'כוכב דו-משולשי מדויק לחיתוך ותלייה' },
  { id: 'hamsa', label: 'חמסה', desc: 'קווים רכים ומאוזנים עם מקום להקדשה' },
  { id: 'pomegranate', label: 'רימון', desc: 'סמל הברכה והשפע לראש השנה ומתנות' },
  { id: 'israel-map', label: 'מפת ישראל', desc: 'צללית גיאומטרית נקייה לתלייה או שלט' },
  { id: 'chai', label: 'חי', desc: 'מסגרת מדליון עם אותיות חי בחיתוך/חריטה' },
  { id: 'dove', label: 'יונת שלום', desc: 'צללית יונה עם כנף פתוחה' },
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

function getShapeOutline(shape: JudaicaShapeId, w: number, h: number): { d: string; hole: [number, number]; innerD?: string } {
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
      const innerPts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const a = ((-90 + i * 60) * Math.PI) / 180;
        const r = s * 0.48;
        innerPts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
      }
      return {
        d: `${pts.join(' ')} Z`,
        hole: [cx, cy - s * 0.84],
        innerD: `${innerPts.join(' ')} Z`,
      };
    }

    case 'hamsa': {
      // Classic symmetrical 5-finger Hamsa (thumb left & pinky/thumb right, ring, middle, index)
      const rx = s * 0.92;
      const ry = s * 1.04;
      const d = [
        // Bottom center of palm -> right outer edge -> right thumb
        `M ${n(cx)} ${n(cy + ry)}`,
        `C ${n(cx + rx * 0.42)} ${n(cy + ry)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.34)}`,
        // Right thumb curving out & up
        `C ${n(cx + rx * 0.98)} ${n(cy + ry * 0.22)}, ${n(cx + rx * 1.04)} ${n(cy - ry * 0.08)}, ${n(cx + rx * 0.90)} ${n(cy - ry * 0.16)}`,
        `C ${n(cx + rx * 0.78)} ${n(cy - ry * 0.22)}, ${n(cx + rx * 0.68)} ${n(cy - ry * 0.06)}, ${n(cx + rx * 0.60)} ${n(cy + ry * 0.02)}`,
        // Right outer finger (ring/index)
        `L ${n(cx + rx * 0.58)} ${n(cy - ry * 0.52)}`,
        `C ${n(cx + rx * 0.58)} ${n(cy - ry * 0.74)}, ${n(cx + rx * 0.34)} ${n(cy - ry * 0.74)}, ${n(cx + rx * 0.34)} ${n(cy - ry * 0.52)}`,
        `L ${n(cx + rx * 0.34)} ${n(cy - ry * 0.30)}`,
        // Valley to middle finger (right side)
        `L ${n(cx + rx * 0.22)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx + rx * 0.20)} ${n(cy - ry * 0.80)}`,
        `C ${n(cx + rx * 0.20)} ${n(cy - ry * 1.06)}, ${n(cx - rx * 0.20)} ${n(cy - ry * 1.06)}, ${n(cx - rx * 0.20)} ${n(cy - ry * 0.80)}`,
        `L ${n(cx - rx * 0.22)} ${n(cy - ry * 0.30)}`,
        // Valley to left outer finger
        `L ${n(cx - rx * 0.34)} ${n(cy - ry * 0.30)}`,
        `L ${n(cx - rx * 0.34)} ${n(cy - ry * 0.52)}`,
        `C ${n(cx - rx * 0.34)} ${n(cy - ry * 0.74)}, ${n(cx - rx * 0.58)} ${n(cy - ry * 0.74)}, ${n(cx - rx * 0.58)} ${n(cy - ry * 0.52)}`,
        `L ${n(cx - rx * 0.60)} ${n(cy + ry * 0.02)}`,
        // Left thumb curving out & down
        `C ${n(cx - rx * 0.68)} ${n(cy - ry * 0.06)}, ${n(cx - rx * 0.78)} ${n(cy - ry * 0.22)}, ${n(cx - rx * 0.90)} ${n(cy - ry * 0.16)}`,
        `C ${n(cx - rx * 1.04)} ${n(cy - ry * 0.08)}, ${n(cx - rx * 0.98)} ${n(cy + ry * 0.22)}, ${n(cx - rx * 0.68)} ${n(cy + ry * 0.34)}`,
        // Left palm bottom back to center
        `C ${n(cx - rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx - rx * 0.42)} ${n(cy + ry)}, ${n(cx)} ${n(cy + ry)} Z`,
      ].join(' ');
      const palmR = rx * 0.48;
      const palmCy = cy + ry * 0.38;
      const innerD = `M ${n(cx - palmR)} ${n(palmCy)} A ${n(palmR)} ${n(palmR)} 0 1 0 ${n(cx + palmR)} ${n(palmCy)} A ${n(palmR)} ${n(palmR)} 0 1 0 ${n(cx - palmR)} ${n(palmCy)} Z`;
      return { d, hole: [cx, cy - ry * 0.84], innerD };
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
      const innerD = `M ${n(cx - r * 0.62)} ${n(cy + r * 0.18)} A ${n(r * 0.62)} ${n(r * 0.62)} 0 1 0 ${n(cx + r * 0.62)} ${n(cy + r * 0.18)} A ${n(r * 0.62)} ${n(r * 0.62)} 0 1 0 ${n(cx - r * 0.62)} ${n(cy + r * 0.18)} Z`;
      return { d, hole: [cx, cy - r * 0.94], innerD };
    }

    case 'israel-map': {
      // Stylized clean silhouette of Israel from Metula to Eilat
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
      const d = pts
        .map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${n(cx + px * s)} ${n(cy + py * s)}`)
        .join(' ') + ' Z';
      return { d, hole: [cx + 0.12 * s, cy - 0.85 * s] };
    }

    case 'chai': {
      const r = s * 0.95;
      const d = `M ${n(cx - r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx + r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx - r)} ${n(cy)} Z`;
      const ir = r * 0.84;
      const innerD = `M ${n(cx - ir)} ${n(cy)} A ${n(ir)} ${n(ir)} 0 1 0 ${n(cx + ir)} ${n(cy)} A ${n(ir)} ${n(ir)} 0 1 0 ${n(cx - ir)} ${n(cy)} Z`;
      return { d, hole: [cx, cy - r * 0.9], innerD };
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
      return { d, hole: [cx + s * 0.05, cy - s * 0.48] };
    }
  }
}

export async function generateJudaicaShape(config: JudaicaConfig): Promise<JudaicaResult> {
  const size = Math.max(40, Math.min(350, config.sizeMm));
  const w = size;
  const h = size * 1.1;
  const shape = getShapeOutline(config.shape, w, h);

  const font = await loadFont(config.fontId);
  const effectiveText = config.shape === 'chai' && !config.text.trim() ? 'חי' : config.text.trim();
  const textY =
    config.shape === 'hamsa'
      ? h * 0.67
      : config.shape === 'pomegranate'
      ? h * 0.56
      : config.shape === 'star-of-david'
      ? h * 0.51
      : h * 0.52;

  const maxTextW =
    config.shape === 'hamsa'
      ? size * 0.35
      : config.shape === 'pomegranate'
      ? size * 0.42
      : config.shape === 'star-of-david'
      ? size * 0.36
      : size * 0.52;

  const tp = effectiveText
    ? textToSvgPath(font, effectiveText, {
        fontSizeMm: config.shape === 'chai' ? size * 0.42 : config.fontSizeMm,
        x: w / 2,
        y: textY,
        align: 'center',
        verticalAlign: 'middle',
        maxWidthMm: maxTextW,
      })
    : null;

  const holeR = config.addHole ? Math.max(0.8, config.holeDiameterMm / 2) : 0;

  const dxf = new DxfWriter();
  dxf.addSvgPath(shape.d, 'CUT', h, 10);
  if (holeR > 0) dxf.addCircle(shape.hole[0], h - shape.hole[1], holeR, 'CUT');
  if (config.addInnerBorder && shape.innerD) dxf.addSvgPath(shape.innerD, 'ENGRAVE', h, 10);
  if (tp?.d) dxf.addSvgPath(tp.d, 'ENGRAVE', h, 6);

  const buildSvg = (isLaser: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}mm" height="${n(h)}mm" viewBox="0 0 ${n(w)} ${n(h)}">
  <title>CraftOpen Judaica - ${config.shape}</title>
  ${!isLaser ? `<rect x="0" y="0" width="${n(w)}" height="${n(h)}" fill="#FFFFFF" />` : ''}
  <g id="layer-cut" fill="${isLaser ? 'none' : '#FDE68A'}" fill-opacity="${isLaser ? '0' : '0.32'}" stroke="#FF0000" stroke-width="${isLaser ? '0.2' : '0.55'}" stroke-linejoin="round">
    <path d="${shape.d}" />
    ${holeR > 0 ? `<circle cx="${n(shape.hole[0])}" cy="${n(shape.hole[1])}" r="${n(holeR)}" fill="${isLaser ? 'none' : '#FFFFFF'}" />` : ''}
  </g>
  <g id="layer-engrave">
    ${config.addInnerBorder && shape.innerD ? `<path d="${shape.innerD}" fill="none" stroke="${isLaser ? '#000000' : '#92400E'}" stroke-width="0.35" stroke-dasharray="1.8 1.1" />` : ''}
    ${tp?.d ? `<path d="${tp.d}" fill="${isLaser ? '#000000' : '#0F172A'}" stroke="none" />` : ''}
  </g>
</svg>`;

  return {
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
    widthMm: w,
    heightMm: Math.round(h * 10) / 10,
  };
}
