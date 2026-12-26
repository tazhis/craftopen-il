import QRCode from 'qrcode';
import type { CrossSection, Vec2 } from 'manifold-3d';
import type { Project } from './collection.ts';
import type { MeshPart3D } from './export3d.ts';
import { solidPart } from './solids.ts';
import { repeat, type GeometryTools } from './studioGeometry.ts';

export function qrLayout({ values, data }: Project) {
  const modules = QRCode.create(data, { errorCorrectionLevel: 'M' }).modules;
  // Include four full white modules on every side, plus a further material margin.
  const pitch = (values.width - 6) / (modules.size + 8);
  return { modules, pitch };
}

export function qrStand(g: GeometryTools, p: Project) {
  const { width, plate, foot, gap, rise } = p.values;
  const { at, polygon, union, cut, rect, label, slab } = g;
  const { modules, pitch } = qrLayout(p);
  const n = modules.size;
  const tab = width * 0.68;
  const caption = p.text.trim() ? width * 0.19 : 0;
  const top = 6 + caption + width;
  const w = width / 2;
  let panel: CrossSection;
  if (p.style === 0) panel = at(rect(width, top - 6, 6), 0, (top + 6)/2);
  else if (p.style === 1) panel = polygon([[-w, 6], [w, 6],
    ...repeat(49, (i): Vec2 => [w * Math.cos(i * Math.PI/48), top + 0.34 * w * Math.sin(i * Math.PI/48)])]);
  else panel = polygon([[-w, 6], [w, 6], [w, top-8], [w-8, top], [8-w, top], [-w, top-8]]);
  const backing = union([panel, at(rect(tab, 8), 0, 4)]);
  const slots = cut(rect(width + 6, foot, 6), rect(tab + gap, plate + gap));
  const base = at(slots, 0, -foot/2 - 6);

  // Merge dark runs. A small chamfer at each run end keeps diagonally adjacent
  // modules from sharing a non-manifold vertical edge in the printed relief.
  const ink: CrossSection[] = [];
  const d = 0.075 * pitch;
  for (let row = 0; row < n; row++) {
    const y = 6 + caption + w + (n / 2 - row - 1) * pitch;
    const z = y + pitch;
    let col = 0;
    while (col < n) {
      if (!modules.get(row, col)) { col++; continue; }
      const a = (col - n/2) * pitch;
      while (col < n && modules.get(row, col)) col++;
      const b = (col - n/2) * pitch;
      ink.push(polygon([[a + d, y], [b - d, y], [b, y + d], [b, z - d],
        [b - d, z], [a + d, z], [a, z - d], [a, y + d]]));
    }
  }
  if (caption) ink.push(at(label(p.text, 0.84 * width, 0.66 * caption), 0, 6 + caption * 0.55));
  return [
    solidPart('Plaque', slab(backing, plate), p.colors[0]),
    solidPart('QR relief', slab(union(ink), rise, plate), p.colors[1]),
    solidPart('Slotted foot', slab(base, 6), p.colors[1]),
  ];
}

/** Transform a copy for display. Print files always use the original flat, separated parts. */
export function assembleQr(parts: MeshPart3D[], p: Project) {
  return parts.map(part => {
    const geometry = part.geometry.clone();
    if (part.name === 'Slotted foot') geometry.translate(0, p.values.foot/2 + 6, 0);
    else geometry.rotateX(Math.PI / 2).translate(0, p.values.plate / 2, 0);
    return { ...part, geometry };
  });
}
