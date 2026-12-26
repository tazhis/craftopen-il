import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { unzipSync, strFromU8 } from 'fflate';
import * as THREE from 'three';

// Match Vite's local TS imports. Exercise the actual bundled fonts without a server.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && /\.ts$/.test(context.parentURL) && !/\.[a-z]+$/.test(specifier)) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
globalThis.fetch = async path => {
  assert.match(path, /^\.\/fonts\/[\w-]+\.ttf$/);
  return new Response(await readFile(new URL('../public/' + path, import.meta.url)));
};
const { computeMeshMetrics, exportBinaryStl, exportMultiColor3mf } = await import('../src/lib/export3d.ts');
const { buildMezuzah3DParts } = await import('../src/lib/mezuzah3d.ts');
const { svgPathToPolylines } = await import('../src/lib/dxfExport.ts');
const colors = { baseColor: '#1E293B', accentColor: '#D4A438', fontId: 'david-bold' };

function verticalHits(part, x, y) {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(part.geometry, material);
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, -1), new THREE.Vector3(0, 0, 1));
  const hits = ray.intersectObject(mesh).map(hit => hit.point.z);
  material.dispose();
  return hits;
}

function checkMesh(parts, expectedShells) {
  const metrics = computeMeshMetrics(parts);
  assert.ok(metrics.volumeCm3 > 0);
  const stl = new DataView(exportBinaryStl(parts));
  const triangles = stl.getUint32(80, true);
  assert.equal(stl.byteLength, 84 + 50 * triangles);
  const edges = new Map(), parents = new Map();
  function find(v) {
    if (!parents.has(v)) parents.set(v, v);
    if (parents.get(v) !== v) parents.set(v, find(parents.get(v)));
    return parents.get(v);
  }
  for (let i = 0; i < triangles; i++) {
    const points = [0,1,2].map(j => {
      const xyz = [0,1,2].map(k => stl.getFloat32(96 + i*50 + j*12 + k*4, true));
      assert.ok(xyz.every(Number.isFinite) && xyz[2] >= -0.0001);
      return xyz.join(',');
    });
    for (let j = 0; j < 3; j++) {
      const a = points[j], b = points[(j+1)%3];
      assert.notEqual(a, b, 'collapsed edge');
      const key = a < b ? a + '/' + b : b + '/' + a;
      edges.set(key, (edges.get(key) ?? 0) + 1);
      parents.set(find(a), find(b));
    }
  }
  for (const [key, count] of edges) assert.equal(count, 2, 'Open or overlapping edge ' + key);
  const shells = new Set([...parents.keys()].map(find));
  assert.equal(shells.size, expectedShells, 'Unexpected number of loose components');
  return metrics;
}

for (const style of ['arched','modern','jerusalem','fluted']) {
  const parts = await buildMezuzah3DParts({
    ...colors, style, klafLengthMm: 120, scrollDiameterMm: 14, wallThicknessMm: 2.6,
    showShin: true, bottomText: 'כהן', addTrimBands: true, addScrewTabs: true,
  });
  assert.equal(parts.length, 2);
  checkMesh(parts, 1);
  const channel = verticalHits(parts[0], 0.02, 0);
  assert.ok(channel[0] >= 14, 'The channel must fit the 14 mm scroll');
  assert.ok(channel.at(-1) - channel[0] >= 2.5, 'The roof must remain solid');
  const xml = strFromU8(unzipSync(exportMultiColor3mf(parts))['3D/3dmodel.model']);
  assert.equal(xml.match(/<component /g).length, 2);
  assert.equal(xml.match(/<item /g).length, 1);
  console.log('PASS mezuzah', style);
}

const { buildKeychain3DParts, KEYCHAIN_3D_SHAPES } = await import('../src/lib/keychain3d.ts');
for (const {id} of KEYCHAIN_3D_SHAPES) {
  const parts = await buildKeychain3DParts({
    ...colors, shape: id, text: 'יוסף', fontId: 'rubik-bold', fontSizeMm: 12, accentIcon: 'star',
    widthMm: 66, heightMm: id === 'hamsa' ? 54 : id === 'cloud' ? 36 : 46,
    holeDiameterMm: 4.5, addRim: true, rimWidthMm: 2, baseThicknessMm: 3.2, textHeightMm: 1.4, textStyle: 'raised',
  });
  const m = checkMesh(parts, 1);
  assert.equal(m.heightMm, 4.6);
  console.log('PASS keychain', id);
}

const { generateBatchKeychains, BATCH_LIST_PRESETS, getShapeDefaultDims } = await import('../src/lib/batchKeychain.ts');
const { buildBatch3DParts } = await import('../src/lib/batch3d.ts');
for (const preset of BATCH_LIST_PRESETS) {
  const { width, height } = getShapeDefaultDims(preset.shape);
  const batch = await generateBatchKeychains({
    ...colors, ...preset, tagWidthMm: width, tagHeightMm: height, fontSizeMm: 9.5,
    holeDiameterMm: 4, gapMm: 4, bedWidthMm: 300, bedHeightMm: 200, addInnerBorder: true,
  });
  assert.equal(batch.tags.length, preset.namesText.split('\n').length);
  if (preset.id === 'school-tags') {
    const center = path => {
      const xs = svgPathToPolylines(path, 20).flatMap(line => line.points.map(([x]) => x));
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    };
    for (const tag of batch.tags) {
      for (const line of tag.fills.slice(0, 2)) {
        assert.ok(Math.abs(center(line) - center(tag.outline)) < 0.05, 'Name or subtitle off center');
      }
    }
  }
  const parts = await buildBatch3DParts(batch, 3, 0.8, colors.baseColor, colors.accentColor);
  checkMesh(parts, batch.tags.length);
  console.log('PASS batch', preset.id);
}

const { generateBox } = await import('../src/lib/boxGenerator.ts');
const { assemblePanels, buildBox3DParts } = await import('../src/lib/box3d.ts');
for (const style of ['closed','open-top','lift-lid','organizer']) {
  const cfg = { style, innerWidthMm: 100, innerDepthMm: 80, innerHeightMm: 50,
    thicknessMm: 3, kerfMm: 0.15, fingerWidthMm: 12, dividersX: 2, dividersY: 1,
    frontLabel: 'מתנה באהבה', labelFontId: 'frank-bold', labelSizeMm: 12,
  };
  const layout = await generateBox(cfg);
  assert.match(layout.svgLaser, /layer-cut/);
  assert.match(layout.dxf, /ENGRAVE/);
  const assembled = await assemblePanels(layout, cfg, false);
  assert.equal(assembled.length, layout.panels.length + 1);
  if (style === 'lift-lid' || style === 'closed') {
    const lifted = await assemblePanels(layout, cfg, true);
    assert.ok(computeMeshMetrics(lifted).heightMm > computeMeshMetrics(assembled).heightMm + 18);
  }
  const parts = await buildBox3DParts(layout, cfg);
  const m = checkMesh(parts, ['closed','lift-lid'].includes(style) ? 2 : 1);
  assert.equal(m.heightMm, 53);
  console.log('PASS box', style);
}

const { buildNameplate3DParts } = await import('../src/lib/nameplate3d.ts');
for (const mode of ['door-plaque','standing-script']) {
  const parts = await buildNameplate3DParts({
    ...colors, mode, plaqueShape: 'ellipse', emblem: 'hamsa', addMountHoles: true,
    line1: mode === 'door-plaque' ? 'משפחת כהן' : 'אהבה', line2: mode === 'door-plaque' ? 'כאן גרים בכיף' : '',
    widthMm: 160, heightMm: mode === 'door-plaque' ? 92 : 46, thicknessMm: 4.5,
  });
  const metrics = checkMesh(parts, 1);
  if (mode === 'standing-script') {
    const baseHeight = computeMeshMetrics(parts.slice(0,1)).heightMm;
    parts[1].geometry.computeBoundingBox();
    const sunk = baseHeight - parts[1].geometry.boundingBox.min.z;
    assert.ok(sunk > 0 && sunk < 0.21);
  } else assert.equal(metrics.widthMm, 160);
  console.log('PASS', mode);
}

const { buildVessel3DParts, VESSEL_PRESETS } = await import('../src/lib/vessel3d.ts');
for (const [mode, preset] of Object.entries(VESSEL_PRESETS)) {
  for (const profile of ['octagon','hexagon','circle','ribbed','ribbed-square','fluted','twist']) {
    const parts = await buildVessel3DParts({
      ...colors, ...preset, mode, profile, wallThicknessMm: 3, fontSizeMm: 16, letterSpacingMm: 1.1,
    });
    assert.equal(parts.some(p => p.name === 'Vessel_Lid'), mode === 'tzedakah');
    assert.equal(verticalHits(parts[0], 0.01, 0.02).length === 0, mode === 'planter', 'Drainage hole');
    checkMesh(parts, mode === 'tzedakah' ? 2 : 1);
    console.log('PASS vessel', mode, profile);
  }
}
console.log('ALL PRINT CHECKS PASSED!');
