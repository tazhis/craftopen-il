import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D } from './svgToThreeShapes';
import {
  makeDecorativeShape2D,
  mergeNormalized,
  type DecorativeShape2D,
} from './geo3dHelpers';
import type { CrossSection, Manifold, Vec2 } from 'manifold-3d';
import { lettering, solidPart, withSolids } from './solids';
import type { MeshPart3D } from './export3d';

export type NameplateMode = 'door-plaque' | 'desk-wedge' | 'standing-script';
export type DoorPlaqueShape = 'ellipse' | 'arch' | 'rounded-rect' | 'hexagon';
export type PlaqueEmblem = 'none' | 'hamsa' | 'star-of-david' | 'heart' | 'crown';

export interface Nameplate3DConfig {
  mode: NameplateMode;
  plaqueShape: DoorPlaqueShape;
  emblem: PlaqueEmblem;
  line1: string;
  line2: string;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  addMountHoles: boolean;
  fontId: string;
  baseColor: string;
  accentColor: string;
}

function makeDoorPlaqueShape(shape: DoorPlaqueShape, w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  if (shape === 'ellipse') {
    s.absellipse(0, 0, hw, hh, 0, Math.PI * 2, false, 0);
    return s;
  }
  if (shape === 'rounded-rect') {
    const r = Math.min(hw, hh) * 0.22;
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r);
    s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r);
    s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  }
  if (shape === 'hexagon') {
    const ch = Math.min(hw * 0.28, hh * 0.65);
    s.moveTo(-hw + ch, -hh);
    s.lineTo(hw - ch, -hh);
    s.lineTo(hw, 0);
    s.lineTo(hw - ch, hh);
    s.lineTo(-hw + ch, hh);
    s.lineTo(-hw, 0);
    s.closePath();
    return s;
  }
  // Classic boutique dome-arch door sign
  const archR = hw;
  const straightTop = Math.max(-hh + 8, hh - Math.min(hh * 0.72, archR * 0.55));
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, straightTop);
  s.quadraticCurveTo(hw, hh, 0, hh);
  s.quadraticCurveTo(-hw, hh, -hw, straightTop);
  s.closePath();
  return s;
}

/**
 * 3-in-1 3D Hebrew Sign & Standing Word Generator:
 * 1) Boutique Door Plaque (`כאן גרים בכיף / משפחת כהן`) with raised frame & emblem
 * 2) Angled Desk Nameplate Wedge with gold pinstripe & crisp sloped Hebrew title
 * 3) Free-Standing Thick 3D Hebrew Script fused into a chamfered two-tone plinth
 */
export async function buildNameplate3DParts(cfg: Nameplate3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const w = Math.max(70, Math.min(240, cfg.widthMm));
  const h = Math.max(30, Math.min(140, cfg.heightMm));
  const t = Math.max(3, Math.min(24, cfg.thicknessMm));

  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  const line1 = cfg.line1.trim() || 'משפחת כהן';
  const line2 = cfg.line2.trim();

  if (cfg.mode === 'door-plaque') {
    return withSolids((api, keep) => {
      const { CrossSection: C } = api;
      const toSection = (s: THREE.Shape) => keep(C.evenOdd(s.getPoints(80).map(p => [p.x, p.y] as Vec2)));
      const outline = toSection(makeDoorPlaqueShape(cfg.plaqueShape, w, h));
      const baseT = Math.max(3.4, Math.min(8, t));
      const inset = Math.min(h * 0.048, 2.4);
      let base = outline;
      let face = keep(outline.offset(-2 * inset - 1));
      if (cfg.addMountHoles) {
        const edge = cfg.plaqueShape === 'hexagon' ? Math.max(10, w * 0.08) : 9;
        for (const side of [-1, 1]) {
          const hole = keep(keep(C.circle(2, 48)).translate(side * (w / 2 - edge), 0));
          base = keep(base.subtract(hole));
          face = keep(face.subtract(keep(hole.offset(1))));
        }
      }
      const frame = keep(keep(outline.offset(-inset)).subtract(keep(outline.offset(-2 * inset))));
      const accents: Manifold[] = [];
      const addDetail = (section: CrossSection, y: number, height: number) => {
        if (section.isEmpty()) return;
        let shape = keep(section.translate(0, y));
        // Fit even long lines inside the curved shoulders and away from the holes.
        for (let i = 0; i < 24 && !keep(shape.subtract(face)).isEmpty(); i++) {
          shape = keep(keep(section.scale(0.92 ** (i + 1))).translate(0, y));
        }
        accents.push(keep(shape.extrude(height)));
      };
      const emblem = cfg.emblem !== 'none';
      if (emblem) {
        const icon = makeDecorativeShape2D(cfg.emblem as DecorativeShape2D, Math.min(11, h * 0.12));
        addDetail(toSection(icon), h * 0.265, 1.55);
      }
      const maxW = w - (cfg.addMountHoles ? 30 : 14);
      const y1 = emblem ? (line2 ? -0.02 : -0.08) : (line2 ? 0.13 : 0);
      const title = lettering(api, keep, font, line1, Math.min(22, h * (line2 ? 0.24 : 0.30)),
        maxW, h * (line2 ? 0.19 : 0.28), 0.85);
      addDetail(title, h * y1, 1.65);
      if (line2) {
        const subtitle = lettering(api, keep, font, line2, Math.min(14, h * 0.16), maxW * 0.92, h * 0.13);
        addDetail(subtitle, h * (emblem ? -0.24 : -0.16), 1.45);
      }
      const rim = keep(keep(frame.intersect(base)).extrude(1.35));
      const details = keep(keep(api.Manifold.union([rim, ...accents])).translate(0, 0, baseT));
      return [
        solidPart('Nameplate_Base', keep(base.extrude(baseT)), cfg.baseColor),
        solidPart('Nameplate_Text', details, cfg.accentColor),
      ];
    });
  } else if (cfg.mode === 'desk-wedge') {
    // Angled executive desk wedge resting flat on Z=0, front face sloping back at 64°
    const depth = Math.max(24, Math.min(48, h * 0.62));
    const frontH = Math.max(28, Math.min(64, h));
    const slopeAngle = Math.atan2(frontH, depth * 0.45); // ~64° from horizontal

    const sideProfile = new THREE.Shape();
    sideProfile.moveTo(0, 0);
    sideProfile.lineTo(depth, 0);
    sideProfile.lineTo(depth, 5.0);
    sideProfile.lineTo(depth * 0.45, frontH);
    sideProfile.lineTo(depth * 0.45 - 4.5, frontH);
    sideProfile.lineTo(0, 4.0);
    sideProfile.closePath();

    const wedgeGeo = new THREE.ExtrudeGeometry(sideProfile, {
      depth: w,
      bevelEnabled: false,
    });
    // Transform (x=profileX, y=profileY, z=extrude) -> (X=z - w/2, Y=x - depth/2, Z=y)
    const pos = wedgeGeo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      pos.setXYZ(i, pz - w / 2, px - depth / 2, py);
    }
    // Check winding: det of mapping (px,py,pz)->(pz,px,py) is +1 (even cyclic permutation!)
    pos.needsUpdate = true;
    wedgeGeo.computeVertexNormals();
    bodyGeos.push(wedgeGeo);

    // Front sloped plane normal vector in YZ: from (y=-depth/2, z=4) to (y=-depth/2 + depth*0.45 - 4.5, z=frontH)
    const yBot = -depth / 2;
    const zBot = 4.0;
    const yTop = -depth / 2 + Math.max(2, depth * 0.45 - 4.5);
    const zTop = frontH;
    const faceLen = Math.hypot(yTop - yBot, zTop - zBot);
    const tiltFromVertical = Math.atan2(yTop - yBot, zTop - zBot); // positive lean back

    // Helper mapping local sloped face coordinates (u=X, v=along slope from center) into world
    const placeOnSlope = (geo: THREE.BufferGeometry, vOffset: number) => {
      geo.rotateX(Math.PI / 2 - tiltFromVertical);
      const yMid = (yBot + yTop) / 2 + Math.sin(tiltFromVertical) * vOffset;
      const zMid = (zBot + zTop) / 2 + Math.cos(tiltFromVertical) * vOffset;
      // Push 0.45mm into slope so zero gap
      const ny = -Math.cos(tiltFromVertical);
      const nz = Math.sin(tiltFromVertical);
      geo.translate(0, yMid - ny * 0.45, zMid - nz * 0.45);
      return geo;
    };

    // Accent gold pinstripe along lower edge of sloped face
    const stripe = new THREE.BoxGeometry(w - 10, 2.2, 1.5);
    placeOnSlope(stripe, -faceLen * 0.36);
    accentGeos.push(stripe);

    const g1 = createTextGeometry3D(font, line1, {
      fontSizeMm: Math.min(18, faceLen * (line2 ? 0.34 : 0.44)),
      heightMm: 1.9,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: w - 16,
      letterSpacingMm: 0.85,
      bevelMm: 0,
    });
    if (g1) accentGeos.push(placeOnSlope(g1, line2 ? faceLen * 0.14 : 0.04 * faceLen));

    if (line2) {
      const g2 = createTextGeometry3D(font, line2, {
        fontSizeMm: Math.min(10.5, faceLen * 0.21),
        heightMm: 1.65,
        x: 0,
        y: 0,
        zBase: 0,
        maxWidthMm: w - 20,
        letterSpacingMm: 0.65,
        bevelMm: 0,
      });
      if (g2) accentGeos.push(placeOnSlope(g2, -faceLen * 0.14));
    }
    void slopeAngle;
  } else {
    return withSolids((api, keep) => {
      const { CrossSection: C, Manifold: M } = api;
      const wordDepth = Math.max(10, t);
      const baseH = 6.5;
      const baseD = wordDepth + 12;
      const word = lettering(api, keep, font, line1, h, w - 14, h, 1);
      const bounds = word.bounds();
      const plinthW = Math.max(bounds.max[0] - bounds.min[0] + 14, 68);
      const core = keep(C.square([plinthW - 8, baseD - 8], true));
      const plan = keep(core.offset(4, 'Round', 2, 48));
      const base = keep(plan.extrude(baseH));
      // The base is exactly baseH high. Seat each disconnected letter/leg on
      // its real top surface, with just 0.18 mm of engagement for rounded feet.
      const wordParts: Manifold[] = [];
      for (const contour of word.decompose()) {
        keep(contour);
        const upright = keep(keep(contour.extrude(wordDepth)).rotate(90, 0, 0));
        wordParts.push(keep(upright.translate(0, wordDepth / 2, baseH - contour.bounds().min[1] - 0.18)));
      }
      if (line2) {
        const sub = lettering(api, keep, font, line2, 4.4, plinthW - 14, baseH - 2, 0.5);
        const label = keep(keep(sub.extrude(0.85)).rotate(90, 0, 0));
        wordParts.push(keep(label.translate(0, -baseD / 2, baseH / 2)));
      }
      const letters = keep(M.union(wordParts));
      return [
        solidPart('Nameplate_Base', keep(base.subtract(letters)), cfg.baseColor),
        solidPart('Nameplate_Text', letters, cfg.accentColor),
      ];
    });
  }

  const parts: MeshPart3D[] = [];
  const mergedBody = mergeNormalized(bodyGeos);
  if (mergedBody) parts.push({ name: 'Nameplate_Base', geometry: mergedBody, colorHex: cfg.baseColor });
  const mergedAccent = mergeNormalized(accentGeos);
  if (mergedAccent) {
    parts.push({ name: 'Nameplate_Text', geometry: mergedAccent, colorHex: cfg.accentColor });
  }
  return parts;
}
