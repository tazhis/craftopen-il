import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type BoxStyle = 'closed' | 'open-top' | 'lift-lid' | 'organizer';

export interface BoxConfig {
  style: BoxStyle;
  innerWidthMm: number;
  innerDepthMm: number;
  innerHeightMm: number;
  thicknessMm: number;
  kerfMm: number;
  fingerWidthMm: number;
  dividersX: number; // for organizer
  dividersY: number; // for organizer
  frontLabel: string;
  labelFontId: string;
  labelSizeMm: number;
}

export interface BoxPanel {
  id: string;
  label: string;
  width: number;
  height: number;
  x: number;
  y: number;
  pathD: string;
  innerCutPaths: string[];
  engravePaths: string[];
}

export interface BoxResult {
  panels: BoxPanel[];
  totalWidthMm: number;
  totalHeightMm: number;
  areaCm2: number;
  cutLengthMm: number;
  svgLaser: string;
  svgPreview: string;
  dxf: string;
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

/**
 * Generates an edge segment of finger joints going from (x1,y1) to (x2,y2).
 * `outwardSign`: +1 pushes tabs outside the nominal rect edge along the right-hand normal,
 * -1 indents slots inside.
 * `mode`: 'tabs' (male protruding) | 'slots' (female recessed) | 'straight'
 */
function buildFingerEdgePoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  targetFinger: number,
  kerf: number,
  mode: 'tabs' | 'slots' | 'straight',
  invertPhase: boolean
): Array<[number, number]> {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = len > 0 ? dx / len : 1;
  const uy = len > 0 ? dy / len : 0;
  // Outward normal for clockwise SVG rect (top edge left->right => normal points UP (0, -1))
  const nx = uy;
  const ny = -ux;

  // Straight rim runs strictly flush with the outer edge from corner to corner
  if (mode === 'straight') {
    const startExt = -thickness;
    const endExt = thickness;
    return [
      [x1 + ux * startExt + nx * thickness, y1 + uy * startExt + ny * thickness],
      [x2 + ux * endExt + nx * thickness, y2 + uy * endExt + ny * thickness],
    ];
  }

  if (len <= thickness * 2.5) return [[x1, y1], [x2, y2]];

  // Compute an odd number of segments so edges stay symmetrical.
  // CRITICAL: Both 'tabs' and 'slots' oscillate strictly in [0, +thickness] outside
  // the inner core box so perpendicular edges can NEVER cross or form corner loops!
  let count = Math.max(3, Math.round(len / Math.max(4, targetFinger)));
  if (count % 2 === 0) count += 1;
  const step = len / count;

  const isSlots = mode === 'slots';
  const effectiveInvert = isSlots ? !invertPhase : invertPhase;
  const pts: Array<[number, number]> = [];
  const halfK = kerf / 2;

  for (let i = 0; i < count; i++) {
    const isOut = effectiveInvert ? i % 2 === 1 : i % 2 === 0;
    const depth = isOut ? thickness : 0;

    let sStart = i * step;
    let sEnd = (i + 1) * step;

    // Apply kerf compensation symmetrically to BOTH tabs and valleys so every finger wall is strictly 90°
    if (isOut) {
      if (i > 0) sStart -= halfK;
      if (i < count - 1) sEnd += halfK;
    } else {
      if (i > 0) sStart += halfK;
      if (i < count - 1) sEnd -= halfK;
    }

    pts.push([x1 + ux * sStart + nx * depth, y1 + uy * sStart + ny * depth]);
    pts.push([x1 + ux * sEnd + nx * depth, y1 + uy * sEnd + ny * depth]);
  }
  return pts;
}

function buildPanelPath(
  w: number,
  h: number,
  thickness: number,
  fingerW: number,
  kerf: number,
  edges: {
    top: ['tabs' | 'slots' | 'straight', boolean];
    right: ['tabs' | 'slots' | 'straight', boolean];
    bottom: ['tabs' | 'slots' | 'straight', boolean];
    left: ['tabs' | 'slots' | 'straight', boolean];
  }
): { d: string; cutLen: number } {
  // Base inner rectangle spans [thickness, w-thickness] x [thickness, h-thickness]
  const x0 = thickness;
  const y0 = thickness;
  const x1 = w - thickness;
  const y1 = h - thickness;

  // Push all 4 edges with guaranteed 90-degree orthogonal corner transitions
  const allPts: Array<[number, number]> = [];
  const pushPt = (pt: [number, number]) => {
    const prev = allPts[allPts.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.01) {
      allPts.push(pt);
    }
  };
  const pushOrtho = (to: [number, number], preferHFirst: boolean) => {
    const prev = allPts[allPts.length - 1];
    if (prev && Math.abs(prev[0] - to[0]) > 0.01 && Math.abs(prev[1] - to[1]) > 0.01) {
      pushPt(preferHFirst ? [to[0], prev[1]] : [prev[0], to[1]]);
    }
    pushPt(to);
  };

  const topPts = buildFingerEdgePoints(x0, y0, x1, y0, thickness, fingerW, kerf, edges.top[0], edges.top[1]);
  const rightPts = buildFingerEdgePoints(x1, y0, x1, y1, thickness, fingerW, kerf, edges.right[0], edges.right[1]);
  const bottomPts = buildFingerEdgePoints(x1, y1, x0, y1, thickness, fingerW, kerf, edges.bottom[0], edges.bottom[1]);
  const leftPts = buildFingerEdgePoints(x0, y1, x0, y0, thickness, fingerW, kerf, edges.left[0], edges.left[1]);

  // Top edge (left -> right)
  for (const p of topPts) pushPt(p);
  // Top-right corner into Right edge (vertical down)
  if (rightPts.length > 0) {
    const prev = allPts[allPts.length - 1];
    const preferHFirst = prev ? prev[0] < rightPts[0][0] : false;
    pushOrtho(rightPts[0], preferHFirst);
  }
  for (const p of rightPts.slice(1)) pushPt(p);
  // Bottom-right corner into Bottom edge (horizontal left)
  if (bottomPts.length > 0) pushOrtho(bottomPts[0], false);
  for (const p of bottomPts.slice(1)) pushPt(p);
  // Bottom-left corner into Left edge (vertical up)
  if (leftPts.length > 0) pushOrtho(leftPts[0], true);
  for (const p of leftPts.slice(1)) pushPt(p);
  // Top-left closing corner back to Top edge start
  if (allPts.length > 0) {
    const first = allPts[0];
    const last = allPts[allPts.length - 1];
    if (Math.abs(last[0] - first[0]) > 0.01 && Math.abs(last[1] - first[1]) > 0.01) {
      const cx = Math.min(first[0], last[0]);
      const cy = cx === first[0] ? last[1] : first[1];
      pushPt([cx, cy]);
    }
  }

  let cutLen = 0;
  for (let i = 0; i < allPts.length; i++) {
    const [ax, ay] = allPts[i];
    const [bx, by] = allPts[(i + 1) % allPts.length];
    cutLen += Math.hypot(bx - ax, by - ay);
  }

  const d =
    `M ${n(allPts[0][0])} ${n(allPts[0][1])} ` +
    allPts
      .slice(1)
      .map(([px, py]) => `L ${n(px)} ${n(py)}`)
      .join(' ') +
    ' Z';

  return { d, cutLen };
}

function translateAbsolutePath(d: string, dx: number, dy: number): string {
  const re = /([MLZ])|(-?\d*\.?\d+)/g;
  const tokens: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(d)) !== null) tokens.push(m[0]);
  const out: string[] = [];
  let i = 0;
  let cmd = '';
  while (i < tokens.length) {
    if (/^[A-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      out.push(cmd);
    } else if (cmd === 'M' || cmd === 'L') {
      out.push(n(parseFloat(tokens[i++]) + dx), n(parseFloat(tokens[i++]) + dy));
    } else {
      out.push(tokens[i++]);
    }
  }
  return out.join(' ');
}

function rectPath(x: number, y: number, w: number, h: number): string {
  return `M ${n(x)} ${n(y)} L ${n(x + w)} ${n(y)} L ${n(x + w)} ${n(y + h)} L ${n(x)} ${n(y + h)} Z`;
}

export async function generateBox(config: BoxConfig): Promise<BoxResult> {
  const t = Math.max(1.5, Math.min(12, config.thicknessMm));
  const kerf = Math.max(0, Math.min(0.6, config.kerfMm));
  const fw = Math.max(5, Math.min(40, config.fingerWidthMm));

  const W = Math.max(25, config.innerWidthMm) + 2 * t;
  const D = Math.max(25, config.innerDepthMm) + 2 * t;
  const H = Math.max(20, config.innerHeightMm) + (config.style === 'closed' ? 2 * t : t);

  const hasTop = config.style === 'closed';
  const hasLiftLid = config.style === 'lift-lid';
  const hasDividers = config.style === 'organizer';

  const rawPanels: Array<{
    id: string;
    label: string;
    w: number;
    h: number;
    d: string;
    cutLen: number;
    innerCutPaths: string[];
    engravePaths: string[];
  }> = [];

  const fbTop: ['tabs' | 'slots' | 'straight', boolean] = hasTop ? ['tabs', false] : ['straight', false];
  const frontBuilt = buildPanelPath(W, H, t, fw, kerf, {
    top: fbTop,
    right: ['tabs', false],
    bottom: ['tabs', false],
    left: ['tabs', false],
  });

  const engraveFront: string[] = [];
  if (config.frontLabel.trim()) {
    const font = await loadFont(config.labelFontId);
    const tp = textToSvgPath(font, config.frontLabel.trim(), {
      fontSizeMm: Math.min(config.labelSizeMm, (H - 2 * t) * 0.55),
      x: W / 2,
      y: H / 2,
      align: 'center',
      verticalAlign: 'middle',
      maxWidthMm: W - 4 * t - 8,
    });
    if (tp.d) engraveFront.push(tp.d);
  }

  rawPanels.push({
    id: 'front',
    label: 'חזית',
    w: W,
    h: H,
    d: frontBuilt.d,
    cutLen: frontBuilt.cutLen,
    innerCutPaths: [],
    engravePaths: engraveFront,
  });

  const backBuilt = buildPanelPath(W, H, t, fw, kerf, {
    top: fbTop,
    right: ['tabs', false],
    bottom: ['tabs', false],
    left: ['tabs', false],
  });
  rawPanels.push({
    id: 'back',
    label: 'גב',
    w: W,
    h: H,
    d: backBuilt.d,
    cutLen: backBuilt.cutLen,
    innerCutPaths: [],
    engravePaths: [],
  });

  const sideBuilt = buildPanelPath(D, H, t, fw, kerf, {
    top: fbTop,
    right: ['slots', false],
    bottom: ['tabs', false],
    left: ['slots', false],
  });
  rawPanels.push({
    id: 'left',
    label: 'צד שמאל',
    w: D,
    h: H,
    d: sideBuilt.d,
    cutLen: sideBuilt.cutLen,
    innerCutPaths: [],
    engravePaths: [],
  });
  rawPanels.push({
    id: 'right',
    label: 'צד ימין',
    w: D,
    h: H,
    d: sideBuilt.d,
    cutLen: sideBuilt.cutLen,
    innerCutPaths: [],
    engravePaths: [],
  });

  const bottomBuilt = buildPanelPath(W, D, t, fw, kerf, {
    top: ['slots', false],
    right: ['slots', false],
    bottom: ['slots', false],
    left: ['slots', false],
  });
  rawPanels.push({
    id: 'bottom',
    label: 'תחתית',
    w: W,
    h: D,
    d: bottomBuilt.d,
    cutLen: bottomBuilt.cutLen,
    innerCutPaths: [],
    engravePaths: [],
  });

  if (hasTop) {
    const topBuilt = buildPanelPath(W, D, t, fw, kerf, {
      top: ['slots', false],
      right: ['slots', false],
      bottom: ['slots', false],
      left: ['slots', false],
    });
    rawPanels.push({
      id: 'top',
      label: 'מכסה',
      w: W,
      h: D,
      d: topBuilt.d,
      cutLen: topBuilt.cutLen,
      innerCutPaths: [],
      engravePaths: [],
    });
  }

  if (hasLiftLid) {
    const clearance = 0.6;
    const lidW = W + 2 * t + clearance * 2;
    const lidD = D + 2 * t + clearance * 2;
    const lipH = Math.min(20, Math.max(10, H * 0.28));

    const lidTop = buildPanelPath(lidW, lidD, t, fw, kerf, {
      top: ['slots', false],
      right: ['slots', false],
      bottom: ['slots', false],
      left: ['slots', false],
    });
    rawPanels.push({
      id: 'lid-top',
      label: 'מכסה עליון',
      w: lidW,
      h: lidD,
      d: lidTop.d,
      cutLen: lidTop.cutLen,
      innerCutPaths: [],
      engravePaths: [],
    });

    const lidFB = buildPanelPath(lidW, lipH + t, t, fw, kerf, {
      top: ['tabs', false],
      right: ['tabs', false],
      bottom: ['straight', false],
      left: ['tabs', false],
    });
    const lidSide = buildPanelPath(lidD, lipH + t, t, fw, kerf, {
      top: ['tabs', false],
      right: ['slots', false],
      bottom: ['straight', false],
      left: ['slots', false],
    });
    rawPanels.push(
      { id: 'lid-f', label: 'שפת מכסה (קדמית)', w: lidW, h: lipH + t, d: lidFB.d, cutLen: lidFB.cutLen, innerCutPaths: [], engravePaths: [] },
      { id: 'lid-b', label: 'שפת מכסה (אחורית)', w: lidW, h: lipH + t, d: lidFB.d, cutLen: lidFB.cutLen, innerCutPaths: [], engravePaths: [] },
      { id: 'lid-l', label: 'שפת מכסה (שמאל)', w: lidD, h: lipH + t, d: lidSide.d, cutLen: lidSide.cutLen, innerCutPaths: [], engravePaths: [] },
      { id: 'lid-r', label: 'שפת מכסה (ימין)', w: lidD, h: lipH + t, d: lidSide.d, cutLen: lidSide.cutLen, innerCutPaths: [], engravePaths: [] }
    );
  }

  if (hasDividers) {
    const divH = Math.max(12, config.innerHeightMm * 0.85);
    const nx = Math.max(0, Math.min(5, config.dividersX));
    const ny = Math.max(0, Math.min(5, config.dividersY));
    const slotW = Math.max(1, t - kerf * 0.5);

    for (let i = 0; i < nx; i++) {
      const slots: string[] = [];
      for (let j = 0; j < ny; j++) {
        const sx = ((j + 1) / (ny + 1)) * config.innerDepthMm - slotW / 2;
        slots.push(rectPath(sx, 0, slotW, divH / 2));
      }
      rawPanels.push({
        id: `div-x-${i}`,
        label: `מחיצה רוחב ${i + 1}`,
        w: config.innerDepthMm,
        h: divH,
        d: rectPath(0, 0, config.innerDepthMm, divH),
        cutLen: 2 * (config.innerDepthMm + divH) + slots.length * (divH + slotW),
        innerCutPaths: slots,
        engravePaths: [],
      });
    }
    for (let j = 0; j < ny; j++) {
      const slots: string[] = [];
      for (let i = 0; i < nx; i++) {
        const sx = ((i + 1) / (nx + 1)) * config.innerWidthMm - slotW / 2;
        slots.push(rectPath(sx, divH / 2, slotW, divH / 2));
      }
      rawPanels.push({
        id: `div-y-${j}`,
        label: `מחיצה עומק ${j + 1}`,
        w: config.innerWidthMm,
        h: divH,
        d: rectPath(0, 0, config.innerWidthMm, divH),
        cutLen: 2 * (config.innerWidthMm + divH) + slots.length * (divH + slotW),
        innerCutPaths: slots,
        engravePaths: [],
      });
    }
  }

  // Auto-nest panels into rows cleanly with 6mm margin
  const gap = 6;
  const maxRowWidth = Math.max(W + D + gap * 3, 280);
  let curX = gap;
  let curY = gap;
  let rowH = 0;
  let totalW = 0;
  let totalCutLen = 0;
  const panels: BoxPanel[] = [];

  for (const p of rawPanels) {
    if (curX > gap && curX + p.w + gap > maxRowWidth) {
      curX = gap;
      curY += rowH + gap;
      rowH = 0;
    }
    panels.push({
      id: p.id,
      label: p.label,
      width: p.w,
      height: p.h,
      x: curX,
      y: curY,
      pathD: translateAbsolutePath(p.d, curX, curY),
      innerCutPaths: p.innerCutPaths.map((sd) => translateAbsolutePath(sd, curX, curY)),
      engravePaths: p.engravePaths,
    });
    totalCutLen += p.cutLen;
    curX += p.w + gap;
    rowH = Math.max(rowH, p.h);
    totalW = Math.max(totalW, curX);
  }
  const totalH = curY + rowH + gap;
  const areaCm2 = Math.round(((totalW * totalH) / 100) * 10) / 10;

  // Build DXF (Y-axis inverted)
  const dxf = new DxfWriter();
  for (const p of panels) {
    dxf.addSvgPath(p.pathD, 'CUT', totalH, 4);
    for (const ic of p.innerCutPaths) dxf.addSvgPath(ic, 'CUT', totalH, 4);
    for (const ep of p.engravePaths) {
      dxf.addSvgPath(translateSvgPathAny(ep, p.x, p.y), 'ENGRAVE', totalH, 6);
    }
  }

  const buildSvg = (isLaser: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW)}mm" height="${n(totalH)}mm" viewBox="0 0 ${n(totalW)} ${n(totalH)}">
  <title>CraftOpen Box (${config.innerWidthMm}x${config.innerDepthMm}x${config.innerHeightMm}mm, t=${t}mm, kerf=${kerf}mm)</title>
  ${isLaser ? '' : `<rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="#FFFFFF" />`}
  <g id="layer-cut" fill="${isLaser ? 'none' : '#FEF3C7'}" fill-opacity="${isLaser ? '0' : '0.45'}" stroke="#FF0000" stroke-width="${isLaser ? '0.2' : '0.45'}" stroke-linejoin="round">
    ${panels.map((p) => `<path d="${p.pathD}" />`).join('\n    ')}
    ${panels.flatMap((p) => p.innerCutPaths.map((ic) => `<path d="${ic}" fill="none" />`)).join('\n    ')}
  </g>
  <g id="layer-engrave" fill="#0F172A" stroke="none">
    ${panels
      .flatMap((p) =>
        p.engravePaths.map((ep) => `<g transform="translate(${n(p.x)} ${n(p.y)})"><path d="${ep}" /></g>`)
      )
      .join('\n    ')}
  </g>
  ${
    !isLaser
      ? `<g id="layer-labels" font-family="Heebo, sans-serif" font-size="4.4" fill="#64748B" text-anchor="middle">
    ${panels
      .map((p) => {
        const ly = p.engravePaths.length > 0 ? p.y + p.height - t - 3.2 : p.y + p.height / 2 + 1.5;
        return `<text x="${n(p.x + p.width / 2)}" y="${n(ly)}">${p.label}</text>`;
      })
      .join('\n    ')}
  </g>`
      : ''
  }
</svg>`;

  return {
    panels,
    totalWidthMm: Math.round(totalW * 10) / 10,
    totalHeightMm: Math.round(totalH * 10) / 10,
    areaCm2,
    cutLengthMm: Math.round(totalCutLen),
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
  };
}

/** Shifts opentype path commands (which can include M/L/Q/C/Z) by (dx, dy) for DXF export. */
function translateSvgPathAny(d: string, dx: number, dy: number): string {
  const re = /([MLQCZ])|(-?\d*\.?\d+)/g;
  const tokens: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(d)) !== null) tokens.push(m[0]);
  const out: string[] = [];
  let cmd = '';
  let i = 0;
  while (i < tokens.length) {
    if (/^[A-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      out.push(cmd);
    } else if (cmd === 'M' || cmd === 'L') {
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
    } else {
      out.push(tokens[i++]);
    }
  }
  return out.join(' ');
}
