import type { CrossSection, Vec2 } from 'manifold-3d';
import type { Project } from './collection.ts';
import { repeat, tau, type GeometryTools } from './studioGeometry.ts';

export interface FlatDesign {
  base: CrossSection;
  decoration?: CrossSection;
  thickness: number;
  rise: number;
}

export function clock(g: GeometryTools, { values, style, text }: Project): FlatDesign {
  const { label, at, rotate, disk, rect, union, cut, polar } = g;
  const { diameter, bore, thickness, rise, interval } = values;
  const r = diameter / 2;
  const face = style === 0 ? polar(288, a => r * (0.96 + 0.04 * Math.cos(12*a)))
    : style === 1 ? disk(r, 180) : polar(12, () => r);
  const marks = repeat(60, i => {
    const hour = i % 5 === 0;
    const tick = rect(hour ? r * 0.035 : r * 0.014, hour ? r * 0.082 : r * 0.036);
    return rotate(at(tick, 0, r * (hour ? 0.856 : 0.877)), -6 * i);
  });
  for (let n = interval; n <= 12; n += interval) {
    const angle = tau * n / 12;
    const num = label(String(n), r * 0.232, r * 0.152, r * 0.216);
    marks.push(at(num, r * 0.682 * Math.sin(angle), r * 0.682 * Math.cos(angle)));
  }
  if (text.trim()) marks.push(at(label(text, r * 0.78, r * 0.13), 0, -r * 0.32));
  return { base: cut(face, disk(bore/2)), decoration: union(marks), thickness, rise };
}

export function trellis(g: GeometryTools, { values, style, text }: Project): FlatDesign {
  const { keep, disk, at, polygon, rotate, ring, rect, hex, union, cut, label } = g;
  const { diameter, reach, count, strut, thickness } = values;
  const r = diameter / 2;
  const border = Math.max(4.5, strut + 1.5);
  let grid: CrossSection;
  if (style === 1) {
    const pitch = diameter / count;
    const cell = hex(pitch - strut);
    const holes: CrossSection[] = [];
    for (let i = -count; i <= count; i++) for (let j = -count; j <= count; j++) {
      const x = pitch * (i + j/2), y = pitch * Math.sqrt(3) * j/2;
      if (Math.hypot(x, y) < r + pitch) holes.push(at(cell, x, y));
    }
    grid = cut(disk(r - 1), union(holes));
  } else {
    const bar = rect(diameter * 1.6, strut);
    const lines = style === 0
      ? repeat(count, i => {
          const offset = diameter * ((i + 0.5) / count - 0.5);
          return [-45, 45].map(a => rotate(at(bar, 0, offset), a));
        }).flat()
      : [ring(r * 0.56, strut), ...repeat(count + 2, i => rotate(bar, i * 180 / (count + 2)))];
    grid = keep(union(lines).intersect(disk(r - 1, 128)));
  }
  const spine = polygon([[-0.8, -r - reach], [0.8, -r - reach], [3, -r - reach + 16],
    [3, -0.86*r], [-3, -0.86*r], [-3, -r - reach + 16]]);
  const frame = [ring(r, border, 128), grid, at(spine, -0.46*r, 0), at(spine, 0.46*r, 0)];
  let decoration: CrossSection | undefined;
  if (text.trim()) {
    frame.push(rect(1.95*r, 0.32*r, 4));
    decoration = label(text, 1.56*r, 0.216*r);
  }
  return { base: union(frame), decoration, thickness, rise: 0.8 };
}

export function bookmark(g: GeometryTools, { values, style, text }: Project): FlatDesign {
  const { keep, rect, polygon, polar, at, label, union, rim, disk, ring, cut } = g;
  const { width, length, thickness, hole, rise } = values;
  const radius = width * 0.59;
  const x = length / 2 - radius;
  const tag = at(rect(length - radius, width, 5), -radius / 2, 0);
  const body = union([tag, at(disk(radius), x, 0)]);
  const window = style === 0 ? polygon(repeat(96, (i): Vec2 => {
    const a = i * tau / 96, s = radius / 27;
    return [-16 * s * Math.sin(a) ** 3, s * (2 + 13*Math.cos(a) - 5*Math.cos(2*a) - 2*Math.cos(3*a) - Math.cos(4*a))];
  })) : style === 1 ? polar(10, (_, i) => radius * (i % 2 ? 0.32 : 0.64), Math.PI / 2)
    : polar(108, a => radius * (0.495 + 0.115 * Math.cos(6*a)));
  const eyelet = -length / 2 + 10;
  const base = cut(body, union([at(window, x, 0), at(disk(hole / 2, 48), eyelet, 0)]));
  const accents = [rim(keep(body.offset(-1.6)), 0.9), at(ring(hole/2 + 2.1, 1, 48), eyelet, 0)];
  const left = eyelet + 8, right = x - radius;
  if (text.trim()) accents.push(at(label(text, right - left, width * 0.48), (left + right)/2, 0));
  return { base, decoration: union(accents), thickness, rise };
}

/** Same closed contours as the two printable layers, transformed only once from Y-up to SVG. */
export function laserSvg({ base, decoration }: FlatDesign) {
  const { min, max } = base.bounds();
  const w = +(max[0] - min[0]).toFixed(4), h = +(max[1] - min[1]).toFixed(4);
  const path = (shape: CrossSection) => shape.toPolygons().map(loop => 'M' + loop.map(([x, y]) =>
    +(x - min[0]).toFixed(4) + ',' + +(max[1] - y).toFixed(4)).join('L') + 'Z').join('');
  const engrave = decoration && !decoration.isEmpty()
    ? '<path id="engrave" fill="#111111" fill-rule="evenodd" d="' + path(decoration) + '"/>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
  ${engrave}
  <path id="cut" fill="none" stroke="#ff0000" stroke-width="0.05" d="${path(base)}"/>
</svg>`;
}
