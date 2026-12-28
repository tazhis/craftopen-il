import { useEffect, useRef, useState } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X } from 'lucide-react';
import { metersPerPixel } from '../lib/terrain';
import type { Region } from '../lib/terrainSource';

const places:[string,number,number,number][]=[
  ['מכתש רמון',30.59,34.88,10],['ירושלים',31.78,35.22,12],['הכרמל',32.73,35.03,11],
  ['כנרת',32.82,35.59,10],['מצדה',31.315,35.354,12],['אוורסט',27.988,86.925,11],
];

export function RegionPicker({initial,select,cancel}:{
  initial?:Region; select:(r:Region)=>void; cancel:()=>void;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const host=useRef<HTMLDivElement>(null);
  const map=useRef<L.Map|null>(null);
  const [region,setRegion]=useState<Region>(initial??{lat:30.59,lon:34.88,zoom:10,side:256});
  const [coords,setCoords]=useState('');
  const [bad,setBad]=useState(false);
  const [edited,setEdited]=useState(false);
  const [missing,setMissing]=useState(false);
  useEffect(()=>{
    const d=dialog.current!, el=host.current!;
    d.showModal();
    const m=L.map(el,{minZoom:5,maxZoom:14,zoomAnimation:false,worldCopyJump:true})
      .setView([region.lat,region.lon],region.zoom);
    map.current=m;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
    }).on('tileerror',()=>setMissing(true)).addTo(m);
    const update=()=>{
      const {lat,lng}=m.getCenter().wrap();
      const side=Math.min(360,Math.floor(Math.min(el.clientWidth,el.clientHeight)*.78));
      setRegion({lat,lon:lng,zoom:m.getZoom(),side});
      setCoords(lat.toFixed(5)+', '+lng.toFixed(5));
      setBad(false); setEdited(false);
    };
    m.on('moveend',update);
    const ro=new ResizeObserver(()=>{m.invalidateSize(); update();});
    ro.observe(el);
    update();
    return ()=>{ro.disconnect(); m.remove(); map.current=null; d.close();};
  },[]);
  const distance=region.side*metersPerPixel(region.lat,region.zoom);
  return <dialog ref={dialog} onCancel={cancel} aria-label="בחירת אזור במפה"
    className="m-auto max-h-[95dvh] w-[min(94vw,800px)] max-w-none rounded-2xl p-4 text-sm text-slate-800 shadow-2xl backdrop:bg-slate-950/60">
    <div className="flex items-center justify-between">
      <h2 className="font-bold">מקמו את השטח בתוך המסגרת</h2>
      <button className="cursor-pointer p-2" aria-label="סגירה" onClick={cancel}><X size={18}/></button>
    </div>
    <p className="mb-2 text-xs">גררו את המפה והתקרבו עם הגלגלת, שתי אצבעות או לחצני הזום. אפשר לחתוך עוד בהמשך.</p>
    <div className="mb-2 flex flex-wrap gap-1">
      {places.map(([label,lat,lon,z])=><button key={label} className="cursor-pointer rounded-lg bg-brand-50 px-2 py-1.5 text-xs font-bold text-brand-900 hover:bg-brand-100"
        onClick={()=>map.current?.setView([lat,lon],z,{animate:false})}>{label}</button>)}
    </div>
    <div className="relative isolate overflow-hidden rounded-xl" dir="ltr">
      <div ref={host} className="h-[clamp(260px,50dvh,465px)] w-full"/>
      <div className="pointer-events-none absolute top-1/2 left-1/2 z-[450] -translate-x-1/2 -translate-y-1/2 border-[3px] border-brand-500 outline-1 outline-white"
        style={{height:region.side,width:region.side,boxShadow:'0 0 0 999px #0f172a66'}}/>
    </div>
    {missing && <p className="pt-1 text-xs text-amber-800">חלק מהמפה לא נטען. אפשר להזין קואורדינטות ישירות.</p>}
    <form className="my-3 flex flex-wrap items-center gap-2 text-xs" onSubmit={e=>{
      e.preventDefault();
      const point=coords.trim().split(/\s*,\s*|\s+/).map(v=>v ? Number(v) : NaN);
      if(point.length!==2 || !point.every(Number.isFinite) || Math.abs(point[0])>85 || Math.abs(point[1])>180) {
        setBad(true); return;
      }
      map.current?.setView([point[0],point[1]],region.zoom,{animate:false});
      setBad(false); setEdited(false);
    }}>
      <label htmlFor="center">קו רוחב, קו אורך</label>
      <input id="center" dir="ltr" className="w-40 rounded-lg border border-slate-300 px-2 py-2" value={coords}
        onChange={e=>{setCoords(e.target.value); setEdited(true);}}/>
      <button className="cursor-pointer rounded-lg border border-slate-300 p-2 font-bold">מרכוז</button>
      {bad && <span role="alert">הזינו זוג מספרים תקין במעלות עשרוניות.</span>}
    </form>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>אורך צלע כ־{(distance/1000).toFixed(2)} ק״מ</span>
      <button disabled={edited} className="disabled:opacity-50 cursor-pointer rounded-lg bg-brand-700 px-4 py-2.5 font-bold text-white hover:bg-brand-800"
        onClick={()=>{map.current?.stop(); select(region);}}>{edited?'לחצו על מרכוז תחילה':'יצירת תבליט מהאזור'}</button>
    </div>
  </dialog>;
}
