import type { CrossSection, Manifold, ManifoldToplevel, Vec2 } from 'manifold-3d';
import type { Font } from 'opentype.js';
import { lettering, type Keep } from './solids.ts';

export const tau = 2 * Math.PI;
export const repeat = <T>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i));

/** Scoped operations. All native handles, including temporary outlines, belong to withSolids. */
export function geometryTools(api: ManifoldToplevel, keep: Keep, font?: Font) {
  const { CrossSection: C, Manifold: M } = api;
  const disk = (r: number, n = 96) => keep(C.circle(r, n));
  const polygon = (points: Vec2[]) => keep(new C(points));
  const polar = (n: number, radius: (angle: number, i: number) => number, start = 0) =>
    polygon(repeat(n, (i): Vec2 => {
      const a = start + tau * i / n;
      const r = radius(a, i);
      return [r * Math.cos(a), r * Math.sin(a)];
    }));
  const hex = (flats: number) => polar(6, () => flats / Math.sqrt(3), Math.PI / 6);
  const rect = (w: number, h: number, r = 0) => {
    if (!r) return keep(C.square([w, h], true));
    const core = keep(C.square([w - 2*r, h - 2*r], true));
    return keep(core.offset(r, 'Round', 2, 40));
  };
  const at = (c: CrossSection, x: number, y: number) => keep(c.translate(x, y));
  const rotate = (c: CrossSection, angle: number) => keep(c.rotate(angle));
  const union = (profiles: CrossSection[]) => keep(C.union(profiles));
  const cut = (a: CrossSection, b: CrossSection) => keep(a.subtract(b));
  const rim = (shape: CrossSection, width: number) => cut(shape, keep(shape.offset(-width)));
  const ring = (r: number, w: number, n = 96) => cut(disk(r, n), disk(r - w, n));
  const lift = (shape: Manifold, z: number) => keep(shape.translate(0, 0, z));
  const slab = (c: CrossSection, h: number, z = 0) => {
    const solid = keep(c.extrude(h));
    return z ? lift(solid, z) : solid;
  };
  const join = (parts: Manifold[]) => keep(M.union(parts));
  const label = (text: string, w: number, h: number, size = h * 2) => {
    if (!font) throw new Error('Missing font');
    return lettering(api, keep, font, text.trim(), size, w, h, 0.5);
  };
  return { keep, disk, polygon, polar, hex, rect, at, rotate, union, cut, rim, ring, lift, slab, join, label };
}

export type GeometryTools = ReturnType<typeof geometryTools>;
