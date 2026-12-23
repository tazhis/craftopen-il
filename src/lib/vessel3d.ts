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
export type VesselProfile = 'circle' | 'hexagon' | 'octagon' | 'fluted' | 'twist';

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

const FLUTED_SEGMENTS = 180; // 18 waves × 10 samples per wave = silky-smooth rounded scallops
const TWIST_RINGS = 32;
const TWIST_TOTAL_RAD = (52 * Math.PI) / 180; // 52° sculptural helical twist

function fluteRadius(baseR: number, angle: number): number {
  return baseR * (0.955 + 0.045 * Math.cos(18 * angle));
}

function makeProfileShape(profile: VesselProfile, radius: number, segments = 64): THREE.Shape {
  const s = new THREE.Shape();
  if (profile === 'circle') {
    s.absarc(0, 0, radius, 0, Math.PI * 2, false);
    return s;
  }
  if (profile === 'hexagon') {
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
  // Smooth rounded architectural flutes (fluted or twist base/lid profile)
  const nSeg = FLUTED_SEGMENTS;
  for (let i = 0; i <= nSeg; i++) {
    const a = (i / nSeg) * Math.PI * 2;
    const r = fluteRadius(radius, a);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

function makeProfileHole(profile: VesselProfile, radius: number, segments = 64): THREE.Path {
  const effSeg = profile === 'fluted' || profile === 'twist' ? FLUTED_SEGMENTS : segments;
  const shape = makeProfileShape(profile, radius, effSeg);
  const pts = shape.getPoints(effSeg).reverse();
  const path = new THREE.Path();
  path.setFromPoints(pts);
  path.closePath();
  return path;
}

/**
 * Builds a watertight lofted twisted fluted hollow wall from `z0` to `z1`
 * with outer wall, inner wall, and top/bottom annular caps.
 */
function buildTwistedWallGeometry(
  outerR: number,
  innerR: number,
  z0: number,
  z1: number,
  segs: number,
  rings: number,
  twistRad: number
): THREE.BufferGeometry {
  const pos: number[] = [];
  const pushTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number
  ) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  const outerPt = (i: number, k: number): [number, number, number] => {
    const t = k / rings;
    const z = z0 + (z1 - z0) * t;
    const baseAngle = (i / segs) * Math.PI * 2;
    const a = baseAngle + twistRad * t;
    const r = fluteRadius(outerR, baseAngle);
    return [Math.cos(a) * r, Math.sin(a) * r, z];
  };

  const innerPt = (i: number, k: number): [number, number, number] => {
    const t = k / rings;
    const z = z0 + (z1 - z0) * t;
    const baseAngle = (i / segs) * Math.PI * 2;
    const a = baseAngle + twistRad * t;
    const r = fluteRadius(innerR, baseAngle);
    return [Math.cos(a) * r, Math.sin(a) * r, z];
  };

  for (let k = 0; k < rings; k++) {
    for (let i = 0; i < segs; i++) {
      const iNext = (i + 1) % segs;
      // Outer shell (outward normal)
      const o00 = outerPt(i, k);
      const o10 = outerPt(iNext, k);
      const o11 = outerPt(iNext, k + 1);
      const o01 = outerPt(i, k + 1);
      pushTri(...o00, ...o10, ...o11);
      pushTri(...o00, ...o11, ...o01);

      // Inner shell (inward normal)
      const in00 = innerPt(i, k);
      const in10 = innerPt(iNext, k);
      const in11 = innerPt(iNext, k + 1);
      const in01 = innerPt(i, k + 1);
      pushTri(...in00, ...in11, ...in10);
      pushTri(...in00, ...in01, ...in11);
    }
  }

  // Top & bottom caps
  for (let i = 0; i < segs; i++) {
    const iNext = (i + 1) % segs;
    const ot0 = outerPt(i, rings);
    const ot1 = outerPt(iNext, rings);
    const it0 = innerPt(i, rings);
    const it1 = innerPt(iNext, rings);
    pushTri(...ot0, ...ot1, ...it1);
    pushTri(...ot0, ...it1, ...it0);

    const ob0 = outerPt(i, 0);
    const ob1 = outerPt(iNext, 0);
    const ib0 = innerPt(i, 0);
    const ib1 = innerPt(iNext, 0);
    pushTri(...ob0, ...ib1, ...ob1);
    pushTri(...ob0, ...ib0, ...ib1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a hollow 3D-printable vessel (Tzedakah box with separate snap-fit
 * coin-slot lid & decorative Star of David ring, Pen Cup, or Succulent Planter)
 * with raised Hebrew text embossed directly flush onto the flat facet or
 * wrapped cleanly onto a continuous 45°-chamfered waist band.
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
    curveSegments: 32,
  });
  bodyGeos.push(normalizeGeometry(bottomGeo));
  bottomGeo.dispose();

  // 2. Hollow walls (real lofted helical twist for `twist`!)
  if (cfg.profile === 'twist') {
    const twistGeo = buildTwistedWallGeometry(
      outerR,
      innerR,
      floorT,
      h,
      FLUTED_SEGMENTS,
      TWIST_RINGS,
      TWIST_TOTAL_RAD
    );
    bodyGeos.push(normalizeGeometry(twistGeo));
    twistGeo.dispose();
  } else {
    const wallShape = makeProfileShape(cfg.profile, outerR, 72);
    wallShape.holes.push(makeProfileHole(cfg.profile, innerR, 72));
    const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
      depth: h - floorT,
      bevelEnabled: false,
      curveSegments: 32,
    });
    wallGeo.translate(0, 0, floorT);
    bodyGeos.push(normalizeGeometry(wallGeo));
    wallGeo.dispose();
  }

  // 3. Accent top rim collar (rotated to match twist top angle when `twist`)
  const rimShape = makeProfileShape(cfg.profile, outerR + 0.9, 72);
  rimShape.holes.push(makeProfileHole(cfg.profile, innerR - 0.1, 72));
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 3.2,
    bevelEnabled: false,
    curveSegments: 32,
  });
  if (cfg.profile === 'twist') {
    rimGeo.rotateZ(TWIST_TOTAL_RAD);
  }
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
      curveSegments: 32,
    });
    lidTopGeo.translate(lidOffsetX, 0, 0);
    accentGeos.push(normalizeGeometry(lidTopGeo));
    lidTopGeo.dispose();

    const lipShape = makeProfileShape(cfg.profile, innerR - clearance, 72);
    lipShape.holes.push(makeProfileHole(cfg.profile, Math.max(8, innerR - clearance - 2.4), 72));
    const lipGeo = new THREE.ExtrudeGeometry(lipShape, {
      depth: 5.5,
      bevelEnabled: false,
      curveSegments: 32,
    });
    lipGeo.translate(lidOffsetX, 0, lidThick);
    accentGeos.push(normalizeGeometry(lipGeo));
    lipGeo.dispose();

    // Raised decorative Star of David / geometric ring border embossed on lid surface
    const decRing = new THREE.Shape();
    const drOut = innerR * 0.82;
    const drIn = innerR * 0.74;
    decRing.absarc(0, 0, drOut, 0, Math.PI * 2, false);
    const decHole = new THREE.Path();
    decHole.absarc(0, 0, drIn, 0, Math.PI * 2, true);
    decRing.holes.push(decHole);
    const decRingGeo = new THREE.ExtrudeGeometry(decRing, { depth: 0.9, bevelEnabled: false, curveSegments: 36 });
    decRingGeo.translate(lidOffsetX, 0, lidThick - 0.1);
    accentGeos.push(normalizeGeometry(decRingGeo));
    decRingGeo.dispose();

    // Two delicate raised star pips flanking the coin slot
    for (const sy of [-slotH * 2.8, slotH * 2.8]) {
      const star = new THREE.Shape();
      const sr = 3.2;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const rr = i % 2 === 0 ? sr : sr * 0.56;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) star.moveTo(px, py);
        else star.lineTo(px, py);
      }
      star.closePath();
      const sg = new THREE.ExtrudeGeometry(star, { depth: 0.9, bevelEnabled: false });
      sg.translate(lidOffsetX, sy, lidThick - 0.1);
      accentGeos.push(normalizeGeometry(sg));
      sg.dispose();
    }
  }

  // 5. Raised Hebrew text embossed flush onto flat face or chamfered waist band
  const defaultTxt = cfg.mode === 'tzedakah' ? 'צדקה' : cfg.mode === 'planter' ? 'צמיחה' : 'שלום';
  const labelText = cfg.text.trim() || defaultTxt;
  const zCenter = h * 0.54;
  const embedDepth = 0.65;
  const totalTextDepth = 1.65;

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
    const needsBand = cfg.profile === 'fluted' || cfg.profile === 'twist';
    const bandR = needsBand ? outerR + 0.3 : outerR;
    if (needsBand) {
      const innerBandR = outerR * 0.90;
      const bandH = Math.min(h * 0.44, Math.max(20, cfg.fontSizeMm + 9));
      const slopeH = Math.max(3.2, bandR - innerBandR);
      const halfFlat = bandH / 2;
      const lathePts = [
        new THREE.Vector2(innerBandR, zCenter - halfFlat - slopeH),
        new THREE.Vector2(bandR, zCenter - halfFlat),
        new THREE.Vector2(bandR, zCenter + halfFlat),
        new THREE.Vector2(innerBandR, zCenter + halfFlat + slopeH),
        new THREE.Vector2(innerBandR, zCenter - halfFlat - slopeH),
      ];
      const waistGeo = new THREE.LatheGeometry(lathePts, 96);
      waistGeo.rotateX(Math.PI / 2);
      bodyGeos.push(normalizeGeometry(waistGeo));
      waistGeo.dispose();
    }

    const wrapRadius = bandR - embedDepth;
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
