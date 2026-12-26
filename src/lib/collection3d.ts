import type { Project } from './collection.ts';
import { studios } from './collection.ts';
import { withSolids, solidPart } from './solids.ts';
import { geometryTools, type GeometryTools } from './studioGeometry.ts';
import { loadFont } from './fontEngine.ts';
import { gyro, lantern, honeycomb, cables } from './sculptures.ts';
import { bookmark, clock, trellis, laserSvg } from './flatDesigns.ts';
import { qrStand } from './qrStand.ts';

function outline(g: GeometryTools, p: Project) {
  switch (p.kind) {
    case 'bookmark': return bookmark(g, p);
    case 'clock': return clock(g, p);
    case 'trellis': return trellis(g, p);
    default: throw new Error('This model has no flat outline');
  }
}

export async function buildCollection(p: Project) {
  const font = studios[p.kind].inscription ? await loadFont(p.font) : undefined;
  return withSolids((api, keep) => {
    const g = geometryTools(api, keep, font);
    switch (p.kind) {
      case 'lantern': return lantern(g, p);
      case 'gyro': return gyro(g, p);
      case 'honeycomb': return honeycomb(g, p);
      case 'cables': return cables(g, p);
      case 'qr-stand': return qrStand(g, p);
      default: {
        const { base, decoration, thickness, rise } = outline(g, p);
        const parts = [solidPart('Outline', g.slab(base, thickness), p.colors[0])];
        if (decoration && !decoration.isEmpty()) {
          parts.push(solidPart('Detail', g.slab(decoration, rise, thickness), p.colors[1]));
        }
        return parts;
      }
    }
  });
}

export async function collectionSvg(p: Project) {
  const font = await loadFont(p.font);
  return withSolids((api, keep) => laserSvg(outline(geometryTools(api, keep, font), p)));
}
