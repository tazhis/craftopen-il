import type { CrossSection, Manifold, Vec2 } from 'manifold-3d';
import type { BatchResult } from './batchKeychain';
import { svgPathToPolylines } from './dxfExport';
import type { MeshPart3D } from './export3d';
import { withSolids, solidPart } from './solids';

/** Use the same placed cut, score and engraving paths as SVG and DXF. */
export function buildBatch3DParts(batch: BatchResult, thickness: number, raised: number,
  baseColor: string, accentColor: string): Promise<MeshPart3D[]> {
  return withSolids(({ CrossSection: C, Manifold: M }, keep) => {
    const bodies: Manifold[] = [];
    const details: Manifold[] = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const tag of batch.tags) {
      for (const [x, y] of svgPathToPolylines(tag.outline, 12)[0].points) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const paths = (d: string) => svgPathToPolylines(d, 12).map(line => ({
      closed: line.closed, points: line.points.map(([x, y]): Vec2 => [x - cx, cy - y]),
    }));
    const fill = (d: string) => keep(keep(C.nonZero(paths(d).map(p => p.points))).simplify(0.01));
    const stroke = (d: string): CrossSection[] => paths(d).map(({ points, closed }) => {
      if (closed) {
        const section = keep(C.evenOdd(points));
        return keep(keep(section.offset(0.32, 'Round', 2, 16)).subtract(keep(section.offset(-0.32))));
      }
      const segments = points.slice(1).map(([x, y], i) => {
        const [x0, y0] = points[i];
        const dx = x - x0, dy = y - y0;
        const bar = keep(C.square([Math.hypot(dx, dy) + 0.16, 0.64], true));
        return keep(keep(bar.rotate(Math.atan2(dy, dx) * 180 / Math.PI)).translate((x + x0) / 2, (y + y0) / 2));
      });
      return keep(C.union(segments));
    });

    for (const tag of batch.tags) {
      let base = fill(tag.outline);
      if (tag.hole) {
        const hole = keep(keep(C.circle(tag.hole.r, 48)).translate(tag.hole.cx - cx, cy - tag.hole.cy));
        base = keep(base.subtract(hole));
      }
      bodies.push(keep(base.extrude(thickness)));
      const marks = [...tag.fills.map(fill), ...tag.strokes.flatMap(stroke)];
      if (marks.length) {
        const ink = keep(keep(C.union(marks)).intersect(keep(base.offset(-0.2))));
        if (!ink.isEmpty()) details.push(keep(keep(ink.extrude(raised)).translate(0, 0, thickness)));
      }
    }
    const parts = [solidPart('Tags', keep(M.union(bodies)), baseColor)];
    if (details.length) parts.push(solidPart('Names', keep(M.union(details)), accentColor));
    return parts;
  });
}
