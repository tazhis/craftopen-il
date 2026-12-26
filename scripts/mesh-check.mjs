import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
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
const { computeMeshMetrics, exportBinaryStl } = await import('../src/lib/export3d.ts');

export function verticalHits(part, x, y) {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(part.geometry, material);
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, -1), new THREE.Vector3(0, 0, 1));
  const hits = ray.intersectObject(mesh).map(hit => hit.point.z);
  material.dispose();
  return hits;
}

export function checkMesh(parts, expectedShells) {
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
