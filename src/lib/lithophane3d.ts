import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MeshPart3D } from './export3d';

function normalizeGeometryLocal(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal') {
      g.deleteAttribute(name);
    }
  }
  g.computeVertexNormals();
  return g;
}

export type LithophaneMode = 'flat' | 'curved' | 'keychain';

export interface LithophaneConfig {
  mode: LithophaneMode;
  widthMm: number;
  heightMm: number;
  minThicknessMm: number;
  maxThicknessMm: number;
  borderMm: number;
  curveAngleDeg: number;
  resolutionPx: number;
  contrast: number; // -50..80
  negative: boolean;
}

/**
 * Pure math builder generating a 100% watertight closed manifold lithophane
 * mesh from a normalized grayscale height matrix (`nx × ny`, values in `[0, 1]`,
 * where `1` = brightest / thinnest and `0` = darkest / thickest).
 * Coordinates are Slicer Z-up (lying flat for `flat`/`keychain`, curved standing up
 * or gently arched for `curved`).
 */
export function buildLithophaneGeometryFromGrid(
  grid: Float32Array,
  nx: number,
  ny: number,
  cfg: LithophaneConfig
): THREE.BufferGeometry {
  const w = Math.max(30, cfg.widthMm);
  const h = Math.max(30, cfg.heightMm);
  const minT = Math.max(0.5, cfg.minThicknessMm);
  const maxT = Math.max(minT + 0.5, cfg.maxThicknessMm);
  const border = Math.max(0, Math.min(10, cfg.borderMm));

  const positions: number[] = [];
  const indices: number[] = [];

  const isCurved = cfg.mode === 'curved';
  const thetaTotal = (Math.max(25, Math.min(165, cfg.curveAngleDeg)) * Math.PI) / 180;
  const arcRadius = isCurved ? w / thetaTotal : 0;

  const frontPoint = (u: number, v: number, thick: number): [number, number, number] => {
    if (isCurved) {
      const theta = (u - 0.5) * thetaTotal;
      const r = arcRadius + thick;
      return [r * Math.sin(theta), r * Math.cos(theta) - arcRadius, v * h];
    }
    return [(u - 0.5) * w, (v - 0.5) * h, thick];
  };

  const backPoint = (u: number, v: number): [number, number, number] => {
    if (isCurved) {
      const theta = (u - 0.5) * thetaTotal;
      return [arcRadius * Math.sin(theta), arcRadius * Math.cos(theta) - arcRadius, v * h];
    }
    return [(u - 0.5) * w, (v - 0.5) * h, 0];
  };

  const sampleThick = (ix: number, iy: number): number => {
    const px = (ix / (nx - 1)) * w;
    const py = (iy / (ny - 1)) * h;
    if (border > 0 && (px < border || px > w - border || py < border || py > h - border)) {
      return maxT;
    }
    // Flip Y so top of image corresponds to +Y (flat) / +Z (curved standing upright)
    const imgRow = ny - 1 - iy;
    const lum = grid[imgRow * nx + ix];
    const mapped = cfg.negative ? lum : 1 - lum;
    return minT + Math.max(0, Math.min(1, mapped)) * (maxT - minT);
  };

  // Front vertices: [0 .. nx*ny - 1]
  for (let iy = 0; iy < ny; iy++) {
    const v = iy / (ny - 1);
    for (let ix = 0; ix < nx; ix++) {
      const u = ix / (nx - 1);
      const t = sampleThick(ix, iy);
      const [x, y, z] = frontPoint(u, v, t);
      positions.push(x, y, z);
    }
  }

  // Back vertices: [nx*ny .. 2*nx*ny - 1]
  const bOff = nx * ny;
  for (let iy = 0; iy < ny; iy++) {
    const v = iy / (ny - 1);
    for (let ix = 0; ix < nx; ix++) {
      const u = ix / (nx - 1);
      const [x, y, z] = backPoint(u, v);
      positions.push(x, y, z);
    }
  }

  const fIdx = (ix: number, iy: number) => iy * nx + ix;
  const bIdx = (ix: number, iy: number) => bOff + iy * nx + ix;

  // Front & back surface quads
  for (let iy = 0; iy < ny - 1; iy++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = fIdx(ix, iy);
      const b = fIdx(ix + 1, iy);
      const c = fIdx(ix + 1, iy + 1);
      const d = fIdx(ix, iy + 1);
      indices.push(a, b, c, a, c, d);

      const ba = bIdx(ix, iy);
      const bb = bIdx(ix + 1, iy);
      const bc = bIdx(ix + 1, iy + 1);
      const bd = bIdx(ix, iy + 1);
      indices.push(ba, bc, bb, ba, bd, bc);
    }
  }

  // Perimeter walls sealing front & back cleanly into a watertight solid
  // Bottom edge (iy = 0)
  for (let ix = 0; ix < nx - 1; ix++) {
    indices.push(fIdx(ix, 0), bIdx(ix, 0), bIdx(ix + 1, 0));
    indices.push(fIdx(ix, 0), bIdx(ix + 1, 0), fIdx(ix + 1, 0));
  }
  // Top edge (iy = ny - 1)
  for (let ix = 0; ix < nx - 1; ix++) {
    const yTop = ny - 1;
    indices.push(fIdx(ix, yTop), fIdx(ix + 1, yTop), bIdx(ix + 1, yTop));
    indices.push(fIdx(ix, yTop), bIdx(ix + 1, yTop), bIdx(ix, yTop));
  }
  // Left edge (ix = 0)
  for (let iy = 0; iy < ny - 1; iy++) {
    indices.push(fIdx(0, iy), fIdx(0, iy + 1), bIdx(0, iy + 1));
    indices.push(fIdx(0, iy), bIdx(0, iy + 1), bIdx(0, iy));
  }
  // Right edge (ix = nx - 1)
  for (let iy = 0; iy < ny - 1; iy++) {
    const xR = nx - 1;
    indices.push(fIdx(xR, iy), bIdx(xR, iy), bIdx(xR, iy + 1));
    indices.push(fIdx(xR, iy), bIdx(xR, iy + 1), fIdx(xR, iy + 1));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const clean = normalizeGeometryLocal(geo);
  geo.dispose();

  clean.computeBoundingBox();
  if (isCurved) {
    // Shift curved lithophane so its bottom edge rests flat on Z=0
    clean.translate(0, 0, -clean.boundingBox!.min.z);
  }
  return clean;
}

/**
 * Samples an HTMLImageElement or HTMLCanvasElement into a grayscale float matrix
 * and returns a watertight MeshPart3D array (plus keychain top loop if selected).
 */
export function buildLithophane3DParts(
  source: HTMLImageElement | HTMLCanvasElement,
  cfg: LithophaneConfig
): MeshPart3D[] {
  const aspect = Math.max(0.4, Math.min(2.5, cfg.heightMm / Math.max(1, cfg.widthMm)));
  const nx = Math.max(40, Math.min(180, Math.round(cfg.resolutionPx)));
  const ny = Math.max(40, Math.min(180, Math.round(nx * aspect)));

  const canvas = document.createElement('canvas');
  canvas.width = nx;
  canvas.height = ny;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, nx, ny);

  const srcW = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const scale = Math.max(nx / Math.max(1, srcW), ny / Math.max(1, srcH));
  const dw = srcW * scale;
  const dh = srcH * scale;
  ctx.drawImage(source, (nx - dw) / 2, (ny - dh) / 2, dw, dh);

  const data = ctx.getImageData(0, 0, nx, ny).data;
  const grid = new Float32Array(nx * ny);
  const cFactor = (259 * (cfg.contrast * 1.4 + 255)) / (255 * (259 - cfg.contrast * 1.4));

  for (let i = 0; i < nx * ny; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    let lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lum = cFactor * (lum - 128) + 128;
    grid[i] = Math.max(0, Math.min(1, lum / 255));
  }

  const plate = buildLithophaneGeometryFromGrid(grid, nx, ny, cfg);

  if (cfg.mode === 'keychain') {
    const loopShape = new THREE.Shape();
    loopShape.absarc(0, 0, 5.2, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 2.3, 0, Math.PI * 2, true);
    loopShape.holes.push(hole);
    const loopGeo = new THREE.ExtrudeGeometry(loopShape, {
      depth: Math.max(2.4, cfg.maxThicknessMm),
      bevelEnabled: false,
      curveSegments: 18,
    });
    loopGeo.translate(0, cfg.heightMm / 2 + 2.8, 0);
    const merged = mergeGeometries([plate, normalizeGeometryLocal(loopGeo)], false);
    plate.dispose();
    loopGeo.dispose();
    if (merged) {
      return [{ name: 'Lithophane_Keychain', geometry: merged, colorHex: '#F8FAFC' }];
    }
  }

  return [{ name: 'Lithophane', geometry: plate, colorHex: '#F8FAFC' }];
}
