import { trackMask, type Track } from './gpx.ts';
import { BufferGeometry, Float32BufferAttribute, Color } from 'three';
import type { MeshPart3D } from './export3d';

export type Raster = { w:number; h:number; data:Float32Array; metersPerPixel?:number; track?:Track };
export type Crop = { x:number; y:number; w:number; h:number };
export const fullCrop:Crop = { x:0, y:0, w:1, h:1 };
export const clamp = (n:number, min=0, max=1) => Math.min(max, Math.max(min,n));
export const metersPerPixel = (lat:number, zoom:number) =>
  40075016.686 * Math.cos(lat*Math.PI/180) / (256 * 2**zoom);

export function terrarium(r:number,g:number,b:number) {
  return r*256 + g + b/256 - 32768;
}

// Leaflet and Terrarium share the same Web Mercator XYZ pixel grid.
export function tileWindow(lat:number,lon:number,zoom:number,side:number) {
  const n = 2**zoom;
  const left = Math.round((lon+180)/360*n*256-side/2);
  const top = Math.round((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n*256-side/2);
  if (top<0 || top+side>n*256) throw new Error('האזור חורג מגבולות המפה. התקרבו או התרחקו מהקוטב.');
  const tiles = [];
  for (let y=Math.floor(top/256); y*256<top+side; y++) {
    for (let x=Math.floor(left/256); x*256<left+side; x++) {
      tiles.push({x:((x%n)+n)%n, y, dx:x*256-left, dy:y*256-top});
    }
  }
  return tiles;
}

export type Relief = {
  trailWidth?:number; trailHeight?:number;
  src:Raster; crop:Crop; size:number; base:number; height:number; resolution:number;
  smooth:number; steps:number; invert:boolean; threshold:number; shaded:boolean;
};

export function sampleRelief(c:Relief) {
  const {src,crop}=c;
  const w=src.w*crop.w, h=src.h*crop.h, length=Math.max(w,h);
  const cols=Math.max(2,Math.round(c.resolution*w/length));
  const rows=Math.max(2,Math.round(c.resolution*h/length));
  let field=new Float32Array(cols*rows);
  let low=Infinity, high=-Infinity;
  // Average the footprint of each sample so narrow roads survive downsampling.
  for (let j=0;j<rows;j++) {
    const y0=clamp(Math.floor(src.h*crop.y+j*h/rows),0,src.h-1);
    const y1=clamp(Math.floor(src.h*crop.y+(j+1)*h/rows),y0+1,src.h);
    for (let i=0;i<cols;i++) {
      const x0=clamp(Math.floor(src.w*crop.x+i*w/cols),0,src.w-1);
      const x1=clamp(Math.floor(src.w*crop.x+(i+1)*w/cols),x0+1,src.w);
      let sum=0;
      for (let y=y0;y<y1;y++) for (let x=x0;x<x1;x++) {
        const v=src.data[y*src.w+x];
        low=Math.min(low,v); high=Math.max(high,v);
        sum+=c.threshold ? (v<c.threshold ? 0 : 255) : v;
      }
      field[j*cols+i]=sum/((x1-x0)*(y1-y0));
    }
  }
  for (let pass=0;pass<c.smooth;pass++) {
    const next=new Float32Array(field.length);
    for (let i=0;i<field.length;i++) {
      const left=i%cols===0?i:i-1, right=i%cols===cols-1?i:i+1;
      next[i]=(field[i]*4+field[left]+field[right]+field[i<cols?i:i-cols]+
        field[i+cols>=field.length?i:i+cols])/8;
    }
    field=next;
  }
  let min=Infinity, max=-Infinity;
  for (const v of field) { min=Math.min(min,v); max=Math.max(max,v); }
  for(let i=0;i<field.length;i++) {
    let t=max===min?0:(field[i]-min)/(max-min);
    if (c.invert && max!==min) t=1-t;
    field[i]=c.steps ? Math.round(t*c.steps)/c.steps : t;
  }
  const trail=src.track ? trackMask(src.track,crop,cols,rows,(c.trailWidth??2)*(c.resolution-1)/c.size) : null;
  return {trail,field,cols,rows,width:c.size*w/length,depth:c.size*h/length,low,high,flat:max===min};
}

const palette=['#174e63','#31a097','#aacc87','#e9c980','#b2754c','#fff8e7'].map(hex=>new Color(hex));
export function reliefColor(t:number, out:Color) {
  const u=clamp(t)*(palette.length-1), i=Math.min(palette.length-2,Math.floor(u));
  return out.copy(palette[i]).lerp(palette[i+1],u-i);
}

export function buildRelief(c:Relief, grid=sampleRelief(c)):MeshPart3D {
  const {field,cols,rows,width,depth}=grid;
  const vertices:number[]=[], faces:number[]=[], colors:number[]=[];
  const color=new Color(),trailColor=new Color('#ed1649');
  for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) {
    const i=y*cols+x;
    const coverage=(grid.trail?.[i]??0)/255;
    vertices.push(width*(x/(cols-1)-0.5), depth*(0.5-y/(rows-1)), c.base+c.height*field[i]+coverage*(c.trailHeight??1.6));
    if(c.shaded) {
      reliefColor(field[i],color);
      if(coverage) color.lerp(trailColor,coverage);
      colors.push(color.r,color.g,color.b);
    }
    if (x+1<cols && y+1<rows) faces.push(i,i+cols,i+1, i+1,i+cols,i+cols+1);
  }
  // Shared, counterclockwise rim. A fan on the bottom avoids T junctions.
  const rim:number[]=[];
  for(let y=0;y<rows-1;y++) rim.push(y*cols);
  for(let x=0;x<cols-1;x++) rim.push((rows-1)*cols+x);
  for(let y=rows-1;y>0;y--) rim.push(y*cols+cols-1);
  for(let x=cols-1;x>0;x--) rim.push(x);
  const start=field.length, center=start+rim.length;
  for(let k=0;k<rim.length;k++) {
    const next=(k+1)%rim.length, a=rim[k], b=rim[next];
    vertices.push(vertices[3*a],vertices[3*a+1],0);
    faces.push(a,start+k,b, b,start+k,start+next, center,start+next,start+k);
    if(c.shaded) colors.push(.035,.064,.09);
  }
  vertices.push(0,0,0);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  if (c.shaded) {
    colors.push(.035,.064,.09);
    geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  }
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return {name:'Relief',geometry,colorHex:'#eddbb3'};
}
