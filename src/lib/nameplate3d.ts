import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D } from './svgToThreeShapes';
import {
  makeDecorativeShape2D,
  mergeNormalized,
  offsetClosedShape,
  makeWallFromLoops,
  type DecorativeShape2D,
} from './geo3dHelpers';
import type { MeshPart3D } from './export3d';

export type NameplateMode = 'door-plaque' | 'desk-wedge' | 'standing-script';
export type DoorPlaqueShape = 'arch' | 'rounded-rect' | 'hexagon';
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
    const baseT = Math.max(3.4, Math.min(8, t));
    const plaque = makeDoorPlaqueShape(cfg.plaqueShape, w, h);

    if (cfg.addMountHoles) {
      for (const side of [-1, 1]) {
        const hole = new THREE.Path();
        hole.absarc(side * (w / 2 - 9), 0, 2.0, 0, Math.PI * 2, true);
        plaque.holes.push(hole);
      }
    }

    const baseGeo = new THREE.ExtrudeGeometry(plaque, {
      depth: baseT,
      bevelEnabled: true,
      bevelThickness: 0.5,
      bevelSize: 0.45,
      bevelSegments: 2,
      curveSegments: 28,
    });
    baseGeo.computeBoundingBox();
    baseGeo.translate(0, 0, -baseGeo.boundingBox!.min.z);
    const topZ = baseGeo.boundingBox!.max.z - baseGeo.boundingBox!.min.z;
    bodyGeos.push(baseGeo);

    // Raised accent decorative frame inset inside edge
    const rawShape = makeDoorPlaqueShape(cfg.plaqueShape, w, h);
    const frameOut = offsetClosedShape(rawShape, -2.4, 96);
    const frameIn = offsetClosedShape(rawShape, -4.8, 96);
    accentGeos.push(makeWallFromLoops(frameOut, frameIn, 1.5, topZ - 0.15));

    // Optional emblem near top center
    const hasEmblem = cfg.emblem !== 'none';
    if (hasEmblem) {
      const embR = Math.min(11, h * 0.14);
      const embShape = makeDecorativeShape2D(cfg.emblem as DecorativeShape2D, embR);
      const embGeo = new THREE.ExtrudeGeometry(embShape, {
        depth: 1.7,
        bevelEnabled: false,
        curveSegments: 20,
      });
      embGeo.translate(0, h * 0.28, topZ - 0.15);
      accentGeos.push(embGeo);
    }

    const maxW = w - (cfg.addMountHoles ? 32 : 20);
    const y1 = hasEmblem ? (line2 ? -h * 0.02 : -h * 0.08) : line2 ? h * 0.13 : 0;
    const y2 = hasEmblem ? -h * 0.24 : -h * 0.16;

    const g1 = createTextGeometry3D(font, line1, {
      fontSizeMm: Math.min(22, h * (line2 ? 0.24 : 0.30)),
      heightMm: 1.8,
      x: 0,
      y: y1,
      zBase: topZ - 0.15,
      maxWidthMm: maxW,
      letterSpacingMm: 0.85,
      bevelMm: 0,
    });
    if (g1) accentGeos.push(g1);

    if (line2) {
      const g2 = createTextGeometry3D(font, line2, {
        fontSizeMm: Math.min(14, h * 0.16),
        heightMm: 1.6,
        x: 0,
        y: y2,
        zBase: topZ - 0.15,
        maxWidthMm: maxW * 0.92,
        letterSpacingMm: 0.7,
        bevelMm: 0,
      });
      if (g2) accentGeos.push(g2);
    }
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
    // Free-Standing Thick 3D Sculptural Hebrew Word fused onto a chamfered plinth base
    const wordDepth = Math.max(10, Math.min(24, t));
    const letterH = Math.max(24, Math.min(72, h));
    const baseH = 6.5;
    const baseD = wordDepth + 12;

    const wordGeo = createTextGeometry3D(font, line1, {
      fontSizeMm: letterH,
      heightMm: wordDepth,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: w - 14,
      letterSpacingMm: 1.0,
      bevelMm: 0,
    });

    let actualWordW = w - 16;
    if (wordGeo) {
      // Stand upright facing -Y: rotateX(PI/2) maps (x, y, z) -> (x, -z, y)
      wordGeo.rotateX(Math.PI / 2);
      wordGeo.computeBoundingBox();
      const bb = wordGeo.boundingBox!;
      actualWordW = bb.max.x - bb.min.x;
      // Sink letters 1.4mm into top of plinth so every letter fuses into one solid printable unit!
      wordGeo.translate(
        -(bb.min.x + bb.max.x) / 2,
        -(bb.min.y + bb.max.y) / 2,
        baseH - 1.4 - bb.min.z
      );
      accentGeos.push(wordGeo);
    }

    const plinthW = Math.max(actualWordW + 22, 68);
    const pShape = makeDoorPlaqueShape('rounded-rect', plinthW, baseD);
    const plinthGeo = new THREE.ExtrudeGeometry(pShape, {
      depth: baseH,
      bevelEnabled: true,
      bevelThickness: 0.8,
      bevelSize: 0.8,
      bevelSegments: 2,
      curveSegments: 20,
    });
    plinthGeo.computeBoundingBox();
    plinthGeo.translate(0, 0, -plinthGeo.boundingBox!.min.z);
    bodyGeos.push(plinthGeo);

    // Optional subtitle engraved on front edge of plinth
    if (line2) {
      const sub = createTextGeometry3D(font, line2, {
        fontSizeMm: 4.4,
        heightMm: 1.2,
        x: 0,
        y: 0,
        zBase: 0,
        maxWidthMm: plinthW - 14,
        letterSpacingMm: 0.5,
        bevelMm: 0,
      });
      if (sub) {
        sub.rotateX(Math.PI / 2);
        sub.translate(0, -baseD / 2 - 0.35, baseH * 0.52);
        accentGeos.push(sub);
      }
    }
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
