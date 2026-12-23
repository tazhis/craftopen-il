import * as THREE from 'three';
import { loadFont } from './fontEngine';
import { createTextGeometry3D, wrapTextGeometryOnCylinder } from './svgToThreeShapes';
import { makeLatheZ, makeSculptedLatheShellZ, mergeNormalized } from './geo3dHelpers';
import type { MeshPart3D } from './export3d';

export type LathePieceType =
  | 'kiddush-goblet'
  | 'shabbat-candlesticks'
  | 'havdalah-spice'
  | 'honey-dish';

export type LatheSurfaceStyle = 'smooth' | 'faceted' | 'fluted' | 'twist';

export interface Lathe3DConfig {
  piece: LathePieceType;
  surface: LatheSurfaceStyle;
  heightMm: number;
  diameterMm: number;
  addSaucer: boolean;
  text: string;
  fontId: string;
  baseColor: string;
  accentColor: string;
}

function getSurfaceParams(surface: LatheSurfaceStyle): {
  segments: number;
  fluteWaves: number;
  fluteAmpRatio: number;
  twistRad: number;
} {
  switch (surface) {
    case 'smooth':
      return { segments: 72, fluteWaves: 0, fluteAmpRatio: 0, twistRad: 0 };
    case 'faceted':
      return { segments: 12, fluteWaves: 0, fluteAmpRatio: 0, twistRad: 0 };
    case 'fluted':
      return { segments: 160, fluteWaves: 20, fluteAmpRatio: 0.042, twistRad: 0 };
    case 'twist':
      return { segments: 160, fluteWaves: 18, fluteAmpRatio: 0.045, twistRad: (48 * Math.PI) / 180 };
  }
}

/**
 * Parametric Ceremonial Lathe Studio:
 * Kiddush Goblet (+ matching saucer), Pair of Shabbat Candlesticks,
 * Havdalah Besamim Spice Tower, or Rosh Hashanah Sculpted Honey Dish.
 */
export async function buildLathe3DParts(cfg: Lathe3DConfig): Promise<MeshPart3D[]> {
  const font = await loadFont(cfg.fontId);
  const h = Math.max(45, Math.min(185, cfg.heightMm));
  const outerR = Math.max(22, Math.min(62, cfg.diameterMm / 2));
  const surf = getSurfaceParams(cfg.surface);

  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  let textWrapR = outerR * 0.92;
  let textWrapZ = h * 0.7;
  let textWrapX = 0;

  if (cfg.piece === 'kiddush-goblet') {
    const footR = outerR * 0.86;
    const stemR = Math.max(5.5, outerR * 0.23);
    const bowlStartZ = h * 0.40;
    const bowlMidZ = h * 0.68;
    const wall = 3.0;

    // Sculpted outer goblet silhouette (bottom foot -> baluster stem -> chalice bowl)
    const outerProfile: Array<[number, number]> = [
      [footR, 0],
      [footR, 4.0],
      [footR * 0.84, 7.5],
      [stemR * 1.45, 13.0],
      [stemR * 0.92, h * 0.21],
      [stemR * 1.38, h * 0.28], // decorative knop bulge
      [stemR * 0.90, h * 0.35],
      [outerR * 0.56, bowlStartZ],
      [outerR * 0.92, h * 0.54],
      [outerR * 0.98, bowlMidZ],
      [outerR * 0.96, h * 0.86],
      [outerR, h],
    ];
    const innerProfile: Array<[number, number]> = [
      [Math.max(4, outerR * 0.25), bowlStartZ + 5],
      [outerR * 0.78 - wall, h * 0.56],
      [outerR * 0.93 - wall, h * 0.74],
      [outerR - wall, h],
    ];

    bodyGeos.push(
      makeSculptedLatheShellZ({
        outerProfile,
        innerProfile,
        segments: surf.segments,
        fluteWaves: surf.fluteWaves,
        fluteAmpRatio: surf.fluteAmpRatio,
        twistRad: surf.twistRad,
      })
    );

    // Gold accent rings: stem knop collar, chalice lip trim, and smooth text band
    accentGeos.push(
      makeLatheZ(
        [
          [stemR * 1.25, h * 0.265],
          [stemR * 1.54, h * 0.28],
          [stemR * 1.25, h * 0.295],
          [stemR * 1.25, h * 0.265],
        ],
        64
      )
    );
    accentGeos.push(
      makeLatheZ(
        [
          [outerR - wall - 0.2, h - 2.6],
          [outerR + 0.9, h - 2.6],
          [outerR + 0.9, h + 0.2],
          [outerR - wall - 0.2, h + 0.2],
          [outerR - wall - 0.2, h - 2.6],
        ],
        surf.segments
      )
    );

    // Smooth chamfered waist band when fluted/twist so Hebrew text sits 100% flush
    textWrapZ = h * 0.72;
    textWrapR = outerR * 1.01;
    if (cfg.surface === 'fluted' || cfg.surface === 'twist') {
      const bandH = Math.min(24, h * 0.20);
      bodyGeos.push(
        makeLatheZ(
          [
            [outerR * 0.90, textWrapZ - bandH / 2 - 3.2],
            [textWrapR, textWrapZ - bandH / 2],
            [textWrapR, textWrapZ + bandH / 2],
            [outerR * 0.90, textWrapZ + bandH / 2 + 3.2],
            [outerR * 0.90, textWrapZ - bandH / 2 - 3.2],
          ],
          72
        )
      );
    } else {
      textWrapR = outerR * 0.97;
    }

    // Optional matching Kiddush saucer coaster beside the goblet
    if (cfg.addSaucer) {
      const saucerR = outerR * 1.38;
      const sx = outerR + saucerR + 14;
      bodyGeos.push(
        makeLatheZ(
          [
            [0.01, 0],
            [saucerR * 0.90, 0],
            [saucerR, 6.5],
            [saucerR - 3.2, 7.2],
            [saucerR * 0.78, 3.2],
            [footR + 1.8, 3.2],
            [footR + 1.2, 2.2],
            [0.01, 2.2],
          ],
          64,
          sx,
          0,
          0
        )
      );
      // Gold saucer lip accent
      accentGeos.push(
        makeLatheZ(
          [
            [saucerR - 3.4, 6.2],
            [saucerR + 0.6, 6.2],
            [saucerR + 0.6, 7.6],
            [saucerR - 3.4, 7.6],
            [saucerR - 3.4, 6.2],
          ],
          64,
          sx,
          0,
          0
        )
      );
    }
  } else if (cfg.piece === 'shabbat-candlesticks') {
    // Twin matching Shabbat candlesticks placed neatly side-by-side on the print bed
    const pairGap = outerR * 2 + 16;
    const footR = outerR * 0.95;
    const stemR = Math.max(7.5, outerR * 0.28);
    const cupOuterR = Math.max(22.5, outerR * 0.72);
    const cupInnerR = cupOuterR - 2.6; // fits standard 40mm LED/metal tealight or taper insert

    const buildOneStick = (offsetX: number) => {
      const outerProfile: Array<[number, number]> = [
        [footR, 0],
        [footR, 4.5],
        [footR * 0.78, 10],
        [stemR * 1.45, h * 0.18],
        [stemR * 0.85, h * 0.34],
        [stemR * 1.35, h * 0.48],
        [stemR * 0.82, h * 0.62],
        [cupOuterR * 0.78, h * 0.73],
        [cupOuterR, h * 0.81],
        [cupOuterR, h - 2.6],
      ];
      const innerProfile: Array<[number, number]> = [
        [cupInnerR * 0.6, h - 16],
        [cupInnerR, h - 14],
        [cupInnerR, h - 2.6],
      ];

      bodyGeos.push(
        makeSculptedLatheShellZ({
          outerProfile,
          innerProfile,
          segments: surf.segments,
          fluteWaves: surf.fluteWaves,
          fluteAmpRatio: surf.fluteAmpRatio,
          twistRad: surf.twistRad,
          x: offsetX,
        })
      );

      // Smooth dark upper cup collar when fluted/twist so gold text reads with high contrast
      if (cfg.surface === 'fluted' || cfg.surface === 'twist') {
        bodyGeos.push(
          makeLatheZ(
            [
              [cupOuterR * 0.92, h - 20],
              [cupOuterR + 0.4, h - 17],
              [cupOuterR + 0.4, h - 3.0],
              [cupOuterR * 0.92, h - 2.6],
              [cupOuterR * 0.92, h - 20],
            ],
            64,
            offsetX
          )
        );
      }

      // Clean gold top drip lip sitting strictly ABOVE the dark cup (zero coplanar z-fighting!)
      accentGeos.push(
        makeLatheZ(
          [
            [cupInnerR, h - 2.6],
            [cupOuterR + 1.2, h - 2.6],
            [cupOuterR + 1.2, h + 0.2],
            [cupInnerR, h + 0.2],
            [cupInnerR, h - 2.6],
          ],
          56,
          offsetX
        )
      );
      accentGeos.push(
        makeLatheZ(
          [
            [stemR * 1.15, h * 0.46],
            [stemR * 1.52, h * 0.48],
            [stemR * 1.15, h * 0.50],
            [stemR * 1.15, h * 0.46],
          ],
          56,
          offsetX
        )
      );
      // Base accent ring
      accentGeos.push(
        makeLatheZ(
          [
            [footR - 1.5, 3.0],
            [footR + 0.8, 3.0],
            [footR + 0.8, 5.2],
            [footR - 1.5, 5.2],
            [footR - 1.5, 3.0],
          ],
          56,
          offsetX
        )
      );
    };

    buildOneStick(-pairGap / 2);
    buildOneStick(pairGap / 2);

    textWrapX = -pairGap / 2;
    textWrapR = cfg.surface === 'fluted' || cfg.surface === 'twist' ? cupOuterR + 0.4 : cupOuterR;
    textWrapZ = h - 10.5;
  } else if (cfg.piece === 'havdalah-spice') {
    // Tiered Havdalah Besamim spice tower with aromatic rib gallery & Jerusalem spire
    const footR = outerR * 0.85;
    const chamberR = outerR * 0.72;
    const chamberZ0 = h * 0.34;
    const chamberZ1 = h * 0.68;

    // Lower pedestal base
    bodyGeos.push(
      makeLatheZ(
        [
          [0.01, 0],
          [footR, 0],
          [footR, 4.5],
          [footR * 0.74, 10],
          [chamberR * 0.36, h * 0.20],
          [chamberR * 0.55, h * 0.28],
          [chamberR, chamberZ0],
          [chamberR, chamberZ0 + 4],
          [chamberR * 0.8, chamberZ0 + 4],
          [0.01, chamberZ0 + 2],
        ],
        surf.segments
      )
    );

    // 8 architectural aroma pillars around the open spice chamber
    const pillarCount = 8;
    const pillarH = chamberZ1 - chamberZ0;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i * Math.PI * 2) / pillarCount;
      const px = Math.cos(a) * (chamberR * 0.86);
      const py = Math.sin(a) * (chamberR * 0.86);
      const col = new THREE.CylinderGeometry(2.4, 2.4, pillarH + 2, 14);
      col.rotateX(Math.PI / 2);
      col.translate(px, py, chamberZ0 + pillarH / 2);
      accentGeos.push(col);
    }

    // Inner perforated core & pointed Jerusalem spire roof
    bodyGeos.push(
      makeLatheZ(
        [
          [0.01, chamberZ1 - 2],
          [chamberR * 1.06, chamberZ1],
          [chamberR * 1.06, chamberZ1 + 4],
          [chamberR * 0.78, chamberZ1 + 10],
          [chamberR * 0.24, h * 0.90],
          [3.2, h * 0.96],
          [0.01, h],
        ],
        surf.segments
      )
    );

    // Gold gallery rings & finial ball
    for (const rz of [chamberZ0 + 2, chamberZ1 + 1.5]) {
      accentGeos.push(
        makeLatheZ(
          [
            [chamberR * 0.86, rz - 1.5],
            [chamberR * 1.12, rz - 1.5],
            [chamberR * 1.12, rz + 1.8],
            [chamberR * 0.86, rz + 1.8],
            [chamberR * 0.86, rz - 1.5],
          ],
          48
        )
      );
    }
    const finial = new THREE.SphereGeometry(4.2, 20, 14);
    finial.translate(0, 0, h - 1);
    accentGeos.push(finial);

    textWrapR = footR * 0.92;
    textWrapZ = 5;
  } else {
    // Rosh Hashanah Sculpted Honey Dish + optional matching lid/dipper saucer
    const bowlH = Math.min(58, Math.max(32, h * 0.55));
    const bowlR = Math.max(36, outerR * 1.12);
    const wall = 3.2;

    const outerProfile: Array<[number, number]> = [
      [bowlR * 0.68, 0],
      [bowlR * 0.78, 4],
      [bowlR * 0.96, bowlH * 0.34],
      [bowlR, bowlH * 0.62],
      [bowlR * 0.94, bowlH * 0.88],
      [bowlR * 0.98, bowlH],
    ];
    const innerProfile: Array<[number, number]> = [
      [bowlR * 0.40, 4.5],
      [bowlR * 0.84 - wall, bowlH * 0.40],
      [bowlR * 0.90 - wall, bowlH * 0.75],
      [bowlR * 0.98 - wall, bowlH],
    ];

    bodyGeos.push(
      makeSculptedLatheShellZ({
        outerProfile,
        innerProfile,
        segments: surf.segments,
        fluteWaves: surf.fluteWaves,
        fluteAmpRatio: surf.fluteAmpRatio,
        twistRad: surf.twistRad,
      })
    );

    // Gold decorative rim collar
    accentGeos.push(
      makeLatheZ(
        [
          [bowlR * 0.98 - wall - 0.2, bowlH - 2.6],
          [bowlR * 0.98 + 1.1, bowlH - 2.6],
          [bowlR * 0.98 + 1.1, bowlH + 0.4],
          [bowlR * 0.98 - wall - 0.2, bowlH + 0.4],
          [bowlR * 0.98 - wall - 0.2, bowlH - 2.6],
        ],
        surf.segments
      )
    );

    // Smooth chamfered waist band for flush Hebrew inscription
    textWrapZ = bowlH * 0.54;
    textWrapR = bowlR * 1.03;
    if (cfg.surface === 'fluted' || cfg.surface === 'twist') {
      bodyGeos.push(
        makeLatheZ(
          [
            [bowlR * 0.92, textWrapZ - 9.5],
            [textWrapR, textWrapZ - 6.5],
            [textWrapR, textWrapZ + 6.5],
            [bowlR * 0.92, textWrapZ + 9.5],
            [bowlR * 0.92, textWrapZ - 9.5],
          ],
          72
        )
      );
    }

    // Optional matching lid with spoon notch beside the bowl
    if (cfg.addSaucer) {
      const lx = bowlR * 2 + 16;
      accentGeos.push(
        makeLatheZ(
          [
            [0.01, 0],
            [bowlR * 0.96, 0],
            [bowlR * 0.96, 3.2],
            [bowlR * 0.78, 6.2],
            [8, 9.5],
            [11, 14.5],
            [6, 18],
            [0.01, 18.5],
          ],
          56,
          lx
        )
      );
    }
  }

  // Optional curved Hebrew inscription wrapped flush onto the front face
  const label = cfg.text.trim();
  if (label && cfg.piece !== 'havdalah-spice') {
    const flatText = createTextGeometry3D(font, label, {
      fontSizeMm: cfg.piece === 'shabbat-candlesticks' ? 8.0 : 10.5,
      heightMm: 1.55,
      x: 0,
      y: 0,
      zBase: 0,
      maxWidthMm: Math.max(18, textWrapR * 1.4),
      letterSpacingMm: 0.75,
      bevelMm: 0,
    });
    if (flatText) {
      const wrapped = wrapTextGeometryOnCylinder(flatText, textWrapR - 0.55, textWrapZ);
      if (textWrapX !== 0) wrapped.translate(textWrapX, 0, 0);
      accentGeos.push(wrapped);
      flatText.dispose();
    }
  }

  const parts: MeshPart3D[] = [];
  const mergedBody = mergeNormalized(bodyGeos);
  if (mergedBody) parts.push({ name: 'Lathe_Body', geometry: mergedBody, colorHex: cfg.baseColor });
  const mergedAccent = mergeNormalized(accentGeos);
  if (mergedAccent) {
    parts.push({ name: 'Lathe_Accent', geometry: mergedAccent, colorHex: cfg.accentColor });
  }
  return parts;
}
