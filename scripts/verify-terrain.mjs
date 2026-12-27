import assert from 'node:assert/strict';
import {fitTrack} from '../src/lib/gpx.ts';
import { checkMesh, verticalHits } from './mesh-check.mjs';
import { unzipSync, strFromU8 } from 'fflate';
import { exportMultiColor3mf } from '../src/lib/export3d.ts';
import { buildRelief, sampleRelief, fullCrop, terrarium, tileWindow } from '../src/lib/terrain.ts';

assert.equal(terrarium(126,240,128),-271.5);
assert.equal(terrarium(128,0,0),0);
assert.deepEqual(tileWindow(0,0,10,256).map(t=>[t.x,t.y]),[[511,511],[512,511],[511,512],[512,512]]);
assert.deepEqual(tileWindow(0,180,8,256).map(t=>t.x),[255,0,255,0]);
assert.throws(()=>tileWindow(85,0,5,256));
assert.throws(()=>fitTrack([]));
const trail=fitTrack([[[34.8,30.5],[34.85,30.6]],[[34.8,30.65],[34.85,30.65]]]);
assert.equal(trail.paths.length,2);
assert.ok(trail.km>16 && trail.km<18); // excludes gap between segments
assert.ok(trail.paths[0][0][1]>trail.paths[0][1][1]);
assert.ok(trail.paths.flat().every(p=>p.every(n=>n>=0 && n<=1)));
const crossed=fitTrack([[[179.99,10],[-179.99,10]]]);
assert.ok(crossed.region.zoom>=13 && crossed.km<3);
assert.ok(crossed.paths[0][1][0]>crossed.paths[0][0][0]);
console.log('PASS GPX route bounds, segment distance, north, antimeridian');
const src={w:48,h:24,data:Float32Array.from({length:48*24},(_,i)=>i%48*4-Math.floor(i/48))};
const input={src,crop:fullCrop,size:120,height:10,base:2,resolution:48,steps:0,invert:false,smooth:0,threshold:0,shaded:true};
const grid=sampleRelief(input);
assert.equal(grid.low,-23);
assert.equal(grid.high,188);
const model=buildRelief(input);
const mask=new Uint8Array(grid.field.length);
mask[0]=255;
const raised=buildRelief({...input,trailHeight:2},{...grid,trail:mask});
checkMesh([raised],1);
assert.ok(Math.abs(raised.geometry.attributes.position.getZ(0)-model.geometry.attributes.position.getZ(0)-2)<.0001);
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
