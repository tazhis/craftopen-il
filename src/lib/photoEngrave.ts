export type EngraveAlgorithm = 'atkinson' | 'jarvis' | 'floyd' | 'lineart' | 'threshold';
export type PortraitMask = 'vignette-oval' | 'oval' | 'circle' | 'arch' | 'rounded-rect' | 'shield';

export interface PortraitParams {
  algorithm: EngraveAlgorithm;
  mask: PortraitMask;
  brightness: number; // -100..100
  contrast: number;   // -100..100
  gamma: number;      // 0.4..2.5
  sharpness: number;  // 0..100
  threshold: number;  // 0..255
  invert: boolean;
  zoom: number;       // 0.5..3
  panX: number;       // -100..100
  panY: number;       // -100..100
  dpi: number;        // 150 preview / 300 export
}

export const DEFAULT_PORTRAIT_PARAMS: PortraitParams = {
  algorithm: 'atkinson',
  mask: 'vignette-oval',
  brightness: 6,
  contrast: 18,
  gamma: 1.0,
  sharpness: 25,
  threshold: 128,
  invert: true, // On dark faux leather gold/silver reveal, bright photo areas engrave!
  zoom: 1.0,
  panX: 0,
  panY: 0,
  dpi: 150,
};

export interface PortraitResult {
  previewDataUrl: string;
  laserMonoDataUrl: string;
  pixelWidth: number;
  pixelHeight: number;
}

export const ALGORITHM_OPTIONS: Array<{ id: EngraveAlgorithm; label: string; desc: string }> = [
  { id: 'atkinson', label: 'Atkinson (חד ומומלץ)', desc: 'שומר על פרטי פנים בהירים וניגודיות מעולה על דמוי עור' },
  { id: 'jarvis', label: 'Jarvis (רך ומפורט)', desc: 'הצללה חלקה מאוד לדיוקנאות ברזולוציה גבוהה' },
  { id: 'floyd', label: 'Floyd-Steinberg', desc: 'קלאסי עם טווח גוונים מאוזן' },
  { id: 'lineart', label: 'קווי מתאר (Line Art)', desc: 'זיהוי קצוות Sobel+Threshold לחריטת קווים נקייה' },
  { id: 'threshold', label: 'חותמת (שחור/לבן)', desc: 'דו-גוני חד לסמלים, לוגו וצלליות' },
];

export const MASK_OPTIONS: Array<{ id: PortraitMask; label: string }> = [
  { id: 'vignette-oval', label: 'אליפסה רכה' },
  { id: 'oval', label: 'אליפסה חדה' },
  { id: 'arch', label: 'קשת' },
  { id: 'circle', label: 'עיגול' },
  { id: 'rounded-rect', label: 'מלבן מעוגל' },
  { id: 'shield', label: 'מגן' },
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Generates clean, high-contrast illustrated sample portrait canvases so users
 * can test dithering, line-art, and masks instantly before uploading a photo.
 */
export function createSamplePortrait(kind: 'bar-mitzvah' | 'couple'): HTMLCanvasElement {
  const w = 480;
  const h = 580;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Soft studio backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.48, w * 0.68);
  bg.addColorStop(0, '#475569');
  bg.addColorStop(0.65, '#1e293b');
  bg.addColorStop(1, '#090d16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (kind === 'bar-mitzvah') {
    // Shoulders & suit jacket
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(45, h);
    ctx.quadraticCurveTo(60, 410, 185, 382);
    ctx.lineTo(295, 382);
    ctx.quadraticCurveTo(420, 410, 435, h);
    ctx.closePath();
    ctx.fill();

    // Subtle jacket highlight lapel
    const lapelGrad = ctx.createLinearGradient(160, 380, 320, 520);
    lapelGrad.addColorStop(0, '#334155');
    lapelGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = lapelGrad;
    ctx.beginPath();
    ctx.moveTo(188, 384);
    ctx.lineTo(240, 505);
    ctx.lineTo(155, 520);
    ctx.lineTo(148, 420);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(292, 384);
    ctx.lineTo(240, 505);
    ctx.lineTo(325, 520);
    ctx.lineTo(332, 420);
    ctx.closePath();
    ctx.fill();

    // Tallit-inspired subtle light stripe collar
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(192, 382);
    ctx.lineTo(240, 495);
    ctx.lineTo(288, 382);
    ctx.closePath();
    ctx.fill();

    // Tie
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(230, 405);
    ctx.lineTo(250, 405);
    ctx.lineTo(255, 480);
    ctx.lineTo(240, 500);
    ctx.lineTo(225, 480);
    ctx.closePath();
    ctx.fill();

    // Neck
    const neckGrad = ctx.createLinearGradient(205, 340, 275, 410);
    neckGrad.addColorStop(0, '#cbd5e1');
    neckGrad.addColorStop(0.5, '#e2e8f0');
    neckGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = neckGrad;
    ctx.fillRect(208, 330, 64, 72);

    // Shadow under chin
    ctx.fillStyle = 'rgba(15,23,42,0.32)';
    ctx.beginPath();
    ctx.ellipse(240, 342, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head base with sculptural shading
    const faceGrad = ctx.createRadialGradient(218, 220, 18, 240, 245, 118);
    faceGrad.addColorStop(0, '#f8fafc');
    faceGrad.addColorStop(0.55, '#d5dde7');
    faceGrad.addColorStop(1, '#8595aa');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.ellipse(240, 248, 86, 108, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(152, 250, 14, 24, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(328, 250, 14, 24, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(154, 232);
    ctx.quadraticCurveTo(148, 138, 240, 132);
    ctx.quadraticCurveTo(332, 138, 326, 232);
    ctx.quadraticCurveTo(310, 178, 260, 172);
    ctx.quadraticCurveTo(212, 170, 174, 198);
    ctx.closePath();
    ctx.fill();

    // Kippah with ornate rim
    const kipGrad = ctx.createRadialGradient(232, 118, 8, 240, 128, 72);
    kipGrad.addColorStop(0, '#f8fafc');
    kipGrad.addColorStop(0.65, '#cbd5e1');
    kipGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = kipGrad;
    ctx.beginPath();
    ctx.ellipse(240, 134, 62, 32, 0, Math.PI, 0, false);
    ctx.quadraticCurveTo(240, 148, 178, 134);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(240, 132, 60, 14, 0, 0, Math.PI);
    ctx.stroke();

    // Eyebrows
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(186, 224);
    ctx.quadraticCurveTo(206, 214, 224, 222);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 222);
    ctx.quadraticCurveTo(274, 214, 294, 224);
    ctx.stroke();

    // Eyes
    const drawEye = (ex: number, ey: number) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(ex - 3, ey - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    };
    drawEye(205, 240);
    drawEye(275, 240);

    // Nose highlight & shadow
    ctx.strokeStyle = 'rgba(71,85,105,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(240, 238);
    ctx.quadraticCurveTo(244, 268, 232, 282);
    ctx.quadraticCurveTo(240, 288, 252, 282);
    ctx.stroke();

    // Warm gentle smile
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(210, 304);
    ctx.quadraticCurveTo(240, 326, 270, 304);
    ctx.stroke();
    ctx.fillStyle = 'rgba(248,250,252,0.55)';
    ctx.beginPath();
    ctx.ellipse(240, 317, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Wedding couple silhouette-portrait
    // Groom (left)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(30, h);
    ctx.quadraticCurveTo(50, 392, 165, 372);
    ctx.lineTo(235, 392);
    ctx.lineTo(235, h);
    ctx.closePath();
    ctx.fill();

    // Bride (right - bright gown)
    const gownGrad = ctx.createLinearGradient(235, 360, 420, h);
    gownGrad.addColorStop(0, '#f8fafc');
    gownGrad.addColorStop(0.7, '#cbd5e1');
    gownGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = gownGrad;
    ctx.beginPath();
    ctx.moveTo(225, h);
    ctx.quadraticCurveTo(235, 395, 290, 372);
    ctx.quadraticCurveTo(380, 378, 435, h);
    ctx.closePath();
    ctx.fill();

    // Veil behind bride
    ctx.fillStyle = 'rgba(241,245,249,0.28)';
    ctx.beginPath();
    ctx.ellipse(322, 260, 92, 140, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Groom head
    const gGrad = ctx.createRadialGradient(168, 215, 14, 180, 232, 85);
    gGrad.addColorStop(0, '#f8fafc');
    gGrad.addColorStop(0.6, '#cbd5e1');
    gGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.ellipse(178, 236, 62, 78, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(176, 178, 60, 30, -0.08, Math.PI, 0);
    ctx.fill();
    // Groom kippah
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(174, 152, 34, 14, -0.06, Math.PI, 0);
    ctx.fill();
    // Groom shirt V
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(154, 370);
    ctx.lineTo(182, 432);
    ctx.lineTo(208, 375);
    ctx.closePath();
    ctx.fill();

    // Bride head
    const bGrad = ctx.createRadialGradient(294, 240, 14, 304, 256, 82);
    bGrad.addColorStop(0, '#ffffff');
    bGrad.addColorStop(0.6, '#dbe4ef');
    bGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(305, 258, 58, 72, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Bride hair
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(306, 238, 62, Math.PI * 0.95, Math.PI * 2.08);
    ctx.lineTo(368, 340);
    ctx.quadraticCurveTo(335, 315, 325, 270);
    ctx.quadraticCurveTo(300, 212, 248, 256);
    ctx.closePath();
    ctx.fill();
    // Simple expressive features
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    // Groom eyes & smile
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(162, 232, 4.5, 0, Math.PI * 2);
    ctx.arc(198, 230, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(164, 272);
    ctx.quadraticCurveTo(184, 286, 202, 270);
    ctx.stroke();
    // Bride eyes & smile
    ctx.beginPath();
    ctx.arc(286, 256, 4.2, 0, Math.PI * 2);
    ctx.arc(320, 258, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(286, 294);
    ctx.quadraticCurveTo(303, 308, 320, 294);
    ctx.stroke();
  }

  return canvas;
}

function maskAlpha(mask: PortraitMask, nx: number, ny: number): number {
  // nx, ny normalized in [-1, 1]
  switch (mask) {
    case 'circle': {
      const r = Math.hypot(nx, ny);
      return r <= 0.94 ? 1 : r >= 0.99 ? 0 : (0.99 - r) / 0.05;
    }
    case 'oval': {
      const d = Math.hypot(nx / 0.94, ny / 0.96);
      return d <= 1 ? 1 : 0;
    }
    case 'vignette-oval': {
      const d = Math.hypot(nx / 0.96, ny / 0.96);
      if (d <= 0.64) return 1;
      if (d >= 0.99) return 0;
      const t = (0.99 - d) / 0.35;
      return t * t * (3 - 2 * t);
    }
    case 'arch': {
      if (Math.abs(nx) > 0.94 || ny > 0.96) return 0;
      if (ny < -0.1) {
        const dy = (ny + 0.1) / 0.86;
        const d = Math.hypot(nx / 0.94, dy);
        return d <= 1 ? 1 : 0;
      }
      return 1;
    }
    case 'rounded-rect': {
      const rx = 0.94;
      const ry = 0.96;
      const cr = 0.24;
      const qx = Math.max(Math.abs(nx) - (rx - cr), 0);
      const qy = Math.max(Math.abs(ny) - (ry - cr), 0);
      return Math.hypot(qx, qy) <= cr ? 1 : 0;
    }
    case 'shield': {
      if (Math.abs(nx) > 0.94 || ny < -0.94) return 0;
      if (ny <= 0.05) return 1;
      const t = (ny - 0.05) / 0.91;
      const halfW = 0.94 * (1 - t * t * 0.98);
      return Math.abs(nx) <= halfW ? 1 : 0;
    }
  }
}

export function getPortraitMaskSvgPath(mask: PortraitMask, cx: number, cy: number, w: number, h: number): string {
  const rx = w / 2;
  const ry = h / 2;
  const x0 = cx - rx;
  const y0 = cy - ry;
  const x1 = cx + rx;
  const y1 = cy + ry;
  switch (mask) {
    case 'circle': {
      const r = Math.min(rx, ry);
      return `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
    }
    case 'oval':
    case 'vignette-oval':
      return `M ${x0} ${cy} A ${rx} ${ry} 0 1 0 ${x1} ${cy} A ${rx} ${ry} 0 1 0 ${x0} ${cy} Z`;
    case 'arch': {
      const archY = y0 + ry * 0.9;
      return `M ${x0} ${y1} L ${x0} ${archY} A ${rx} ${ry * 0.9} 0 0 1 ${x1} ${archY} L ${x1} ${y1} Z`;
    }
    case 'rounded-rect': {
      const cr = Math.min(rx, ry) * 0.24;
      return `M ${x0 + cr} ${y0} L ${x1 - cr} ${y0} Q ${x1} ${y0} ${x1} ${y0 + cr} L ${x1} ${y1 - cr} Q ${x1} ${y1} ${x1 - cr} ${y1} L ${x0 + cr} ${y1} Q ${x0} ${y1} ${x0} ${y1 - cr} L ${x0} ${y0 + cr} Q ${x0} ${y0} ${x0 + cr} ${y0} Z`;
    }
    case 'shield': {
      const midY = y0 + h * 0.52;
      return `M ${x0} ${y0} L ${x1} ${y0} L ${x1} ${midY} Q ${x1} ${y1 - h * 0.08} ${cx} ${y1} Q ${x0} ${y1 - h * 0.08} ${x0} ${midY} Z`;
    }
  }
}

export function processPortraitForLaser(
  source: HTMLImageElement | HTMLCanvasElement,
  widthMm: number,
  heightMm: number,
  params: PortraitParams,
  tintHex: string
): PortraitResult {
  const dpi = Math.max(72, Math.min(350, params.dpi));
  const pxW = Math.max(80, Math.min(900, Math.round((widthMm / 25.4) * dpi)));
  const pxH = Math.max(80, Math.min(900, Math.round((heightMm / 25.4) * dpi)));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = pxW;
  srcCanvas.height = pxH;
  const sCtx = srcCanvas.getContext('2d')!;
  sCtx.fillStyle = '#000000';
  sCtx.fillRect(0, 0, pxW, pxH);

  const srcW = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const coverScale = Math.max(pxW / Math.max(1, srcW), pxH / Math.max(1, srcH)) * params.zoom;
  const drawW = srcW * coverScale;
  const drawH = srcH * coverScale;
  const offsetX = (pxW - drawW) / 2 + (params.panX / 100) * pxW * 0.45;
  const offsetY = (pxH - drawH) / 2 + (params.panY / 100) * pxH * 0.45;
  sCtx.drawImage(source, offsetX, offsetY, drawW, drawH);

  const imgData = sCtx.getImageData(0, 0, pxW, pxH);
  const data = imgData.data;

  // Step 1: Grayscale + brightness / contrast / gamma
  const gray = new Float32Array(pxW * pxH);
  const cFactor = (259 * (params.contrast * 1.4 + 255)) / (255 * (259 - params.contrast * 1.4));
  const gammaInv = 1 / Math.max(0.25, params.gamma);

  for (let i = 0; i < pxW * pxH; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    let lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lum += params.brightness * 1.8;
    lum = cFactor * (lum - 128) + 128;
    lum = clamp255(lum);
    lum = 255 * Math.pow(lum / 255, gammaInv);
    gray[i] = params.invert ? lum : 255 - lum;
  }

  // Step 2: Optional mild unsharp mask
  if (params.sharpness > 0) {
    const amount = (params.sharpness / 100) * 1.25;
    const copy = new Float32Array(gray);
    for (let y = 1; y < pxH - 1; y++) {
      for (let x = 1; x < pxW - 1; x++) {
        const idx = y * pxW + x;
        const avg =
          (copy[idx - 1] + copy[idx + 1] + copy[idx - pxW] + copy[idx + pxW]) * 0.25;
        gray[idx] = clamp255(copy[idx] + (copy[idx] - avg) * amount);
      }
    }
  }

  // Step 3: Binary/Engrave mask intensity (255 = engrave mark, 0 = untouched cover)
  const out = new Uint8Array(pxW * pxH);

  if (params.algorithm === 'threshold') {
    const thr = params.threshold;
    for (let i = 0; i < gray.length; i++) {
      out[i] = gray[i] >= thr ? 255 : 0;
    }
  } else if (params.algorithm === 'lineart') {
    const thr = Math.max(18, Math.min(200, (params.threshold / 255) * 110 + 18));
    for (let y = 1; y < pxH - 1; y++) {
      for (let x = 1; x < pxW - 1; x++) {
        const i = y * pxW + x;
        const gx =
          -gray[i - pxW - 1] + gray[i - pxW + 1] -
          2 * gray[i - 1] + 2 * gray[i + 1] -
          gray[i + pxW - 1] + gray[i + pxW + 1];
        const gy =
          -gray[i - pxW - 1] - 2 * gray[i - pxW] - gray[i - pxW + 1] +
          gray[i + pxW - 1] + 2 * gray[i + pxW] + gray[i + pxW + 1];
        const mag = Math.hypot(gx, gy) * 0.36;
        // Blend subtle halftone shadow in very bright highlights for recognizable portraits
        out[i] = mag >= thr ? 255 : 0;
      }
    }
  } else {
    // Error-diffusion dithering: Atkinson, Jarvis, or Floyd-Steinberg
    const work = new Float32Array(gray);
    const addErr = (x: number, y: number, err: number, weight: number) => {
      if (x >= 0 && x < pxW && y >= 0 && y < pxH) {
        work[y * pxW + x] += err * weight;
      }
    };
    const thr = params.threshold;
    for (let y = 0; y < pxH; y++) {
      for (let x = 0; x < pxW; x++) {
        const idx = y * pxW + x;
        const oldVal = work[idx];
        const newVal = oldVal >= thr ? 255 : 0;
        out[idx] = newVal;
        const err = oldVal - newVal;

        if (params.algorithm === 'atkinson') {
          const w = 1 / 8;
          addErr(x + 1, y, err, w);
          addErr(x + 2, y, err, w);
          addErr(x - 1, y + 1, err, w);
          addErr(x, y + 1, err, w);
          addErr(x + 1, y + 1, err, w);
          addErr(x, y + 2, err, w);
        } else if (params.algorithm === 'floyd') {
          addErr(x + 1, y, err, 7 / 16);
          addErr(x - 1, y + 1, err, 3 / 16);
          addErr(x, y + 1, err, 5 / 16);
          addErr(x + 1, y + 1, err, 1 / 16);
        } else {
          // Jarvis-Judice-Ninke
          const d = 48;
          addErr(x + 1, y, err, 7 / d);
          addErr(x + 2, y, err, 5 / d);
          addErr(x - 2, y + 1, err, 3 / d);
          addErr(x - 1, y + 1, err, 5 / d);
          addErr(x, y + 1, err, 7 / d);
          addErr(x + 1, y + 1, err, 5 / d);
          addErr(x + 2, y + 1, err, 3 / d);
          addErr(x - 2, y + 2, err, 1 / d);
          addErr(x - 1, y + 2, err, 3 / d);
          addErr(x, y + 2, err, 5 / d);
          addErr(x + 1, y + 2, err, 3 / d);
          addErr(x + 2, y + 2, err, 1 / d);
        }
      }
    }
  }

  // Step 4: Render tinted preview PNG (gold/silver/burn on transparent) AND
  // laser-ready monochrome PNG (crisp black marks on transparent).
  const [tr, tg, tb] = parseHexRgb(tintHex);
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = pxW;
  previewCanvas.height = pxH;
  const pCtx = previewCanvas.getContext('2d')!;
  const pImg = pCtx.createImageData(pxW, pxH);

  const laserCanvas = document.createElement('canvas');
  laserCanvas.width = pxW;
  laserCanvas.height = pxH;
  const lCtx = laserCanvas.getContext('2d')!;
  const lImg = lCtx.createImageData(pxW, pxH);

  for (let y = 0; y < pxH; y++) {
    const ny = (y / Math.max(1, pxH - 1)) * 2 - 1;
    for (let x = 0; x < pxW; x++) {
      const nx = (x / Math.max(1, pxW - 1)) * 2 - 1;
      const idx = y * pxW + x;
      const m = maskAlpha(params.mask, nx, ny);
      const val = out[idx];
      const alpha = val > 0 ? Math.round(255 * m) : 0;

      // For soft vignette, stochastically keep dots outside core to stay laser-crisp
      const vignetteKeep =
        params.mask === 'vignette-oval'
          ? m >= 0.99 || ((x * 73 + y * 151) % 100) / 100 < m * m
          : m > 0;

      const p4 = idx * 4;
      pImg.data[p4] = tr;
      pImg.data[p4 + 1] = tg;
      pImg.data[p4 + 2] = tb;
      pImg.data[p4 + 3] = vignetteKeep ? alpha : 0;

      lImg.data[p4] = 0;
      lImg.data[p4 + 1] = 0;
      lImg.data[p4 + 2] = 0;
      lImg.data[p4 + 3] = vignetteKeep && val > 0 ? 255 : 0;
    }
  }

  pCtx.putImageData(pImg, 0, 0);
  lCtx.putImageData(lImg, 0, 0);

  return {
    previewDataUrl: previewCanvas.toDataURL('image/png'),
    laserMonoDataUrl: laserCanvas.toDataURL('image/png'),
    pixelWidth: pxW,
    pixelHeight: pxH,
  };
}
