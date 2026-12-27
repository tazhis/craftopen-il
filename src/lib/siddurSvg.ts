import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';
import {
  COVER_MATERIALS,
  generateFramePaths,
  generateOrnamentPaths,
  type BookType,
  type CoverMaterial,
  type FrameStyleId,
  type OrnamentId,
} from './siddurFrames';
import { getPortraitMaskSvgPath, type PortraitMask } from './photoEngrave';

export interface SiddurConfig {
  bookPresetId: string;
  bookType: BookType;
  widthMm: number;
  heightMm: number;
  includeSpine: boolean;
  spineWidthMm: number;
  spineText: string;
  materialId: string;
  frameStyle: FrameStyleId;
  frameInsetMm: number;
  frameStrokeMm: number;
  ornament: OrnamentId;
  ornamentSizeMm: number;
  titleFontId: string;
  bodyFontId: string;
  titleSizeMm: number;
  dedicationLine: string;
  dedicationSizeMm: number;
  nameText: string;
  nameSizeMm: number;
  gregorianDate: string;
  dateText: string;
  dateSizeMm: number;
  quoteText: string;
  quoteSizeMm: number;
  showPortrait: boolean;
  portraitHeightPct: number; // % of inner frame height
  portraitMask: PortraitMask;
  showPortraitBorder: boolean;
  includeJigCut: boolean;
  jigMarginMm: number;
  textOffsetY: number;
}

export interface SiddurBuildResult {
  svgLaser: string;
  svgEngrave: string;
  svgPreview: string;
  dxf: string;
  totalWidthMm: number;
  totalHeightMm: number;
  coverOffsetX: number;
  coverOffsetY: number;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

export function getMaterial(materialId: string): CoverMaterial {
  return COVER_MATERIALS.find((m) => m.id === materialId) ?? COVER_MATERIALS[0];
}

/**
 * Generates BOTH the laser-ready pure vector SVG (exact mm, true `<path>` Hebrew
 * outlines, layer groups, optional alignment jig & spine) AND the visual preview
 * SVG + AutoCAD R12 DXF with Y-axis inversion.
 */
export async function buildSiddurOutputs(
  config: SiddurConfig,
  portraitPreviewDataUrl: string | null,
  portraitLaserDataUrl: string | null,
  options?: { wireframe?: boolean; includeSpineInExport?: boolean }
): Promise<SiddurBuildResult> {
  const [titleFont, bodyFont] = await Promise.all([
    loadFont(config.titleFontId),
    loadFont(config.bodyFontId),
  ]);

  const material = getMaterial(config.materialId);
  const w = Math.max(40, config.widthMm);
  const h = Math.max(60, config.heightMm);
  const spineW = config.includeSpine ? Math.max(8, config.spineWidthMm) : 0;
  const spineGap = config.includeSpine ? 6 : 0;
  const jigPad = config.includeJigCut ? Math.max(4, config.jigMarginMm) : 0;

  const totalW = w + spineW + spineGap + jigPad * 2;
  const totalH = h + jigPad * 2;
  const coverX = jigPad;
  const coverY = jigPad;
  const cx = coverX + w / 2;

  const inset = Math.max(3, Math.min(20, config.frameInsetMm));
  const innerTop = coverY + inset + 4;
  const innerBottom = coverY + h - inset - 4;
  const innerH = Math.max(30, innerBottom - innerTop);
  const innerMaxW = Math.max(20, w - inset * 2 - 12);

  // Compute vertical layout zones cleanly for both portrait & non-portrait covers
  const titleY = innerTop + (config.showPortrait ? innerH * 0.12 : innerH * 0.24) + config.textOffsetY * 0.3;
  const ornamentY = titleY + config.titleSizeMm * 0.58 + (config.ornament === 'none' ? 0 : config.ornamentSizeMm * 0.52);

  const quotePresent = Boolean(config.quoteText.trim());
  const datePresent = Boolean(config.dateText.trim());

  const bottomAnchor = innerBottom - (config.showPortrait ? innerH * 0.05 : innerH * 0.14);
  const quoteY = bottomAnchor;
  const dateY = quotePresent ? quoteY - config.quoteSizeMm * 1.45 - 1.5 : quoteY;
  const nameY = datePresent ? dateY - config.dateSizeMm * 1.35 - 2.2 : dateY;
  const dedY = nameY - config.nameSizeMm * 0.96 - 2.2;

  // Portrait box sits cleanly between ornament and dedication
  const portraitTopLimit = ornamentY + (config.ornament === 'none' ? 3 : config.ornamentSizeMm * 0.65 + 2.5);
  const portraitBottomLimit = dedY - config.dedicationSizeMm * 1.05 - 2.5;
  const availPortraitH = Math.max(18, portraitBottomLimit - portraitTopLimit);
  const portraitH = config.showPortrait
    ? Math.max(16, Math.min(availPortraitH, innerH * (config.portraitHeightPct / 100)))
    : 0;
  const portraitW = Math.min(innerMaxW * 0.84, portraitH * 0.84);
  const portraitCy = (portraitTopLimit + portraitBottomLimit) / 2;
  const portraitX = cx - portraitW / 2;
  const portraitY = portraitCy - portraitH / 2;

  // Generate vector text paths (true outlines via opentype.js + RTL visual order!)
  const titlePath = textToSvgPath(titleFont, config.bookType, {
    fontSizeMm: config.titleSizeMm,
    x: cx,
    y: titleY,
    align: 'center',
    maxWidthMm: innerMaxW,
  });

  const dedPath = textToSvgPath(bodyFont, config.dedicationLine, {
    fontSizeMm: config.dedicationSizeMm,
    x: cx,
    y: dedY,
    align: 'center',
    maxWidthMm: innerMaxW,
  });

  const namePath = textToSvgPath(titleFont, config.nameText, {
    fontSizeMm: config.nameSizeMm,
    x: cx,
    y: nameY,
    align: 'center',
    maxWidthMm: innerMaxW,
  });

  const datePath = textToSvgPath(bodyFont, config.dateText, {
    fontSizeMm: config.dateSizeMm,
    x: cx,
    y: dateY,
    align: 'center',
    maxWidthMm: innerMaxW,
  });

  const quotePath = textToSvgPath(bodyFont, config.quoteText, {
    fontSizeMm: config.quoteSizeMm,
    x: cx,
    y: quoteY,
    align: 'center',
    maxWidthMm: innerMaxW,
  });

  // Frame & Ornament vector shapes translated to (coverX, coverY)
  const frameLocal = generateFramePaths(config.frameStyle, w, h, inset);
  const ornament = generateOrnamentPaths(config.ornament, cx, ornamentY, config.ornamentSizeMm);
  const portraitBorderPath =
    config.showPortrait && config.showPortraitBorder
      ? getPortraitMaskSvgPath(config.portraitMask, cx, portraitCy, portraitW + 1.8, portraitH + 1.8)
      : '';

  // Optional spine strip text (rotated 90deg along spine height)
  const spineCenterX = coverX + w + spineGap + spineW / 2;
  const spineCenterY = coverY + h / 2;
  const spineTextValue = config.spineText.trim() || `${config.bookType} · ${config.nameText}`.trim();
  const spineTextPath = config.includeSpine
    ? textToSvgPath(titleFont, spineTextValue, {
        fontSizeMm: Math.min(spineW * 0.42, 7.2),
        x: spineCenterX,
        y: spineCenterY,
        align: 'center',
        verticalAlign: 'middle',
        maxWidthMm: h * 0.72,
      })
    : null;

  // Build DXF (Y-axis flipped)
  const dxf = new DxfWriter();
  const coverRectD = `M ${n(coverX)} ${n(coverY)} L ${n(coverX + w)} ${n(coverY)} L ${n(coverX + w)} ${n(coverY + h)} L ${n(coverX)} ${n(coverY + h)} Z`;
  dxf.addSvgPath(coverRectD, config.includeJigCut ? 'CUT' : 'SCORE', totalH, 4);
  if (config.includeJigCut) {
    const outerJigD = `M 0 0 L ${n(totalW)} 0 L ${n(totalW)} ${n(totalH)} L 0 ${n(totalH)} Z`;
    dxf.addSvgPath(outerJigD, 'CUT', totalH, 4);
  }
  const shiftPathToCover = (d: string) =>
    coverX === 0 && coverY === 0 ? d : translateSvgPathSimple(d, coverX, coverY);

  const framePathsGlobal = frameLocal.paths.map(shiftPathToCover);
  const frameFillsGlobal = (frameLocal.fillPaths ?? []).map(shiftPathToCover);

  for (const fp of [...framePathsGlobal, ...frameFillsGlobal]) {
    dxf.addSvgPath(fp, 'ENGRAVE', totalH, 8);
  }
  for (const op of [...ornament.paths, ...(ornament.fillPaths ?? [])]) {
    dxf.addSvgPath(op, 'ENGRAVE', totalH, 8);
  }
  if (portraitBorderPath) {
    dxf.addSvgPath(portraitBorderPath, 'ENGRAVE', totalH, 10);
  }
  for (const tp of [titlePath.d, dedPath.d, namePath.d, datePath.d, quotePath.d]) {
    if (tp) dxf.addSvgPath(tp, 'ENGRAVE', totalH, 6);
  }
  if (config.includeSpine) {
    const spineX = coverX + w + spineGap;
    dxf.addSvgPath(
      `M ${n(spineX)} ${n(coverY)} L ${n(spineX + spineW)} ${n(coverY)} L ${n(spineX + spineW)} ${n(coverY + h)} L ${n(spineX)} ${n(coverY + h)} Z`,
      config.includeJigCut ? 'CUT' : 'SCORE',
      totalH,
      4
    );
  }

  // Helper to serialize layer groups
  const strokeW = Math.max(0.18, config.frameStrokeMm);
  const buildSvgDoc = (mode: 'laser' | 'preview' | 'engrave'): string => {
    const isLaser = mode !== 'preview';
    const isWire = Boolean(options?.wireframe && mode === 'preview');
    const hexUpper = material.engraveHex.toUpperCase();
    const isGoldFoil =
      !isLaser && !isWire && (hexUpper === '#E5B94C' || hexUpper === '#D4A438' || hexUpper === '#F0C75E' || hexUpper.startsWith('#E') || hexUpper.startsWith('#D9') || hexUpper.startsWith('#C9'));
    const isSilverFoil =
      !isLaser && !isWire && !isGoldFoil && (hexUpper === '#E2E8F0' || hexUpper === '#CBD5E1' || hexUpper === '#F1F5F9' || hexUpper === '#DCE3EC');
    const foilPaint = isGoldFoil
      ? 'url(#cw-gold-foil)'
      : isSilverFoil
      ? 'url(#cw-silver-foil)'
      : material.engraveHex;
    const engraveColor = isLaser || isWire ? '#000000' : foilPaint;
    const scoreColor = '#0000FF';
    const cutColor = '#FF0000';
    const portraitUrl = isLaser || isWire ? portraitLaserDataUrl : portraitPreviewDataUrl;

    const frameStrokeAttrs = `fill="none" stroke="${engraveColor}" stroke-width="${n(strokeW)}" stroke-linecap="round" stroke-linejoin="round"`;
    const frameFillAttrs = isWire
      ? `fill="none" stroke="${engraveColor}" stroke-width="${n(strokeW)}"`
      : `fill="${engraveColor}" stroke="none"`;

    const bgBlock =
      !isLaser && !isWire
        ? `
  <defs>
    <linearGradient id="cw-cover-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${material.secondaryHex}" />
      <stop offset="55%" stop-color="${material.baseHex}" />
      <stop offset="100%" stop-color="${material.baseHex}" />
    </linearGradient>
    <linearGradient id="cw-gold-foil" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6DF93" />
      <stop offset="32%" stop-color="#D4A438" />
      <stop offset="58%" stop-color="#FCEBB6" />
      <stop offset="100%" stop-color="#B88326" />
    </linearGradient>
    <linearGradient id="cw-silver-foil" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" />
      <stop offset="45%" stop-color="#CBD5E1" />
      <stop offset="72%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#94A3B8" />
    </linearGradient>
    <linearGradient id="cw-spine-shadow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.0" />
      <stop offset="65%" stop-color="#000000" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.48" />
    </linearGradient>
    <filter id="cw-leather" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0" in="noise" result="grain"/>
      <feComposite operator="over" in="grain" in2="SourceGraphic"/>
    </filter>
  </defs>
  <!-- Subtle cream/gilded page block peeking on left outer edge (Hebrew books open L->R) -->
  <rect x="${n(coverX - 1.9)}" y="${n(coverY + 2)}" width="2.4" height="${n(h - 4)}" rx="0.6" fill="#EFE9D8" stroke="#D1C7B2" stroke-width="0.25" />
  <rect x="${n(coverX - 1.1)}" y="${n(coverY + 2)}" width="0.5" height="${n(h - 4)}" fill="#DFD5BF" />
  <rect x="${n(coverX)}" y="${n(coverY)}" width="${n(w)}" height="${n(h)}" rx="2.2" fill="url(#cw-cover-grad)" />
  <rect x="${n(coverX)}" y="${n(coverY)}" width="${n(w)}" height="${n(h)}" rx="2.2" fill="url(#cw-cover-grad)" opacity="0.28" filter="url(#cw-leather)" />
  <!-- Spine crease on right side (Hebrew books open from left-to-right; spine is on the right edge) -->
  <rect x="${n(coverX + w - 9)}" y="${n(coverY)}" width="9" height="${n(h)}" rx="1" fill="url(#cw-spine-shadow)" />
  <line x1="${n(coverX + w - 8)}" y1="${n(coverY + 1)}" x2="${n(coverX + w - 8)}" y2="${n(coverY + h - 1)}" stroke="#000000" stroke-opacity="0.35" stroke-width="0.6" />
  <rect x="${n(coverX + 1.8)}" y="${n(coverY + 1.8)}" width="${n(w - 3.6)}" height="${n(h - 3.6)}" rx="1.6" fill="none" stroke="${material.stitchHex}" stroke-width="0.38" stroke-dasharray="1.6 1.1" opacity="0.85" />
  ${
    config.includeSpine
      ? `<rect x="${n(coverX + w + spineGap)}" y="${n(coverY)}" width="${n(spineW)}" height="${n(h)}" rx="1.4" fill="url(#cw-cover-grad)" />
         <rect x="${n(coverX + w + spineGap + 1.4)}" y="${n(coverY + 1.4)}" width="${n(spineW - 2.8)}" height="${n(h - 2.8)}" rx="1" fill="none" stroke="${material.stitchHex}" stroke-width="0.35" stroke-dasharray="1.4 1.1" opacity="0.7" />`
      : ''
  }`
        : isWire
        ? `<rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="#FFFFFF" />`
        : '';

    const cutJigLayer = config.includeJigCut
      ? `<g id="layer-jig-cut">
    <rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="none" stroke="${cutColor}" stroke-width="0.25" />
    <rect x="${n(coverX)}" y="${n(coverY)}" width="${n(w)}" height="${n(h)}" rx="1.5" fill="none" stroke="${cutColor}" stroke-width="0.25" />
    ${
      config.includeSpine
        ? `<rect x="${n(coverX + w + spineGap)}" y="${n(coverY)}" width="${n(spineW)}" height="${n(h)}" rx="1.2" fill="none" stroke="${cutColor}" stroke-width="0.25" />`
        : ''
    }
  </g>`
      : isLaser || isWire
      ? `<g id="layer-score">
    <rect x="${n(coverX)}" y="${n(coverY)}" width="${n(w)}" height="${n(h)}" rx="1.5" fill="none" stroke="${scoreColor}" stroke-width="0.22" stroke-dasharray="2 1.2" />
    ${
      config.includeSpine
        ? `<rect x="${n(coverX + w + spineGap)}" y="${n(coverY)}" width="${n(spineW)}" height="${n(h)}" rx="1.2" fill="none" stroke="${scoreColor}" stroke-width="0.22" stroke-dasharray="2 1.2" />`
        : ''
    }
  </g>`
      : '';

    const portraitMarkup =
      config.showPortrait && portraitUrl
        ? `<image href="${portraitUrl}" x="${n(portraitX)}" y="${n(portraitY)}" width="${n(portraitW)}" height="${n(portraitH)}" preserveAspectRatio="none" />`
        : '';

    const textPaths = [titlePath.d, dedPath.d, namePath.d, datePath.d, quotePath.d].filter(Boolean);
    const spineMarkup =
      config.includeSpine && spineTextPath?.d
        ? `<g transform="rotate(90 ${n(spineCenterX)} ${n(spineCenterY)})">
      <path d="${spineTextPath.d}" ${frameFillAttrs} />
    </g>`
        : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW)}mm" height="${n(totalH)}mm" viewBox="0 0 ${n(totalW)} ${n(totalH)}">
  <title>${escapeXml(`${config.bookType} - ${config.nameText} (CraftOpen)`)}</title>
  ${bgBlock}
  ${mode==='engrave'?'':cutJigLayer}
  <g id="layer-engrave">
    ${framePathsGlobal.map((d) => `<path d="${d}" ${frameStrokeAttrs} />`).join('\n    ')}
    ${frameFillsGlobal.map((d) => `<path d="${d}" ${frameFillAttrs} />`).join('\n    ')}
    ${ornament.paths.map((d) => `<path d="${d}" ${frameStrokeAttrs} />`).join('\n    ')}
    ${(ornament.fillPaths ?? []).map((d) => `<path d="${d}" ${frameFillAttrs} />`).join('\n    ')}
    ${portraitMarkup}
    ${portraitBorderPath ? `<path d="${portraitBorderPath}" ${frameStrokeAttrs} />` : ''}
    ${textPaths.map((d) => `<path d="${d}" ${frameFillAttrs} />`).join('\n    ')}
    ${spineMarkup}
  </g>
</svg>`;
  };

  return {
    svgLaser: buildSvgDoc('laser'),
    svgEngrave: buildSvgDoc('engrave'),
    svgPreview: buildSvgDoc('preview'),
    dxf: dxf.toString(),
    totalWidthMm: totalW,
    totalHeightMm: totalH,
    coverOffsetX: coverX,
    coverOffsetY: coverY,
  };
}

/**
 * Simple helper translating absolute SVG coordinates (used only on our own
 * generated frame paths, which exclusively emit absolute M/L/Q/C/A/Z commands).
 */
function translateSvgPathSimple(d: string, dx: number, dy: number): string {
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

function rasterizeSvgToImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Exports crisp 300-DPI monochrome raster PNG of the cover for LightBurn / xTool image engraving.
 */
export async function renderLaserPng300Dpi(
  svgLaser: string,
  widthMm: number,
  heightMm: number
): Promise<string> {
  const dpi = 300;
  const pxW = Math.min(2800, Math.max(400, Math.round((widthMm / 25.4) * dpi)));
  const pxH = Math.min(3600, Math.max(400, Math.round((heightMm / 25.4) * dpi)));
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, pxW, pxH);
  const img = await rasterizeSvgToImage(svgLaser);
  ctx.drawImage(img, 0, 0, pxW, pxH);
  return canvas.toDataURL('image/png');
}

/**
 * Renders a studio-lit, WhatsApp-ready client approval mockup PNG showing the
 * book cover standing softly on a warm alabaster surface with realistic depth.
 */
export async function renderClientMockupPng(
  config: SiddurConfig,
  svgPreview: string,
  totalW: number,
  totalH: number
): Promise<string> {
  const outW = 1080;
  const outH = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;

  // Studio alabaster gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, outW, outH);
  bg.addColorStop(0, '#F5F3EE');
  bg.addColorStop(0.5, '#EDE9E1');
  bg.addColorStop(1, '#DFD8CC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, outW, outH);

  // Subtle decorative spotlight halo
  const halo = ctx.createRadialGradient(outW / 2, outH * 0.44, 60, outW / 2, outH * 0.44, 520);
  halo.addColorStop(0, 'rgba(255,255,255,0.85)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, outW, outH);

  // Fit book SVG neatly in center
  const img = await rasterizeSvgToImage(svgPreview);
  const maxBookW = 760;
  const maxBookH = 960;
  const scale = Math.min(maxBookW / totalW, maxBookH / totalH);
  const drawW = totalW * scale;
  const drawH = totalH * scale;
  const dx = (outW - drawW) / 2;
  const dy = (outH - drawH) / 2 - 30;

  // Soft studio contact shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetX = -14;
  ctx.shadowOffsetY = 28;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(dx + 6, dy + 8, drawW - 12, drawH - 12);
  ctx.restore();

  // Simulated cream page edges peeking on left side (Hebrew book)
  ctx.fillStyle = '#EFE9DC';
  ctx.fillRect(dx - 16, dy + 10, 20, drawH - 20);
  ctx.fillStyle = '#D6CEBD';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(dx - 14 + i * 4, dy + 10, 1.5, drawH - 20);
  }

  // Draw the book cover SVG
  ctx.drawImage(img, dx, dy, drawW, drawH);

  // Bottom studio label card (RTL Hebrew)
  const mat = getMaterial(config.materialId);
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 32px "Heebo", sans-serif';
  ctx.fillText(`הדמיה לאישור לקוח — ${config.bookType} אישי`, outW / 2, outH - 118);

  ctx.fillStyle = '#475569';
  ctx.font = '400 22px "Heebo", sans-serif';
  ctx.fillText(
    `${config.widthMm}×${config.heightMm} מ״מ · ${mat.label} · ${config.nameText}`,
    outW / 2,
    outH - 76
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 16px "Heebo", sans-serif';
  ctx.fillText('נוצר בחינם ב-CraftOpen (יוצר פתוח · קוד פתוח MIT)', outW / 2, outH - 42);

  return canvas.toDataURL('image/png');
}
