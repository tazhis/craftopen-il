import * as THREE from 'three';
import { loadFont, textToSvgPath } from './fontEngine';
import { createTextGeometry3D, normalizeGeometry } from './svgToThreeShapes';
import type { MeshPart3D } from './export3d';

export type Keychain3DShape =
  | 'pill'
  | 'rounded-rect'
  | 'bubble'
  | 'star-of-david'
  | 'hamsa'
  | 'heart'
  | 'cloud';

export type Keychain3DIcon = 'none' | 'heart' | 'star' | 'star-of-david' | 'crown';

export const KEYCHAIN_3D_SHAPES: Array<{ id: Keychain3DShape; label: string }> = [
  { id: 'pill', label: 'כמוסה' },
  { id: 'rounded-rect', label: 'מלבן מעוגל' },
  { id: 'bubble', label: 'בועת שם צמודה' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'hamsa', label: 'חמסה' },
  { id: 'heart', label: 'לב' },
  { id: 'cloud', label: 'ענן' },
];

export const KEYCHAIN_3D_ICONS: Array<{ id: Keychain3DIcon; label: string }> = [
  { id: 'none', label: 'ללא' },
  { id: 'heart', label: 'לב' },
  { id: 'star', label: 'כוכב' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'crown', label: 'כתר' },
];

export interface Keychain3DConfig {
  shape: Keychain3DShape;
  text: string;
  fontId: string;
  fontSizeMm: number;
  widthMm: number;
  heightMm: number;
  baseThicknessMm: number;
  textHeightMm: number;
  textStyle: 'raised' | 'flush';
  addRim: boolean;
  rimWidthMm: number;
  holeDiameterMm: number;
  accentIcon?: Keychain3DIcon;
  baseColor: string;
  accentColor: string;
}

function makeMiniIconShape(icon: Keychain3DIcon, sizeMm: number): THREE.Shape | null {
  const s = sizeMm / 2;
  const shape = new THREE.Shape();
  switch (icon) {
    case 'none':
      return null;
    case 'heart':
      shape.moveTo(0, -s * 0.85);
      shape.bezierCurveTo(s * 0.98, -s * 0.30, s * 1.12, s * 0.56, s * 0.45, s * 0.84);
      shape.bezierCurveTo(s * 0.14, s * 0.96, 0, s * 0.62, 0, s * 0.46);
      shape.bezierCurveTo(0, s * 0.62, -s * 0.14, s * 0.96, -s * 0.45, s * 0.84);
      shape.bezierCurveTo(-s * 1.12, s * 0.56, -s * 0.98, -s * 0.30, 0, -s * 0.85);
      return shape;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? s : s * 0.44;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();
      return shape;
    case 'star-of-david':
      for (let i = 0; i < 12; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 6;
        const rr = i % 2 === 0 ? s : s * 0.58;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();
      return shape;
    case 'crown':
      shape.moveTo(-s * 0.88, -s * 0.56);
      shape.lineTo(-s * 0.98, s * 0.36);
      shape.lineTo(-s * 0.42, -s * 0.06);
      shape.lineTo(0, s * 0.68);
      shape.lineTo(s * 0.42, -s * 0.06);
      shape.lineTo(s * 0.98, s * 0.36);
      shape.lineTo(s * 0.88, -s * 0.56);
      shape.closePath();
      return shape;
  }
}

function makeBaseShape(shape: Keychain3DShape, w: number, h: number): {
  outer: THREE.Shape;
  holeCenter: [number, number];
  textCenter: [number, number];
  textMaxW: number;
  isHorizontal: boolean;
} {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();

  switch (shape) {
    case 'pill': {
      const r = Math.min(hw, hh);
      const flatHalf = Math.max(0, hw - r);
      s.absarc(-flatHalf, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      s.lineTo(flatHalf, -r);
      s.absarc(flatHalf, 0, r, -Math.PI / 2, Math.PI / 2, false);
      s.closePath();
      return { outer: s, holeCenter: [hw - Math.min(r * 0.65, 6.5), 0], textCenter: [-3, 0], textMaxW: w - 18, isHorizontal: true };
    }
    case 'bubble': {
      // Sleek tight pill body with proud integrated keyring ear on right (+X)
      const bodyR = Math.min(hh, 14);
      const earR = Math.min(hh * 0.64, 7.6);
      const rightEdge = hw - earR * 0.4;
      const leftFlat = -hw + bodyR;
      const rightFlat = rightEdge - bodyR * 0.85;
      s.absarc(leftFlat, 0, bodyR, Math.PI / 2, Math.PI * 1.5, false);
      s.lineTo(rightFlat, -bodyR);
      s.quadraticCurveTo(rightEdge, -bodyR, rightEdge, -earR * 0.8);
      s.absarc(rightEdge, 0, earR, -Math.PI * 0.5, Math.PI * 0.5, false);
      s.quadraticCurveTo(rightEdge, bodyR, rightFlat, bodyR);
      s.closePath();
      return {
        outer: s,
        holeCenter: [rightEdge + earR * 0.14, 0],
        textCenter: [-earR * 0.45, 0],
        textMaxW: w - earR * 2 - 12,
        isHorizontal: true,
      };
    }
    case 'rounded-rect': {
      const r = Math.min(hw, hh) * 0.28;
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.quadraticCurveTo(hw, -hh, hw, -hh + r);
      s.lineTo(hw, hh - r);
      s.quadraticCurveTo(hw, hh, hw - r, hh);
      s.lineTo(-hw + r, hh);
      s.quadraticCurveTo(-hw, hh, -hw, hh - r);
      s.lineTo(-hw, -hh + r);
      s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      return { outer: s, holeCenter: [hw - 6.5, 0], textCenter: [-3, 0], textMaxW: w - 18, isHorizontal: true };
    }
    case 'star-of-david': {
      const rad = Math.min(hw, hh) * 0.96;
      for (let i = 0; i < 12; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 6;
        const rr = i % 2 === 0 ? rad : rad * 0.58;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) s.moveTo(px, py);
        else s.lineTo(px, py);
      }
      s.closePath();
      return { outer: s, holeCenter: [0, rad * 0.72], textCenter: [0, -rad * 0.04], textMaxW: rad * 0.9, isHorizontal: false };
    }
    case 'hamsa': {
      const rx = Math.min(hw, hh * 0.88) * 0.95;
      const ry = Math.min(hh, hw * 1.15) * 0.96;
      s.moveTo(0, -ry);
      s.bezierCurveTo(rx * 0.42, -ry, rx * 0.68, -ry * 0.72, rx * 0.68, -ry * 0.34);
      s.bezierCurveTo(rx * 0.98, -ry * 0.22, rx * 1.04, ry * 0.08, rx * 0.90, ry * 0.16);
      s.bezierCurveTo(rx * 0.78, ry * 0.22, rx * 0.68, ry * 0.06, rx * 0.60, -ry * 0.02);
      s.lineTo(rx * 0.58, ry * 0.52);
      s.bezierCurveTo(rx * 0.58, ry * 0.74, rx * 0.34, ry * 0.74, rx * 0.34, ry * 0.52);
      s.lineTo(rx * 0.34, ry * 0.30);
      s.lineTo(rx * 0.22, ry * 0.30);
      s.lineTo(rx * 0.20, ry * 0.80);
      s.bezierCurveTo(rx * 0.20, ry * 1.04, -rx * 0.20, ry * 1.04, -rx * 0.20, ry * 0.80);
      s.lineTo(-rx * 0.22, ry * 0.30);
      s.lineTo(-rx * 0.34, ry * 0.30);
      s.lineTo(-rx * 0.34, ry * 0.52);
      s.bezierCurveTo(-rx * 0.34, ry * 0.74, -rx * 0.58, ry * 0.74, -rx * 0.58, ry * 0.52);
      s.lineTo(-rx * 0.60, -ry * 0.02);
      s.bezierCurveTo(-rx * 0.68, ry * 0.06, -rx * 0.78, ry * 0.22, -rx * 0.90, ry * 0.16);
      s.bezierCurveTo(-rx * 1.04, ry * 0.08, -rx * 0.98, -ry * 0.22, -rx * 0.68, -ry * 0.34);
      s.bezierCurveTo(-rx * 0.68, -ry * 0.72, -rx * 0.42, -ry, 0, -ry);
      return { outer: s, holeCenter: [0, ry * 0.74], textCenter: [0, -ry * 0.36], textMaxW: rx * 1.05, isHorizontal: false };
    }
    case 'heart': {
      const rx = Math.min(hw, hh) * 0.98;
      s.moveTo(0, -rx * 0.88);
      s.bezierCurveTo(rx * 0.95, -rx * 0.35, rx * 1.12, rx * 0.58, rx * 0.48, rx * 0.84);
      s.bezierCurveTo(rx * 0.18, rx * 0.96, 0.02 * rx, rx * 0.68, 0, rx * 0.54);
      s.bezierCurveTo(-0.02 * rx, rx * 0.68, -rx * 0.18, rx * 0.96, -rx * 0.48, rx * 0.84);
      s.bezierCurveTo(-rx * 1.12, rx * 0.58, -rx * 0.95, -rx * 0.35, 0, -rx * 0.88);
      return { outer: s, holeCenter: [0, rx * 0.28], textCenter: [0, -rx * 0.14], textMaxW: rx * 1.15, isHorizontal: false };
    }
    case 'cloud': {
      const rx = hw * 0.92;
      const ry = hh * 0.85;
      s.moveTo(-rx * 0.68, -ry * 0.65);
      s.lineTo(rx * 0.68, -ry * 0.65);
      s.absarc(rx * 0.65, -ry * 0.15, ry * 0.5, -Math.PI / 2, Math.PI * 0.35, false);
      s.absarc(rx * 0.24, ry * 0.24, ry * 0.56, -0.25, Math.PI * 0.85, false);
      s.absarc(-rx * 0.30, ry * 0.26, ry * 0.48, 0.1, Math.PI * 0.95, false);
      s.absarc(-rx * 0.66, -ry * 0.18, ry * 0.47, Math.PI * 0.65, Math.PI * 1.5, false);
      s.closePath();
      return { outer: s, holeCenter: [rx * 0.72, -ry * 0.15], textCenter: [-3, -ry * 0.08], textMaxW: w - 18, isHorizontal: true };
    }
  }
}

function insetShape(shape: THREE.Shape, insetMm: number): THREE.Path | null {
  const pts = shape.getPoints(48);
  if (pts.length < 4) return null;
  let cx = 0;
  let cy = 0;
  for (const p of pts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= pts.length;
  cy /= pts.length;

  const innerPts: THREE.Vector2[] = [];
  for (const p of pts) {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy);
    if (d <= insetMm + 1) return null;
    const scale = (d - insetMm) / d;
    innerPts.push(new THREE.Vector2(cx + dx * scale, cy + dy * scale));
  }
  const hole = new THREE.Path();
  hole.setFromPoints(innerPts);
  hole.closePath();
  return hole;
}

export async function buildKeychain3DParts(cfg: Keychain3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const label = cfg.text.trim() || 'יוסף';
  const icon: Keychain3DIcon = cfg.accentIcon ?? 'none';

  // Auto-size tight contour width for `bubble` name-hug mode!
  let w = Math.max(24, Math.min(140, cfg.widthMm));
  const h = Math.max(18, Math.min(120, cfg.heightMm));
  if (cfg.shape === 'bubble') {
    const measured = textToSvgPath(font, label, {
      fontSizeMm: cfg.fontSizeMm,
      x: 0,
      y: 0,
      align: 'center',
      letterSpacingMm: 0.9,
    });
    const iconSpace = icon !== 'none' ? 11 : 0;
    w = Math.max(38, Math.min(130, measured.widthMm + iconSpace + 24));
  }

  const baseT = Math.max(2, Math.min(8, cfg.baseThicknessMm));
  const textH = Math.max(0.4, Math.min(4, cfg.textHeightMm));
  const holeR = Math.max(0, Math.min(5, cfg.holeDiameterMm / 2));

  const { outer, holeCenter, textCenter, textMaxW, isHorizontal } = makeBaseShape(cfg.shape, w, h);

  if (holeR >= 0.8) {
    const hole = new THREE.Path();
    hole.absarc(holeCenter[0], holeCenter[1], holeR, 0, Math.PI * 2, true);
    outer.holes.push(hole);
  }

  const parts: MeshPart3D[] = [];

  const baseGeo = new THREE.ExtrudeGeometry(outer, {
    depth: baseT,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.35,
    bevelSegments: 2,
    curveSegments: 24,
  });
  baseGeo.computeBoundingBox();
  baseGeo.translate(0, 0, -baseGeo.boundingBox!.min.z);
  const baseTopZ = baseGeo.boundingBox!.max.z - baseGeo.boundingBox!.min.z;
  parts.push({
    name: 'Keychain_Base',
    geometry: normalizeGeometry(baseGeo),
    colorHex: cfg.baseColor,
  });
  baseGeo.dispose();

  // Optional raised perimeter rim (skip tight rim on `bubble` for ultra-clean contour look)
  if (cfg.addRim && cfg.shape !== 'bubble') {
    const rimOuter = makeBaseShape(cfg.shape, w, h).outer;
    const innerHole = insetShape(rimOuter, Math.max(1.2, cfg.rimWidthMm));
    if (innerHole) {
      rimOuter.holes.push(innerHole);
      const rimGeo = new THREE.ExtrudeGeometry(rimOuter, {
        depth: cfg.textStyle === 'flush' ? 0.6 : textH * 0.72,
        bevelEnabled: false,
        curveSegments: 24,
      });
      rimGeo.translate(0, 0, baseTopZ - 0.15);
      parts.push({
        name: 'Keychain_Rim',
        geometry: normalizeGeometry(rimGeo),
        colorHex: cfg.accentColor,
      });
      rimGeo.dispose();
    }
  }

  const textDepth = cfg.textStyle === 'flush' ? 0.6 : textH;
  const textZ = cfg.textStyle === 'flush' ? Math.max(0.2, baseTopZ - 0.52) : baseTopZ - 0.15;
  const iconShift = icon !== 'none' && isHorizontal ? 4.2 : 0;

  const textGeo = createTextGeometry3D(font, label, {
    fontSizeMm: cfg.fontSizeMm,
    heightMm: textDepth,
    x: textCenter[0] + iconShift,
    y: icon !== 'none' && !isHorizontal ? textCenter[1] - 4.2 : textCenter[1],
    zBase: textZ,
    maxWidthMm: Math.max(14, textMaxW - iconShift * 1.4),
    letterSpacingMm: 0.9,
    bevelMm: 0,
  });

  if (textGeo) {
    parts.push({
      name: 'Keychain_Text',
      geometry: normalizeGeometry(textGeo),
      colorHex: cfg.accentColor,
    });
    textGeo.dispose();
  }

  // Optional mini 3D accent icon beside Hebrew name in Filament Color 2
  const iconShape = makeMiniIconShape(icon, isHorizontal ? Math.min(9.5, h * 0.42) : Math.min(8.5, h * 0.2));
  if (iconShape) {
    const iconGeo = new THREE.ExtrudeGeometry(iconShape, {
      depth: textDepth,
      bevelEnabled: false,
      curveSegments: 18,
    });
    const ix = isHorizontal ? -w / 2 + 8.5 : 0;
    const iy = isHorizontal ? 0 : textCenter[1] + 5.8;
    iconGeo.translate(ix, iy, textZ);
    parts.push({
      name: 'Keychain_Icon',
      geometry: normalizeGeometry(iconGeo),
      colorHex: cfg.accentColor,
    });
    iconGeo.dispose();
  }

  return parts;
}
