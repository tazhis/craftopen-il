import * as THREE from 'three';
import type { BoxConfig, BoxResult } from './boxGenerator';
import { svgPathToPolylines } from './dxfExport';
import type { MeshPart3D } from './export3d';
import { loadFont } from './fontEngine';
import { lettering, solidPart, withSolids } from './solids';
import { createTextGeometry3D } from './svgToThreeShapes';

const wood = '#C88B54';
const lidColor = '#306863';

function dimensions(box: BoxResult, cfg: BoxConfig) {
  const front = box.panels.find(p => p.id === 'front')!;
  const bottom = box.panels.find(p => p.id === 'bottom')!;
  return { w: front.width, d: bottom.height, h: front.height, t: Math.min(12, Math.max(1.5, cfg.thicknessMm)) };
}

/** Assemble the actual laser outlines, including fingers, divider slots and the separate lid. */
export async function assemblePanels(box: BoxResult, cfg: BoxConfig, lifted: boolean): Promise<MeshPart3D[]> {
  const { w, d, h, t } = dimensions(box, cfg);
  const lip = box.panels.find(p => p.id === 'lid-f')?.height ?? t;
  const lift = lifted ? lip + Math.max(h * 0.42, d * 0.32, 18) : 0;
  const parts: MeshPart3D[] = box.panels.map(p => {
    const loop = (path: string) => svgPathToPolylines(path)[0].points.map(([x, y]) =>
      new THREE.Vector2(x - p.x - p.width / 2, p.height / 2 - (y - p.y)));
    const shape = new THREE.Shape(loop(p.pathD));
    for (const slot of p.innerCutPaths) shape.holes.push(new THREE.Path(loop(slot)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
    const id = p.id;
    const lid = id === 'top' || id.startsWith('lid-');
    const gap = lid ? t + 0.6 : 0;
    const z = lid ? h + lift + t - p.height / 2 : h / 2;
    if (id === 'bottom' || id === 'top' || id === 'lid-top') {
      g.translate(0, 0, id === 'bottom' ? 0 : h + lift - (id === 'top' ? t : 0));
    } else {
      g.rotateX(Math.PI / 2);
      if (id === 'front' || id === 'lid-f') g.translate(0, -d / 2 - gap + t, z);
      if (id === 'back' || id === 'lid-b') g.rotateZ(Math.PI).translate(0, d / 2 + gap - t, z);
      if (id === 'right' || id === 'lid-r') g.rotateZ(Math.PI / 2).translate(w / 2 + gap - t, 0, z);
      if (id === 'left' || id === 'lid-l') g.rotateZ(-Math.PI / 2).translate(-w / 2 - gap + t, 0, z);
      if (id.startsWith('div-')) {
        const alongX = id.startsWith('div-x');
        const i = Number(id.split('-')[2]);
        const count = box.panels.filter(q => q.id.startsWith(alongX ? 'div-x' : 'div-y')).length;
        const dist = ((i + 1) / (count + 1) - 0.5) * ((alongX ? w : d) - 2 * t);
        if (alongX) g.rotateZ(Math.PI / 2).translate(dist - t / 2, 0, t + p.height / 2);
        else g.translate(0, dist + t / 2, t + p.height / 2);
      }
    }
    const side = ['left','right','lid-l','lid-r'].includes(id);
    return { name: id, geometry: g, colorHex: lid ? (side ? '#254E4D' : lidColor) : side ? '#A76739' : wood };
  });
  if (cfg.frontLabel.trim()) {
    const label = createTextGeometry3D(await loadFont(cfg.labelFontId), cfg.frontLabel, {
      fontSizeMm: Math.min(cfg.labelSizeMm, (h - 2 * t) * 0.55), maxWidthMm: w - 4 * t - 8,
      letterSpacingMm: 0, heightMm: 0.2,
    });
    if (label) parts.push({
      name: 'engraving', geometry: label.rotateX(Math.PI / 2).translate(0, -d / 2, h / 2), colorHex: '#402A1E',
    });
  }
  return parts;
}

/** FDM version: continuous walls, integral dividers, raised label, lid face down beside the box. */
export async function buildBox3DParts(box: BoxResult, cfg: BoxConfig): Promise<MeshPart3D[]> {
  const { w, d, h, t } = dimensions(box, cfg);
  const insideW = w - 2 * t, insideD = d - 2 * t;
  const bodyH = cfg.style === 'closed' ? h - t : h;
  const font = cfg.frontLabel.trim() ? await loadFont(cfg.labelFontId) : null;
  return withSolids((api, keep) => {
    const { Manifold: M, CrossSection: C } = api;
    const slab = (width: number, depth: number, height: number, z = 0) =>
      keep(keep(M.cube([width, depth, height], true)).translate(0, 0, z + height / 2));
    const body = keep(slab(w, d, bodyH).subtract(slab(insideW, insideD, bodyH, t)));
    const solids = [body];
    for (const axis of ['x', 'y']) {
      const dividers = box.panels.filter(p => p.id.startsWith('div-' + axis));
      const alongX = axis === 'x';
      dividers.forEach((panel, i) => {
        const ratio = (i + 1) / (dividers.length + 1) - 0.5;
        const divider = slab(alongX ? t : insideW, alongX ? insideD : t, panel.height, t);
        solids.push(keep(divider.translate(alongX ? ratio * insideW : 0, alongX ? 0 : ratio * insideD, 0)));
      });
    }
    if (font) {
      const label = lettering(api, keep, font, cfg.frontLabel.trim(), cfg.labelSizeMm,
        Math.max(4, insideW - 4), Math.max(4, (bodyH - t) * 0.55), 0);
      const text = keep(keep(label.extrude(0.9)).rotate(90, 0, 0));
      solids.push(keep(text.translate(0, -d / 2, bodyH / 2)));
    }
    const parts = [solidPart('Box', keep(M.union(solids)), wood)];
    if (cfg.style === 'closed' || cfg.style === 'lift-lid') {
      const over = cfg.style === 'lift-lid';
      const margin = over ? t + 0.6 : 0;
      const lidW = w + 2 * margin, lidD = d + 2 * margin;
      const lipW = over ? lidW : insideW - 0.8;
      const lipD = over ? lidD : insideD - 0.8;
      const lipT = Math.min(t, lipW / 4, lipD / 4);
      const lipH = over ? box.panels.find(p => p.id === 'lid-f')!.height - t : 4;
      const rim = keep(keep(C.square([lipW, lipD], true)).subtract(keep(C.square([lipW - 2 * lipT, lipD - 2 * lipT], true))));
      const lip = keep(keep(rim.extrude(lipH)).translate(0, 0, t));
      const lid = keep(slab(lidW, lidD, t).add(lip));
      parts.push(solidPart('Lid', keep(lid.translate((w + lidW) / 2 + 8, 0, 0)), lidColor));
    }
    return parts;
  });
}
