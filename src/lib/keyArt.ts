// Adapted from the supplied K270-Generator image tracer.
import type {Vec2} from 'manifold-3d';
import data from './k270.json' with { type:'json' };
function trace(g:CanvasRenderingContext2D,t=150,inv=false){
 // Marching squares on a padded binary mask. Diagonal components remain distinct.
 const N=g.canvas.width,px=g.getImageData(0,0,N,N).data,mask=new Uint8Array(N*N),links=new Map<number,number>();
 for(let i=0;i<N*N;i++){let j=i*4;mask[i]=px[j+3]>70 && ((px[j]*.299+px[j+1]*.587+px[j+2]*.114<t)!==inv)?1:0}
 const cases=[[],[3,0],[0,1],[3,1],[1,2],[3,0,1,2],[0,2],[3,2],[2,3],[2,0],[0,1,2,3],[2,1],[1,3],[1,0],[0,3],[]];
 for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){
  let i=y*N+x,code=mask[i]+mask[i+1]*2+mask[i+1+N]*4+mask[i+N]*8;if(!code||code===15)continue;
  let ids=[i*2,i*2+3,(i+N)*2,i*2+1],c=cases[code];
  for(let j=0;j<c.length;j+=2)links.set(ids[c[j]],ids[c[j+1]])
 }
 if(links.size>25000)throw Error('האיור מורכב מדי. כדאי לבחור צללית פשוטה.');
 let paths=[];
 while(links.size){let a=links.keys().next().value!,k=a,p:Vec2[]=[],area=0;do{
  let u=k>>1;p.push([(u%N)+((k&1)?0:.5),Math.floor(u/N)+((k&1)?.5:0)]);let b=links.get(k);links.delete(k);k=b!;
  if(k===undefined)throw Error('לא נמצא קו מתאר סגור.');
 }while(k!==a);
 for(let j=0;j<p.length;j++){let [x,y]=p[j],[u,v]=p[(j+1)%p.length];area+=x*v-y*u}
 if(Math.abs(area)>38)paths.push(p)}
 if(!paths.length||paths.length>110)throw Error('יש לבחור סמל ברור יותר או לשנות את סף הכהות.');return paths
}
function raster(fn:(g:CanvasRenderingContext2D)=>void,t=150,inv=false){
 let c=document.createElement('canvas');c.width=c.height=384;let g=c.getContext('2d')!;g.translate(192,192);g.fillStyle=g.strokeStyle='#000';fn(g);return trace(g,t,inv)
}
function extras(g:CanvasRenderingContext2D,k:string){
 const path=(d:string,fill=false)=>{let p=new Path2D(d);fill?g.fill(p):g.stroke(p)},ring=(r:number,y=0)=>{g.beginPath();g.arc(0,y,r,0,Math.PI*2);g.stroke()};
 g.lineWidth=22;g.lineJoin=g.lineCap='round';
 if(k==='anchor'){ring(30,-130);path('M0 -98 V150 M-65 -62 H65 M-132 35 Q-125 115 0 157 Q125 115 132 35');path('M-158 79 L-140 2 L-82 54 Z M158 79 L140 2 L82 54 Z',true)}
 if(k==='helm'){ring(119);ring(34);for(let i=0;i<8;i++){g.rotate(Math.PI/4);path('M0 37 V164');g.lineWidth=31;path('M0 148 V164');g.lineWidth=19}}
 if(k==='compass'){g.lineWidth=14;ring(113);for(let i=0;i<4;i++){g.rotate(Math.PI/2);path('M0 -175 L34 -34 L0 0 L-34 -34 Z M32 -32 L105 -105 L34 -12 Z',true)}g.globalCompositeOperation='destination-out';g.beginPath();g.arc(0,0,20,0,Math.PI*2);g.fill()}
}

export function traceImage(image:HTMLImageElement,threshold:number,invert:boolean){
  const scale=352/Math.max(image.naturalWidth,image.naturalHeight);
  return raster(g=>g.drawImage(image,-image.naturalWidth*scale/2,-image.naturalHeight*scale/2,
    image.naturalWidth*scale,image.naturalHeight*scale),threshold,invert);
}
export function traceSymbol(text:string){
  return raster(g=>{
    g.font='bold 260px "Segoe UI Symbol", sans-serif';
    g.textAlign='center';
    g.textBaseline='middle';
    g.fillText(text,0,0,330);
  },249);
}
const icons:Record<string,string>={
 'ירח':'M14 1A11 11 0 1 0 23 16A10 10 0 0 1 14 1Z M19 2L20 5 23 6 20 7 19 10 18 7 15 6 18 5Z',
 'טיל':'M6 14Q10 2 23 1Q22 14 10 18Z M13 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M5 13L1 12 8 7Z M11 19L12 23 17 16Z M5 16L8 19 1 23Z',
 'שבתאי':'M1 17Q0 14 5 11A8 8 0 0 1 18 6Q26 3 23 9Q18 15 4 19Q1 19 1 17Z M4 16L20 8Q15 13 4 16Z M9 19L20 14Q18 22 9 19Z',
 'שביט':'M1 3L14 7L9 9Z M5 1L20 5L16 6Z M1 8L8 10L6 13Z M8 15A7 7 0 1 0 22 15A7 7 0 1 0 8 15 M11 15A4 4 0 1 0 19 15A4 4 0 1 0 11 15',
 'כתר':'M1 5L7 10 12 2 17 10 23 5 20 17H4Z M4 19H20V22H4Z',
 'חרב':'M2 20L8 14 4 10 6 8 16 18 14 20 10 16 4 22Z M10 10L18 2 23 1 22 6 14 14Z',
 'יהלום':'M1 9L6 3H18L23 9Z M2 11H7L10 21Z M9 11H15L12 22Z M17 11H22L14 21Z',
 'מגן':'M2 3L12 1 22 3V10Q22 18 12 23Q2 18 2 10Z M6 6L12 5V18Q5 14 6 6Z',
 'ברק':'M14 1L3 14H10L8 23 22 9H14L18 1Z',
 'פיקסלים':'M4 3H7V6H4Z M17 3H20V6H17Z M7 6H17V9H21V12H23V18H20V15H17V18H7V15H4V18H1V12H3V9H7Z M7 10H10V13H7Z M14 10H17V13H14Z M4 19H8V22H4Z M16 19H20V22H16Z',
 'כוונת':'M11 1H13V9H11Z M11 15H13V23H11Z M1 11H9V13H1Z M15 11H23V13H15Z M3 9Q4 4 9 3V6Q7 6 6 9Z M15 3Q20 4 21 9H18Q17 6 15 6Z M3 15H6Q7 18 9 18V21Q4 20 3 15Z M15 18Q18 17 18 15H21Q20 20 15 21Z',
 'חצים':'M1 5L11 12 1 19Z M12 5L22 12 12 19Z',
};
const original:Record<string,Vec2[][]>={'גולגולת':data.F1 as Vec2[][],'ספינה':data.V as Vec2[][],'אוצר':data.X as Vec2[][]};
const nautical:Record<string,string>={'עוגן':'anchor','הגה':'helm','מצפן':'compass'};
export const packs=[
 {title:'פיראטים',names:[...Object.keys(original),...Object.keys(nautical)],body:'#19333b',face:'#ffd788'},
 {title:'חלל',names:Object.keys(icons).slice(0,4),body:'#30245f',face:'#83ecff'},
 {title:'פנטזיה',names:Object.keys(icons).slice(4,8),body:'#522649',face:'#ffcca0'},
 {title:'גיימינג',names:Object.keys(icons).slice(8),body:'#14213a',face:'#92ff73'},
];
const cache=new Map<string,Vec2[][]>();
export function artFor(name:string) {
  let paths=cache.get(name)??original[name];
  if(!paths) {
    paths=raster(g=>{
      if(nautical[name]) extras(g,nautical[name]);
      else {g.scale(15,15);g.translate(-12,-12);g.fill(new Path2D(icons[name]),'evenodd');}
    });
    cache.set(name,paths);
  }
  return {name,paths};
}
