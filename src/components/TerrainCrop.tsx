import { useEffect, useRef } from 'react';
import { clamp, fullCrop, type Crop } from '../lib/terrain';
import type { Source } from '../lib/terrainSource';
import { Slider3D } from './Studio3DControls';

const handles=['nw','ne','sw','se'];

export function TerrainCrop({src,crop,set}:{src:Source; crop:Crop; set:(v:Crop)=>void}) {
  const preview=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{x:number; y:number; crop:Crop; handle:string} | null>(null);
  useEffect(()=>{ preview.current?.getContext('2d')?.drawImage(src.preview,0,0); },[src]);
  const {x,y,w,h}=crop;
  return <div>
    <div className="mb-2 flex items-center justify-between gap-2 text-xs">
      <bdi className="truncate font-bold">{src.label}</bdi>
      <button onClick={()=>set(fullCrop)} className="shrink-0 cursor-pointer font-bold text-brand-800 underline">איפוס חיתוך</button>
    </div>
    <div className="flex justify-center rounded-xl bg-slate-100 p-2">
      <div dir="ltr" className="relative touch-none select-none" style={{width:'min(100%, '+(244*src.w/src.h)+'px)'}}
        onPointerDown={e=>{
          if(!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current={x:e.clientX,y:e.clientY,crop,handle:(e.target as HTMLElement).dataset.handle||'move'};
        }}
        onLostPointerCapture={()=>{drag.current=null;}}
        onPointerMove={e=>{
          const d=drag.current;
          if(!e.isPrimary || !d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const rect=e.currentTarget.getBoundingClientRect();
          const dx=(e.clientX-d.x)/rect.width, dy=(e.clientY-d.y)/rect.height;
          const {x,y,w,h}=d.crop;
          if(d.handle==='move') return set({x:clamp(x+dx,0,1-w),y:clamp(y+dy,0,1-h),w,h});
          const left=d.handle.includes('w')?clamp(x+dx,0,x+w-.1):x;
          const top=d.handle.includes('n')?clamp(y+dy,0,y+h-.1):y;
          const right=d.handle.includes('e')?clamp(x+w+dx,x+.1,1):x+w;
          const bottom=d.handle.includes('s')?clamp(y+h+dy,y+.1,1):y+h;
          set({x:left,y:top,w:right-left,h:bottom-top});
        }}>
        <canvas ref={preview} width={src.preview.width} height={src.preview.height} aria-label="מפת מקור לחיתוך" className="block w-full cursor-move"/>
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute border-2 border-white outline-1 outline-brand-900"
            style={{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%',boxShadow:'0 0 0 500px #0718289c'}}/>
        </div>
        {handles.map(handle=><div key={handle} data-handle={handle}
          className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          style={{left:(x+(handle.includes('e')?w:0))*100+'%',top:(y+(handle.includes('s')?h:0))*100+'%',cursor:handle+'-resize'}}>
          <span className="pointer-events-none h-3.5 w-3.5 rounded-full border-2 border-white bg-brand-700 shadow"/>
        </div>)}
      </div>
    </div>
    <details className="mt-2 text-xs text-slate-600">
      <summary className="cursor-pointer">גררו פינה לחיתוך או את המסגרת להזזה · כיוון באחוזים</summary>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <Slider3D label="רוחב" value={Math.round(w*100)} min={10} max={100} unit="%" onChange={v=>set({...crop,w:v/100,x:Math.min(x,1-v/100)})}/>
        <Slider3D label="גובה" value={Math.round(h*100)} min={10} max={100} unit="%" onChange={v=>set({...crop,h:v/100,y:Math.min(y,1-v/100)})}/>
        <Slider3D label="משמאל" value={Math.round(x*100)} min={0} max={Math.round((1-w)*100)} unit="%" onChange={v=>set({...crop,x:Math.min(1-w,v/100)})}/>
        <Slider3D label="מלמעלה" value={Math.round(y*100)} min={0} max={Math.round((1-h)*100)} unit="%" onChange={v=>set({...crop,y:Math.min(1-h,v/100)})}/>
      </div>
    </details>
  </div>;
}
