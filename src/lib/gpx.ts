import type { Crop } from './terrain';
import type { Region } from './terrainSource';

type Point=[number,number];
export type Track={paths:Point[][]; region:Region; km:number; points:number; offline?:boolean};

export function parseGpx(xml:string):Track {
  if(/<!DOCTYPE/i.test(xml)) throw new Error('קובץ GPX אינו יכול לכלול DTD.');
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.documentElement.localName!=='gpx' || doc.getElementsByTagNameNS('*','parsererror').length)
    throw new Error('לא ניתן לקרוא את הקובץ. ודאו שזהו GPX תקין.');
  const segments:Point[][]=[];
  let count=0;
  for(const node of Array.from(doc.documentElement.children)) {
    const route=node.localName==='rte';
    if(!route && node.localName!=='trk') continue;
    const groups=route?[node]:Array.from(node.children).filter(n=>n.localName==='trkseg');
    for(const group of groups) {
      const points:Point[]=[];
      for(const el of Array.from(group.children)) {
        if(el.localName!==(route?'rtept':'trkpt')) continue;
        const read=(attr:string)=>Number(el.getAttribute(attr)?.trim()||NaN);
        const lat=read('lat'),lon=read('lon');
        if(!(Math.abs(lat)<=85 && Math.abs(lon)<=180)) throw new Error('נקודת מסלול שגויה או מחוץ לגבולות המפה.');
        if(++count>100000) throw new Error('המסלול ארוך מדי. בחרו קטע של עד 100,000 נקודות.');
        points.push([lon,lat]);
      }
      if(points.length>=2) segments.push(points);
    }
  }
  return fitTrack(segments);
}

// Project into exactly the same rounded pixel window sampled by tileWindow.
export function fitTrack(segments:Point[][]):Track {
  const rad=Math.PI/180;
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity,km=0,points=0;
  const origin=segments[0]?.[0]?.[0]??0;
  const paths=segments.map(line=>line.map(([lon,lat],i):Point=>{
    if(i) {
      const [a,b]=line[i-1];
      const h=Math.sin((lat-b)*rad/2)**2+Math.cos(b*rad)*Math.cos(lat*rad)*Math.sin((lon-a)*rad/2)**2;
      km+=12742*Math.asin(Math.sqrt(Math.min(1,h)));
    }
    points++;
    const x=(origin+((lon-origin+540)%360)-180+180)/360;
    const y=(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2;
    west=Math.min(west,x); east=Math.max(east,x);
    north=Math.min(north,y); south=Math.max(south,y);
    return [x,y];
  }));
  if(!km) throw new Error('נדרש מסלול GPX עם לפחות שתי נקודות שונות באותו מקטע (Track או Route).');
  const span=Math.max(east-west,south-north)*1.24;
  const zoom=Math.min(14,Math.floor(Math.log2(480/(span*256))));
  if(zoom<1) throw new Error('האזור גדול מדי. בחרו קטע קצר יותר.');
  const scale=256*2**zoom,side=Math.max(8,Math.ceil(span*scale));
  const cx=(west+east)/2,cy=(north+south)/2;
  const lat=Math.atan(Math.sinh(Math.PI*(1-2*cy)))/rad;
  const lon=((cx*360+360)%360)-180;
  const left=Math.round(cx*scale-side/2),top=Math.round(cy*scale-side/2);
  for(const line of paths) for(const p of line) {
    p[0]=(p[0]*scale-left)/side;
    p[1]=(p[1]*scale-top)/side;
  }
  return {paths,region:{lat,lon,zoom,side},km,points};
}

export function drawTrack(ctx:CanvasRenderingContext2D,track:Track,crop:Crop,width:number,color:string) {
  const sx=(ctx.canvas.width-1)/crop.w,sy=(ctx.canvas.height-1)/crop.h;
  ctx.lineCap='round'; ctx.lineJoin='round'; ctx.strokeStyle=color; ctx.lineWidth=width;
  ctx.beginPath();
  for(const line of track.paths) {
    let lastX=Infinity,lastY=Infinity;
    for(let i=0;i<line.length;i++){
      const x=(line[i][0]-crop.x)*sx+.5,y=(line[i][1]-crop.y)*sy+.5;
      if(i!==line.length-1 && Math.abs(x-lastX)+Math.abs(y-lastY)<.2) continue;
      if(!i) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
      lastX=x;lastY=y;
    }
  }
  ctx.stroke();
}

// Sample coverage at grid vertices. Raising existing vertices keeps a single
// printable shell even where the trail crosses itself or meets a cut edge.
export function trackMask(track:Track,crop:Crop,cols:number,rows:number,width:number) {
  const canvas=document.createElement('canvas');
  canvas.width=cols; canvas.height=rows;
  const ctx=canvas.getContext('2d')!;
  drawTrack(ctx,track,crop,Math.max(2,width),'white');
  const pixels=ctx.getImageData(0,0,cols,rows).data;
  return Uint8Array.from({length:cols*rows},(_,i)=>pixels[4*i+3]);
}
