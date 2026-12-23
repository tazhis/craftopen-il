import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D } from './svgToThreeShapes';
import { makeCylinderZ, makeLatheZ, mergeNormalized } from './geo3dHelpers';
import type { MeshPart3D } from './export3d';

export type DreidelStyle = 'classic' | 'crown' | 'octagon-spin';
export type DreidelLayout = 'assembled' | 'split-flat';

export interface Dreidel3DConfig {
  style: DreidelStyle;
  layout: DreidelLayout;
  letters: [string, string, string, string];
  bodyWidthMm: number;
  fontId: string;
  baseColor: string;
  accentColor: string;
}

function makeOctaSquareShape(halfW: number, chamfer: number): THREE.Shape {
  const s = new THREE.Shape();
  const c = Math.max(0.8, Math.min(halfW * 0.45, chamfer));
  s.moveTo(-halfW + c, -halfW);
  s.lineTo(halfW - c, -halfW);
  s.lineTo(halfW, -halfW + c);
  s.lineTo(halfW, halfW - c);
  s.lineTo(halfW - c, halfW);
  s.lineTo(-halfW + c, halfW);
  s.lineTo(-halfW, halfW - c);
  s.lineTo(-halfW, -halfW + c);
  s.closePath();
  return s;
}

/**
 * Precision-balanced 3D-printable Hanukkah Dreidel (נ-ג-ה-פ / נ-ג-ה-ש / custom).
 * - `assembled`: upright preview (and resin-ready) with centered conical spinning tip & handle.
 * - `split-flat`: prints 100% support-free on FDM! Main body rests upside-down on its flat
 *   top shoulder with the 45° spinning cone pointing UP, and the snap-fit faceted handle
 *   sits flat right beside it with an alignment pin + socket.
 */
export async function buildDreidel3DParts(cfg: Dreidel3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const w = Math.max(24, Math.min(58, cfg.bodyWidthMm));
  const hw = w / 2;
  const cubeH = w * 1.04;
  const tipH = w * 0.44;
  const handleH = w * 0.68;
  const handleR = Math.max(4.0, w * 0.145);
  const chamfer = cfg.style === 'octagon-spin' ? hw * 0.32 : 2.2;

  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  // Build cube body centered at Z in [0, cubeH]
  const bodyShape = makeOctaSquareShape(hw, chamfer);
  const pegHoleR = Math.max(2.6, handleR * 0.56);

  if (cfg.layout === 'split-flat') {
    const hole = new THREE.Path();
    hole.absarc(0, 0, pegHoleR + 0.25, 0, Math.PI * 2, true);
    bodyShape.holes.push(hole);
  }

  const cubeGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: cubeH,
    bevelEnabled: false,
    curveSegments: 16,
  });

  // Spinning tip pyramid/cone tapering cleanly at ~45° to a smooth balanced spherical contact nub
  const tipGeo = makeLatheZ(
    [
      [0.01, 0],
      [1.35, 0.2],
      [2.2, 1.4],
      [hw * 0.92, tipH],
      [0.01, tipH],
    ],
    cfg.style === 'octagon-spin' ? 8 : 36
  );

  // Crown collar trim ring around shoulder
  const collarShape = makeOctaSquareShape(hw + 0.9, chamfer);
  const collarInner = new THREE.Path();
  collarInner.absarc(0, 0, Math.max(4, hw * 0.5), 0, Math.PI * 2, true);
  collarShape.holes.push(collarInner);
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 2.6,
    bevelEnabled: false,
  });

  // Faceted spinning handle
  const handleGeo = makeLatheZ(
    [
      [0.01, 0],
      [handleR * 1.35, 0],
      [handleR * 1.35, 2.5],
      [handleR * 0.92, 5.5],
      [handleR * 0.92, handleH * 0.72],
      [handleR * 1.32, handleH * 0.86],
      [handleR * 1.15, handleH],
      [0.01, handleH],
    ],
    8
  );

  // Build the 4 Hebrew side letters on faces (-Y, +X, +Y, -X)
  const letterFontSize = Math.min(26, w * 0.58);
  const faceEmbed = 0.5;
  const letterRelief = 1.65;
  const buildSideLetters = (zCenter: number, invertForUpsideDown: boolean) => {
    const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    for (let i = 0; i < 4; i++) {
      const ch = (cfg.letters[i] || 'נ').trim().slice(0, 2);
      if (!ch) continue;
      const lg = createTextGeometry3D(font, ch, {
        fontSizeMm: letterFontSize,
        heightMm: letterRelief,
        x: 0,
        y: 0,
        zBase: 0,
        maxWidthMm: w * (cfg.style === 'octagon-spin' ? 0.58 : 0.72),
        bevelMm: 0,
      });
      if (!lg) continue;
      lg.rotateX(Math.PI / 2);
      if (invertForUpsideDown) {
        lg.rotateY(Math.PI);
      }
      lg.translate(0, -(hw - faceEmbed), zCenter);
      lg.rotateZ(angles[i]);
      accentGeos.push(lg);
    }
  };

  if (cfg.layout === 'assembled') {
    // Upright assembled dreidel: tip Z=0..tipH, cube Z=tipH..tipH+cubeH, handle Z=tipH+cubeH..top
    bodyGeos.push(tipGeo);
    cubeGeo.translate(0, 0, tipH);
    bodyGeos.push(cubeGeo);

    if (cfg.style === 'crown') {
      const c1 = collarGeo.clone();
      c1.translate(0, 0, tipH + cubeH - 2.2);
      const c2 = collarGeo.clone();
      c2.translate(0, 0, tipH - 0.4);
      accentGeos.push(c1, c2);
    }
    collarGeo.dispose();

    handleGeo.translate(0, 0, tipH + cubeH - 0.5);
    accentGeos.push(handleGeo);

    buildSideLetters(tipH + cubeH / 2, false);
  } else {
    // Support-free FDM split layout!
    // Body rests flat upside-down on its top shoulder (Z=0..cubeH), tip rises up (Z=cubeH..cubeH+tipH)
    bodyGeos.push(cubeGeo);
    tipGeo.rotateX(Math.PI); // invert tip so wide base sits at Z=cubeH and point points UP!
    tipGeo.translate(0, 0, cubeH + tipH);
    bodyGeos.push(tipGeo);

    if (cfg.style === 'crown') {
      const c1 = collarGeo.clone();
      c1.translate(0, 0, 0.2);
      const c2 = collarGeo.clone();
      c2.translate(0, 0, cubeH - 2.4);
      accentGeos.push(c1, c2);
    }
    collarGeo.dispose();

    buildSideLetters(cubeH / 2, true);

    // Handle rests flat beside body with snap-fit alignment peg pointing UP
    const hx = hw + handleR * 2.2 + 14;
    handleGeo.rotateX(Math.PI);
    handleGeo.translate(hx, 0, handleH);
    accentGeos.push(handleGeo);

    const peg = makeCylinderZ(pegHoleR - 0.1, pegHoleR, 6.5, 24, hx, 0, handleH - 0.3);
    accentGeos.push(peg);
  }

  const parts: MeshPart3D[] = [];
  const mergedBody = mergeNormalized(bodyGeos);
  if (mergedBody) parts.push({ name: 'Dreidel_Body', geometry: mergedBody, colorHex: cfg.baseColor });
  const mergedAccent = mergeNormalized(accentGeos);
  if (mergedAccent) {
    parts.push({ name: 'Dreidel_Letters_Handle', geometry: mergedAccent, colorHex: cfg.accentColor });
  }
  return parts;
}
