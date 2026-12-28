import { useEffect, useMemo, useState } from 'react';
import { Box, Download, Link2, LoaderCircle, ScanLine, Shuffle } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import { Export3DButtons, Slider3D } from '../components/Studio3DControls';
import { useTopology } from '../components/useTopology';
import { families, envelopes, fields, samples, pins, layouts, projectFromLink, type Settings, type ModelData } from '../lib/topology';
import { computeMeshMetrics } from '../lib/export3d';
import { copyToClipboard, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

const button = 'inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-wait';
const option = (on = false) => button + (on ? ' bg-slate-900 text-white border-slate-900' :
  ' bg-white text-slate-700 border-slate-200 hover:border-brand-600');
const heading = 'mb-1.5 block text-xs font-bold text-slate-700';

function LoadMap({c, move, model}: {c:Settings; model?:ModelData; move:(x:number,y:number)=>void}) {
  const fixed = pins(c.layout);
  const X = (x:number)=>30+36*x, Y = (y:number)=>158-32*y;
  return <div className="rounded-xl bg-slate-900 p-2">
    <div className="flex justify-between px-1 pt-1 text-xs text-slate-200">
      <span>לחצו לבחירת נקודת כוח</span>
      <span className="text-brand-300">■ עיגון</span>
    </div>
    <svg viewBox="0 0 348 188" className="w-full" aria-label="מפת עיגונים וכוח">
      <g stroke="#2dd4bf" strokeOpacity="0.44" pointerEvents="none">
        {model?.members.map(({a,b,width},i)=><line key={i} strokeWidth={width*0.54}
          x1={X(4+8*a[0]/c.span)} y1={Y(2+4*a[1]/c.rise)}
          x2={X(4+8*b[0]/c.span)} y2={Y(2+4*b[1]/c.rise)} />)}
      </g>
      {Array.from({length:45},(_,i)=>{
        const x=i%9,y=Math.floor(i/9), active=x===c.x && y===c.y;
        const anchor=fixed.some(([u,v])=>u===x && v===y);
        return <g key={i} transform={`translate(${X(x)} ${Y(y)})`}>
          {anchor ? <rect x="-7" y="-7" width="14" height="14" rx="3" fill="#5eead4"/> :
            <g role="button" tabIndex={0} aria-label={`נקודה ${x},${y}`} aria-pressed={active}
              onClick={()=>move(x,y)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();move(x,y);}}}
              className="cursor-pointer fill-slate-400 hover:fill-white focus:fill-white">
              <circle r="15" fill="transparent"/><circle r={active?7:3} fill={active?'#FFB750':undefined}/>
            </g>}
        </g>;
      })}
      <path d="M 4 0 H 24 M 17 -6 L 24 0 L 17 6" fill="none" stroke="#FFB750" strokeWidth="3"
        pointerEvents="none" strokeLinecap="round" transform={`translate(${X(c.x)} ${Y(c.y)}) rotate(${-c.angle})`}/>
    </svg>
  </div>;
}

export default function TopologyStudio({shared, onBack}:{shared:string|null; onBack:()=>void}) {
  const [seed] = useState(()=>shared ? projectFromLink(shared) : undefined);
  const [c,setCfg] = useState<Settings>(seed?.settings ?? samples[0].settings);
  const [color, setColor] = useState(seed?.color ?? samples[0].color);
  const [cut,setCut] = useState(false);
  const [portion, setPortion] = useState(50);
  const [toast, setToast] = useState<string|null>(shared && !seed ? 'קישור שגוי. נטענה דוגמה.' : null);
  const {parts, section, model, error} = useTopology(c,color,portion);
  const metrics = useMemo(()=>computeMeshMetrics(parts),[parts]);
  const lattice = c.mode === 'lattice';
  const example = lattice ? c.family : c.layout+4;
  const patch = (change:Partial<Settings>) => setCfg(old=>({...old,...change}));
  function choose(i:number) {
    const sample = samples[i];
    setCfg({...sample.settings});
    setColor(sample.color);
    setPortion(50);
    setCut(false);
  }
  useEffect(()=>{
    if (!toast) return;
    const t=setTimeout(()=>setToast(null),3500);
    return ()=>clearTimeout(t);
  },[toast]);
  function mix() {
    const random=(n:number)=>Math.floor(Math.random()*n);
    if (lattice) patch({family:random(4),envelope:random(4),sheet:!!random(2),periods:2+random(3),
      phase:random(72)*5,fill:36+random(20),gradient:random(31)-15,twist:5*(random(25)-12)});
    else patch({x:1+random(7),y:1+random(4),angle:-145+5*random(23),prune:4+random(10)});
  }
  async function share() {
    const url = new URL(window.location.href);
    url.hash='/3d-topology?cfg='+encodeURIComponent(JSON.stringify({settings:c,color}));
    const ok=await copyToClipboard(url.href).catch(()=>false);
    setToast(ok?'הקישור לעיצוב הועתק':'הדפדפן חסם את ההעתקה');
  }
  function saveCut() {
    if (!section?.path) return;
    const {width:w,depth:h,path}=section;
    downloadSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><path d="${path}" fill="none" stroke="#ff0000" stroke-width="0.05"/></svg>`,
      'topology-z'+section.z.toFixed(2)+'.svg');
    trackDownload('3d-topology','svg');
    setToast('קובץ החתך ירד בגודל אמיתי');
  }
  function slider(k:keyof typeof fields,label:string,unit='מ״מ') {
    const [min,max,step]=fields[k];
    return <Slider3D label={label} min={min} max={max} value={c[k]} step={step}
      unit={unit} onChange={n=>patch({[k]:n})}/>;
  }
  function options(names:readonly string[],current:number,set:(i:number)=>void) {
    return <div className={'grid gap-1 '+(names.length===3?'grid-cols-3':'grid-cols-2')}>
      {names.map((name,i)=><button type="button" key={name} className={option(current===i)}
        aria-pressed={current===i} onClick={()=>set(i)}>{name}</button>)}
    </div>;
  }
  const volumeBox=metrics.widthMm*metrics.depthMm*metrics.heightMm;
  const stock=lattice ? (c.envelope===0 ? c.size**3 :
    Math.PI*(c.size/2)**2*(c.envelope===2 ? c.size*(1-0.94**2/3) : c.height)) : volumeBox;
  const busy=!model && !error;
  return <ToolShell is3D title="מחולל טופולוגיה ומסבכים" badge="TPMS · 3D" onBack={onBack}
    subtitle="עצבו מבנה מחזורי או מקמו כוח ועיגונים במסבך. אפשר לבדוק חתך בכל גובה לפני ההדפסה."
    exports={<>
      <Export3DButtons parts={model?parts:[]} toolId="3d-topology"
        filePrefix={'topology-'+(lattice?families[c.family]:'truss')} modelTitle="CraftOpen Topology" onToast={setToast}/>
      <button className={option()} disabled={!section?.path || !model} onClick={saveCut}>
        <Download size={14}/> SVG חתך
      </button>
    </>}
    toolbarExtras={<>
      <a className={option()} href="#/3d-terrain">ממפה לתבליט תלת־ממדי</a>
      <button type="button" aria-pressed={!cut} className={option(!cut)} onClick={()=>setCut(false)}><Box size={14}/> מודל מלא</button>
      <button type="button" aria-pressed={cut} className={option(cut)} onClick={()=>setCut(true)}><ScanLine size={14}/> חתך שכבה</button>
      <button type="button" className={option()} onClick={share}><Link2 size={14}/> שיתוף</button>
      {cut && <label className="flex items-center gap-2 text-xs font-bold">
        גובה <input type="range" min="1" max="99" value={portion} aria-label="גובה החתך" onChange={e=>setPortion(+e.target.value)}/>
        <bdi>{portion}%</bdi>
      </label>}
    </>}
    canvas={()=><div className="relative h-[390px] w-full lg:h-full">
      <div className={cut?'invisible h-full':'h-full'}>
        <Viewport3D parts={parts} bedSizeMm={220} fitKey={c.mode} emptyLabel=" "/>
      </div>
      {cut && <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-slate-900 px-6 py-4 text-white">
        {section?.path ? <>
          <svg className="min-h-0 w-full flex-1 p-4" viewBox={`0 0 ${section.width} ${section.depth}`} aria-label="חתך אופקי">
            <path d={section.path} fillRule="evenodd" fill="#65e4cf" stroke="#bdfdf0" strokeWidth=".08"/>
          </svg>
          <span className="text-xs">חתך בגובה {section.z.toFixed(2)} מ״מ · {section.width.toFixed(1)} × {section.depth.toFixed(1)} מ״מ</span>
        </> : <span>{section?'אין חומר בגובה הזה':'מחשב חתך…'}</span>}
        <span className="mt-1 text-center text-xs text-slate-300">SVG שומר את החתך. STL ו־3MF שומרים את המודל המלא.</span>
      </div>}
      {(busy || error) && <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 p-6 text-center text-sm font-bold text-white">
        {!parts.length && !error && <img src={'./samples/topology-'+example+'.webp'} alt="" className="max-h-[48%] max-w-[78%]"/>}
        {error || <span className="flex items-center gap-2"><LoaderCircle size={18} className="animate-spin text-brand-300"/>
          {lattice?'בונה רשת תלת־ממדית…':'מחשב את חלוקת החומר…'}</span>}
      </div>}
    </div>}
    metaBar={<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
      {model && <>
        <strong><bdi>{metrics.widthMm} × {metrics.depthMm} × {metrics.heightMm}</bdi> מ״מ</strong>
        <span>נפח {metrics.volumeCm3} סמ״ק</span>
        <span className="rounded-lg bg-brand-50 px-2 py-1 font-bold text-brand-800">
          {Math.round(model.volume*100/stock)}% חומר {lattice?'מהגוף המלא':'מהתיבה התוחמת'}
        </span>
        <span>מנהרות במודל {model.genus}</span>
        {model.bars>0 && <span>{model.bars} מוטות</span>}
        <span>{metrics.triangles.toLocaleString('en-US')} משולשים</span>
        {model.discarded>0.1 && <span className="text-amber-800">הוסרו חלקים מנותקים ({model.discarded.toFixed(1)}% מהנפח)</span>}
      </>}
      {toast && <span role="status" className="rounded-lg bg-slate-900 px-2 py-1 text-white">{toast}</span>}
    </div>}
    sidebar={<div className="space-y-4 text-sm">
      {options(['מבנה מחזורי','מסבך לפי עומס'],lattice?0:1,i=>{if(i!==Number(!lattice))choose(i?4:0);})}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold">עיצובים להתחלה</span>
          <button type="button" onClick={mix} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-brand-700"><Shuffle size={14}/> הפתיעו אותי</button>
        </div>
        <div className={'grid gap-1.5 '+(lattice?'grid-cols-4':'grid-cols-3')}>
          {samples.map((s,i)=>s.settings.mode===c.mode && <button key={s.name} type="button" onClick={()=>choose(i)}
            className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 pb-1.5 text-xs font-semibold hover:border-brand-500">
            <img className="h-14 w-full object-contain py-1" src={'./samples/topology-'+i+'.webp'} alt=""/>{s.name}
          </button>)}
        </div>
      </div>
      {lattice ? <>
        <div><span className={heading}>מבנה התא</span>{options(families,c.family,family=>patch({family}))}</div>
        <div><span className={heading}>צורה חיצונית</span>{options(envelopes,c.envelope,envelope=>patch({envelope}))}</div>
        {options(['דופן דו־צדדית','רשת מלאה'],c.sheet?0:1,i=>patch({sheet:i===0}))}
        <div className="space-y-2">
          {slider('size',c.envelope?'קוטר':'אורך צלע')}
          {(c.envelope===1||c.envelope===3) && slider('height','גובה')}
          {slider('periods','מספר תאים לרוחב','')}
          {slider('fill','עוצמת מילוי יחסית','')}
          {slider('gradient','שינוי צפיפות כלפי מעלה','')}
          {slider('twist','פיתול לאורך הגובה','°')}
          {slider('phase','הזזת הדוגמה','°')}
        </div>
        <label className="flex items-center gap-2 text-xs font-medium">
          <input type="checkbox" checked={c.fine} onChange={e=>patch({fine:e.target.checked})}/>
          רזולוציה גבוהה להדפסה · חישוב ארוך יותר
        </label>
      </> : <>
        <div><span className={heading}>פריסת עיגונים</span>{options(layouts,c.layout,layout=>{
          const {x,y,angle} = samples[layout+4].settings;
          patch({layout,x,y,angle});
        })}</div>
        <LoadMap c={c} model={model} move={(x,y)=>patch({x,y})}/>
        <div className="space-y-2">
          {slider('angle','כיוון הכוח','°')}
          {slider('span','רוחב רשת התכנון')}
          {slider('rise','גובה רשת התכנון')}
          {slider('thickness','עובי החלק')}
          {slider('bore','קוטר חורי החיבור')}
          {slider('beam','רוחב בסיס למוט')}
          {slider('prune','סף הסרת מוטות חלשים','%')}
        </div>
      </>}
      <label className="flex items-center gap-3 border-t border-slate-200 pt-3 text-xs font-bold">
        <input type="color" value={color} onChange={e=>setColor(e.target.value)} className="h-8 w-10 cursor-pointer"/>
        צבע הדגם <bdi className="font-mono font-normal">{color.toUpperCase()}</bdi>
      </label>
      <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
        {lattice ? 'נשמר הגוף המחובר הגדול ביותר. המילוי היחסי שולט בדוגמה. אחוז החומר בפועל מופיע מתחת למודל. בדקו בסלייסר עובי דפנות, גשרים ותמיכות.'
          : 'החישוב מחלק חומר בין מוטות במישור לפי כוח יחידה ושני עיגונים קבועים. הסינון והעיגול משנים את התוצאה. מיועד להמחשה ולהדפסות ניסיון בלבד, ללא אימות חוזק או עומס מותר.'}
      </p>
    </div>}
  />;
}
