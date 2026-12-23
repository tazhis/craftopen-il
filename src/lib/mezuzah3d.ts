import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadFont } from './fontEngine';
import { createTextGeometry3D, normalizeGeometry } from './svgToThreeShapes';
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

/** Draws the outer front curve of a Mezuzah cross-section (true sculpted wave for `fluted`!). */
function traceOuterArch(
  target: THREE.Shape,
  style: MezuzahStyle,
  hw: number,
  totalH: number
): void {
  if (style === 'modern') {
    target.lineTo(hw, totalH - 1.2);
    target.lineTo(hw - 1.2, totalH);
    target.lineTo(-hw + 1.2, totalH);
    target.lineTo(-hw, totalH - 1.2);
    return;
  }
  if (style === 'jerusalem') {
    // Stepped architectural gate silhouette with proud flat front center face
    target.lineTo(hw, totalH * 0.72);
    target.lineTo(hw - 1.8, totalH * 0.84);
    target.lineTo(hw * 0.62, totalH);
    target.lineTo(-hw * 0.62, totalH);
    target.lineTo(-hw + 1.8, totalH * 0.84);
    target.lineTo(-hw, totalH * 0.72);
    return;
  }
  if (style === 'fluted') {
    // Sculpted continuous 5-wave sinusoidal front profile (no floating cylinders!)
    const segs = 64;
    const baseZ = totalH * 0.56;
    target.lineTo(hw, baseZ);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; // 0 (right) -> 1 (left)
      const angle = t * Math.PI;
      const wave = 1 + 0.08 * Math.cos(t * Math.PI * 10);
      const px = Math.cos(angle) * hw * wave;
      const pz = baseZ + Math.sin(angle) * (totalH * 0.54) * wave;
      target.lineTo(px, pz);
    }
    return;
  }
  // Classic arched front
  target.lineTo(hw, totalH * 0.55);
  target.quadraticCurveTo(hw, totalH * 1.06, 0, totalH * 1.06);
  target.quadraticCurveTo(-hw, totalH * 1.06, -hw, totalH * 0.55);
}

/**
 * Builds a support-free printable Mezuzah case resting flat on its back (Z=0),
 * with a true hollow inner U-channel sized from the actual Klaf length & diameter,
 * top & bottom closed caps, sculpted fluted wave or Jerusalem Gate twin pillars,
 * optional screw mounting tabs, and raised Hebrew ש.
 */
export async function buildMezuzah3DParts(cfg: Mezuzah3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const klafLen = Math.max(70, Math.min(220, cfg.klafLengthMm));
  const innerD = Math.max(10, Math.min(22, cfg.scrollDiameterMm));
  const wall = Math.max(2.0, Math.min(4.5, cfg.wallThicknessMm));

  const outerW = innerD + wall * 2;
  const bodyLen = klafLen + wall * 2 + 8;
  const channelH = innerD * 0.85;
  const totalH = channelH + wall;

  const hw = outerW / 2;
  const iw = innerD / 2;

  const crossSection = new THREE.Shape();
  crossSection.moveTo(-hw, 0);
  crossSection.lineTo(-iw, 0);
  crossSection.lineTo(-iw, channelH * 0.72);
  crossSection.absarc(0, channelH * 0.72, iw, Math.PI, 0, true);
  crossSection.lineTo(iw, 0);
  crossSection.lineTo(hw, 0);
  traceOuterArch(crossSection, cfg.style, hw, totalH);
  crossSection.closePath();

  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  const mainTube = new THREE.ExtrudeGeometry(crossSection, {
    depth: bodyLen,
    bevelEnabled: false,
    curveSegments: 24,
  });
  mainTube.rotateX(Math.PI / 2);
  mainTube.translate(0, bodyLen / 2, 0);
  mainTube.computeBoundingBox();
  mainTube.translate(0, 0, -mainTube.boundingBox!.min.z);
  bodyGeos.push(normalizeGeometry(mainTube));
  mainTube.dispose();

  // Solid closed top & bottom end caps
  const capShape = new THREE.Shape();
  capShape.moveTo(-hw, 0);
  capShape.lineTo(hw, 0);
  traceOuterArch(capShape, cfg.style, hw, totalH);
  capShape.closePath();

  const capThick = wall + 1.2;
  for (const yPos of [bodyLen / 2, -bodyLen / 2 + capThick]) {
    const cap = new THREE.ExtrudeGeometry(capShape, { depth: capThick, bevelEnabled: false, curveSegments: 24 });
    cap.rotateX(Math.PI / 2);
    cap.translate(0, yPos, 0);
    bodyGeos.push(normalizeGeometry(cap));
    cap.dispose();
  }

  // Optional top & bottom screw mounting tabs with 3.3 mm holes
  if (cfg.addScrewTabs) {
    const tabLen = 10;
    const tabThick = 2.6;
    const tabW = outerW * 0.72;
    const makeTab = (sign: 1 | -1) => {
      const ts = new THREE.Shape();
      const r = Math.min(tabW / 2, 6);
      ts.moveTo(-tabW / 2, 0);
      ts.lineTo(tabW / 2, 0);
      ts.lineTo(tabW / 2, sign * (tabLen - r));
      ts.quadraticCurveTo(tabW / 2, sign * tabLen, tabW / 2 - r, sign * tabLen);
      ts.lineTo(-tabW / 2 + r, sign * tabLen);
      ts.quadraticCurveTo(-tabW / 2, sign * tabLen, -tabW / 2, sign * (tabLen - r));
      ts.closePath();

      const hole = new THREE.Path();
      hole.absarc(0, sign * (tabLen * 0.54), 1.65, 0, Math.PI * 2, true);
      ts.holes.push(hole);

      const tg = new THREE.ExtrudeGeometry(ts, { depth: tabThick, bevelEnabled: false, curveSegments: 16 });
      tg.translate(0, sign * (bodyLen / 2 - 1), 0);
      const norm = normalizeGeometry(tg);
      tg.dispose();
      return norm;
    };
    bodyGeos.push(makeTab(1), makeTab(-1));
  }

  const mergedBody = mergeGeometries(bodyGeos, false);
  for (const g of bodyGeos) g.dispose();
  if (!mergedBody) throw new Error('Failed building Mezuzah body geometry');

  mergedBody.computeBoundingBox();
  const frontTopZ = mergedBody.boundingBox!.max.z;

  // Architectural trim bands & Jerusalem Gate twin accent pillars
  const showTrim = cfg.addTrimBands ?? (cfg.style === 'jerusalem');
  if (cfg.style === 'jerusalem') {
    const pillarW = Math.max(1.8, outerW * 0.12);
    const pillarH = bodyLen * 0.76;
    for (const side of [-1, 1]) {
      const pGeo = new THREE.BoxGeometry(pillarW, pillarH, 1.35);
      pGeo.translate(side * (hw * 0.56), 0, frontTopZ + 0.12);
      accentGeos.push(normalizeGeometry(pGeo));
      pGeo.dispose();
    }
    // Arched gate lintel above the Shin
    const lintelW = hw * 1.12 + pillarW;
    const lintelGeo = new THREE.BoxGeometry(lintelW, 2.6, 1.5);
    lintelGeo.translate(0, pillarH / 2 + 1.0, frontTopZ + 0.16);
    accentGeos.push(normalizeGeometry(lintelGeo));
    lintelGeo.dispose();
  }

  if (showTrim) {
    for (const yPos of [bodyLen * 0.44, -bodyLen * 0.44]) {
      const band = new THREE.BoxGeometry(outerW * 0.88, 2.8, 1.25);
      band.translate(0, yPos, frontTopZ - 0.15);
      accentGeos.push(normalizeGeometry(band));
      band.dispose();
    }
  }

  // Raised Hebrew Shin (ש) in accent filament color
  if (cfg.showShin) {
    const shinGeo = createTextGeometry3D(font, 'ש', {
      fontSizeMm: Math.min(outerW * 0.80, 15),
      heightMm: 1.5,
      x: 0,
      y: cfg.style === 'jerusalem' ? bodyLen * 0.18 : bodyLen * 0.24,
      zBase: frontTopZ - 0.55,
      maxWidthMm: cfg.style === 'jerusalem' ? outerW * 0.48 : outerW * 0.70,
      bevelMm: 0,
    });
    if (shinGeo) {
      accentGeos.push(normalizeGeometry(shinGeo));
      shinGeo.dispose();
    }
  }

  // Optional bottom Hebrew text (e.g. family name)
  if (cfg.bottomText.trim()) {
    const botGeo = createTextGeometry3D(font, cfg.bottomText.trim(), {
      fontSizeMm: Math.min(outerW * 0.34, 6.8),
      heightMm: 1.45,
      x: 0,
      y: -bodyLen * 0.24,
      zBase: frontTopZ - 0.55,
      maxWidthMm: cfg.style === 'jerusalem' ? outerW * 0.50 : outerW * 0.80,
      bevelMm: 0,
    });
    if (botGeo) {
      accentGeos.push(normalizeGeometry(botGeo));
      botGeo.dispose();
    }
  }

  const parts: MeshPart3D[] = [
    { name: 'Mezuzah_Body', geometry: mergedBody, colorHex: cfg.baseColor },
  ];

  if (accentGeos.length > 0) {
    const mergedAccent = mergeGeometries(accentGeos, false);
    for (const g of accentGeos) g.dispose();
    if (mergedAccent) {
      parts.push({ name: 'Mezuzah_Accent', geometry: mergedAccent, colorHex: cfg.accentColor });
    }
  }

  return parts;
}
