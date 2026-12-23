import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type opentype from 'opentype.js';
import { createTextGeometry3D, normalizeGeometry } from './svgToThreeShapes';

/**
 * Normalizes and safely merges an array of BufferGeometries, disposing all inputs.
 * Returns null if the array is empty.
 */
export function mergeNormalized(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (geos.length === 0) return null;
  const cleaned = geos.map((g) => {
    const n = normalizeGeometry(g);
    g.dispose();
    return n;
  });
  if (cleaned.length === 1) return cleaned[0];
  const merged = mergeGeometries(cleaned, false);
  for (const c of cleaned) c.dispose();
  if (merged) {
    merged.computeVertexNormals();
    merged.computeBoundingBox();
  }
  return merged;
}

/**
 * Ensures a geometry rests cleanly at `z = targetMinZ` (defaults to Z=0 on print bed).
 */
export function seatOnZ(geo: THREE.BufferGeometry, targetMinZ = 0): THREE.BufferGeometry {
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const dz = targetMinZ - geo.boundingBox.min.z;
    if (Math.abs(dz) > 1e-5) geo.translate(0, 0, dz);
  }
  return geo;
}

/**
 * Builds a Slicer Z-up Cylinder (axis along +Z) centered at `(x, y)` from `z0` to `z0 + height`.
 */
export function makeCylinderZ(
  rTop: number,
  rBottom: number,
  height: number,
  segments = 48,
  x = 0,
  y = 0,
  z0 = 0
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, height, segments, 1, false);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, y, z0 + height / 2);
  return normalizeGeometry(geo);
}

/**
 * Builds a watertight Slicer Z-up hollow cup/ring (outer radius `rOuter`, inner radius `rInner`,
 * closed bottom of thickness `floorH`, total height `totalH`) using LatheGeometry.
 */
export function makeCupZ(
  rOuter: number,
  rInner: number,
  totalH: number,
  floorH: number,
  segments = 48,
  x = 0,
  y = 0,
  z0 = 0,
  bevelLip = 0.6
): THREE.BufferGeometry {
  const safeIn = Math.max(1, Math.min(rOuter - 1.0, rInner));
  const safeFloor = Math.max(1.2, Math.min(totalH - 1.5, floorH));
  const lip = Math.min(bevelLip, (rOuter - safeIn) * 0.35);
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(rOuter - lip, 0),
    new THREE.Vector2(rOuter, lip),
    new THREE.Vector2(rOuter, totalH - lip),
    new THREE.Vector2(rOuter - lip, totalH),
    new THREE.Vector2(safeIn + lip, totalH),
    new THREE.Vector2(safeIn, totalH - lip),
    new THREE.Vector2(safeIn, safeFloor),
    new THREE.Vector2(0.01, safeFloor),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, y, z0);
  const norm = normalizeGeometry(geo);
  geo.dispose();
  return norm;
}

/**
 * Builds a watertight revolved Slicer Z-up LatheGeometry from `[radius, z]` profile pairs.
 * Automatically closes axis endpoints cleanly (radius >= 0.01).
 */
export function makeLatheZ(
  profileRZ: Array<[number, number]>,
  segments = 72,
  x = 0,
  y = 0,
  zOffset = 0
): THREE.BufferGeometry {
  const pts = profileRZ.map(([r, z]) => new THREE.Vector2(Math.max(0.01, r), z));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.rotateX(Math.PI / 2);
  if (x !== 0 || y !== 0 || zOffset !== 0) geo.translate(x, y, zOffset);
  const norm = normalizeGeometry(geo);
  geo.dispose();
  return norm;
}

/**
 * Builds a watertight sculpted/twisted revolved vessel shell from outer & inner `[radius, z]`
 * profiles with optional circumferential fluting waves and helical twist.
 */
export function makeSculptedLatheShellZ(opts: {
  outerProfile: Array<[number, number]>; // ascending z from bottom (z0) to rim (zTop)
  innerProfile: Array<[number, number]>; // ascending z from cavity floor to rim (zTop)
  segments: number;
  fluteWaves?: number;
  fluteAmpRatio?: number;
  twistRad?: number;
  x?: number;
  y?: number;
}): THREE.BufferGeometry {
  const {
    outerProfile,
    innerProfile,
    segments,
    fluteWaves = 0,
    fluteAmpRatio = 0,
    twistRad = 0,
    x = 0,
    y = 0,
  } = opts;

  const pos: number[] = [];
  const pushTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number
  ) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  const zMin = outerProfile[0][1];
  const zMax = outerProfile[outerProfile.length - 1][1];
  const zSpan = Math.max(1, zMax - zMin);

  const evalRing = (
    rBase: number,
    z: number,
    i: number,
    applySculpt: boolean
  ): [number, number, number] => {
    const t = Math.max(0, Math.min(1, (z - zMin) / zSpan));
    const baseAngle = (i / segments) * Math.PI * 2;
    const angle = applySculpt ? baseAngle + twistRad * t : baseAngle;
    // Taper flute amplitude gently at bottom/rim so base & lip remain circular & crisp
    const env = Math.sin(t * Math.PI);
    const wave =
      applySculpt && fluteWaves > 0 && fluteAmpRatio > 0
        ? 1 + fluteAmpRatio * env * Math.cos(fluteWaves * baseAngle)
        : 1;
    const r = Math.max(0.01, rBase * wave);
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r, z];
  };

  // Outer wall
  for (let k = 0; k < outerProfile.length - 1; k++) {
    const [r0, z0] = outerProfile[k];
    const [r1, z1] = outerProfile[k + 1];
    for (let i = 0; i < segments; i++) {
      const iN = (i + 1) % segments;
      const p00 = evalRing(r0, z0, i, true);
      const p10 = evalRing(r0, z0, iN, true);
      const p11 = evalRing(r1, z1, iN, true);
      const p01 = evalRing(r1, z1, i, true);
      pushTri(...p00, ...p10, ...p11);
      pushTri(...p00, ...p11, ...p01);
    }
  }

  // Bottom solid cap (z = outerProfile[0][1], facing -Z)
  const [rBot, zBot] = outerProfile[0];
  const cBot: [number, number, number] = [x, y, zBot];
  for (let i = 0; i < segments; i++) {
    const iN = (i + 1) % segments;
    const p0 = evalRing(rBot, zBot, i, true);
    const p1 = evalRing(rBot, zBot, iN, true);
    pushTri(...cBot, ...p1, ...p0);
  }

  // Top annular rim cap connecting outer top -> inner top (facing +Z)
  const [rOutTop, zTop] = outerProfile[outerProfile.length - 1];
  const [rInTop, zInTop] = innerProfile[innerProfile.length - 1];
  for (let i = 0; i < segments; i++) {
    const iN = (i + 1) % segments;
    const o0 = evalRing(rOutTop, zTop, i, true);
    const o1 = evalRing(rOutTop, zTop, iN, true);
    const n0 = evalRing(rInTop, zInTop, i, false);
    const n1 = evalRing(rInTop, zInTop, iN, false);
    pushTri(...o0, ...o1, ...n1);
    pushTri(...o0, ...n1, ...n0);
  }

  // Inner cavity wall (inward normals)
  for (let k = 0; k < innerProfile.length - 1; k++) {
    const [r0, z0] = innerProfile[k];
    const [r1, z1] = innerProfile[k + 1];
    for (let i = 0; i < segments; i++) {
      const iN = (i + 1) % segments;
      const p00 = evalRing(r0, z0, i, false);
      const p10 = evalRing(r0, z0, iN, false);
      const p11 = evalRing(r1, z1, iN, false);
      const p01 = evalRing(r1, z1, i, false);
      pushTri(...p00, ...p11, ...p10);
      pushTri(...p00, ...p01, ...p11);
    }
  }

  // Inner cavity floor cap (facing +Z)
  const [rInBot, zInBot] = innerProfile[0];
  const cIn: [number, number, number] = [x, y, zInBot];
  for (let i = 0; i < segments; i++) {
    const iN = (i + 1) % segments;
    const p0 = evalRing(rInBot, zInBot, i, false);
    const p1 = evalRing(rInBot, zInBot, iN, false);
    pushTri(...cIn, ...p0, ...p1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

/**
 * Reusable 2D icon/silhouette THREE.Shape centered around (0, 0) in XY.
 */
export type DecorativeShape2D =
  | 'hamsa'
  | 'star-of-david'
  | 'dreidel'
  | 'pomegranate'
  | 'heart'
  | 'round-scallop'
  | 'crown'
  | 'olive-branch';

export function makeDecorativeShape2D(kind: DecorativeShape2D, radiusMm: number): THREE.Shape {
  const s = new THREE.Shape();
  const r = Math.max(4, radiusMm);

  switch (kind) {
    case 'star-of-david': {
      for (let i = 0; i < 12; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 6;
        const rr = i % 2 === 0 ? r : r * 0.58;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) s.moveTo(px, py);
        else s.lineTo(px, py);
      }
      s.closePath();
      return s;
    }

    case 'hamsa': {
      const rx = r * 0.88;
      const ry = r * 1.02;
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
      return s;
    }

    case 'dreidel': {
      // Classic Hanukkah dreidel cookie silhouette (stem top + square body + pointed bottom tip)
      const w = r * 0.72;
      const stemW = r * 0.19;
      s.moveTo(0, -r * 1.04); // bottom spinning tip
      s.lineTo(w, -r * 0.38);
      s.lineTo(w, r * 0.46);
      s.lineTo(stemW, r * 0.46);
      s.lineTo(stemW, r * 1.02);
      s.lineTo(-stemW, r * 1.02);
      s.lineTo(-stemW, r * 0.46);
      s.lineTo(-w, r * 0.46);
      s.lineTo(-w, -r * 0.38);
      s.closePath();
      return s;
    }

    case 'pomegranate': {
      const k = r * 0.86;
      s.moveTo(0, -k * 1.08);
      s.bezierCurveTo(k * 1.15, -k * 0.82, k * 1.10, k * 0.45, k * 0.30, k * 0.60);
      s.lineTo(k * 0.42, k * 1.08);
      s.lineTo(k * 0.14, k * 0.86);
      s.lineTo(0, k * 1.16);
      s.lineTo(-k * 0.14, k * 0.86);
      s.lineTo(-k * 0.42, k * 1.08);
      s.lineTo(-k * 0.30, k * 0.60);
      s.bezierCurveTo(-k * 1.10, k * 0.45, -k * 1.15, -k * 0.82, 0, -k * 1.08);
      return s;
    }

    case 'heart': {
      s.moveTo(0, -r * 0.88);
      s.bezierCurveTo(r * 0.96, -r * 0.34, r * 1.14, r * 0.58, r * 0.48, r * 0.86);
      s.bezierCurveTo(r * 0.16, r * 0.98, 0.02 * r, r * 0.66, 0, r * 0.52);
      s.bezierCurveTo(-0.02 * r, r * 0.66, -r * 0.16, r * 0.98, -r * 0.48, r * 0.86);
      s.bezierCurveTo(-r * 1.14, r * 0.58, -r * 0.96, -r * 0.34, 0, -r * 0.88);
      return s;
    }

    case 'round-scallop': {
      const petals = 12;
      const segs = 144;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const rr = r * (0.91 + 0.09 * Math.abs(Math.cos((petals * a) / 2)));
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) s.moveTo(px, py);
        else s.lineTo(px, py);
      }
      s.closePath();
      return s;
    }

    case 'crown': {
      s.moveTo(-r * 0.84, -r * 0.55);
      s.lineTo(r * 0.84, -r * 0.55);
      s.lineTo(r * 0.98, r * 0.42);
      s.lineTo(r * 0.44, -r * 0.02);
      s.lineTo(0, r * 0.72);
      s.lineTo(-r * 0.44, -r * 0.02);
      s.lineTo(-r * 0.98, r * 0.42);
      s.closePath();
      return s;
    }

    case 'olive-branch': {
      s.moveTo(-r * 0.95, -r * 0.18);
      s.quadraticCurveTo(0, r * 0.35, r * 0.95, -r * 0.08);
      s.quadraticCurveTo(0, r * 0.15, -r * 0.95, -r * 0.18);
      s.closePath();
      return s;
    }
  }
}

/**
 * Offsets a closed 2D THREE.Shape radially inward or outward using sampled points.
 * Positive `offsetMm` expands outward; negative shrinks inward.
 */
export function offsetClosedShape(
  shape: THREE.Shape,
  offsetMm: number,
  samples = 96
): THREE.Vector2[] {
  const raw = shape.getSpacedPoints(samples);
  if (raw.length > 1 && raw[0].distanceTo(raw[raw.length - 1]) < 1e-4) {
    raw.pop();
  }
  const n = raw.length;
  if (n < 3) return raw;

  // Determine signed area to know CCW vs CW winding
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % n];
    area2 += a.x * b.y - b.x * a.y;
  }
  const sign = area2 >= 0 ? 1 : -1; // +1 for CCW (outward normal is (dy, -dx))

  const out: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const prev = raw[(i - 1 + n) % n];
    const curr = raw[i];
    const next = raw[(i + 1) % n];
    const t1 = new THREE.Vector2().subVectors(curr, prev).normalize();
    const t2 = new THREE.Vector2().subVectors(next, curr).normalize();
    const n1 = new THREE.Vector2(t1.y * sign, -t1.x * sign);
    const n2 = new THREE.Vector2(t2.y * sign, -t2.x * sign);
    const avg = n1.add(n2);
    const len = avg.length();
    if (len < 1e-4) {
      out.push(curr.clone());
    } else {
      avg.divideScalar(len);
      // Miter clamp prevents spikes at sharp inner corners
      const dot = Math.max(0.42, avg.dot(n2));
      const dist = Math.min(Math.abs(offsetMm) * 1.6, Math.abs(offsetMm) / dot) * Math.sign(offsetMm);
      out.push(new THREE.Vector2(curr.x + avg.x * dist, curr.y + avg.y * dist));
    }
  }
  return out;
}

/**
 * Builds a hollow ring extrusion between `outerPts` and `innerPts` (great for cutter walls!).
 */
export function makeWallFromLoops(
  outerPts: THREE.Vector2[],
  innerPts: THREE.Vector2[],
  heightMm: number,
  zBase = 0
): THREE.BufferGeometry {
  const shape = new THREE.Shape(outerPts);
  shape.closePath();
  const hole = new THREE.Path([...innerPts].reverse());
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: heightMm,
    bevelEnabled: false,
    curveSegments: 1,
  });
  if (zBase !== 0) geo.translate(0, 0, zBase);
  const norm = normalizeGeometry(geo);
  geo.dispose();
  return norm;
}

/**
 * Creates 3D Hebrew text mirrored along X (and fixes triangle winding so normals stay outward!)
 * so cookie stamps and wax seals imprint readable Hebrew onto dough/wax.
 */
export function createMirroredTextGeometry3D(
  font: opentype.Font,
  text: string,
  opts: {
    fontSizeMm: number;
    heightMm: number;
    x?: number;
    y?: number;
    zBase?: number;
    maxWidthMm?: number;
    letterSpacingMm?: number;
    mirrored?: boolean;
  }
): THREE.BufferGeometry | null {
  const geo = createTextGeometry3D(font, text, {
    fontSizeMm: opts.fontSizeMm,
    heightMm: opts.heightMm,
    x: 0,
    y: 0,
    zBase: opts.zBase ?? 0,
    maxWidthMm: opts.maxWidthMm,
    letterSpacingMm: opts.letterSpacingMm,
    bevelMm: 0,
  });
  if (!geo) return null;

  if (opts.mirrored) {
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, -pos.getX(i));
    }
    // Flip winding of every triangle after negative X reflection so normals remain outward!
    for (let i = 0; i < pos.count; i += 3) {
      const bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1);
      const cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);
      pos.setXYZ(i + 1, cx, cy, cz);
      pos.setXYZ(i + 2, bx, by, bz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  if (opts.x || opts.y) {
    geo.translate(opts.x ?? 0, opts.y ?? 0, 0);
  }
  geo.computeBoundingBox();
  return normalizeGeometry(geo);
}
