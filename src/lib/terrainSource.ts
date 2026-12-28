import { parseGpx, drawTrack } from './gpx';
import { fullCrop } from './terrain';
import { Color } from 'three';
import { metersPerPixel, reliefColor, terrarium, tileWindow, type Raster } from './terrain';

export type Source = Raster & { preview:HTMLCanvasElement; label:string };
export type Region = {lat:number; lon:number; zoom:number; side:number};

function canvas(w:number,h:number) {
  const el=document.createElement('canvas');
  el.width=w; el.height=h;
  const ctx=el.getContext('2d',{willReadFrequently:true});
  if (!ctx) throw new Error('הדפדפן לא הצליח לפתוח את התמונה.');
  return ctx;
}

export async function localImage(file:File):Promise<Source> {
  if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>25*1024*1024)
    throw new Error('בחרו קובץ PNG, JPG או WebP עד 25 MB.');
  const bmp=await createImageBitmap(file).catch(()=>{throw new Error('לא ניתן לקרוא את התמונה. נסו קובץ אחר.');});
  try {
    const scale=Math.min(1,2048/Math.max(bmp.width,bmp.height));
    const w=Math.round(bmp.width*scale),h=Math.round(bmp.height*scale);
    if(Math.min(w,h)<2) throw new Error('התמונה צרה מדי לעיבוד.');
    const ctx=canvas(w,h);
    ctx.fillStyle='white'; ctx.fillRect(0,0,w,h);
    ctx.drawImage(bmp,0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h).data;
    const data=new Float32Array(w*h);
    for(let i=0;i<data.length;i++) data[i]=.2126*pixels[4*i]+.7152*pixels[4*i+1]+.0722*pixels[4*i+2];
    return {w,h,data,preview:ctx.canvas,label:file.name};
  } finally { bmp.close(); }
}

async function drawTile(ctx:CanvasRenderingContext2D,url:string,dx:number,dy:number,signal:AbortSignal) {
  const res=await fetch(url,{signal});
  if(!res.ok) throw new Error('Tile unavailable');
  const bmp=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none'});
  try {
    if(bmp.width!==256 || bmp.height!==256) throw new Error('Invalid tile');
    ctx.drawImage(bmp,dx,dy);
  } finally { bmp.close(); }
}

export async function elevation(region:Region|null,signal:AbortSignal):Promise<Source> {
  const {lat,lon,zoom,side}=region ?? {lat:30.6,lon:34.98,zoom:10,side:256};
  const ctx=canvas(side,side);
  const tiles=region ? tileWindow(lat,lon,zoom,side) : [];
  try {
    if (!region) await drawTile(ctx,'./ramon-terrain.png',0,0,signal);
    else await Promise.all(tiles.map(({x,y,dx,dy})=>drawTile(ctx,
      'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+zoom+'/'+x+'/'+y+'.png',dx,dy,signal)));
  } catch {
    throw new Error('טעינת הגבהים נכשלה. בדקו את החיבור או נסו אזור אחר.');
  }
  const pixels=ctx.getImageData(0,0,side,side);
  const data=new Float32Array(side*side);
  let min=Infinity, max=-Infinity;
  for(let i=0;i<data.length;i++) {
    const k=4*i;
    if(pixels.data[k+3]!==255) throw new Error('חסרים נתוני גובה. נסו אזור אחר.');
    const z=terrarium(pixels.data[k],pixels.data[k+1],pixels.data[k+2]);
    data[i]=z;
    min=Math.min(min,z); max=Math.max(max,z);
  }
  const col=new Color();
  for(let i=0;i<data.length;i++) {
    reliefColor((data[i]-min)/(max-min||1),col).convertLinearToSRGB();
    const shade=Math.max(.55,Math.min(1.3,1+3*((data[i-1]??data[i])+(data[i-side]??data[i])-2*data[i])/(max-min||1)));
    pixels.data[4*i]=col.r*255*shade;
    pixels.data[4*i+1]=col.g*255*shade;
    pixels.data[4*i+2]=col.b*255*shade;
  }
  ctx.putImageData(pixels,0,0);
  return {w:side,h:side,data,preview:ctx.canvas,metersPerPixel:metersPerPixel(lat,zoom),
    label:region ? lat.toFixed(4)+', '+lon.toFixed(4) : 'מכתש רמון והסביבה'};
}

export async function gpxSource(file:File,signal:AbortSignal):Promise<Source> {
  if(file.size>12*1024*1024) throw new Error('בחרו קובץ GPX עד 12 MB.');
  const track=parseGpx(await file.text());
  signal.throwIfAborted();
  const {side,lat,zoom}=track.region;
  let source:Source;
  try {
    source=await elevation(track.region,signal);
  } catch {
    signal.throwIfAborted();
    track.offline=true;
    source={w:side,h:side,metersPerPixel:metersPerPixel(lat,zoom),data:new Float32Array(side*side),
      preview:canvas(side,side).canvas,label:file.name};
  }
  const ctx=canvas(512,512);
  ctx.fillStyle='#dae7ed';
  ctx.fillRect(0,0,512,512);
  ctx.drawImage(source.preview,0,0,512,512);
  drawTrack(ctx,track,fullCrop,9,'white');
  drawTrack(ctx,track,fullCrop,5,'#ed1649');
  return {...source,track,preview:ctx.canvas,label:file.name};
}
