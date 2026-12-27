import assert from 'node:assert/strict';
import { checkMesh, verticalHits } from './mesh-check.mjs';
import { unzipSync, strFromU8 } from 'fflate';
import { exportMultiColor3mf } from '../src/lib/export3d.ts';
import { buildRelief, sampleRelief, fullCrop, terrarium, tileWindow } from '../src/lib/terrain.ts';

assert.equal(terrarium(126,240,128),-271.5);
assert.equal(terrarium(128,0,0),0);
assert.deepEqual(tileWindow(0,0,10,256).map(t=>[t.x,t.y]),[[511,511],[512,511],[511,512],[512,512]]);
assert.deepEqual(tileWindow(0,180,8,256).map(t=>t.x),[255,0,255,0]);
assert.throws(()=>tileWindow(85,0,5,256));
const src={w:48,h:24,data:Float32Array.from({length:48*24},(_,i)=>i%48*4-Math.floor(i/48))};
const input={src,crop:fullCrop,size:120,height:10,base:2,resolution:48,steps:0,invert:false,smooth:0,threshold:0,shaded:true};
const grid=sampleRelief(input);
assert.equal(grid.low,-23);
assert.equal(grid.high,188);
const model=buildRelief(input);
const {widthMm,depthMm,heightMm}=checkMesh([model],1);
assert.deepEqual([widthMm,depthMm,heightMm],[120,60,12]);
assert.ok(Math.max(...verticalHits(model,54,23))>Math.max(...verticalHits(model,-54,23)));
assert.ok(Math.max(...verticalHits(model,54,23))>Math.max(...verticalHits(model,54,-23)));
const xml=strFromU8(unzipSync(exportMultiColor3mf([model]))['3D/3dmodel.model']);
assert.equal(xml.match(/<triangle /g).length,model.geometry.index.count/3);
for (const opts of [
  {crop:{x:.5,y:0,w:.5,h:1},steps:6,smooth:3},
  {crop:{x:0,y:.9,w:1,h:.1},threshold:128,invert:true,shaded:false},
  {src:{...src,data:new Float32Array(src.data.length)}},
]) {
  const c={...input,...opts};
  const metrics=checkMesh([buildRelief(c)],1);
  if(opts.steps) assert.equal(metrics.depthMm,120);
  if(opts.src) assert.equal(metrics.heightMm,2);
}
console.log('PASS terrain projection, crop, orientation, threshold, steps, flat base, closed STL and 3MF');
