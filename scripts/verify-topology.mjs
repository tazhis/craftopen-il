import assert from 'node:assert/strict';
import init from 'manifold-3d';
import * as THREE from 'three';
import { verticalHits } from './mesh-check.mjs';
import { generateTopology, modelData, sectionAt } from '../src/lib/topologyMesh.ts';
import { samples, projectFromLink } from '../src/lib/topology.ts';
import { optimizeTruss } from '../src/lib/truss.ts';
const { exportBinaryStl, exportMultiColor3mf } = await import('../src/lib/export3d.ts');

const api = await init();
api.setup();
for (const s of samples) {
  const c = s.settings;
  assert.deepEqual(projectFromLink(JSON.stringify(s)), {settings:c,color:s.color});
  const full = generateTopology(api,c);
  const m = modelData(full);
  assert.equal(full.result.status(),'NoError');
  assert.ok(m.volume>0 && m.discarded<1);
  for (const level of [12,50,87]) {
    const cut = sectionAt(full.result,level);
    assert.match(cut.path,/^M.*Z$/);
    assert.doesNotMatch(cut.path,/NaN|Infinity/);
    assert.ok(Math.abs(cut.z-m.height*level/100)<0.001);
  }
  full.result.delete();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));
  g.setIndex(new THREE.BufferAttribute(m.indices,1));
  const part={name:'Design',geometry:g,colorHex:s.color};
  const bytes = new DataView(exportBinaryStl([part]));
  assert.equal(bytes.byteLength,84+50*m.indices.length/3);
  const points = new Set(), edges = new Map();
  for (let i=0;i<m.positions.length;i+=3) {
    const p=m.positions.subarray(i,i+3);
    assert.ok(p.every(Number.isFinite) && p[2]>=-1e-5);
    points.add([...p].map(x=>Math.round(x*1e6)).join(','));
  }
  assert.equal(points.size,m.positions.length/3,'Welded vertices');
  for (let i=0;i<m.indices.length;i++) {
    const a=m.indices[i], b=m.indices[i%3===2?i-2:i+1];
    for (let k=0;k<3;k++) assert.equal(bytes.getFloat32(96+50*Math.floor(i/3)+12*(i%3)+4*k,true),m.positions[3*a+k]);
    assert.notEqual(a,b);
    const key=Math.min(a,b)*points.size+Math.max(a,b);
    if (!edges.has(key)) edges.set(key,a<b?1:-1);
    else {
      assert.equal(edges.get(key),a<b?-1:1,'Incorrect edge winding');
      edges.set(key,0);
    }
  }
  for (const count of edges.values()) assert.equal(count,0,'Open edge');
  if (c.mode==='truss') {
    for (const [x,y] of optimizeTruss(c).mounts) {
      assert.equal(verticalHits(part,x,y).length,0);
      assert.ok(verticalHits(part,x+c.bore/2+1,y).length);
    }
    assert.ok(exportMultiColor3mf([part]).length>1024);
  }
  g.dispose();
  console.log('PASS topology',s.name,m.indices.length/3,'triangles');
}
const truss=samples[4].settings;
assert.notDeepEqual(optimizeTruss(truss).bars,optimizeTruss({...truss,angle:-65}).bars);
assert.throws(()=>optimizeTruss({...truss,x:0,y:0}));
assert.equal(projectFromLink(JSON.stringify({...samples[0],settings:{...samples[0].settings,periods:800}})),undefined);
