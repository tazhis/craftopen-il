import type { CrossSection, Manifold, Vec2 } from 'manifold-3d';
import { loadFont } from './fontEngine';
import { lettering, solidPart, withSolids } from './solids';
import type { MeshPart3D } from './export3d';

export type MezuzahStyle = 'arched' | 'modern' | 'fluted' | 'jerusalem';

export interface KlafPreset {
  id: string;
  label: string;
  klafLengthMm: number;
  scrollDiameterMm: number;
}

export const KLAF_PRESETS: KlafPreset[] = [
  { id: '10cm', label: 'קלף 10 ס״מ', klafLengthMm: 100, scrollDiameterMm: 13 },
  { id: '12cm', label: 'קלף 12 ס״מ', klafLengthMm: 120, scrollDiameterMm: 14 },
  { id: '15cm', label: 'קלף 15 ס״מ', klafLengthMm: 150, scrollDiameterMm: 15 },
  { id: '20cm', label: 'קלף 20 ס״מ', klafLengthMm: 200, scrollDiameterMm: 16 },
  { id: 'custom', label: 'מידה אישית', klafLengthMm: 120, scrollDiameterMm: 14 },
];

export interface Mezuzah3DConfig {
  presetId: string;
  klafLengthMm: number;
  scrollDiameterMm: number;
  wallThicknessMm: number;
  style: MezuzahStyle;
  showShin: boolean;
  bottomText: string;
  fontId: string;
  addScrewTabs: boolean;
  addTrimBands?: boolean;
  baseColor: string;
  accentColor: string;
}

function arch(radius: number, spring: number, style: MezuzahStyle): Vec2[] {
  const top = spring + radius;
  if (style === 'modern') {
    return [[radius, top - 1.5], [radius - 1.5, top], [1.5 - radius, top], [-radius, top - 1.5]];
  }
  if (style === 'jerusalem') {
    return [[radius, spring], [radius * 0.92, spring + radius * 0.55],
      [radius * 0.68, top], [-radius * 0.68, top],
      [-radius * 0.92, spring + radius * 0.55], [-radius, spring]];
  }
  return Array.from({ length: 97 }, (_, i) => {
    const a = Math.PI * i / 96;
    const relief = style === 'fluted' ? 0.55 * (1 - Math.cos(10 * a)) : 0;
    return [radius * Math.cos(a), spring + (radius + relief) * Math.sin(a)];
  });
}

export async function buildMezuzah3DParts(cfg: Mezuzah3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const length = Math.max(70, Math.min(220, cfg.klafLengthMm));
  const iw = Math.max(10, Math.min(22, cfg.scrollDiameterMm)) / 2;
  const wall = Math.max(2, Math.min(4.5, cfg.wallThicknessMm));
  const hw = iw + wall;
  const bodyLen = length + wall * 2 + 8;
  const spring = iw + 0.4;

  return withSolids((api, keep) => {
    const { CrossSection: C, Manifold: M } = api;
    const outside = keep(new C([[-hw, 0], [hw, 0], ...arch(hw, spring, cfg.style)]));
    const inside = keep(new C([[-iw, -1], [iw, -1], ...arch(iw, spring, 'arched')]));
    // XZ profile, extruded along -Y. Removing a shorter channel leaves solid end caps.
    const alongY = (section: CrossSection, span: number, y = 0) =>
      keep(keep(keep(section.extrude(span)).rotate(90, 0, 0)).translate(0, y + span / 2, 0));
    let body = keep(alongY(outside, bodyLen).subtract(alongY(inside, length + 5.6)));

    if (cfg.addScrewTabs) {
      const r = Math.min(hw * 0.72, 6);
      const tab = keep(keep(C.square([r * 2, 6])).translate(-r, -1));
      const round = keep(keep(C.circle(r, 48)).translate(0, 5));
      const bore = keep(keep(C.circle(1.65, 40)).translate(0, 5));
      const ear = keep(keep(keep(tab.add(round)).subtract(bore)).extrude(2.6));
      const upper = keep(ear.translate(0, bodyLen / 2, 0));
      body = keep(M.union([body, upper, keep(upper.mirror([0, 1, 0]))]));
    }

    // The relief is cut from a skin following the SAME front profile as the case.
    // Projecting outlines onto this skin keeps even the ends of each band attached.
    const reliefs: Manifold[] = [];
    const skin = (height: number) => keep(keep(outside.translate(0, height)).subtract(keep(outside.translate(0, -0.18))));
    const bandSkin = skin(0.85);
    if (cfg.addTrimBands ?? cfg.style === 'jerusalem') {
      const limit = keep(keep(C.square([hw * 1.84, 40])).translate(-hw * 0.92, 0));
      const band = keep(bandSkin.intersect(limit));
      for (const side of [-1, 1]) reliefs.push(alongY(band, 2.8, side * bodyLen * 0.44));
    }
    const letters = alongY(skin(1.15), bodyLen);
    const project = (shape: CrossSection, x: number, y: number) => {
      if (shape.isEmpty()) return;
      const mask = keep(keep(shape.extrude(40)).translate(x, y, 0));
      reliefs.push(keep(mask.intersect(letters)));
    };
    const gate = cfg.style === 'jerusalem';
    if (gate) {
      const pillarW = Math.max(1.8, hw * 0.24);
      const pillarH = bodyLen * 0.76;
      const pillar = keep(C.square([pillarW, pillarH], true));
      for (const side of [-1, 1]) project(pillar, side * hw * 0.61, 0);
      project(keep(C.square([hw * 1.22 + pillarW, 2.6], true)), 0, pillarH / 2 + 1);
    }
    if (cfg.showShin) {
      project(lettering(api, keep, font, 'ש', Math.min(hw * 1.6, 15), hw * (gate ? 0.9 : 1.4), 16),
        0, bodyLen * (gate ? 0.18 : 0.24));
    }
    if (cfg.bottomText.trim()) {
      project(lettering(api, keep, font, cfg.bottomText.trim(), 6.8, hw * (gate ? 0.9 : 1.6), 10),
        0, -bodyLen * 0.24);
    }
    const accent = reliefs.length ? keep(M.union(reliefs)) : null;
    const parts = [solidPart('Mezuzah_Body', accent ? keep(body.subtract(accent)) : body, cfg.baseColor)];
    if (accent) parts.push(solidPart('Mezuzah_Accent', accent, cfg.accentColor));
    return parts;
  });
}
