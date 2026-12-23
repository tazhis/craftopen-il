import * as THREE from 'three';
import { loadFont } from './fontEngine';
import {
  createMirroredTextGeometry3D,
  makeDecorativeShape2D,
  makeWallFromLoops,
  mergeNormalized,
  offsetClosedShape,
  type DecorativeShape2D,
} from './geo3dHelpers';
import type { MeshPart3D } from './export3d';

export type CookieShapeId =
  | 'hamsa'
  | 'star-of-david'
  | 'dreidel'
  | 'pomegranate'
  | 'heart'
  | 'round-scallop'
  | 'crown';

export const COOKIE_SHAPES: Array<{ id: CookieShapeId; label: string }> = [
  { id: 'hamsa', label: 'חמסה' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'dreidel', label: 'סביבון' },
  { id: 'pomegranate', label: 'רימון' },
  { id: 'heart', label: 'לב' },
  { id: 'round-scallop', label: 'עגול גלי' },
  { id: 'crown', label: 'כתר' },
];

export const COOKIE_PRESETS: Array<{ label: string; shape: CookieShapeId; text: string }> = [
  { label: 'שנה טובה', shape: 'pomegranate', text: 'שנה\nטובה' },
  { label: 'חג שמח', shape: 'dreidel', text: 'חג\nשמח' },
  { label: 'שבת שלום', shape: 'round-scallop', text: 'שבת\nשלום' },
  { label: 'אהבה', shape: 'heart', text: 'אהבה' },
  { label: 'ברכה', shape: 'hamsa', text: 'ברכה\nוהצלחה' },
];

export interface CookieCutter3DConfig {
  shape: CookieShapeId;
  sizeMm: number;
  cutterDepthMm: number;
  bladeThicknessMm: number;
  includeStamp: boolean;
  stampText: string;
  mirrorStamp: boolean;
  fontId: string;
  fontSizeMm: number;
  cutterColor: string;
  stampColor: string;
}

/**
 * Generates a 2-piece coordinated 3D-printable Cookie Cutter + Matching Inner
 * Hebrew Dough Embosser Stamp resting flat on Z=0 (100% support-free!).
 * - Cutter has a comfortable 3.8 mm top finger flange (resting on Z=0), reinforced
 *   mid-wall, and crisp 0.95 mm tapered cutting blade on top (+Z).
 * - Stamp prints face-up with a matching decorative contour & mirrored Hebrew lettering
 *   so pressing into dough leaves crisp readable Hebrew!
 */
export async function buildCookieCutter3DParts(cfg: CookieCutter3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const radius = Math.max(24, Math.min(62, cfg.sizeMm / 2));
  const depth = Math.max(10, Math.min(22, cfg.cutterDepthMm));
  const blade = Math.max(0.8, Math.min(1.8, cfg.bladeThicknessMm));

  const baseShape = makeDecorativeShape2D(cfg.shape as DecorativeShape2D, radius);
  const samples = 112;

  const cutterGeos: THREE.BufferGeometry[] = [];
  const stampGeos: THREE.BufferGeometry[] = [];

  // 1. Comfortable wide grip flange at Z=0..3.0mm
  const innerRef = offsetClosedShape(baseShape, 0, samples);
  const flangeOuter = offsetClosedShape(baseShape, 4.2, samples);
  cutterGeos.push(makeWallFromLoops(flangeOuter, innerRef, 3.0, 0));

  // 2. Reinforced mid-wall (Z=2.8 .. depth-3.5mm)
  const midWallT = Math.max(blade + 0.85, 1.85);
  const midOuter = offsetClosedShape(baseShape, midWallT, samples);
  const midH = Math.max(3, depth - 6.0);
  cutterGeos.push(makeWallFromLoops(midOuter, innerRef, midH, 2.8));

  // 3. Sharp cutting blade edge at top (Z=depth-3.5 .. depth)
  const bladeOuter = offsetClosedShape(baseShape, blade, samples);
  cutterGeos.push(makeWallFromLoops(bladeOuter, innerRef, 3.8, depth - 3.8));

  // 4. Matching Inner Hebrew Embosser Stamp placed cleanly beside the cutter
  if (cfg.includeStamp) {
    const stampOffsetX = radius * 2.28 + 14;
    const platePts = offsetClosedShape(baseShape, -2.6, samples);
    const plateShape = new THREE.Shape(platePts);
    plateShape.closePath();

    // Flat backplate (Z=0..3.0mm)
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 3.0,
      bevelEnabled: false,
      curveSegments: 1,
    });
    plateGeo.translate(stampOffsetX, 0, 0);
    stampGeos.push(plateGeo);

    // Delicate raised decorative inner contour line on stamp face (Z=2.85..5.4mm)
    const lineOut = offsetClosedShape(baseShape, -5.2, samples);
    const lineIn = offsetClosedShape(baseShape, -6.5, samples);
    const decoRing = makeWallFromLoops(lineOut, lineIn, 2.55, 2.85);
    decoRing.translate(stampOffsetX, 0, 0);
    stampGeos.push(decoRing);

    // Raised (mirrored for dough!) Hebrew multi-line lettering on stamp face
    const lines = cfg.stampText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const safeLines = lines.length > 0 ? lines : ['חג שמח'];
    const maxW =
      cfg.shape === 'hamsa'
        ? radius * 0.92
        : cfg.shape === 'star-of-david'
        ? radius * 0.88
        : cfg.shape === 'dreidel'
        ? radius * 1.05
        : radius * 1.24;
    const centerY =
      cfg.shape === 'hamsa'
        ? -radius * 0.30
        : cfg.shape === 'pomegranate'
        ? -radius * 0.14
        : cfg.shape === 'dreidel'
        ? -radius * 0.02
        : 0;

    const effFontSize = Math.min(cfg.fontSizeMm, safeLines.length > 1 ? radius * 0.34 : radius * 0.44);
    const lineGap = effFontSize * 1.22;
    const topY = centerY + ((safeLines.length - 1) * lineGap) / 2;

    safeLines.forEach((line, idx) => {
      const tGeo = createMirroredTextGeometry3D(font, line, {
        fontSizeMm: effFontSize,
        heightMm: 2.75,
        x: stampOffsetX,
        y: topY - idx * lineGap,
        zBase: 2.85,
        maxWidthMm: maxW,
        letterSpacingMm: 0.7,
        mirrored: cfg.mirrorStamp,
      });
      if (tGeo) stampGeos.push(tGeo);
    });

    // Separate ergonomic glue-on pinch handle knob placed next to stamp (support-free!)
    const knobX = stampOffsetX + radius + 16;
    const knobGeo = new THREE.CylinderGeometry(8.5, 11, 16, 24);
    knobGeo.rotateX(Math.PI / 2);
    knobGeo.translate(knobX, 0, 8);
    stampGeos.push(knobGeo);
  }

  const parts: MeshPart3D[] = [];
  const mergedCutter = mergeNormalized(cutterGeos);
  const mergedStamp = mergeNormalized(stampGeos);

  // Center the entire 1-piece or 3-piece layout dead-center at X=0 on the PEI print bed
  const combinedBox = new THREE.Box3();
  if (mergedCutter) {
    mergedCutter.computeBoundingBox();
    combinedBox.union(mergedCutter.boundingBox!);
  }
  if (mergedStamp) {
    mergedStamp.computeBoundingBox();
    combinedBox.union(mergedStamp.boundingBox!);
  }
  if (!combinedBox.isEmpty()) {
    const cx = (combinedBox.min.x + combinedBox.max.x) / 2;
    if (mergedCutter) mergedCutter.translate(-cx, 0, 0);
    if (mergedStamp) mergedStamp.translate(-cx, 0, 0);
  }

  if (mergedCutter) {
    parts.push({ name: 'Cookie_Cutter', geometry: mergedCutter, colorHex: cfg.cutterColor });
  }
  if (mergedStamp) {
    parts.push({ name: 'Cookie_Stamp', geometry: mergedStamp, colorHex: cfg.stampColor });
  }
  return parts;
}
