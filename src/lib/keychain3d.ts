import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D, normalizeGeometry } from './svgToThreeShapes';
import type { MeshPart3D } from './export3d';

export type Keychain3DShape = 'pill' | 'rounded-rect' | 'star-of-david' | 'hamsa' | 'heart' | 'cloud';

export const KEYCHAIN_3D_SHAPES: Array<{ id: Keychain3DShape; label: string }> = [
  { id: 'pill', label: 'כמוסה' },
  { id: 'rounded-rect', label: 'מלבן מעוגל' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'hamsa', label: 'חמסה' },
  { id: 'heart', label: 'לב' },
  { id: 'cloud', label: 'ענן' },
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
  baseColor: string;
  accentColor: string;
}

function makeBaseShape(shape: Keychain3DShape, w: number, h: number): {
  outer: THREE.Shape;
  holeCenter: [number, number];
  textCenter: [number, number];
  textMaxW: number;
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
      return { outer: s, holeCenter: [hw - Math.min(r * 0.65, 6.5), 0], textCenter: [-3, 0], textMaxW: w - 18 };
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
      return { outer: s, holeCenter: [hw - 6.5, 0], textCenter: [-3, 0], textMaxW: w - 18 };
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
      return { outer: s, holeCenter: [0, rad * 0.72], textCenter: [0, -rad * 0.04], textMaxW: rad * 0.9 };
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
      return { outer: s, holeCenter: [0, ry * 0.74], textCenter: [0, -ry * 0.36], textMaxW: rx * 1.05 };
    }
    case 'heart': {
      const rx = Math.min(hw, hh) * 0.98;
      s.moveTo(0, -rx * 0.88);
      s.bezierCurveTo(rx * 0.95, -rx * 0.35, rx * 1.12, rx * 0.58, rx * 0.48, rx * 0.84);
      s.bezierCurveTo(rx * 0.18, rx * 0.96, 0.02 * rx, rx * 0.68, 0, rx * 0.54);
      s.bezierCurveTo(-0.02 * rx, rx * 0.68, -rx * 0.18, rx * 0.96, -rx * 0.48, rx * 0.84);
      s.bezierCurveTo(-rx * 1.12, rx * 0.58, -rx * 0.95, -rx * 0.35, 0, -rx * 0.88);
      return { outer: s, holeCenter: [0, rx * 0.28], textCenter: [0, -rx * 0.14], textMaxW: rx * 1.15 };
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
      return { outer: s, holeCenter: [rx * 0.72, -ry * 0.15], textCenter: [-3, -ry * 0.08], textMaxW: w - 18 };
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
  const w = Math.max(24, Math.min(140, cfg.widthMm));
  const h = Math.max(18, Math.min(120, cfg.heightMm));
  const baseT = Math.max(2, Math.min(8, cfg.baseThicknessMm));
  const textH = Math.max(0.4, Math.min(4, cfg.textHeightMm));
  const holeR = Math.max(0, Math.min(5, cfg.holeDiameterMm / 2));

  const { outer, holeCenter, textCenter, textMaxW } = makeBaseShape(cfg.shape, w, h);

  // Real physical pierced keyring hole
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
    curveSegments: 20,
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

  // Optional raised perimeter rim
  if (cfg.addRim) {
    const rimOuter = makeBaseShape(cfg.shape, w, h).outer;
    const innerHole = insetShape(rimOuter, Math.max(1.2, cfg.rimWidthMm));
    if (innerHole) {
      rimOuter.holes.push(innerHole);
      const rimGeo = new THREE.ExtrudeGeometry(rimOuter, {
        depth: cfg.textStyle === 'flush' ? 0.6 : textH * 0.72,
        bevelEnabled: false,
        curveSegments: 20,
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

  // Extruded Hebrew 3D text
  const textDepth = cfg.textStyle === 'flush' ? 0.6 : textH;
  const textZ = cfg.textStyle === 'flush' ? Math.max(0.2, baseTopZ - 0.52) : baseTopZ - 0.15;
  const textGeo = createTextGeometry3D(font, cfg.text || 'שלום', {
    fontSizeMm: cfg.fontSizeMm,
    heightMm: textDepth,
    x: textCenter[0],
    y: textCenter[1],
    zBase: textZ,
    maxWidthMm: Math.max(14, textMaxW),
    bevelMm: cfg.textStyle === 'flush' ? 0 : 0.1,
  });

  if (textGeo) {
    parts.push({
      name: 'Keychain_Text',
      geometry: normalizeGeometry(textGeo),
      colorHex: cfg.accentColor,
    });
    textGeo.dispose();
  }

  return parts;
}
