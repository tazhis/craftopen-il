/// <reference types="vite/client" />
import * as THREE from 'three';
import type { CrossSection, Manifold, ManifoldToplevel, Mesh, Vec2 } from 'manifold-3d';
import type opentype from 'opentype.js';
import type { MeshPart3D } from './export3d';
import { svgPathToPolylines } from './dxfExport.ts';
import { textToSvgPath } from './fontEngine.ts';

let loading: Promise<ManifoldToplevel> | undefined;
let engine: ManifoldToplevel | undefined;
async function loadEngine() {
  const { default: init } = await import('manifold-3d');
  const wasm = typeof window === 'undefined' ? null : await import('manifold-3d/manifold.wasm?url');
  const module = await init(wasm ? { locateFile: () => wasm.default } : undefined);
  module.setup();
  engine = module;
  return module;
}

// Only plain JS arrays cross the WASM lifetime boundary. Retain the original
// indexed topology for single-material unions without welding rounded vertices.
const meshes = new WeakMap<THREE.BufferGeometry, Mesh>();
const fullModels = new WeakMap<MeshPart3D[], Mesh>();

/** Preserve the union before rounding shared colour boundaries to float32. */
export function rememberUnion(parts: MeshPart3D[], solid: Manifold) {
  fullModels.set(parts, solid.getMesh());
}

function geometry(mesh: Mesh) {
  const positions = new Float32Array(mesh.triVerts.length * 3);
  mesh.triVerts.forEach((v, i) => {
    for (let k = 0; k < 3; k++) positions[3 * i + k] = mesh.vertProperties[v * mesh.numProp + k];
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function joinedStlGeometry(parts: MeshPart3D[]): THREE.BufferGeometry | null {
  const full = fullModels.get(parts);
  if (full) return geometry(full);
  if (!engine || parts.length < 2 || !parts.every(p => meshes.has(p.geometry))) return null;
  const { Manifold } = engine;
  const bodies: Manifold[] = [];
  try {
    for (const p of parts) bodies.push(new Manifold(meshes.get(p.geometry)!));
    const joined = Manifold.union(bodies);
    bodies.push(joined);
    return geometry(joined.getMesh());
  } finally {
    bodies.forEach(body => body.delete());
  }
}

export function solidPart(name: string, solid: Manifold, colorHex: string): MeshPart3D {
  const mesh = solid.getMesh();
  if (!mesh.numTri) throw new Error('לא נוצר גוף להדפסה. בדקו את המידות ואת הטקסט.');
  const geo = geometry(mesh);
  meshes.set(geo, mesh);
  return { name, geometry: geo, colorHex };
}

export type Keep = <T extends CrossSection | Manifold>(value: T) => T;
export async function withSolids<T>(build: (api: ManifoldToplevel, keep: Keep) => T): Promise<T> {
  const api = await (loading ??= loadEngine().catch(error => { loading = undefined; throw error; }));
  const allocated: Array<CrossSection | Manifold> = [];
  const keep: Keep = value => { allocated.push(value); return value; };
  try {
    return build(api, keep);
  } finally {
    for (const value of allocated.reverse()) value.delete();
  }
}

/** Convert SVG coordinates to a centered, upright outline in the print plane. */
export function lettering(
  api: ManifoldToplevel, keep: Keep, font: opentype.Font, text: string,
  size: number, maxW: number, maxH: number, spacing = 0.7
): CrossSection {
  const run = textToSvgPath(font, text, { x: 0, y: 0, fontSizeMm: size, letterSpacingMm: spacing });
  const { x1, y1, x2, y2 } = run.bbox;
  const scale = Math.min(1, maxW / (run.widthMm || 1), maxH / (run.heightMm || 1));
  const contours = svgPathToPolylines(run.d, 10).map(path => path.points.map(([x, y]): Vec2 =>
    [scale * (x - (x1 + x2) / 2), scale * ((y1 + y2) / 2 - y)]));
  return keep(keep(api.CrossSection.nonZero(contours)).simplify(0.008));
}
