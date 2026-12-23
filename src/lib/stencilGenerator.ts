import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type StencilMode = 'stencil' | 'connected';

export interface StencilConfig {
  mode: StencilMode;
  text: string;
  fontId: string;
  fontSizeMm: number;
  bridgeWidthMm: number;
  letterSpacingMm: number; // negative for connected overlap
  barHeightMm: number;     // for connected base bar
  addOuterFrame: boolean;
  framePaddingMm: number;
  addScoreJoints: boolean;
}

export interface StencilResult {
  svgLaser: string;
  svgPreview: string;
  dxf: string;
  widthMm: number;
  heightMm: number;
  detectedIslands: number;
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

// Hebrew & Latin/digit characters that genuinely contain enclosed inner counters (islands)
const TRUE_ISLAND_CHARS = new Set(['ם', 'ס', 'ט', 'ק', 'ף', 'A', 'B', 'D', 'O', 'P', 'Q', 'R', 'a', 'b', 'd', 'e', 'g', 'o', 'p', 'q', '0', '4', '6', '8', '9']);

/**
 * Checks whether a glyph contains a real enclosed inner counter subpath by
 * testing if any closed subpath's bounding box lies strictly inside another
 * subpath's bounding box.
 */
function countEnclosedCounters(commands: Array<{ type: string; x?: number; y?: number }>): number {
  const boxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  let cur: { x1: number; y1: number; x2: number; y2: number } | null = null;
  for (const c of commands) {
    if (c.type === 'M' && c.x !== undefined && c.y !== undefined) {
      cur = { x1: c.x, y1: c.y, x2: c.x, y2: c.y };
    } else if (cur && c.x !== undefined && c.y !== undefined) {
      if (c.x < cur.x1) cur.x1 = c.x;
      if (c.y < cur.y1) cur.y1 = c.y;
      if (c.x > cur.x2) cur.x2 = c.x;
      if (c.y > cur.y2) cur.y2 = c.y;
    }
    if (c.type === 'Z' && cur) {
      boxes.push(cur);
      cur = null;
    }
  }
  if (boxes.length < 2) return 0;
  let enclosed = 0;
  for (let i = 0; i < boxes.length; i++) {
    const inner = boxes[i];
    const isInside = boxes.some(
      (outer, j) =>
        j !== i &&
        inner.x1 > outer.x1 + 0.05 &&
        inner.y1 > outer.y1 + 0.05 &&
        inner.x2 < outer.x2 - 0.05 &&
        inner.y2 < outer.y2 - 0.05
    );
    if (isInside) enclosed++;
  }
  return enclosed;
}

export async function generateStencilOrConnected(config: StencilConfig): Promise<StencilResult> {
  const font = await loadFont(config.fontId);
  const text = config.text.trim() || 'שלום';
  const pad = Math.max(4, config.framePaddingMm);

  const spacing =
    config.mode === 'connected'
      ? Math.min(0, config.letterSpacingMm)
      : Math.max(0, config.letterSpacingMm);

  const baseRun = textToSvgPath(font, text, {
    fontSizeMm: config.fontSizeMm,
    x: 0,
    y: 0,
    align: 'left',
    letterSpacingMm: spacing,
  });

  const minX = baseRun.bbox.x1;
  const minY = baseRun.bbox.y1;
  const maxX = baseRun.bbox.x2;
  const maxY = baseRun.bbox.y2;

  const extraBottom = config.mode === 'connected' ? Math.max(2, config.barHeightMm) : 0;
  const totalW = Math.max(30, maxX - minX + pad * 2);
  const totalH = Math.max(20, maxY - minY + pad * 2 + extraBottom);
  const ox = pad - minX;
  const oy = pad - minY;

  const run = textToSvgPath(font, text, {
    fontSizeMm: config.fontSizeMm,
    x: ox,
    y: oy,
    align: 'left',
    letterSpacingMm: spacing,
  });

  const bridges: Array<{ x: number; y: number; w: number; h: number }> = [];
  let detectedIslands = 0;

  if (config.mode === 'stencil') {
    const bw = Math.max(1.2, config.bridgeWidthMm);
    for (const g of run.glyphs) {
      const enclosed = countEnclosedCounters(g.path.commands);
      const isKnownIsland = TRUE_ISLAND_CHARS.has(g.char);
      if (enclosed > 0 || (isKnownIsland && g.bbox.x2 - g.bbox.x1 > 2)) {
        detectedIslands += Math.max(1, enclosed);
        const cx = (g.bbox.x1 + g.bbox.x2) / 2;
        const topY = g.bbox.y1 - 0.6;
        const botY = g.bbox.y2 + 0.6;
        const gh = botY - topY;
        bridges.push({ x: cx - bw / 2, y: topY, w: bw, h: gh });
      }
    }
  }

  const baseBar =
    config.mode === 'connected'
      ? {
          x: Math.max(2, run.bbox.x1 - 2),
          y: run.bbox.y2 - 1.2,
          w: Math.max(10, run.bbox.x2 - run.bbox.x1 + 4),
          h: Math.max(2.5, config.barHeightMm + 1.2),
        }
      : null;

  const outerRect = config.addOuterFrame
    ? { x: 1, y: 1, w: totalW - 2, h: totalH - 2 }
    : null;

  const scoreLines: Array<[number, number, number, number]> = [];
  if (config.mode === 'connected' && config.addScoreJoints) {
    for (let i = 0; i < run.glyphs.length - 1; i++) {
      const a = run.glyphs[i];
      const b = run.glyphs[i + 1];
      if (a.bbox.x2 > b.bbox.x1) {
        const jx = (a.bbox.x2 + b.bbox.x1) / 2;
        scoreLines.push([jx, Math.max(a.bbox.y1, b.bbox.y1), jx, Math.min(a.bbox.y2, b.bbox.y2)]);
      }
    }
  }

  const dxf = new DxfWriter();
  if (outerRect) dxf.addRect(outerRect.x, totalH - (outerRect.y + outerRect.h), outerRect.w, outerRect.h, 'CUT');
  if (run.d) dxf.addSvgPath(run.d, 'CUT', totalH, 6);
  if (baseBar) dxf.addRect(baseBar.x, totalH - (baseBar.y + baseBar.h), baseBar.w, baseBar.h, 'CUT');
  for (const sl of scoreLines) dxf.addLine(sl[0], totalH - sl[1], sl[2], totalH - sl[3], 'SCORE');

  const buildSvg = (isLaser: boolean) => {
    const maskId = isLaser ? 'st-mask-laser' : 'st-mask-prev';
    const isStencil = config.mode === 'stencil';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW)}mm" height="${n(totalH)}mm" viewBox="0 0 ${n(totalW)} ${n(totalH)}">
  <title>CraftOpen ${isStencil ? 'Hebrew Stencil' : 'Connected Text'} - ${text}</title>
  <defs>
    ${
      isStencil
        ? `<mask id="${maskId}">
      <rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="#FFFFFF" />
      ${bridges.map((b) => `<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" fill="#000000" />`).join('\n      ')}
    </mask>`
        : ''
    }
  </defs>
  ${
    !isLaser
      ? `<rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="${isStencil ? '#FEF3C7' : '#FFFFFF'}" />`
      : ''
  }
  ${
    outerRect
      ? `<rect x="${n(outerRect.x)}" y="${n(outerRect.y)}" width="${n(outerRect.w)}" height="${n(outerRect.h)}" rx="2" fill="none" stroke="#FF0000" stroke-width="${isLaser ? '0.2' : '0.6'}" />`
      : ''
  }
  <g id="layer-cut" ${isStencil ? `mask="url(#${maskId})"` : ''}>
    ${
      run.d
        ? `<path d="${run.d}" fill="${isLaser ? (isStencil ? '#000000' : 'none') : isStencil ? '#FFFFFF' : '#B45309'}" stroke="${isLaser ? '#FF0000' : '#0F172A'}" stroke-width="${isLaser ? '0.2' : '0.35'}" />`
        : ''
    }
  </g>
  ${
    !isLaser && isStencil
      ? `<g opacity="0.28">${bridges.map((b) => `<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" fill="#059669" />`).join('')}</g>`
      : ''
  }
  ${
    baseBar
      ? `<rect x="${n(baseBar.x)}" y="${n(baseBar.y)}" width="${n(baseBar.w)}" height="${n(baseBar.h)}" rx="1" fill="${isLaser ? 'none' : '#B45309'}" stroke="${isLaser ? '#FF0000' : '#0F172A'}" stroke-width="${isLaser ? '0.2' : '0.35'}" />`
      : ''
  }
  ${
    scoreLines.length > 0
      ? `<g id="layer-score" stroke="#0000FF" stroke-width="0.25" stroke-dasharray="1.5 1">
    ${scoreLines.map(([x1, y1, x2, y2]) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" />`).join('\n    ')}
  </g>`
      : ''
  }
</svg>`;
  };

  return {
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
    widthMm: Math.round(totalW * 10) / 10,
    heightMm: Math.round(totalH * 10) / 10,
    detectedIslands,
  };
}
