import * as THREE from 'three';
import { loadFont, textToSvgPath } from './fontEngine';
import type { CrossSection, Vec2 } from 'manifold-3d';
import { buildTagOutline } from './batchKeychain';
import { svgPathToPolylines } from './dxfExport';
import { lettering, solidPart, withSolids } from './solids';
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

export async function buildKeychain3DParts(cfg: Keychain3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const label = cfg.text.trim() || 'יוסף';
  const icon = cfg.accentIcon ?? 'none';
  const hamsa = cfg.shape === 'hamsa';
  const cloud = cfg.shape === 'cloud';
  const heart = cfg.shape === 'heart';
  const star = cfg.shape === 'star-of-david';
  const horizontal = !(hamsa || heart || star);
  let w = Math.max(24, Math.min(140, cfg.widthMm));
  const h = Math.max(18, Math.min(120, cfg.heightMm));
  if (cfg.shape === 'bubble') {
    const measured = textToSvgPath(font, label, {
      fontSizeMm: cfg.fontSizeMm, x: 0, y: 0, letterSpacingMm: 0.9,
    });
    w = Math.max(38, Math.min(130, measured.widthMm + 23 + (icon === 'none' ? 0 : 11)));
  }

  const baseT = Math.max(2, Math.min(8, cfg.baseThicknessMm));
  const textH = cfg.textStyle === 'flush' ? 0.6 : Math.max(0.4, Math.min(4, cfg.textHeightMm));
  const d = buildTagOutline(cfg.shape === 'bubble' ? 'name-bubble' : cfg.shape, -w / 2, -h / 2, w, h);
  const points = svgPathToPolylines(d, 24)[0].points.map(([x, y]): Vec2 => [x, -y]);

  return withSolids((api, keep) => {
    const { CrossSection: C } = api;
    const outline = keep(C.evenOdd(points));
    const { min, max } = outline.bounds();
    const width = max[0] - min[0], height = max[1] - min[1];
    const rimW = cfg.addRim ? Math.min(cfg.rimWidthMm, Math.min(width, height) * 0.07, hamsa ? 1.45 : 2) : 0;
    const inner = rimW ? keep(outline.offset(-rimW, 'Round', 2, 32)) : outline;
    const axisY = cloud ? -h * 0.16 : 0;
    let base = outline;
    let usable = keep(inner.offset(-0.4));
    let holeX = max[0], holeR = 0;
    if (cfg.holeDiameterMm > 0) {
      holeR = Math.min(5, cfg.holeDiameterMm / 2, hamsa ? width * 0.1 - 1.3 : star ? height * 0.1 - 1.3 : height * 0.2);
      holeX = horizontal ? max[0] - Math.max(holeR + rimW + 1.2,
        cloud ? width * 0.12 : cfg.shape === 'bubble' ? Math.min(h * 0.28, w * 0.18) : 6) : 0;
      const holeY = horizontal ? axisY : height * (hamsa ? 0.39 : star ? 0.31 : 0.116);
      const hole = keep(keep(C.circle(holeR, 64)).translate(holeX, holeY));
      base = keep(outline.subtract(hole));
      usable = keep(usable.subtract(keep(hole.offset(0.65))));
    }

    const marks: CrossSection[] = [];
    if (rimW) marks.push(keep(keep(outline.subtract(inner)).intersect(base)));
    const iconSize = icon === 'none' ? 0 : horizontal ? Math.min(9, h * 0.32, w * 0.18) : Math.min(8, height * 0.13);
    const left = min[0] + rimW + (cloud ? width * 0.055 : 2);
    const iconX = horizontal ? left + iconSize / 2 : 0;
    const iconY = horizontal ? axisY : height * (hamsa ? 0.06 : heart ? -0.046 : 0.105);
    const mini = makeMiniIconShape(icon, iconSize);
    if (mini) {
      const symbol = keep(C.evenOdd(mini.getPoints(16).map(p => [p.x + iconX, p.y + iconY] as Vec2)));
      marks.push(keep(symbol.intersect(usable)));
    }
    const start = left + (iconSize ? iconSize + 1.5 : 0);
    const end = Math.min(max[0] - rimW - 2, holeX - holeR - 1.4);
    const textX = horizontal ? (start + end) / 2 : 0;
    const textY = horizontal ? axisY : height * (hamsa ? (iconSize ? -0.177 : -0.135)
      : heart ? (iconSize ? -0.195 : -0.113) : (iconSize ? -0.066 : -0.032));
    const maxW = horizontal ? Math.max(2, end - start) : width * (hamsa ? 0.57 : heart ? 0.48 : 0.46);
    const maxH = horizontal ? h * (cloud ? 0.36 : 0.54) : height * (heart ? 0.13 : 0.19);
    const ink = lettering(api, keep, font, label, cfg.fontSizeMm, maxW, maxH, 0.9);
    marks.push(keep(keep(ink.translate(textX, textY)).intersect(usable)));
    const design = keep(C.union(marks));
    const flush = cfg.textStyle === 'flush';
    const face = keep(keep(design.extrude(textH)).translate(0, 0, flush ? baseT - textH : baseT));
    const body = keep(base.extrude(baseT));
    return [
      solidPart('Keychain_Base', flush ? keep(body.subtract(face)) : body, cfg.baseColor),
      solidPart('Keychain_Accent', face, cfg.accentColor),
    ];
  });
}
