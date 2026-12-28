import type { CrossSection, Vec2 } from 'manifold-3d';
import { loadFont } from './fontEngine';
import { lettering, solidPart, withSolids } from './solids';
import type { MeshPart3D } from './export3d';

export type VesselMode = 'tzedakah' | 'pencup' | 'planter';
export type VesselProfile = 'circle' | 'hexagon' | 'octagon' | 'fluted' | 'twist' | 'ribbed' | 'ribbed-square' | 'square';

export interface Vessel3DConfig {
  mode: VesselMode;
  profile: VesselProfile;
  outerDiameterMm: number;
  heightMm: number;
  wallThicknessMm: number;
  text: string;
  fontId: string;
  fontSizeMm: number;
  letterSpacingMm: number;
  baseColor: string;
  accentColor: string;
}

export const VESSEL_PRESETS = {
  tzedakah: { profile: 'octagon', outerDiameterMm: 80, heightMm: 95, text: 'צדקה', fontId: 'david-bold' },
  pencup: { profile: 'ribbed-square', outerDiameterMm: 72, heightMm: 105, text: 'השולחן שלי', fontId: 'secular' },
  planter: { profile: 'fluted', outerDiameterMm: 100, heightMm: 70, text: 'צמיחה', fontId: 'david-bold' },
} as const;

function waves(r: number, count: number, depth: number): Vec2[] {
  return Array.from({ length: count * 10 }, (_, i) => {
    const a = 2 * Math.PI * i / (count * 10);
    const radius = r - depth * (1 - Math.cos(count * a)) / 2;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
}

/** Four identical fluted faces plus a quarter-round at each corner. */
function reededSquare(r: number): Vec2[] {
  const corner = Math.min(6, r * 0.18);
  const side = r - corner;
  const grooves = Math.round(side * 2 / 4);
  const points: Vec2[] = [];
  for (let k = 0; k < 4; k++) {
    const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2);
    const add = (x: number, y: number) => points.push([x * c - y * s, y * c + x * s]);
    for (let i = 0; i < grooves * 10; i++) {
      add(side * (2 * i / (grooves * 10) - 1), -r + 1.35 * Math.sin(Math.PI * i / 10) ** 4);
    }
    for (let i = 0; i < 12; i++) {
      const a = Math.PI / 2 * i / 12;
      add(side + corner * Math.sin(a), -side - corner * Math.cos(a));
    }
  }
  return points;
}

export async function buildVessel3DParts(cfg: Vessel3DConfig): Promise<MeshPart3D[]> {
  const font = cfg.text.trim() ? await loadFont(cfg.fontId) : null;
  const r = Math.max(25, Math.min(65, cfg.outerDiameterMm / 2));
  const h = Math.max(45, Math.min(150, cfg.heightMm));
  const wall = Math.max(2.2, Math.min(5, cfg.wallThicknessMm));
  const floor = Math.max(3, wall + 0.6);
  const { profile, mode } = cfg;
  const square = profile === 'ribbed-square';
  const ribbed = profile === 'ribbed';
  const sides = profile === 'hexagon' ? 6 : profile === 'octagon' ? 8 : 0;
  const twist = profile === 'twist' ? 52 : 0;
  const taper = mode === 'planter' ? 0.84 : 1;
  const scaleAt = (z: number) => taper + (1 - taper) * z / h;
  const rimZ = h - 3.2;
  const depth = square || ribbed ? 1.35 : sides || profile === 'circle' || profile==='square' ? 0 : Math.min(3.5, r * 0.08);
  return withSolids((api, keep) => {
    const { CrossSection: C, Manifold: M } = api;
    const rounded = (size: number) => {
      const corner = Math.min(6, size * 0.18);
      return keep(keep(C.square((size - corner) * 2, true)).offset(corner, 'Round', 2, 64));
    };
    const smooth = square || profile==='square' ? rounded(r) : sides
      ? keep(keep(C.circle(r, sides)).rotate(sides === 8 ? 22.5 : 0))
      : keep(C.circle(r, 128));
    const outline = square ? keep(new C(reededSquare(r))) : depth
      ? keep(new C(waves(r, ribbed ? Math.round(r * Math.PI / 2) : 18, depth))) : smooth;
    // The bore stays smooth, even under the deepest grooves and twisted walls.
    const bore = keep(smooth.offset(-wall - depth));
    const loft = (section: CrossSection, from: number, to: number, rotation = 0) => {
      const start = keep(section.scale(scaleAt(from)));
      const shell = keep(start.extrude(to - from, rotation ? 22 : 0, rotation, scaleAt(to) / scaleAt(from)));
      return keep(shell.translate(0, 0, from));
    };
    const cavity = loft(bore, floor, h + 1);
    const outside = loft(outline, 0, rimZ, twist);
    let body = keep(outside.subtract(cavity));
    if (mode === 'planter') {
      const drain = keep(M.cylinder(floor + 1, Math.min(6, r * 0.16), undefined, 48));
      body = keep(body.subtract(drain));
    }
    const rimProfile = keep(keep(outline.rotate(twist)).offset(0.65, 'Round', 2, 32));
    const rim = keep(loft(rimProfile, rimZ, h).subtract(cavity));
    const details = [rim];

    if (font) {
      const z = h * 0.54;
      const maxW = sides ? 2 * r * Math.sin(Math.PI / sides) - 5 : r * 1.4;
      const text = lettering(api, keep, font, cfg.text.trim(), cfg.fontSizeMm,
        maxW * scaleAt(z), h * 0.31, cfg.letterSpacingMm);
      const half = Math.min(h * 0.21, (text.bounds().max[1] - text.bounds().min[1]) / 2 + 3.5);
      const lo = z - half, hi = z + half;
      // A continuous writing surface bridges textured walls. Project through
      // a thin shell so every letter follows the actual taper and curvature.
      if (depth) {
        const belt = keep(loft(smooth, lo, hi).subtract(cavity));
        body = keep(body.add(belt));
      }
      const skin = keep(loft(keep(smooth.offset(1)), lo, hi).subtract(loft(keep(smooth.offset(-0.2)), lo, hi)));
      const mask = keep(keep(keep(text.extrude(r + 2)).rotate(90, 0, 0)).translate(0, 0, z));
      const letters = keep(skin.intersect(mask));
      if (!letters.isEmpty()) {
        body = keep(body.subtract(letters));
        details.push(letters);
      }
    }

    const parts = [solidPart('Vessel_Body', body, cfg.baseColor),
      solidPart('Vessel_Accent', keep(M.union(details)), cfg.accentColor)];
    if (mode === 'tzedakah') {
      const slot = keep(C.square([Math.min(28, r * 0.94), 3.2], true));
      const lidTop = keep(keep(rimProfile.subtract(slot)).extrude(3.2));
      const lipOuter = keep(bore.offset(-0.45));
      const lipRing = keep(lipOuter.subtract(keep(lipOuter.offset(-2.4))));
      const lip = keep(keep(lipRing.extrude(5.5)).translate(0, 0, 3.2));
      const borderR = (r - wall - depth) * 0.78;
      const border = keep(keep(C.circle(borderR, 96)).subtract(keep(C.circle(borderR - 1.4, 96))));
      const star = keep(new C(Array.from({ length: 12 }, (_, i): Vec2 => {
        const a = i * Math.PI / 6;
        const radius = i % 2 ? 1.8 : 3.2;
        return [Math.cos(a) * radius, Math.sin(a) * radius];
      })));
      const ornament = keep(C.union([border, keep(star.translate(0, 8)), keep(star.translate(0, -8))]));
      const relief = keep(keep(keep(ornament.subtract(slot)).extrude(0.8)).translate(0, 0, 3.2));
      const lid = keep(keep(M.union([lidTop, lip, relief])).translate(2 * r + 12, 0, 0));
      parts.push(solidPart('Vessel_Lid', lid, cfg.accentColor));
    }
    return parts;
  });
}
