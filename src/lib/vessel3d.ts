import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadFont } from './fontEngine';
import {
  createTextGeometry3D,
  normalizeGeometry,
  wrapTextGeometryOnCylinder,
} from './svgToThreeShapes';
import type { MeshPart3D } from './export3d';

export type VesselMode = 'tzedakah' | 'pencup' | 'planter';
export type VesselProfile = 'circle' | 'hexagon' | 'octagon' | 'fluted';

export interface Vessel3DConfig {
  mode: VesselMode;
  profile: VesselProfile;
  outerDiameterMm: number;
  heightMm: number;
  wallThicknessMm: number;
  text: string;
  fontId: string;
  fontSizeMm: number;
  letterSpacingMm: number;
  baseColor: string;
  accentColor: string;
}

function makeProfileShape(profile: VesselProfile, radius: number, segments = 64): THREE.Shape {
  const s = new THREE.Shape();
  if (profile === 'circle') {
    s.absarc(0, 0, radius, 0, Math.PI * 2, false);
    return s;
  }
  if (profile === 'hexagon') {
    // Vertex angles 0°, 60°, ..., 240°, 300° => flat face centered cleanly at -Y (270°)
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    s.closePath();
    return s;
  }
  if (profile === 'octagon') {
    // Vertex angles 22.5°, ..., 247.5°, 292.5° => flat face centered cleanly at -Y (270°)
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = Math.PI / sides + (i * 2 * Math.PI) / sides;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    s.closePath();
    return s;
  }
  // Fluted decorative ripple profile
  const waves = 18;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const r = radius * (0.94 + 0.06 * Math.cos(waves * a));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

function makeProfileHole(profile: VesselProfile, radius: number, segments = 64): THREE.Path {
  const shape = makeProfileShape(profile, radius, segments);
  const pts = shape.getPoints(segments).reverse();
  const path = new THREE.Path();
  path.setFromPoints(pts);
  path.closePath();
  return path;
}

/**
 * Builds a hollow 3D-printable vessel (Tzedakah box with separate snap-fit
 * coin-slot lid beside it, Pen Cup, or Succulent Planter with drainage hole)
 * with raised Hebrew text embossed directly flush onto the flat facet (hexagon/octagon)
 * or wrapped smoothly around the curved wall (circle/fluted) — zero floating brick.
 */
export async function buildVessel3DParts(cfg: Vessel3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const outerR = Math.max(25, Math.min(65, cfg.outerDiameterMm / 2));
  const h = Math.max(45, Math.min(150, cfg.heightMm));
  const wall = Math.max(2.2, Math.min(5.0, cfg.wallThicknessMm));
  const floorT = Math.max(3.0, wall + 0.6);
  const innerR = Math.max(15, outerR - wall);

  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  // 1. Solid bottom disk (with drainage hole if planter)
  const baseShape = makeProfileShape(cfg.profile, outerR, 72);
  if (cfg.mode === 'planter') {
    const drain = new THREE.Path();
    drain.absarc(0, 0, Math.min(6, innerR * 0.25), 0, Math.PI * 2, true);
    baseShape.holes.push(drain);
  }
  const bottomGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: floorT,
    bevelEnabled: false,
    curveSegments: 24,
  });
  bodyGeos.push(normalizeGeometry(bottomGeo));
  bottomGeo.dispose();

  // 2. Hollow walls
  const wallShape = makeProfileShape(cfg.profile, outerR, 72);
  wallShape.holes.push(makeProfileHole(cfg.profile, innerR, 72));
  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: h - floorT,
    bevelEnabled: false,
    curveSegments: 24,
  });
  wallGeo.translate(0, 0, floorT);
  bodyGeos.push(normalizeGeometry(wallGeo));
  wallGeo.dispose();

  // 3. Accent top rim collar
  const rimShape = makeProfileShape(cfg.profile, outerR + 0.9, 72);
  rimShape.holes.push(makeProfileHole(cfg.profile, innerR - 0.1, 72));
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 3.2,
    bevelEnabled: false,
    curveSegments: 24,
  });
  rimGeo.translate(0, 0, h - 3.2);
  accentGeos.push(normalizeGeometry(rimGeo));
  rimGeo.dispose();

  // 4. Separate snap-fit coin-slot lid beside the body for Tzedakah mode
  if (cfg.mode === 'tzedakah') {
    const lidOffsetX = outerR * 2 + 16;
    const lidThick = 3.2;
    const clearance = 0.45;

    const lidTopShape = makeProfileShape(cfg.profile, outerR + 0.8, 72);
    const slotW = Math.min(28, innerR * 1.15);
    const slotH = 3.2;
    const slot = new THREE.Path();
    slot.moveTo(-slotW / 2, -slotH / 2);
    slot.lineTo(slotW / 2, -slotH / 2);
    slot.lineTo(slotW / 2, slotH / 2);
    slot.lineTo(-slotW / 2, slotH / 2);
    slot.closePath();
    lidTopShape.holes.push(slot);

    const lidTopGeo = new THREE.ExtrudeGeometry(lidTopShape, {
      depth: lidThick,
      bevelEnabled: false,
      curveSegments: 24,
    });
    lidTopGeo.translate(lidOffsetX, 0, 0);
    accentGeos.push(normalizeGeometry(lidTopGeo));
    lidTopGeo.dispose();

    const lipShape = makeProfileShape(cfg.profile, innerR - clearance, 72);
    lipShape.holes.push(makeProfileHole(cfg.profile, Math.max(8, innerR - clearance - 2.4), 72));
    const lipGeo = new THREE.ExtrudeGeometry(lipShape, {
      depth: 5.5,
      bevelEnabled: false,
      curveSegments: 24,
    });
    lipGeo.translate(lidOffsetX, 0, lidThick);
    accentGeos.push(normalizeGeometry(lipGeo));
    lipGeo.dispose();
  }

  // 5. Raised Hebrew text embossed directly onto the front face (no floating slab!)
  const defaultTxt = cfg.mode === 'tzedakah' ? 'צדקה' : cfg.mode === 'planter' ? 'צמיחה' : 'שלום';
  const labelText = cfg.text.trim() || defaultTxt;
  const zCenter = h * 0.54;
  const embedDepth = 0.35;
  const totalTextDepth = 1.35; // 1.0 mm clean outward relief, 0.35 mm embedded into wall

  if (cfg.profile === 'hexagon' || cfg.profile === 'octagon') {
    const sides = cfg.profile === 'hexagon' ? 6 : 8;
    const apothem = outerR * Math.cos(Math.PI / sides);
    const facetW = 2 * outerR * Math.sin(Math.PI / sides);
    const maxW = Math.max(10, facetW - 3.5);

    const textGeo = createTextGeometry3D(font, labelText, {
      fontSizeMm: cfg.fontSizeMm,
      heightMm: totalTextDepth,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: maxW,
      letterSpacingMm: cfg.letterSpacingMm,
      bevelMm: 0,
    });

    if (textGeo) {
      textGeo.rotateX(Math.PI / 2);
      textGeo.translate(0, -(apothem - embedDepth), zCenter);
      accentGeos.push(normalizeGeometry(textGeo));
      textGeo.dispose();
    }
  } else {
    // Wrap text smoothly around curved cylinder / fluted outer wall
    const wrapRadius =
      cfg.profile === 'fluted' ? outerR * 0.99 - embedDepth : outerR - embedDepth;
    const maxArcW = Math.max(16, outerR * 1.45);

    const flatTextGeo = createTextGeometry3D(font, labelText, {
      fontSizeMm: cfg.fontSizeMm,
      heightMm: totalTextDepth,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: maxArcW,
      letterSpacingMm: cfg.letterSpacingMm,
      bevelMm: 0,
    });

    if (flatTextGeo) {
      const wrapped = wrapTextGeometryOnCylinder(flatTextGeo, wrapRadius, zCenter);
      accentGeos.push(normalizeGeometry(wrapped));
      flatTextGeo.dispose();
      wrapped.dispose();
    }
  }

  const parts: MeshPart3D[] = [];
  const mergedBody = mergeGeometries(bodyGeos, false);
  for (const g of bodyGeos) g.dispose();
  if (mergedBody) parts.push({ name: 'Vessel_Body', geometry: mergedBody, colorHex: cfg.baseColor });

  if (accentGeos.length > 0) {
    const mergedAccent = mergeGeometries(accentGeos, false);
    for (const g of accentGeos) g.dispose();
    if (mergedAccent) {
      parts.push({ name: 'Vessel_Accent', geometry: mergedAccent, colorHex: cfg.accentColor });
    }
  }

  return parts;
}
