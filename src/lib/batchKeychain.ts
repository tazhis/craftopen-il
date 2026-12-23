import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type KeychainShape = 'pill' | 'rounded-rect' | 'star-of-david' | 'hamsa' | 'heart' | 'arch';

export const KEYCHAIN_SHAPES: Array<{ id: KeychainShape; label: string }> = [
  { id: 'pill', label: 'כמוסה (Pill)' },
  { id: 'rounded-rect', label: 'מלבן מעוגל' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'hamsa', label: 'חמסה' },
  { id: 'heart', label: 'לב' },
  { id: 'arch', label: 'קשת' },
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

function buildTagOutline(shape: KeychainShape, x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (shape) {
    case 'pill': {
      const r = Math.min(w, h) / 2;
      return `M ${n(x + r)} ${n(y)} L ${n(x + w - r)} ${n(y)} A ${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)} L ${n(x + r)} ${n(y + h)} A ${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)} Z`;
    }
    case 'rounded-rect': {
      const r = Math.min(w, h) * 0.2;
      return `M ${n(x + r)} ${n(y)} L ${n(x + w - r)} ${n(y)} Q ${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + r)} L ${n(x + w)} ${n(y + h - r)} Q ${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)} L ${n(x + r)} ${n(y + h)} Q ${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - r)} L ${n(x)} ${n(y + r)} Q ${n(x)} ${n(y)} ${n(x + r)} ${n(y)} Z`;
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
      const rx = w * 0.46;
      const ry = h * 0.48;
      return [
        `M ${n(cx)} ${n(cy + ry)}`,
        `C ${n(cx + rx * 0.42)} ${n(cy + ry)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx + rx * 0.68)} ${n(cy + ry * 0.34)}`,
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
        `C ${n(cx - rx * 0.68)} ${n(cy + ry * 0.72)}, ${n(cx - rx * 0.42)} ${n(cy + ry)}, ${n(cx)} ${n(cy + ry)} Z`,
      ].join(' ');
    }
    case 'heart': {
      return [
        `M ${n(cx)} ${n(y + h * 0.94)}`,
        `C ${n(x - w * 0.04)} ${n(y + h * 0.62)}, ${n(x + w * 0.02)} ${n(y + h * 0.06)}, ${n(cx)} ${n(y + h * 0.3)}`,
        `C ${n(x + w * 0.98)} ${n(y + h * 0.06)}, ${n(x + w * 1.04)} ${n(y + h * 0.62)}, ${n(cx)} ${n(y + h * 0.94)} Z`,
      ].join(' ');
    }
    case 'arch': {
      const r = w / 2;
      const archY = Math.min(y + h * 0.48, y + r * 0.7);
      return `M ${n(x)} ${n(y + h)} L ${n(x)} ${n(archY)} Q ${n(x)} ${n(y)} ${n(cx)} ${n(y)} Q ${n(x + w)} ${n(y)} ${n(x + w)} ${n(archY)} L ${n(x + w)} ${n(y + h)} Z`;
    }
  }
}

export async function generateBatchKeychains(config: BatchConfig): Promise<BatchResult> {
  const names = config.namesText
    .split(/\r?\n|,|;/)
    .map((s) => s.trim())
    .filter(Boolean);
  const safeNames = names.length > 0 ? names : ['דוגמה'];

  const font = await loadFont(config.fontId);
  const tw = Math.max(18, config.tagWidthMm);
  const th = Math.max(12, config.tagHeightMm);
  const gap = Math.max(1.5, config.gapMm);
  const bedW = Math.max(tw + gap * 2, config.bedWidthMm);
  const bedH = Math.max(th + gap * 2, config.bedHeightMm);
  const holeR = Math.max(0, config.holeDiameterMm / 2);

  const cols = Math.max(1, Math.floor((bedW - gap) / (tw + gap)));
  const rowsPerSheet = Math.max(1, Math.floor((bedH - gap) / (th + gap)));
  const perSheet = cols * rowsPerSheet;
  const sheetsNeeded = Math.ceil(safeNames.length / perSheet);
  const singleSheetArea = bedW * bedH;
  const usedArea = safeNames.length * tw * th;
  const utilizationPct = Math.min(100, Math.round((usedArea / (singleSheetArea * sheetsNeeded)) * 1000) / 10);

  const cutPaths: string[] = [];
  const holes: Array<{ cx: number; cy: number; r: number }> = [];
  const engravePaths: string[] = [];

  const isHorizontal = config.shape === 'pill' || config.shape === 'rounded-rect';

  safeNames.forEach((name, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = gap + col * (tw + gap);
    const y = gap + row * (th + gap);

    cutPaths.push(buildTagOutline(config.shape, x, y, tw, th));

    const hx = isHorizontal ? x + tw - Math.max(4.5, holeR + 2.6) : x + tw / 2;
    const hy = isHorizontal ? y + th / 2 : y + Math.max(4.8, holeR + 2.5);
    if (holeR > 0.4) holes.push({ cx: hx, cy: hy, r: holeR });

    const textCx = isHorizontal ? x + (tw - (holeR > 0 ? holeR * 2 + 5 : 0)) / 2 : x + tw / 2;
    const textCy = isHorizontal
      ? config.subtitle?.trim()
        ? y + th * 0.42
        : y + th / 2
      : y + th * 0.56;
    const maxTextW = isHorizontal ? tw - (holeR > 0 ? holeR * 2 + 10 : 6) : tw * 0.68;

    const tp = textToSvgPath(font, name, {
      fontSizeMm: config.fontSizeMm,
      x: textCx,
      y: textCy,
      align: 'center',
      verticalAlign: 'middle',
      maxWidthMm: Math.max(10, maxTextW),
    });
    if (tp.d) engravePaths.push(tp.d);

    if (config.subtitle?.trim()) {
      const sp = textToSvgPath(font, config.subtitle.trim(), {
        fontSizeMm: Math.max(2.6, config.fontSizeMm * 0.46),
        x: textCx,
        y: isHorizontal ? y + th * 0.72 : y + th * 0.78,
        align: 'center',
        verticalAlign: 'middle',
        maxWidthMm: Math.max(10, maxTextW * 0.9),
      });
      if (sp.d) engravePaths.push(sp.d);
    }
  });

  const actualRows = Math.ceil(safeNames.length / cols);
  const viewH = Math.max(bedH, gap + actualRows * (th + gap));

  const dxf = new DxfWriter();
  for (const cp of cutPaths) dxf.addSvgPath(cp, 'CUT', viewH, 8);
  for (const h of holes) dxf.addCircle(h.cx, viewH - h.cy, h.r, 'CUT');
  for (const ep of engravePaths) dxf.addSvgPath(ep, 'ENGRAVE', viewH, 6);

  const buildSvg = (isLaser: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(bedW)}mm" height="${n(viewH)}mm" viewBox="0 0 ${n(bedW)} ${n(viewH)}">
  <title>CraftOpen Batch Keychains (${safeNames.length} items)</title>
  ${
    !isLaser
      ? `<rect x="0" y="0" width="${n(bedW)}" height="${n(viewH)}" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.6" stroke-dasharray="3 2" />`
      : ''
  }
  <g id="layer-cut" fill="${isLaser ? 'none' : '#FDE68A'}" fill-opacity="${isLaser ? '0' : '0.35'}" stroke="#FF0000" stroke-width="${isLaser ? '0.2' : '0.45'}">
    ${cutPaths.map((d) => `<path d="${d}" />`).join('\n    ')}
    ${holes.map((h) => `<circle cx="${n(h.cx)}" cy="${n(h.cy)}" r="${n(h.r)}" fill="${isLaser ? 'none' : '#FFFFFF'}" />`).join('\n    ')}
  </g>
  <g id="layer-engrave" fill="#0F172A" stroke="none">
    ${engravePaths.map((d) => `<path d="${d}" />`).join('\n    ')}
  </g>
</svg>`;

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
