import QRCode from 'qrcode';
import { DxfWriter } from './dxfExport';
import { loadFont, textToSvgPath } from './fontEngine';

export type QrMode = 'url' | 'whatsapp' | 'wifi' | 'vcard' | 'text';
export type QrDotStyle = 'square' | 'rounded' | 'circle';

export interface QrConfig {
  mode: QrMode;
  url: string;
  waPhone: string;
  waMessage: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: 'WPA' | 'WEP' | 'nopass';
  vcardName: string;
  vcardPhone: string;
  vcardEmail: string;
  freeText: string;
  sizeMm: number;
  quietZoneModules: number;
  dotStyle: QrDotStyle;
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
  caption: string;
  fontId: string;
  addPlaqueCut: boolean;
  cornerRadiusMm: number;
}

export interface QrResult {
  payload: string;
  moduleCount: number;
  totalWidthMm: number;
  totalHeightMm: number;
  svgLaser: string;
  svgPreview: string;
  dxf: string;
}

function n(v: number): string {
  return (Math.round(v * 1000) / 1000).toString();
}

export function buildQrPayload(cfg: QrConfig): string {
  switch (cfg.mode) {
    case 'url':
      return cfg.url.trim() || 'https://github.com';
    case 'whatsapp': {
      const digits = cfg.waPhone.replace(/\D/g, '').replace(/^0/, '972');
      const msg = cfg.waMessage.trim() ? `?text=${encodeURIComponent(cfg.waMessage.trim())}` : '';
      return `https://wa.me/${digits || '972500000000'}${msg}`;
    }
    case 'wifi':
      return `WIFI:T:${cfg.wifiSecurity};S:${cfg.wifiSsid.trim() || 'MyWiFi'};P:${cfg.wifiPassword.trim()};;`;
    case 'vcard':
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${cfg.vcardName.trim() || 'שם מלא'}`,
        cfg.vcardPhone.trim() ? `TEL:${cfg.vcardPhone.trim()}` : '',
        cfg.vcardEmail.trim() ? `EMAIL:${cfg.vcardEmail.trim()}` : '',
        'END:VCARD',
      ]
        .filter(Boolean)
        .join('\n');
    case 'text':
      return cfg.freeText.trim() || 'CraftOpen';
  }
}

export async function generateVectorQr(config: QrConfig): Promise<QrResult> {
  const payload = buildQrPayload(config);
  const qr = QRCode.create(payload, { errorCorrectionLevel: config.errorCorrection });
  const modules = qr.modules;
  const count = modules.size;
  const qz = Math.max(1, Math.min(6, config.quietZoneModules));
  const totalModules = count + qz * 2;
  const qrSize = Math.max(25, Math.min(200, config.sizeMm));
  const cell = qrSize / totalModules;

  const captionOn = Boolean(config.caption.trim());
  const plaquePad = config.addPlaqueCut ? 6 : 0;
  const captionSpace = captionOn ? Math.max(12, qrSize * 0.22) : 0;
  const totalW = qrSize + plaquePad * 2;
  const totalH = qrSize + plaquePad * 2 + captionSpace;
  const ox = plaquePad;
  const oy = plaquePad;

  const moduleShapes: string[] = [];
  const dxf = new DxfWriter();

  if (config.addPlaqueCut) {
    const r = Math.min(config.cornerRadiusMm, totalW * 0.2);
    dxf.addRect(0, 0, totalW, totalH, 'CUT');
    void r;
  }

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!modules.get(row, col)) continue;
      const mx = ox + (col + qz) * cell;
      const my = oy + (row + qz) * cell;

      if (config.dotStyle === 'circle') {
        const cx = mx + cell / 2;
        const cy = my + cell / 2;
        const r = cell * 0.44;
        moduleShapes.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" />`);
        dxf.addCircle(cx, totalH - cy, r, 'ENGRAVE');
      } else if (config.dotStyle === 'rounded') {
        const cr = cell * 0.28;
        moduleShapes.push(
          `<rect x="${n(mx)}" y="${n(my)}" width="${n(cell)}" height="${n(cell)}" rx="${n(cr)}" />`
        );
        dxf.addRect(mx, totalH - (my + cell), cell, cell, 'ENGRAVE');
      } else {
        moduleShapes.push(
          `<rect x="${n(mx)}" y="${n(my)}" width="${n(cell + 0.01)}" height="${n(cell + 0.01)}" />`
        );
        dxf.addRect(mx, totalH - (my + cell), cell, cell, 'ENGRAVE');
      }
    }
  }

  let captionPathD = '';
  if (captionOn) {
    const font = await loadFont(config.fontId);
    const tp = textToSvgPath(font, config.caption.trim(), {
      fontSizeMm: Math.min(9.5, Math.max(4.5, captionSpace * 0.56)),
      x: totalW / 2,
      y: oy + qrSize + captionSpace * 0.48,
      align: 'center',
      verticalAlign: 'middle',
      maxWidthMm: qrSize,
    });
    captionPathD = tp.d;
    if (captionPathD) dxf.addSvgPath(captionPathD, 'ENGRAVE', totalH, 6);
  }

  const buildSvg = (isLaser: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW)}mm" height="${n(totalH)}mm" viewBox="0 0 ${n(totalW)} ${n(totalH)}">
  <title>CraftOpen Vector QR (${n(totalW)}x${n(totalH)}mm)</title>
  <rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="#FFFFFF" ${
    config.addPlaqueCut
      ? `rx="${n(config.cornerRadiusMm)}" stroke="#FF0000" stroke-width="${isLaser ? '0.2' : '0.55'}"`
      : ''
  } />
  <g id="layer-engrave" fill="#000000" stroke="none">
    ${moduleShapes.join('\n    ')}
    ${captionPathD ? `<path d="${captionPathD}" />` : ''}
  </g>
</svg>`;

  return {
    payload,
    moduleCount: count,
    totalWidthMm: Math.round(totalW * 10) / 10,
    totalHeightMm: Math.round(totalH * 10) / 10,
    svgLaser: buildSvg(true),
    svgPreview: buildSvg(false),
    dxf: dxf.toString(),
  };
}
