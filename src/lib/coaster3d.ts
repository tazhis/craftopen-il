import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D } from './svgToThreeShapes';
import { makeDecorativeShape2D, makeWallFromLoops, mergeNormalized, offsetClosedShape } from './geo3dHelpers';
import type { MeshPart3D } from './export3d';

export type CoasterStandMode = 'mandala-coaster' | 'phone-stand';
export type MandalaPattern = 'star-lattice' | 'moroccan-star' | 'sacred-petals' | 'hebrew-medallion';
export type CoasterOutline = 'circle' | 'hexagon' | 'octagon';

export interface CoasterStand3DConfig {
  mode: CoasterStandMode;
  outline: CoasterOutline;
  pattern: MandalaPattern;
  diameterMm: number;
  includeHolder: boolean;
  standAngleDeg: number;
  standWidthMm: number;
  text: string;
  fontId: string;
  baseColor: string;
  accentColor: string;
}

function makeOutlineShape(outline: CoasterOutline, r: number): THREE.Shape {
  const s = new THREE.Shape();
  if (outline === 'circle') {
    s.absarc(0, 0, r, 0, Math.PI * 2, false);
    return s;
  }
  const sides = outline === 'hexagon' ? 6 : 8;
  const start = outline === 'octagon' ? Math.PI / 8 : 0;
  for (let i = 0; i < sides; i++) {
    const a = start + (i * Math.PI * 2) / sides;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

function makeBar2D(x1: number, y1: number, x2: number, y2: number, width: number, height: number, zBase: number): THREE.BufferGeometry {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const geo = new THREE.BoxGeometry(len, width, height);
  geo.rotateZ(angle);
  geo.translate((x1 + x2) / 2, (y1 + y2) / 2, zBase + height / 2);
  return geo;
}

/**
 * Dual-Mode Generative 3D Studio:
 * 1) Parametric 2-Color Mandala / Judaica Coaster (+ optional 4-Coaster Cradle Holder on same bed)
 * 2) Ergonomic Charging-Slot Phone/Tablet Stand with custom viewing angle & raised Hebrew name
 */
export async function buildCoasterStand3DParts(cfg: CoasterStand3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  if (cfg.mode === 'mandala-coaster') {
    const r = Math.max(42, Math.min(62, cfg.diameterMm / 2));
    const baseT = 3.2;
    const rimH = 1.6;
    const reliefH = 1.1;

    // 1. Solid coaster disk
    const baseShape = makeOutlineShape(cfg.outline, r);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: baseT,
      bevelEnabled: true,
      bevelThickness: 0.4,
      bevelSize: 0.4,
      bevelSegments: 2,
      curveSegments: 48,
    });
    baseGeo.computeBoundingBox();
    baseGeo.translate(0, 0, -baseGeo.boundingBox!.min.z);
    const topZ = baseGeo.boundingBox!.max.z - baseGeo.boundingBox!.min.z;
    bodyGeos.push(baseGeo);

    // 2. Drip-catching outer rim in Accent Color 2
    const rimOut = offsetClosedShape(baseShape, -0.3, 96);
    const rimIn = offsetClosedShape(baseShape, -3.6, 96);
    accentGeos.push(makeWallFromLoops(rimOut, rimIn, rimH, topZ - 0.15));

    // Inner hairline accent ring
    const ringR = r * 0.78;
    const ringOut = offsetClosedShape(makeOutlineShape('circle', ringR), 0, 72);
    const ringIn = offsetClosedShape(makeOutlineShape('circle', ringR - 1.6), 0, 72);
    accentGeos.push(makeWallFromLoops(ringOut, ringIn, reliefH, topZ - 0.15));

    const patR = r * 0.72;

    if (cfg.pattern === 'star-lattice') {
      // Interlaced double-ribbon Star of David + radial spokes
      const addTri = (rad: number, degOffset: number, barW: number) => {
        const pts: Array<[number, number]> = [0, 1, 2].map((i) => {
          const a = ((degOffset + i * 120) * Math.PI) / 180;
          return [Math.cos(a) * rad, Math.sin(a) * rad];
        });
        for (let i = 0; i < 3; i++) {
          const [ax, ay] = pts[i];
          const [bx, by] = pts[(i + 1) % 3];
          accentGeos.push(makeBar2D(ax, ay, bx, by, barW, reliefH, topZ - 0.15));
        }
      };
      addTri(patR, 90, 2.6);
      addTri(patR, -90, 2.6);
      addTri(patR * 0.56, 90, 1.8);
      addTri(patR * 0.56, -90, 1.8);

      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        accentGeos.push(
          makeBar2D(
            Math.cos(a) * patR * 0.62,
            Math.sin(a) * patR * 0.62,
            Math.cos(a) * ringR,
            Math.sin(a) * ringR,
            1.4,
            reliefH,
            topZ - 0.15
          )
        );
      }
    } else if (cfg.pattern === 'moroccan-star') {
      // Classic 8-point Khatam geometric star & overlapping rotated squares
      const addSquare = (rad: number, degOffset: number, barW: number) => {
        const pts: Array<[number, number]> = [0, 1, 2, 3].map((i) => {
          const a = ((degOffset + i * 90) * Math.PI) / 180;
          return [Math.cos(a) * rad, Math.sin(a) * rad];
        });
        for (let i = 0; i < 4; i++) {
          const [ax, ay] = pts[i];
          const [bx, by] = pts[(i + 1) % 4];
          accentGeos.push(makeBar2D(ax, ay, bx, by, barW, reliefH, topZ - 0.15));
        }
      };
      addSquare(patR * 0.98, 0, 2.5);
      addSquare(patR * 0.98, 45, 2.5);
      addSquare(patR * 0.62, 22.5, 1.8);
      addSquare(patR * 0.62, 67.5, 1.8);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const pip = new THREE.CylinderGeometry(2.0, 2.0, reliefH, 14);
        pip.rotateX(Math.PI / 2);
        pip.translate(Math.cos(a) * patR * 0.34, Math.sin(a) * patR * 0.34, topZ - 0.15 + reliefH / 2);
        accentGeos.push(pip);
      }
    } else if (cfg.pattern === 'sacred-petals') {
      // 12-fold lotus mandala rings
      const petalCount = 12;
      const pRad = patR * 0.44;
      for (let i = 0; i < petalCount; i++) {
        const a = (i * Math.PI * 2) / petalCount;
        const cx = Math.cos(a) * (patR * 0.48);
        const cy = Math.sin(a) * (patR * 0.48);
        const pOut = offsetClosedShape(makeOutlineShape('circle', pRad * 0.58), 0, 32);
        const pIn = offsetClosedShape(makeOutlineShape('circle', pRad * 0.44), 0, 32);
        const ring = makeWallFromLoops(pOut, pIn, reliefH, topZ - 0.15);
        ring.translate(cx, cy, 0);
        accentGeos.push(ring);
      }
      const centerDot = new THREE.CylinderGeometry(6.5, 6.5, reliefH, 24);
      centerDot.rotateX(Math.PI / 2);
      centerDot.translate(0, 0, topZ - 0.15 + reliefH / 2);
      accentGeos.push(centerDot);
    } else {
      // Hebrew Medallion: crisp central Hebrew blessing/family name + sunburst border ticks
      const label = cfg.text.trim() || 'לחיים';
      const tg = createTextGeometry3D(font, label, {
        fontSizeMm: Math.min(20, r * 0.36),
        heightMm: reliefH,
        x: 0,
        y: 0,
        zBase: topZ - 0.15,
        maxWidthMm: patR * 1.65,
        letterSpacingMm: 0.85,
        bevelMm: 0,
      });
      if (tg) accentGeos.push(tg);

      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        accentGeos.push(
          makeBar2D(
            Math.cos(a) * (ringR - 4.2),
            Math.sin(a) * (ringR - 4.2),
            Math.cos(a) * ringR,
            Math.sin(a) * ringR,
            1.3,
            reliefH,
            topZ - 0.15
          )
        );
      }
    }

    // Optional matching 4-Coaster Storage Holder placed beside the coaster
    if (cfg.includeHolder) {
      const hx = r * 2 + 22;
      const slotGap = 24; // holds 4 coasters (~5mm each + clearance)
      const holderW = r * 1.45;
      const holderD = slotGap + 10;
      const holderH = 26;

      // Solid holder base
      const hBase = new THREE.BoxGeometry(holderW, holderD, 4.5);
      hBase.translate(hx, 0, 2.25);
      bodyGeos.push(hBase);

      // Front & rear retaining walls with U-cutout grip
      for (const side of [-1, 1]) {
        const wy = side * (slotGap / 2 + 2.5);
        for (const xSide of [-1, 1]) {
          const armW = holderW * 0.30;
          const arm = new THREE.BoxGeometry(armW, 5.0, holderH);
          arm.translate(hx + xSide * (holderW / 2 - armW / 2), wy, 4.0 + holderH / 2);
          bodyGeos.push(arm);
        }
        const bridge = new THREE.BoxGeometry(holderW, 5.0, 9);
        bridge.translate(hx, wy, 4.0 + 4.5);
        bodyGeos.push(bridge);

        // Accent top rail on front wall
        if (side === -1) {
          const trim = new THREE.BoxGeometry(holderW, 1.4, 2.4);
          trim.translate(hx, wy - 2.6, 10);
          accentGeos.push(trim);
        }
      }
    }
  } else {
    // Ergonomic Desktop Phone/Tablet Stand with real charging-cable slot & Hebrew backrest
    const sw = Math.max(66, Math.min(130, cfg.standWidthMm));
    const angleRad = (Math.max(55, Math.min(76, cfg.standAngleDeg)) * Math.PI) / 180;
    const backLen = 92;
    const wallT = 6.2;
    const baseDepth = 82;
    const lipDepth = 15;
    const lipH = 16;

    // Backrest endpoints in YZ plane
    const yFront = -baseDepth / 2 + lipDepth;
    const zPivot = wallT;
    const yBackTop = yFront + Math.cos(angleRad) * backLen;
    const zBackTop = zPivot + Math.sin(angleRad) * backLen;

    // 1. Sturdy base plate with front cable recess
    const basePlate = new THREE.BoxGeometry(sw, baseDepth, wallT);
    basePlate.translate(0, 0, wallT / 2);
    bodyGeos.push(basePlate);

    // 2. Twin front retention hooks leaving a 22mm central charging-cable pass-through!
    const cableSlotW = 22;
    const hookW = Math.max(14, (sw - cableSlotW) / 2);
    for (const side of [-1, 1]) {
      const hx = side * (cableSlotW / 2 + hookW / 2);
      // Horizontal phone shelf
      const shelf = new THREE.BoxGeometry(hookW, lipDepth, wallT);
      shelf.translate(hx, -baseDepth / 2 + lipDepth / 2, wallT / 2);
      bodyGeos.push(shelf);
      // Upward front catch lip
      const catchLip = new THREE.BoxGeometry(hookW, 5.2, lipH);
      catchLip.translate(hx, -baseDepth / 2 + 2.6, wallT + lipH / 2 - 0.5);
      bodyGeos.push(catchLip);
      // Gold accent cap on catch lips
      const cap = new THREE.BoxGeometry(hookW + 0.4, 5.6, 2.2);
      cap.translate(hx, -baseDepth / 2 + 2.6, wallT + lipH - 1.2);
      accentGeos.push(cap);
    }

    // 3. Angled backrest slab + twin triangular rear gusset ribs (rock-solid, no wobble!)
    const backSlab = new THREE.BoxGeometry(sw, wallT, backLen);
    backSlab.rotateX(-(Math.PI / 2 - angleRad));
    backSlab.translate(0, (yFront + yBackTop) / 2, (zPivot + zBackTop) / 2);
    bodyGeos.push(backSlab);

    // Rear support gussets on left & right sides
    const gussetShape = new THREE.Shape();
    gussetShape.moveTo(yFront + 2, wallT - 0.5);
    gussetShape.lineTo(baseDepth / 2 - 2, wallT - 0.5);
    gussetShape.lineTo(yBackTop - 4, zBackTop - 16);
    gussetShape.closePath();

    for (const side of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(gussetShape, { depth: 5.2, bevelEnabled: false });
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const pz = pos.getZ(i);
        pos.setXYZ(i, side * (sw / 2 - 5.2) + (side === 1 ? pz : -pz), px, py);
      }
      if (side === -1) {
        for (let i = 0; i < pos.count; i += 3) {
          const bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1);
          const cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);
          pos.setXYZ(i + 1, cx, cy, cz);
          pos.setXYZ(i + 2, bx, by, bz);
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
      bodyGeos.push(g);
    }

    // Helper to mount raised Hebrew text & emblem flush onto the sloped front of backrest
    const tiltFromVertical = Math.PI / 2 - angleRad;
    const placeOnBackrest = (geo: THREE.BufferGeometry, distUp: number) => {
      geo.rotateX(Math.PI / 2 - tiltFromVertical);
      const yPos = yFront + Math.cos(angleRad) * distUp;
      const zPos = zPivot + Math.sin(angleRad) * distUp;
      const ny = -Math.sin(angleRad);
      const nz = Math.cos(angleRad);
      geo.translate(0, yPos + ny * (wallT / 2 - 0.45), zPos + nz * (wallT / 2 - 0.45));
      return geo;
    };

    // Decorative emblem near top of backrest
    const embShape = makeDecorativeShape2D('hamsa', 10.5);
    const embGeo = new THREE.ExtrudeGeometry(embShape, { depth: 1.6, bevelEnabled: false, curveSegments: 18 });
    accentGeos.push(placeOnBackrest(embGeo, backLen * 0.72));

    // Raised Hebrew text across middle of backrest
    const label = cfg.text.trim() || 'השולחן שלי';
    const tg = createTextGeometry3D(font, label, {
      fontSizeMm: Math.min(14, sw * 0.19),
      heightMm: 1.7,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: sw - 12,
      letterSpacingMm: 0.7,
      bevelMm: 0,
    });
    if (tg) accentGeos.push(placeOnBackrest(tg, backLen * 0.42));
  }

  const parts: MeshPart3D[] = [];
  const mergedBody = mergeNormalized(bodyGeos);
  if (mergedBody) parts.push({ name: 'CoasterStand_Body', geometry: mergedBody, colorHex: cfg.baseColor });
  const mergedAccent = mergeNormalized(accentGeos);
  if (mergedAccent) {
    parts.push({ name: 'CoasterStand_Accent', geometry: mergedAccent, colorHex: cfg.accentColor });
  }
  return parts;
}
