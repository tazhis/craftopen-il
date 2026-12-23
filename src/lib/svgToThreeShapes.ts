import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type opentype from 'opentype.js';
import { textToSvgPath } from './fontEngine';

/**
 * Converts an opentype.js vector Path into Three.js Shape objects with proper
 * inner counter holes (e.g. Hebrew ם, ס, ט, ק, ף, ה).
 * Y is negated so SVG Y-down maps cleanly to Slicer XY (looking down from +Z).
 */
export function opentypePathToThreeShapes(otPath: opentype.Path): THREE.Shape[] {
  const shapePath = new THREE.ShapePath();
  let hasMove = false;

  for (const cmd of otPath.commands) {
    switch (cmd.type) {
      case 'M':
        shapePath.moveTo(cmd.x, -cmd.y);
        hasMove = true;
        break;
      case 'L':
        if (hasMove) shapePath.lineTo(cmd.x, -cmd.y);
        break;
      case 'Q':
        if (hasMove) shapePath.quadraticCurveTo(cmd.x1, -cmd.y1, cmd.x, -cmd.y);
        break;
      case 'C':
        if (hasMove) {
          shapePath.bezierCurveTo(cmd.x1, -cmd.y1, cmd.x2, -cmd.y2, cmd.x, -cmd.y);
        }
        break;
      case 'Z':
        if (hasMove && shapePath.currentPath) {
          shapePath.currentPath.closePath();
        }
        break;
    }
  }

  return SVGLoader.createShapes(shapePath);
}

export interface CreateText3DOptions {
  fontSizeMm: number;
  heightMm: number;
  x?: number;
  y?: number;
  zBase?: number;
  maxWidthMm?: number;
  letterSpacingMm?: number;
  bevelMm?: number;
}

/**
 * Converts a logical Hebrew/mixed string into an extruded 3D BufferGeometry in
 * Slicer Z-up coordinates centered at `(x, y)` and resting on `z = zBase`.
 */
export function createTextGeometry3D(
  font: opentype.Font,
  text: string,
  opts: CreateText3DOptions
): THREE.BufferGeometry | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const run = textToSvgPath(font, trimmed, {
    fontSizeMm: opts.fontSizeMm,
    x: 0,
    y: 0,
    align: 'center',
    verticalAlign: 'middle',
    maxWidthMm: opts.maxWidthMm,
    letterSpacingMm: opts.letterSpacingMm,
  });

  if (run.glyphs.length === 0) return null;

  const geometries: THREE.BufferGeometry[] = [];
  const bevel = Math.max(0, Math.min(0.35, opts.bevelMm ?? 0));
  const depth = Math.max(0.2, opts.heightMm);

  for (const glyph of run.glyphs) {
    if (!glyph.path.commands.length) continue;
    const shapes = opentypePathToThreeShapes(glyph.path);
    if (shapes.length === 0) continue;

    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: bevel > 0.01,
      bevelThickness: bevel,
      bevelSize: bevel * 0.65,
      bevelSegments: 1,
      curveSegments: 8,
    });
    geometries.push(geo.index ? geo.toNonIndexed() : geo);
  }

  if (geometries.length === 0) return null;

  let merged: THREE.BufferGeometry | null = null;
  try {
    // Normalize attributes so mergeGeometries never rejects differing uv/normal sets
    const normalized = geometries.map((g) => {
      const clean = g.index ? g.toNonIndexed() : g;
      clean.computeVertexNormals();
      for (const name of Object.keys(clean.attributes)) {
        if (name !== 'position' && name !== 'normal') {
          clean.deleteAttribute(name);
        }
      }
      return clean;
    });
    merged = mergeGeometries(normalized, false);
    for (const g of normalized) g.dispose();
  } catch {
    merged = geometries[0];
    for (let i = 1; i < geometries.length; i++) geometries[i].dispose();
  }

  if (!merged) return null;

  merged.computeBoundingBox();
  const bb = merged.boundingBox!;
  const cx = (bb.min.x + bb.max.x) / 2;
  const cy = (bb.min.y + bb.max.y) / 2;
  const minZ = bb.min.z;

  merged.translate(
    (opts.x ?? 0) - cx,
    (opts.y ?? 0) - cy,
    (opts.zBase ?? 0) - minZ
  );
  merged.computeVertexNormals();
  merged.computeBoundingBox();
  return merged;
}

/**
 * Helper to ensure any BufferGeometry is non-indexed with clean normals and
 * only position/normal attributes (safe for STL/3MF export and merging).
 */
export function normalizeGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal') {
      g.deleteAttribute(name);
    }
  }
  g.computeVertexNormals();
  return g;
}

export function disposeParts(parts: Array<{ geometry: THREE.BufferGeometry }>): void {
  for (const p of parts) {
    p.geometry.dispose();
  }
}
