import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Globe2, ImageUp, LoaderCircle, MountainSnow, Palette } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import { Export3DButtons, Metrics3DBar, Slider3D } from '../components/Studio3DControls';
import { useModelParts } from '../components/useModelParts';
import { RegionPicker } from '../components/RegionPicker';
import { TerrainCrop } from '../components/TerrainCrop';
import { computeMeshMetrics } from '../lib/export3d';
import { buildRelief, fullCrop, sampleRelief, type Relief } from '../lib/terrain';
import { elevation, gpxSource, localImage, type Region, type Source } from '../lib/terrainSource';

const option=(active=false)=>'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer '+
  (active?'border-slate-900 bg-slate-900 text-white':'border-slate-200 bg-white text-slate-700 hover:border-brand-600');
const note='text-xs leading-relaxed text-slate-600';
const preferences={trailWidth:2.4,trailHeight:1.6,size:130,base:3,height:17,resolution:192,smooth:2,steps:0,invert:false,threshold:0,shaded:true};
const build=async (settings:Relief)=>{
  const grid=sampleRelief(settings);
  const part=buildRelief(settings,grid);
  part.geometry.userData.range={low:grid.low,high:grid.high,missed:grid.trail && !grid.trail.some(Boolean),flat:grid.flat,width:grid.width,depth:grid.depth};
  return [part];
};
type Input=File | Region | null;

export default function TerrainStudio({onBack}:{onBack:()=>void}) {
  const file=useRef<HTMLInputElement>(null);
  const operation=useRef<AbortController|null>(null);
  const [region,setRegion]=useState<Region>();
  const [picker,setPicker]=useState(false);
  const [src,setSrc]=useState<Source>();
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState('');
  const [toast,setToast]=useState<string|null>(null);
  const [crop,setCrop]=useState(fullCrop);
  const [settings,configure]=useState(preferences);
  const patch=(v:Partial<typeof settings>)=>configure(old=>({...old,...v}));
  const load=useCallback(async (input:Input)=>{
    setPicker(false);
    operation.current?.abort();
    const op=new AbortController();
    operation.current=op;
    const timer=setTimeout(()=>op.abort(),25000);
    setBusy(true);
    setMessage('');
    setToast(null);
    try {
      const result=input instanceof File
        ? (/\.gpx$/i.test(input.name)||input.type==='application/gpx+xml' ? await gpxSource(input,op.signal) : await localImage(input))
        : await elevation(input,op.signal);
      if(operation.current!==op) return;
      setSrc(result);
      if(result.track) setRegion(result.track.region);
      if(input && !(input instanceof File)) setRegion(input);
      setCrop(fullCrop);
      const photo=!result.metersPerPixel;
      configure(old=>({...old,steps:0,invert:photo,height:photo?2:17,shaded:!photo,threshold:0,smooth:photo?0:2}));
    } catch(e) {
      if(operation.current===op) setMessage(op.signal.aborted?'תם זמן הטעינה. נסו שוב.':e instanceof Error?e.message:'לא ניתן לפתוח את המפה.');
    } finally {
      clearTimeout(timer);
      if(operation.current===op) setBusy(false);
    }
  },[]);
  useEffect(()=>{
    load(null);
    const paste=(e:ClipboardEvent)=>{
      const image=e.clipboardData?.files[0];
      if(image?.type.startsWith('image/')) {e.preventDefault(); load(image);}
    };
    window.addEventListener('paste',paste);
    return ()=>{operation.current?.abort(); operation.current=null; window.removeEventListener('paste',paste);};
  },[load]);
  useEffect(()=>{
    if(!toast) return;
    const timer=setTimeout(()=>setToast(null),3500);
    return ()=>clearTimeout(timer);
  },[toast]);
  const input=useMemo(()=>src?{...settings,src,crop}:null,[settings,src,crop]);
  const {parts,ready,error}=useModelParts(input,build);
  const metrics=useMemo(()=>computeMeshMetrics(parts),[parts]);
  const grid=ready ? parts[0].geometry.userData.range as {missed:boolean} & Pick<ReturnType<typeof sampleRelief>,'low'|'high'|'flat'|'width'|'depth'> : null;
  const track=src?.track;
  const dem=!!src?.metersPerPixel;
  const length=src?.metersPerPixel ? src.w*Math.max(crop.w,crop.h)*src.metersPerPixel : 0;
  const naturalHeight=grid && length ? (grid.high-grid.low)*settings.size/length : 0;
  const photo=!!src&&!dem;
  const open=()=>file.current?.click();
  const buttons=<>
    <button className={option(photo)} onClick={open}><ImageUp size={16}/>מפה או GPX</button>
    <button className={option(!track && dem && !!region && src?.label.includes(','))} onClick={()=>setPicker(true)}><Globe2 size={16}/>בחירת אזור במפה</button>
  </>;
  return <div onDragOver={e=>e.preventDefault()} onDrop={e=>{
    e.preventDefault();
    const item=e.dataTransfer.files[0]; if(item) load(item);
  }}>
    <input ref={file} hidden type="file" accept="image/png,image/jpeg,image/webp,.gpx,application/gpx+xml" aria-label="קובץ מפה"
      onChange={e=>{const item=e.target.files?.[0]; e.target.value=''; if(item) load(item);}}/>
    {picker && <RegionPicker initial={region} cancel={()=>setPicker(false)} select={load}/>}
    <ToolShell is3D title="ממפה לתבליט תלת־ממדי" badge="טופוגרפיה" onBack={onBack}
      subtitle="העלו מסלול GPX להדפסה על פני השטח, צילום מפה או בחרו אזור בעולם. אפשר לחתוך ולשנות את קנה המידה לפני ההדפסה."
      exports={<Export3DButtons parts={ready && !busy && !grid?.missed?parts:[]} toolId="3d-terrain" singleColor
        filePrefix={track?'gpx-relief':'map-relief'} modelTitle="CraftOpen Relief" onToast={setToast}/>}
      toolbarExtras={<>
        <div className="flex flex-wrap gap-2 lg:hidden">{buttons}</div>
        <button aria-pressed={settings.shaded} className={option(settings.shaded)} onClick={()=>patch({shaded:!settings.shaded})}>
          <Palette size={15}/>צבעי גובה
        </button>
        <span className={note}>{settings.shaded?'הצבעים להמחשה בלבד · ':''}הדפסה בגוון אחד</span>
      </>}
      canvas={()=><div className="relative h-[390px] w-full lg:h-full">
        <Viewport3D parts={parts} bedSizeMm={220} fitKey={src?.label} emptyLabel=" "/>
        {(busy || error || (!ready && input)) && <div role="status" className="pointer-events-none absolute inset-x-0 top-12 flex justify-center">
          <span className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs text-white">
            {error || <><LoaderCircle size={14} className="animate-spin"/>{busy?'טוען מפה…':'יוצר תבליט…'}</>}
          </span>
        </div>}
        {message && <div role="alert" className="absolute inset-x-2 bottom-12 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{message} {src?'המפה הקודמת נשמרה.':''}</div>}
      </div>}
      metaBar={<Metrics3DBar metrics={metrics} toast={toast}/>}
      sidebar={<>
        <div className="grid grid-cols-2 gap-2">{buttons}</div>
        <button onClick={open} className="cursor-pointer rounded-xl border border-dashed border-brand-500 bg-brand-50 px-3 py-2 text-center text-xs leading-relaxed text-brand-950 hover:bg-brand-100">
          <b>גררו מסלול GPX עד 12 MB או צילום מפה</b><br/>
          PNG · JPG · WebP עד 25 MB · הקובץ נשאר במכשיר
        </button>
        <p className={note}>קובץ GPX מעובד במכשיר. הגבהים לאזור המסלול נטענים מ־AWS לפי מיקום אריחי המפה. בחירה במפה משתמשת גם ב־OpenStreetMap.</p>
        {message && <p className="text-xs text-amber-900">{message}</p>}
        {src && <TerrainCrop src={src} crop={crop} set={setCrop}/>}
        <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
          {track && <div className="mb-2 space-y-2">
            <b className="text-brand-800">מסלול GPX מלא · {track.km.toFixed(2)} ק״מ · {track.paths.length} מקטעים</b>
            {track.offline && <p role="alert" className="font-bold text-amber-900">לא התקבלו גבהים. המסלול יוצג ויודפס על בסיס שטוח. לטעינה חוזרת בחרו שוב בקובץ.</p>}
            {grid?.missed && <p role="alert" className="text-red-800">המסלול מחוץ לחיתוך. לחצו על איפוס חיתוך.</p>}
            <Slider3D label="רוחב מסלול" unit="מ״מ" min={1} max={8} step={0.2} value={settings.trailWidth} onChange={trailWidth=>patch({trailWidth})}/>
            <Slider3D label="גובה מסלול מעל השטח" unit="מ״מ" min={0.4} max={6} step={0.2} value={settings.trailHeight} onChange={trailHeight=>patch({trailHeight})}/>
            {settings.trailWidth*(settings.resolution-1)<settings.size*2 && <p>המסלול הורחב לכשתי דגימות. לרוחב מדויק יותר הגדילו רזולוציה.</p>}
          </div>}
          {dem && !track?.offline && <><b>גובה פני השטח</b>
            {grid && <div>טווח גבהים מדוגם <bdi dir="ltr">{Math.round(grid.low)} – {Math.round(grid.high)}</bdi> מ׳
              <br/>שטח משוער <bdi dir="ltr">{(length*grid.width/settings.size/1000).toFixed(2)} × {(length*grid.depth/settings.size/1000).toFixed(2)}</bdi> ק״מ
              {naturalHeight>0 && <div>הגבהה משוערת פי <bdi>{(settings.height/naturalHeight).toFixed(1)}</bdi>
                {naturalHeight>=0.4 && naturalHeight<=40 && <button className="ms-2 cursor-pointer font-bold text-brand-800 underline"
                  onClick={()=>patch({height:Math.round(naturalHeight*5)/5})}>קירוב לגובה טבעי</button>}
              </div>}</div>}
            <a className="underline" href="./terrain-sources.txt" target="_blank" rel="noreferrer">מקורות וייחוס · Mapzen / USGS</a>
          </>}
          {photo && <>צילום מפה יוצר תבליט לפי בהירות הפיקסלים, כולל כיתובים. לגובה גאוגרפי בחרו אזור במפה המקוונת.</>}
          {grid?.flat && !track && <div className="font-bold text-amber-800">האזור שטוח. נסו חיתוך אחר או שנו את סף הבהירות.</div>}
        </div>
        {photo && <>
          <div className="grid grid-cols-2 gap-2">
            <button className={option(settings.invert)} onClick={()=>patch({invert:true})}>כהה בולט</button>
            <button className={option(!settings.invert)} onClick={()=>patch({invert:false})}>בהיר בולט · מפת גובה</button>
          </div>
          <Slider3D label={settings.threshold?'סף הפרדה בין קווים לרקע':'סף הפרדה כבוי · גוונים רציפים'} min={0} max={254} value={settings.threshold}
            onChange={threshold=>patch({threshold})}/>
        </>}
        <div className="grid grid-cols-2 gap-2">
          <button className={option(!settings.steps)} onClick={()=>patch({steps:0})}>תבליט רציף</button>
          <button className={option(!!settings.steps)} onClick={()=>patch({steps:8})}>מדרגות גובה</button>
        </div>
        {!!settings.steps && <Slider3D label="מספר מדרגות" min={1} max={24} value={settings.steps} onChange={steps=>patch({steps})}/>}
        <Slider3D label="הצלע הארוכה" min={40} max={210} value={settings.size} unit="מ״מ" onChange={size=>patch({size})}/>
        <Slider3D label="גובה התבליט מעל הבסיס" min={0.4} max={40} step={0.2} value={settings.height} unit="מ״מ" onChange={height=>patch({height})}/>
        <Slider3D label="עובי הבסיס" min={1} max={10} step={0.2} value={settings.base} unit="מ״מ" onChange={base=>patch({base})}/>
        <Slider3D label="החלקת פני השטח" min={0} max={15} value={settings.smooth} onChange={smooth=>patch({smooth})}/>
        <Slider3D label="רזולוציה בצלע הארוכה" min={64} max={320} step={32} value={settings.resolution} unit="דגימות" onChange={resolution=>patch({resolution})}/>
        <button className={option()} onClick={()=>load(null)}><MountainSnow size={16}/>חזרה לדוגמה של מכתש רמון</button>
      </>}/>
  </div>;
}
