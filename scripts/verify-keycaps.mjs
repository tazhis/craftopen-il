import assert from 'node:assert/strict';
import {checkMesh, verticalHits} from './mesh-check.mjs';
import {strFromU8,unzipSync} from 'fflate';
const {exportMultiColor3mf}=await import('../src/lib/export3d.ts');
const {buildKeycap,initialCap,theme,styles}=await import('../src/lib/keycaps.ts');
for(const style of styles) {
  const parts=await buildKeycap({...initialCap,...theme(style)});
  checkMesh(parts,1);
  const xml=strFromU8(unzipSync(exportMultiColor3mf(parts))['3D/3dmodel.model']);
  const meshes=xml.match(/<mesh>[\s\S]*?<\/mesh>/g);
  assert.equal(meshes.length,parts.length);
  for(const mesh of meshes) {
    const edges=new Set();
    for(const [,a,b,c] of mesh.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)) {
      for(const [x,y] of [[a,b],[b,c],[c,a]]) {
        assert.ok(!edges.has(x+'/'+y), style);
        edges.add(x+'/'+y);
      }
    }
    assert.ok(edges.size>0);
    for(const edge of edges) assert.ok(edges.has(edge.split('/').reverse().join('/')), style);
  }
  console.log(style,parts.length);
  parts.forEach(p=>p.geometry.dispose());
}
for(const fit of [-.05,.2]) for(const test of [true,false]) {
  const parts=await buildKeycap({...initialCap,style:'text',label:'שלום',height:7,units:1.75,wall:1.8,fit,test});
  checkMesh(parts,1);
  const z=(x,y)=>Math.min(...verticalHits(parts[0],x,y));
  assert.ok(Math.abs(z(.13,.04)-4.05)<.001);
  assert.ok(z(1.07,1.03)<.001);
  assert.ok(z(1.25,(1.25+fit)/2-.01)>4);
  assert.ok(z(1.25,(1.25+fit)/2+.06)<.4);
  if(!test) assert.ok(Math.abs(z(4.7,.3)-4.9)<.001);
  parts.forEach(p=>p.geometry.dispose());
}

const {keyboard,fitKey,exportSet}=await import('../src/lib/keyboard.ts');
const {artFor}=await import('../src/lib/keyArt.ts');
const keys=keyboard('K270');
assert.equal(keys.length,113);
assert.equal(keyboard('MX').length,104);
for(const model of ['MX','K270']){
  const ids=keyboard(model).map(key=>key.id);
  assert.equal(new Set(ids).size,ids.length);
}
const board={};
for(const [id,name] of [['F1','גולגולת'],['V','ספינה'],['X','אוצר'],['Space','ספינה'],['Mute','אוצר']]){
  const p=fitKey('K270',keys.find(k=>k.id===id));
  board[id]={...p,art:artFor(name),engraving:.36};
  for(const cap of [p,{...p,engraving:.4},board[id],{...board[id],inlay:true},{...board[id],engraving:0}]) {
    const parts=await buildKeycap(cap);
    checkMesh(parts,1);
    if(cap.inlay) {
      assert.equal(parts.length,2);
      assert.equal(exportMultiColor3mf(parts).length>1000,true);
    }
    parts.forEach(p=>p.geometry.dispose());
  }
  console.log('PASS',id);
}
const stl=await exportSet(board,'stl',()=>{});
assert.equal(stl.bytes.byteLength,new DataView(stl.bytes.buffer).getUint32(80,true)*50+84);
const bundle=await exportSet(board,'3mf',()=>{});
assert.ok(unzipSync(bundle.bytes)['3D/3dmodel.model']);
const full=Object.fromEntries(keys.map(k=>[k.id,{...initialCap,mount:'tile',style:'blank'}]));
const plates=unzipSync((await exportSet(full,'stl',()=>{})).bytes);
assert.equal(strFromU8(plates['layout.tsv']).split('\n').length,114);
assert.ok(plates['Keycaps-2.stl']);

const dice = await import('../src/lib/dice.ts');
for(const count of dice.counts){
  const parts=await dice.buildDie({...dice.initialDie,labels:dice.numbers(count)});
  checkMesh(parts,1);
  assert.ok(unzipSync(exportMultiColor3mf(parts))['3D/3dmodel.model']);
  parts.forEach(p=>p.geometry.dispose());
}
