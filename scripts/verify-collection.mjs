import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { checkMesh, verticalHits } from './mesh-check.mjs';
const { studioIds, studios, starter, readProject } = await import('../src/lib/collection.ts');
const { buildCollection, collectionSvg } = await import('../src/lib/collection3d.ts');
const { exportMultiColor3mf, computeMeshMetrics } = await import('../src/lib/export3d.ts');
const { qrLayout, assembleQr } = await import('../src/lib/qrStand.ts');
const { clockHands } = await import('../src/lib/studioPreview.ts');

for (const kind of studioIds) {
  for (const index of [0, 1, 2]) {
    const p = starter(kind, index);
    assert.deepEqual(readProject(JSON.stringify(p), kind, [p.font]), p);
    const parts = await buildCollection(p);
    const shells = kind === 'gyro' ? p.values.count + 1 : kind === 'qr-stand' ? 2 : 1;
    const m = checkMesh(parts, shells);
    const xml = strFromU8(unzipSync(exportMultiColor3mf(parts))['3D/3dmodel.model']);
    assert.equal(xml.match(/<component /g).length, parts.length);
    if (studios[kind].laser) {
      const svg = await collectionSvg(p);
      assert.match(svg, /id="cut"/);
      assert.match(svg, /id="engrave"/);
      assert.doesNotMatch(svg, /NaN|undefined|<text/);
      const [,w,h] = svg.match(/width="([\d.]+)mm" height="([\d.]+)mm"/);
      assert.ok(Math.abs(w - m.widthMm) < 0.06 && Math.abs(h - m.depthMm) < 0.06);
    }
    if (kind === 'qr-stand') {
      const { width, foot } = p.values;
      const { modules, pitch } = qrLayout(p);
      const { size } = modules;
      // Compare the actual top layer with every module, including the quiet zone.
      for (let row = -4; row < size + 4; row++) for (let col = -4; col < size + 4; col++) {
        const x = (col - size/2 + 0.5) * pitch;
        const y = 6 + width * 0.69 + (size/2 - row - 0.5) * pitch;
        const expected = row >= 0 && col >= 0 && row < size && col < size && !!modules.get(row, col);
        assert.equal(verticalHits(parts[1], x, y).length > 0, expected);
      }
      assert.equal(verticalHits(parts[2], 0, -foot/2 - 6).length, 0);
      const preview = assembleQr(parts, p);
      assert.equal(computeMeshMetrics(preview).depthMm, foot);
      assert.deepEqual(computeMeshMetrics(parts), m);
    }
    if (kind === 'clock') {
      assert.equal(verticalHits(parts[0], 0, 0).length, 0);
      const hands = clockHands(p, '03:00');
      assert.ok(verticalHits(hands[0], p.values.diameter * 0.2, 0).length > 0);
      assert.ok(verticalHits(hands[1], 0, p.values.diameter * 0.35).length > 0);
      assert.deepEqual(computeMeshMetrics(parts), m);
    }
    if (kind === 'gyro') {
      const { gap, diameter, count } = p.values;
      const hub = diameter * 0.19;
      const pitch = (diameter / 2 - 2 - hub) / count;
      for (let i = 0; i < count; i++) {
        const x = hub + i * pitch + gap/2;
        const ridge = verticalHits(parts[i], x, 0.001);
        const neighbor = verticalHits(parts[i+1], x, 0.001);
        assert.ok(ridge.length >= 2 && ridge[0] > 0 && ridge.at(-1) < p.values.height);
        assert.equal(neighbor.length, 0, 'Captive lip must clear the neighboring ring');
      }
    }
    if (kind === 'cables') {
      const { count, bore, spacing } = p.values;
      for (let i = 0; i < count; i++) {
        const x = (bore + spacing) * (i - (count - 1) / 2);
        assert.equal(verticalHits(parts[0], x, -1).length, 0);
        assert.equal(verticalHits(parts[0], x, -bore / 2 - 5).length, 0);
        assert.ok(verticalHits(parts[0], x, bore / 2 + 1).length);
      }
    }
    if (kind === 'bookmark') assert.equal(verticalHits(parts[0], 10 - p.values.length/2, 0).length, 0);
    if (kind === 'lantern' || kind === 'honeycomb') assert.equal(m.heightMm, p.values.height);
    console.log('PASS', kind, index, m.triangles, 'triangles');
  }
}
const p = starter('gyro');
for (const kind of ['trellis', 'honeycomb', 'gyro', 'qr-stand']) {
  const model = starter(kind);
  model.text = '';
  if (kind === 'honeycomb') model.values.drop = 0;
  if (kind === 'gyro') Object.assign(model.values, { diameter: 66, gap: 0.3, count: 6 });
  if (kind === 'qr-stand') model.data = 'שלום מהסדנה';
  checkMesh(await buildCollection(model), kind === 'gyro' ? 7 : kind === 'qr-stand' ? 2 : 1);
}
for (const change of [{version: 0}, {values: {...p.values, count: 4.1}}, {style: 999}, {colors: ['#fff','#f00']},
  {kind: 'cables'}, {font: 'missing'}, {values: {...p.values, diameter: 9999}}, {text: 'א'.repeat(200)}]) {
  assert.equal(readProject(JSON.stringify({...p, ...change}), 'gyro', [p.font]), null);
}
console.log('ALL COLLECTION CHECKS PASSED!');
