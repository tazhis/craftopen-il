import type { Manifold, Vec2 } from 'manifold-3d';
import type { Project } from './collection.ts';
import { repeat, type GeometryTools } from './studioGeometry.ts';
import { solidPart } from './solids.ts';

/** Two concentric helical lattices share their top and bottom rings. */
export function lantern(g: GeometryTools, { values, style, colors }: Project) {
  const { keep, at, rect, rotate, union, disk, ring, slab, join, lift } = g;
  const { diameter, width, count, turn, height, seat } = values;
  const radius = diameter / 2;
  const span = height - 9;
  const foot = join([slab(disk(radius, 128), 2.4), slab(ring(radius, 7, 128), 5),
    slab(ring(seat/2 + 1.8, 1.8), 4.4)]);
  const collar = slab(ring(radius, 7, 128), 4, height - 4);
  const sweep = (r: number, depth: number, degrees: number, length: number) => {
    const fin = at(rect(depth, width), r, 0);
    const profile = union(repeat(count, i => rotate(fin, i * 360 / count)));
    return keep(profile.extrude(length, Math.ceil(Math.abs(degrees) / 3), degrees));
  };
  const ribs: Manifold[] = [];
  if (style === 0) {
    ribs.push(sweep(radius - 1.8, 2.4, turn, span), sweep(radius - 5, 2.4, -turn, span));
  } else if (style === 1) {
    ribs.push(sweep(radius - 3.5, 5, turn, span));
  } else {
    // Reverse the twist at a horizontal bridge so both sweeps end on solid material.
    const half = (span - 2) / 2;
    ribs.push(sweep(radius - 3.5, 5, turn / 2, half),
      slab(ring(radius, 7, 128), 2, half),
      lift(keep(sweep(radius - 3.5, 5, -turn / 2, half).rotate(0, 0, turn / 2)), half + 2));
  }
  return [solidPart('Shade', lift(join(ribs), 5), colors[0]),
    solidPart('LED seat and collars', join([foot, collar]), colors[1])];
}

/** Each neighbor follows the same captive V profile with a constant radial air gap. */
export function gyro(g: GeometryTools, { values, style, colors, text }: Project) {
  const { keep, polygon, rotate, slab, at, union, disk, label } = g;
  const { diameter, height, count, gap } = values;
  const radius = diameter / 2;
  const ridge = 2;
  const hub = radius * 0.38;
  const pitch = (radius - ridge - hub) / count;
  const side = (r: number): Vec2[] => [
    [r, 0], [r + ridge, 2.4], [r + ridge, height - 2.4], [r, height],
  ];
  function lathe(outer: number, inner: number) {
    const inside: Vec2[] = inner ? side(inner).reverse() : [[0, height], [0, 0]];
    return keep(polygon([...side(outer), ...inside]).revolve(128));
  }
  let center = lathe(hub, 0);
  if (style === 1) {
    const petal = at(keep(disk(1, 36).scale([hub * 0.28, hub * 0.118])), 0.61 * hub, 0);
    const holes = union([disk(hub * 0.17), ...repeat(8, i => rotate(petal, i * 45))]);
    center = keep(center.subtract(slab(holes, height + 2, -1)));
  }
  if (style === 2) center = keep(center.subtract(slab(disk(10.5), height + 2, -1)));
  const parts = [solidPart('Hub', center, colors[0])];
  for (let i = 1; i <= count; i++) {
    const annulus = lathe(hub + pitch * i, hub + pitch * (i - 1) + gap);
    parts.push(solidPart('Ring ' + i, annulus, colors[i % 2]));
  }
  if (style === 0 && text.trim()) {
    const mark = label(text, hub * 1.62, hub * 0.85);
    if (!mark.isEmpty()) parts.push(solidPart('Monogram', slab(mark, 0.6, height), colors[1]));
  }
  return parts;
}

// Axial coordinates and the number of steps below the tallest compartment.
const layouts = [
  [[0, 0, 1], [-1, 1, 0], [0, 1, 0], [-1, 0, 1], [1, 0, 1], [0, -1, 2], [1, -1, 2]],
  [[-1, 0, 2], [0, 0, 1], [1, 0, 0], [-1, 1, 1], [0, 1, 0]],
  [[-1, 0, 1], [0, 0, 0], [1, 0, 2]],
];

export function honeycomb(g: GeometryTools, { values, style, colors }: Project) {
  const { at, hex, keep, slab, cut, join } = g;
  const { cell, wall, height, drop, rim } = values;
  const pitch = cell + 2 * wall - 0.8;
  const outer = hex(cell + 2 * wall);
  const section = cut(outer, hex(cell));
  const bodies: Manifold[] = [], lips: Manifold[] = [];
  for (const [q, r, step] of layouts[style]) {
    const x = (q + r/2) * pitch;
    const y = Math.sqrt(3) * r/2 * pitch;
    const h = height - step * drop;
    const profile = at(section, x, y);
    bodies.push(slab(at(outer, x, y), 2.4), slab(profile, h - rim));
    lips.push(slab(profile, rim, h - rim));
  }
  // Neighbors overlap by 0.8 mm. Remove the taller walls from the shorter rims.
  const body = join(bodies);
  return [solidPart('Honeycomb', body, colors[0]), solidPart('Lips', keep(join(lips).subtract(body)), colors[1])];
}

export function cables(g: GeometryTools, { values, style, colors }: Project) {
  const { at, rect, disk, polygon, slab, union, cut } = g;
  const { count, bore, mouth, height, spacing } = values;
  const pitch = bore + spacing;
  const width = pitch * (count - 1) + bore + (style === 1 ? 11 : 32);
  const depth = bore + 12;
  const r = bore / 2;
  const neck = mouth * bore / 200;
  const entrance = polygon([[-neck - 1.4, -depth/2 - 0.2], [neck + 1.4, -depth/2 - 0.2],
    [neck, -depth/2 + 1.6], [neck, 0], [-neck, 0], [-neck, -depth/2 + 1.6]]);
  const groove = union([entrance, disk(r, 64)]);
  const openings = repeat(count, i => at(groove, (i - (count-1)/2) * pitch, -1));
  if (style !== 1) {
    const mount = style === 0 ? disk(2.2, 48) : rect(3.6, 8, 1.2);
    for (const sign of [-1, 1]) openings.push(at(mount, sign * (width/2 - 7), 0));
  }
  const body = cut(rect(width, depth, 4), union(openings));
  return [solidPart('Cable channels', slab(body, height - 1.2), colors[0]),
    solidPart('Top band', slab(body, 1.2, height - 1.2), colors[1])];
}
