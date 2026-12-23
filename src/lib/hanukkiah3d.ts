import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D, normalizeGeometry } from './svgToThreeShapes';
import { makeCupZ, makeCylinderZ, mergeNormalized } from './geo3dHelpers';
import type { MeshPart3D } from './export3d';

export type HanukkiahStyle = 'jerusalem-arches' | 'modern-waves' | 'temple-menorah';
export type HanukkiahCandleType = 'standard' | 'oil-cup' | 'tealight';

export interface Hanukkiah3DConfig {
  style: HanukkiahStyle;
  candleType: HanukkiahCandleType;
  widthMm: number;
  heightMm: number;
  shamashLiftMm: number;
  text: string;
  fontId: string;
  baseColor: string;
  accentColor: string;
}

const CANDLE_SPECS: Record<HanukkiahCandleType, { innerD: number; cupH: number; minSpan: number }> = {
  standard: { innerD: 10.2, cupH: 13, minSpan: 175 },
  'oil-cup': { innerD: 17.0, cupH: 15, minSpan: 215 },
  tealight: { innerD: 40.5, cupH: 15, minSpan: 390 },
};

/**
 * Builds a sculptural 3D-printable Hanukkiah (8 equal-level candle holders + elevated Shamash)
 * in 3 architectural styles with raised Hebrew inscription on the front plinth.
 * Native Slicer Z-up, resting flat on Z=0.
 */
export async function buildHanukkiah3DParts(cfg: Hanukkiah3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const spec = CANDLE_SPECS[cfg.candleType];
  const totalW = Math.max(spec.minSpan, Math.min(430, cfg.widthMm));
  const cupInnerR = spec.innerD / 2;
  const cupWall = cfg.candleType === 'tealight' ? 2.4 : 2.2;
  const cupOuterR = cupInnerR + cupWall;
  const cupH = spec.cupH;
  const baseH = Math.max(18, Math.min(34, cfg.heightMm * 0.34));
  const baseD = Math.max(cupOuterR * 2 + 12, 34);
  const shamashLift = Math.max(10, Math.min(34, cfg.shamashLiftMm));

  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  // 9 cup X positions: 4 left, Shamash at center (index 4), 4 right
  const usableHalfW = totalW / 2 - cupOuterR - 6;
  const xCoords: number[] = [];
  for (let i = -4; i <= 4; i++) {
    xCoords.push((i / 4) * usableHalfW);
  }

  let cupBaseZ = baseH;
  let shamashBaseZ = baseH + shamashLift;
  let frontPlinthY = -baseD / 2;
  let textZCenter = baseH * 0.52;

  if (cfg.style === 'jerusalem-arches') {
    // Stepped monumental base plinth
    const footGeo = new THREE.BoxGeometry(totalW + 8, baseD + 6, 4.5);
    footGeo.translate(0, 0, 2.25);
    bodyGeos.push(footGeo);

    const plinthGeo = new THREE.BoxGeometry(totalW, baseD, baseH - 4.5);
    plinthGeo.translate(0, 0, 4.5 + (baseH - 4.5) / 2);
    bodyGeos.push(plinthGeo);

    // Architectural Jerusalem arch parapet behind the candles (along +Y edge)
    const wallT = 6.5;
    const archH = Math.max(30, cfg.heightMm - baseH + 8);
    const parapet = new THREE.Shape();
    parapet.moveTo(-totalW / 2 + 3, 0);
    parapet.lineTo(totalW / 2 - 3, 0);
    parapet.lineTo(totalW / 2 - 3, archH * 0.55);

    // Scalloped Jerusalem skyline arches rising toward central Shamash tower
    const steps = 9;
    const segW = (totalW - 6) / steps;
    for (let i = steps - 1; i >= 0; i--) {
      const xR = -totalW / 2 + 3 + (i + 1) * segW;
      const xL = -totalW / 2 + 3 + i * segW;
      const xM = (xR + xL) / 2;
      const distCenter = Math.abs(i - 4);
      const peak =
        distCenter === 0
          ? archH + shamashLift * 0.55
          : archH * (0.64 + (4 - distCenter) * 0.07);
      parapet.lineTo(xR, peak * 0.72);
      parapet.quadraticCurveTo(xM, peak, xL, peak * 0.72);
    }
    parapet.lineTo(-totalW / 2 + 3, 0);
    parapet.closePath();

    const paraGeo = new THREE.ExtrudeGeometry(parapet, {
      depth: wallT,
      bevelEnabled: false,
      curveSegments: 16,
    });
    paraGeo.rotateX(Math.PI / 2);
    paraGeo.translate(0, baseD / 2, baseH - 1.5);
    bodyGeos.push(paraGeo);

    // Central elevated Shamash pedestal (set back cleanly behind front inscription face)
    const pedW = Math.max(cupOuterR * 2 + 5, 22);
    const pedGeo = new THREE.BoxGeometry(pedW, baseD * 0.62, shamashLift + 2);
    pedGeo.translate(0, 2.0, baseH - 1 + (shamashLift + 2) / 2);
    bodyGeos.push(pedGeo);

    // Gold decorative cornice rail across front plinth top
    const cornice = new THREE.BoxGeometry(totalW + 2, 2.0, 2.2);
    cornice.translate(0, -baseD / 2 - 0.3, baseH - 1.3);
    accentGeos.push(cornice);

    cupBaseZ = baseH - 0.5;
    shamashBaseZ = baseH + shamashLift;
    frontPlinthY = -baseD / 2;
    textZCenter = 4.5 + (baseH - 4.5) * 0.52;
  } else if (cfg.style === 'modern-waves') {
    // Sweeping sculptural sinusoidal wave bridge rising gracefully at the center
    const waveShape = new THREE.Shape();
    const hw = totalW / 2;
    waveShape.moveTo(-hw, 0);
    waveShape.lineTo(hw, 0);
    waveShape.lineTo(hw, baseH * 0.92);

    const nSamples = 96;
    for (let i = nSamples; i >= 0; i--) {
      const t = i / nSamples; // 1 -> 0
      const x = -hw + t * totalW;
      const norm = x / hw; // -1..1
      // Raised crest at center for Shamash, gentle rhythmic undulation across 8 branches
      const centerBell = Math.exp(-Math.pow(norm * 3.8, 2)) * shamashLift;
      const ripple = Math.cos(norm * Math.PI * 4) * 2.2 * (1 - Math.exp(-Math.pow(norm * 3.8, 2)));
      const z = baseH + centerBell + ripple;
      waveShape.lineTo(x, z);
    }
    waveShape.closePath();

    const waveGeo = new THREE.ExtrudeGeometry(waveShape, {
      depth: baseD,
      bevelEnabled: true,
      bevelThickness: 1.4,
      bevelSize: 1.2,
      bevelSegments: 2,
      curveSegments: 20,
    });
    waveGeo.rotateX(Math.PI / 2);
    waveGeo.translate(0, baseD / 2, 0);
    waveGeo.computeBoundingBox();
    waveGeo.translate(0, 0, -waveGeo.boundingBox!.min.z);
    bodyGeos.push(waveGeo);

    // Accent drip rail stripe along the wave foot
    const footStripe = new THREE.BoxGeometry(totalW - 6, baseD + 3.2, 3.0);
    footStripe.translate(0, 0, 1.5);
    accentGeos.push(footStripe);

    cupBaseZ = baseH + 1.0;
    shamashBaseZ = baseH + shamashLift + 1.2;
    frontPlinthY = -baseD / 2 - 1.2;
    textZCenter = baseH * 0.54;
  } else {
    // Classic Temple Menorah: stepped octagonal foot + central pillar + 4 symmetric parabolic branch pairs
    const stemH = Math.max(58, cfg.heightMm);
    const branchTopZ = stemH - shamashLift * 0.6;
    const footR = Math.max(26, baseD * 0.82);

    // Stepped octagonal base
    const foot1 = makeCylinderZ(footR, footR * 1.08, 7, 8, 0, 0, 0);
    const foot2 = makeCylinderZ(footR * 0.72, footR * 0.88, 7, 8, 0, 0, 6.8);
    bodyGeos.push(foot1, foot2);

    // Decorative front inscription plinth spanning proud in front of the octagonal foot
    const barW = Math.min(totalW * 0.76, 148);
    const barH = 16;
    const barFrontY = -(footR * 1.14);
    const barDepth = footR * 1.35;
    const barGeo = new THREE.BoxGeometry(barW, barDepth, barH);
    barGeo.translate(0, barFrontY + barDepth / 2, barH / 2);
    bodyGeos.push(barGeo);

    // Gold cornice trim along top of the inscription plinth
    const barTrim = new THREE.BoxGeometry(barW + 1.4, 2.0, 2.0);
    barTrim.translate(0, barFrontY - 0.2, barH - 1.0);
    accentGeos.push(barTrim);

    // Central stem up to Shamash
    const stemR = Math.max(5.5, cupOuterR * 0.65);
    const stem = makeCylinderZ(stemR * 0.82, stemR * 1.15, stemH - 6, 24, 0, 0, 6);
    bodyGeos.push(stem);

    // Decorative central knop beads in gold
    for (const kz of [stemH * 0.34, stemH * 0.62]) {
      const knop = new THREE.SphereGeometry(stemR * 1.32, 24, 16);
      knop.scale(1, 1, 0.72);
      knop.translate(0, 0, kz);
      accentGeos.push(knop);
    }

    // 4 symmetric pairs of parabolic curved branches
    const tubeR = Math.max(3.2, Math.min(5.2, cupOuterR * 0.42));
    for (let pair = 1; pair <= 4; pair++) {
      const xEnd = xCoords[4 + pair];
      const zJoin = 16 + (4 - pair) * ((branchTopZ - 26) / 4.2);
      for (const side of [-1, 1]) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 0, zJoin),
          new THREE.Vector3(side * xEnd * 0.88, 0, zJoin + 4),
          new THREE.Vector3(side * xEnd, 0, branchTopZ)
        );
        const branch = new THREE.TubeGeometry(curve, 28, tubeR, 14, false);
        bodyGeos.push(branch);
      }
    }

    cupBaseZ = branchTopZ - 1.5;
    shamashBaseZ = stemH - 1.5;
    frontPlinthY = barFrontY;
    textZCenter = barH * 0.48;
  }

  // Place all 9 physical candle cups (8 equal height + elevated center Shamash)
  for (let idx = 0; idx < xCoords.length; idx++) {
    const isShamash = idx === 4;
    const cx = xCoords[idx];
    const cz = isShamash ? shamashBaseZ : cupBaseZ;
    const cup = makeCupZ(
      cupOuterR,
      cupInnerR,
      cupH,
      2.6,
      36,
      cx,
      0,
      cz,
      0.55
    );
    accentGeos.push(cup);

    // Small decorative saucer collar beneath each cup
    const collar = makeCylinderZ(cupOuterR + 1.8, cupOuterR + 0.6, 2.2, 32, cx, 0, cz - 1.4);
    bodyGeos.push(collar);
  }

  // Optional raised Hebrew inscription flush on front plinth face
  const label = cfg.text.trim();
  if (label) {
    const maxTextW = cfg.style === 'temple-menorah' ? Math.min(totalW * 0.70, 134) : totalW - 18;
    const fontSize = Math.min(11.5, Math.max(7.2, baseH * 0.46));
    const textGeo = createTextGeometry3D(font, label, {
      fontSizeMm: fontSize,
      heightMm: 2.0,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: maxTextW,
      letterSpacingMm: 0.75,
      bevelMm: 0,
    });
    if (textGeo) {
      textGeo.rotateX(Math.PI / 2);
      textGeo.translate(0, frontPlinthY + 0.45, textZCenter);
      accentGeos.push(textGeo);
    }
  }

  const parts: MeshPart3D[] = [];
  const mergedBody = mergeNormalized(bodyGeos);
  if (mergedBody) parts.push({ name: 'Hanukkiah_Body', geometry: mergedBody, colorHex: cfg.baseColor });

  const mergedAccent = mergeNormalized(accentGeos);
  if (mergedAccent) {
    parts.push({ name: 'Hanukkiah_Cups_Text', geometry: mergedAccent, colorHex: cfg.accentColor });
  }

  return parts;
}
