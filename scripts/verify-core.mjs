import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const fontsDir = path.join(root, 'public/fonts');

// 1. Verify all 11 bundled static Hebrew TTF fonts parse cleanly in opentype.js
const fontFiles = fs.readdirSync(fontsDir).filter((f) => f.endsWith('.ttf'));
assert.ok(fontFiles.length >= 10, `Expected >=10 bundled TTF fonts, got ${fontFiles.length}`);

const sampleStr = 'סידור י״ב בטבת תשפ״ז';
for (const file of fontFiles) {
  const full = path.join(fontsDir, file);
  const buf = fs.readFileSync(full);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const p = font.getPath(sampleStr, 0, 20, 14);
  const d = p.toPathData(2);
  assert.ok(d.length > 50, `Font ${file} produced empty/tiny path (${d.length})`);
  // Check core Hebrew glyph existence
  for (const ch of ['א', 'ס', 'ש', 'ת']) {
    const g = font.charToGlyph(ch);
    assert.ok(g && g.index > 0, `Font ${file} missing glyph '${ch}'`);
  }
  console.log(`PASS font: ${file} (${Math.round(buf.length / 1024)} KB, path ${d.length} chars)`);
}

// 2. Import pure TS core modules directly via Node 24 strip-types (dynamically imported)
const hebrewDate = await import(new URL('../src/lib/hebrewDate.ts', import.meta.url).href);
const hebrewBidi = await import(new URL('../src/lib/hebrewBidi.ts', import.meta.url).href);
const dxfExport = await import(new URL('../src/lib/dxfExport.ts', import.meta.url).href);

// Hebrew Gematria exceptions
assert.equal(hebrewDate.toHebrewGematria(15), 'ט״ו', '15 must be ט״ו');
assert.equal(hebrewDate.toHebrewGematria(16), 'ט״ז', '16 must be ט״ז');
assert.equal(hebrewDate.toHebrewGematria(1), 'א׳', '1 must be א׳');
assert.equal(hebrewDate.toHebrewGematria(5787), 'תשפ״ז', '5787 must be תשפ״ז');

const d1 = hebrewDate.gregorianToHebrewDate('2026-12-23');
console.log('PASS hebrewDate 2026-12-23 =>', d1.formatted);
assert.ok(d1.formatted.includes('בטבת'), `Expected Tevet in ${d1.formatted}`);
assert.ok(d1.formatted.includes('תשפ״ז'), `Expected תשפ״ז in ${d1.formatted}`);

// Hebrew BiDi visual order
const visPure = hebrewBidi.toVisualOrder('סידור');
assert.equal(visPure, 'רודיס', `Pure Hebrew reversal failed: ${visPure}`);

const visMixed = hebrewBidi.toVisualOrder('בר מצווה 2026 (יוסף)');
assert.ok(visMixed.includes('2026'), `Year must remain LTR in: ${visMixed}`);
assert.ok(visMixed.includes('ףסוי'), `Hebrew name must be visual RTL in: ${visMixed}`);
assert.ok(visMixed.includes('(') && visMixed.includes(')'), `Mirrored parens preserved in: ${visMixed}`);
console.log('PASS hebrewBidi mixed =>', visMixed);

const visNiqqud = hebrewBidi.toVisualOrder('שָׁלוֹם');
const clusters = hebrewBidi.splitGraphemes('שָׁלוֹם');
assert.equal(clusters.length, 4, `Expected 4 grapheme clusters for שָׁלוֹם, got ${clusters.length}`);
assert.ok(visNiqqud.startsWith('ם'), `Niqqud visual order starts with final mem: ${visNiqqud}`);
console.log('PASS hebrewBidi niqqud clusters:', clusters.length);

// DXF export & Y-axis inversion
const dxf = new dxfExport.DxfWriter();
dxf.addSvgPath('M 10 20 L 50 20 L 50 60 L 10 60 Z', 'CUT', 100, 4);
dxf.addSvgPath('M 15 25 L 45 25', 'ENGRAVE', 100, 4);
const dxfStr = dxf.toString();
assert.ok(dxfStr.includes('SECTION'), 'DXF missing SECTION');
assert.ok(dxfStr.includes('ENTITIES'), 'DXF missing ENTITIES');
assert.ok(dxfStr.includes('CUT'), 'DXF missing CUT layer');
assert.ok(dxfStr.includes('ENGRAVE'), 'DXF missing ENGRAVE layer');
assert.ok(dxfStr.includes('EOF'), 'DXF missing EOF');
// Y=20 with pageHeight=100 must invert to Y=80
assert.ok(dxfStr.includes('\n20\n80\n'), 'DXF Y-axis inversion check failed (expected 80 for y=20, H=100)');
console.log('PASS dxfExport R12 + Y-flip verified');

// Verify siddur frames & ornaments return non-empty vector geometry
const frames = await import(new URL('../src/lib/siddurFrames.ts', import.meta.url).href);
for (const fsItem of frames.FRAME_STYLES) {
  const g = frames.generateFramePaths(fsItem.id, 115, 165, 6);
  if (fsItem.id === 'none') {
    assert.equal(g.paths.length, 0);
  } else {
    assert.ok(g.paths.length > 0, `Frame ${fsItem.id} returned empty paths`);
  }
}
for (const orn of frames.ORNAMENT_OPTIONS) {
  const g = frames.generateOrnamentPaths(orn.id, 57.5, 40, 12);
  if (orn.id !== 'none') {
    assert.ok(g.paths.length + (g.fillPaths?.length ?? 0) > 0, `Ornament ${orn.id} returned empty paths`);
  }
}
console.log(`PASS siddurFrames (${frames.FRAME_STYLES.length} frames, ${frames.ORNAMENT_OPTIONS.length} ornaments)`);

// Verify shareable design link UTF-8 base64url round-trip for Hebrew strings
const shareDesign = await import(new URL('../src/lib/shareDesign.ts', import.meta.url).href);
const sampleCfg = {
  bookPresetId: 'rinat-medium',
  bookType: 'סידור',
  widthMm: 115,
  heightMm: 165,
  includeSpine: true,
  spineWidthMm: 28,
  spineText: 'סידור יוסף כהן',
  materialId: 'navy-gold',
  frameStyle: 'royal-arch-sunburst',
  frameInsetMm: 6.5,
  frameStrokeMm: 0.45,
  ornament: 'crown',
  ornamentSizeMm: 11,
  titleFontId: 'frank-bold',
  bodyFontId: 'david-regular',
  titleSizeMm: 16,
  dedicationLine: 'לכבוד בר המצווה של',
  dedicationSizeMm: 6.8,
  nameText: 'יוסף כהן',
  nameSizeMm: 11.5,
  gregorianDate: '2026-12-23',
  dateText: 'י״ג בטבת תשפ״ז',
  dateSizeMm: 6.2,
  quoteText: 'יגדיל תורה ויאדיר',
  quoteSizeMm: 5.4,
  showPortrait: true,
  portraitHeightPct: 37,
  portraitMask: 'vignette-oval',
  showPortraitBorder: false,
  includeJigCut: false,
  jigMarginMm: 8,
  textOffsetY: 0,
};
const encoded = shareDesign.encodeSiddurConfig(sampleCfg);
assert.ok(/^[A-Za-z0-9\-_]+$/.test(encoded), 'Encoded config must be valid base64url');
const decoded = shareDesign.decodeSiddurConfig(encoded);
assert.equal(decoded?.nameText, 'יוסף כהן', 'Round-trip nameText mismatch');
assert.equal(decoded?.dateText, 'י״ג בטבת תשפ״ז', 'Round-trip Hebrew date mismatch');
assert.equal(decoded?.bookType, 'סידור', 'Round-trip bookType mismatch');
assert.equal(shareDesign.decodeSiddurConfig('not-valid-base64!!!'), null, 'Invalid encoded config should return null');
console.log(`PASS shareDesign round-trip (${encoded.length} chars)`);

console.log('\nALL CORE CHECKS PASSED!');
