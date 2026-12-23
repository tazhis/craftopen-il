import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadFont } from './fontEngine';
import { createTextGeometry3D, normalizeGeometry } from './svgToThreeShapes';
import type { MeshPart3D } from './export3d';

export type MezuzahStyle = 'arched' | 'modern' | 'fluted';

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
  baseColor: string;
  accentColor: string;
}

/**
 * Builds a support-free printable Mezuzah case resting flat on its back (Z=0),
 * with a true hollow inner U-channel sized from the actual Klaf length & diameter,
 * top & bottom closed caps, optional screw mounting tabs, and raised Hebrew ש.
 */
export async function buildMezuzah3DParts(cfg: Mezuzah3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const klafLen = Math.max(70, Math.min(220, cfg.klafLengthMm));
  const innerD = Math.max(10, Math.min(22, cfg.scrollDiameterMm));
  const wall = Math.max(2.0, Math.min(4.5, cfg.wallThicknessMm));

  const outerW = innerD + wall * 2;
  const bodyLen = klafLen + wall * 2 + 8;
  const channelH = innerD * 0.85; // back cavity depth
  const totalH = channelH + wall;

  // Cross-section profile in XZ plane, extruded along Y axis (length)
  const hw = outerW / 2;
  const iw = innerD / 2;

  const crossSection = new THREE.Shape();
  // Start bottom-left back edge (Z=0 flat on print bed) -> inner hollow channel -> back right
  crossSection.moveTo(-hw, 0);
  crossSection.lineTo(-iw, 0);
  crossSection.lineTo(-iw, channelH * 0.72);
  crossSection.absarc(0, channelH * 0.72, iw, Math.PI, 0, true);
  crossSection.lineTo(iw, 0);
  crossSection.lineTo(hw, 0);

  if (cfg.style === 'modern') {
    crossSection.lineTo(hw, totalH - 1.2);
    crossSection.lineTo(hw - 1.2, totalH);
    crossSection.lineTo(-hw + 1.2, totalH);
    crossSection.lineTo(-hw, totalH - 1.2);
  } else if (cfg.style === 'fluted') {
    const r = hw;
    crossSection.lineTo(hw, totalH * 0.52);
    // 3 decorative longitudinal ribs across front arch
    crossSection.absarc(0, totalH * 0.52, r, 0, Math.PI, false);
  } else {
    // Classic arched front
    crossSection.lineTo(hw, totalH * 0.55);
    crossSection.quadraticCurveTo(hw, totalH * 1.06, 0, totalH * 1.06);
    crossSection.quadraticCurveTo(-hw, totalH * 1.06, -hw, totalH * 0.55);
  }
  crossSection.closePath();

  const bodyGeos: THREE.BufferGeometry[] = [];
  const mainTube = new THREE.ExtrudeGeometry(crossSection, {
    depth: bodyLen,
    bevelEnabled: false,
    curveSegments: 20,
  });
  // Rotate so crossSection XY -> XZ (Y becomes extrusion along +Y, Z becomes height up from bed)
  mainTube.rotateX(Math.PI / 2);
  mainTube.translate(0, bodyLen / 2, 0);
  mainTube.computeBoundingBox();
  // Ensure minZ is exactly 0
  mainTube.translate(0, 0, -mainTube.boundingBox!.min.z);
  bodyGeos.push(normalizeGeometry(mainTube));
  mainTube.dispose();

  // Solid closed top & bottom end caps (so the Klaf sits neatly enclosed inside!)
  const capShape = new THREE.Shape();
  capShape.moveTo(-hw, 0);
  capShape.lineTo(hw, 0);
  if (cfg.style === 'modern') {
    capShape.lineTo(hw, totalH - 1.2);
    capShape.lineTo(hw - 1.2, totalH);
    capShape.lineTo(-hw + 1.2, totalH);
    capShape.lineTo(-hw, totalH - 1.2);
  } else if (cfg.style === 'fluted') {
    capShape.lineTo(hw, totalH * 0.52);
    capShape.absarc(0, totalH * 0.52, hw, 0, Math.PI, false);
  } else {
    capShape.lineTo(hw, totalH * 0.55);
    capShape.quadraticCurveTo(hw, totalH * 1.06, 0, totalH * 1.06);
    capShape.quadraticCurveTo(-hw, totalH * 1.06, -hw, totalH * 0.55);
  }
  capShape.closePath();

  const capThick = wall + 1.2;
  for (const yPos of [bodyLen / 2, -bodyLen / 2 + capThick]) {
    const cap = new THREE.ExtrudeGeometry(capShape, { depth: capThick, bevelEnabled: false, curveSegments: 20 });
    cap.rotateX(Math.PI / 2);
    cap.translate(0, yPos, 0);
    bodyGeos.push(normalizeGeometry(cap));
    cap.dispose();
  }

  // Optional decorative fluted ridges along front face
  if (cfg.style === 'fluted') {
    for (const xOff of [-hw * 0.52, 0, hw * 0.52]) {
      const zOff = Math.sqrt(Math.max(0.5, hw * hw - xOff * xOff)) + totalH * 0.52;
      const rib = new THREE.CylinderGeometry(1.15, 1.15, bodyLen - 4, 12);
      rib.translate(xOff, 0, zOff - 0.4);
      bodyGeos.push(normalizeGeometry(rib));
      rib.dispose();
    }
  }

  // Optional top & bottom screw mounting tabs with 3.2 mm holes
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

  const parts: MeshPart3D[] = [
    { name: 'Mezuzah_Body', geometry: mergedBody, colorHex: cfg.baseColor },
  ];

  // Raised Hebrew Shin (ש) in accent filament color
  if (cfg.showShin) {
    const shinGeo = createTextGeometry3D(font, 'ש', {
      fontSizeMm: Math.min(outerW * 0.85, 16),
      heightMm: 2.0,
      x: 0,
      y: bodyLen * 0.24,
      zBase: frontTopZ - 1.0,
      maxWidthMm: outerW * 0.72,
      bevelMm: 0.14,
    });
    if (shinGeo) {
      parts.push({ name: 'Mezuzah_Shin', geometry: normalizeGeometry(shinGeo), colorHex: cfg.accentColor });
      shinGeo.dispose();
    }
  }

  // Optional bottom Hebrew text (e.g. family name)
  if (cfg.bottomText.trim()) {
    const botGeo = createTextGeometry3D(font, cfg.bottomText.trim(), {
      fontSizeMm: Math.min(outerW * 0.36, 7.2),
      heightMm: 1.8,
      x: 0,
      y: -bodyLen * 0.28,
      zBase: frontTopZ - 1.0,
      maxWidthMm: outerW * 0.82,
      bevelMm: 0.1,
    });
    if (botGeo) {
      parts.push({ name: 'Mezuzah_Name', geometry: normalizeGeometry(botGeo), colorHex: cfg.accentColor });
      botGeo.dispose();
    }
  }

  return parts;
}
