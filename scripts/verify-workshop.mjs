import assert from 'node:assert/strict';
import './mesh-check.mjs';
import {toVisualOrder} from '../src/lib/hebrewBidi.ts';
import {loadFont,textToSvgPath} from '../src/lib/fontEngine.ts';
import {printQuote,exampleJob,initialJob} from '../src/lib/printPricing.ts';
import {calculateJobPricing} from '../src/lib/laserSettingsData.ts';
import {svgPathToPolylines} from '../src/lib/dxfExport.ts';
const {generateStencilOrConnected}=await import('../src/lib/stencilGenerator.ts');
const {buildQrPayload,generateVectorQr}=await import('../src/lib/qrVector.ts');
const {generateBatchKeychains}=await import('../src/lib/batchKeychain.ts');
const {generateJudaicaShape}=await import('../src/lib/judaicaShapes.ts');

assert.equal(toVisualOrder('בית־ספר'),'רפס־תיב');
assert.equal(toVisualOrder('בֵית־סֵפֶר׃',{stripNiqqud:true}),'׃רפס־תיב');
assert.equal(toVisualOrder('מחיר 120₪'),'120₪ ריחמ');
assert.equal(toVisualOrder('הנחה 25%'),'25% החנה');
for(const id of ['frank-bold','david-bold','david-regular','frank-regular']){
  const font=await loadFont(id);
  for(const spacing of [0,3]) {
    const text=textToSvgPath(font,'שָׁלוֹם',{fontSizeMm:24,letterSpacingMm:spacing,x:0,y:0});
    const marks=text.glyphs.filter(g=>g.width===0);
    assert.equal(marks.length,3);
    for(const mark of marks) {
      const base=text.glyphs.find(g=>g.char===mark.char && g.width>0);
      const cx=(mark.bbox.x1+mark.bbox.x2)/2;
      assert.ok(cx>=base.bbox.x1 && cx<=base.bbox.x2,id+' misplaced mark');
    }
  }
}
console.log('PASS Hebrew punctuation, numbers, niqqud anchors and spacing');
const cfg={text:'םס',fontId:'heebo-bold',fontSizeMm:28,letterSpacingMm:0,
  barHeightMm:5,bridgeWidthMm:2,framePaddingMm:10,addOuterFrame:false,addScoreJoints:false};
for(const mode of ['stencil','connected']){
  const r=await generateStencilOrConnected({...cfg,mode});
  const d=r.svgLaser.match(/id="layer-cut" d="([^"]+)"/)[1];
  const paths=svgPathToPolylines(d);
  assert.equal(r.detectedIslands,2);
  assert.doesNotMatch(r.svgLaser,/mask/);
  assert.equal(paths.length,mode==='stencil'?2:3);
  assert.ok(paths.every(p=>p.closed));
  assert.equal(r.dxf.split('POLYLINE\n8\nCUT').length-1,paths.length);
  const escaped=await generateStencilOrConnected({...cfg,text:'A & B',mode});
  assert.match(escaped.svgLaser,/A &amp; B/);
}
console.log('PASS stencil bridges and joined text in SVG / DXF');
const wifi={mode:'wifi',wifiSsid:'Room,1;"',wifiPassword:' x\\:; ',wifiSecurity:'WPA'};
assert.equal(buildQrPayload(wifi),'WIFI:T:WPA;S:Room\\,1\\;\\";P: x\\\\\\:\\; ;;');
const qr=await generateVectorQr({mode:'text',freeText:'A',sizeMm:29,quietZoneModules:1,dotStyle:'square',
  errorCorrection:'M',caption:'',addPlaqueCut:true,cornerRadiusMm:3});
assert.match(qr.svgLaser,/<rect x="10" y="10"/);
assert.ok(qr.dxf.split('SEQEND')[0].split('VERTEX').length>15);
console.log('PASS Wi-Fi escaping, four QR modules, rounded DXF');
for(const shape of ['dove','israel-map']){
  const r=await generateJudaicaShape({shape,sizeMm:120,twoLayerMode:true,addHole:true,holeDiameterMm:4,
    fontId:'heebo-bold',fontSizeMm:10,text:'',addInnerBorder:false});
  const rim=r.svgLaser.split('id="layer-cut-rim"')[1].match(/<path d="([^"]+)"/)[1];
  assert.ok(svgPathToPolylines(rim).length>=2);
  assert.ok(r.dxf.split('POLYLINE\n8\nCUT').length>=4);
}
const tags=await generateBatchKeychains({namesText:Array.from({length:60},(_,i)=>'שם '+i).join('\n'),
  bedWidthMm:300,bedHeightMm:200,tagWidthMm:65,tagHeightMm:26,gapMm:4,holeDiameterMm:4,
  fontId:'heebo-bold',shape:'pill',fontSizeMm:10});
assert.equal(tags.sheets.length,3);
assert.equal(tags.sheets.reduce((sum,s)=>sum+s.count,0),60);
for(const sheet of tags.sheets){
  assert.match(sheet.svgLaser,/height="200mm"/);
  assert.ok(sheet.dxf.includes('POLYLINE'));
  for(const t of sheet.tags) for(const p of svgPathToPolylines(t.outline)){
    assert.ok(p.points.every(([x,y])=>x>=0&&x<=300&&y>=0&&y<=200));
  }
}
console.log('PASS two-layer openings and bed-sized batch sheets');
const laser={materialCostIls:100,productCostIls:0,packagingCostIls:0,machineMinutes:0,machineRatePerHourIls:0,
  laborMinutes:0,laborRatePerHourIls:0,wastePct:0,profitMarginPct:20,vatPct:18};
for(const quantity of [1,10,25,50,100,123]){
  const r=calculateJobPricing({...laser,quantity});
  assert.ok(r.totalProfit>=0 && r.priceBeforeVatUnit>=100);
  assert.equal(r.priceWithVatUnit,r.tiers.filter(t=>t.qty<=quantity).at(-1).unitPriceVat);
  assert.equal(r.totalOrderWithVat,Math.round(r.priceWithVatUnit*quantity*100)/100);
}
const print=printQuote({...exampleJob,quantity:2,materials:[{grams:100,perKg:100},{grams:50,perKg:120}],
  hours:2,minutes:0,watts:500,kWh:1,machine:2,reserve:10,finishing:5,hourly:60,extras:3,setup:30,delivery:10,vat:0,markup:0});
assert.deepEqual(print.costs,[32,2,8,4.2,10,6,40]);
assert.equal(print.total,102.2);
assert.equal(print.unit,51.1);
assert.equal(initialJob('80,125').minutes,5);
assert.deepEqual(initialJob('bad'),exampleJob);
console.log('PASS quantity tiers, no loss, multiple materials and fixed costs');
