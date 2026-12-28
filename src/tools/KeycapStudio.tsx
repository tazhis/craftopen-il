import { useEffect, useMemo, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import { Export3DButtons, Metrics3DBar, Slider3D } from '../components/Studio3DControls';
import { useModelParts } from '../components/useModelParts';
import { computeMeshMetrics } from '../lib/export3d';
import { buildKeycap, capWidth, designs, initialCap, styles, theme, type Cap } from '../lib/keycaps';

const option=(active=false)=>'cursor-pointer rounded-lg border py-2 px-2 text-xs font-bold transition '+
  (active?'border-slate-900 text-white bg-slate-900':'bg-white text-slate-700 border-slate-200 hover:border-teal-600');
const groups=['חיות','סמלים','אישי'];
const colors={body:'גוף',face:'עיצוב',accent:'הדגשה',ink:'פרטים'};
const groupOf=(index:number)=>index<9?0:index<15?1:2;

export default function KeycapStudio({onBack}:{onBack:()=>void}) {
  const [p,set]=useState(initialCap);
  const [flip,setFlip]=useState(false);
  const [toast,setToast]=useState<string|null>(null);
  const update=(patch:Partial<Cap>)=>{set(prev=>({...prev,...patch}));setToast(null);};
  const select=(i:number)=>update({...theme(styles[i]),test:false});
  const group=groupOf(styles.indexOf(p.style));
  const {parts,ready,error}=useModelParts(p,buildKeycap);
  const metrics=useMemo(()=>computeMeshMetrics(parts),[parts]);
  const underside=flip||p.test;
  const preview=useMemo(()=>underside?parts.map(part=>{
    const geometry=part.geometry.clone().rotateX(Math.PI).translate(0,0,metrics.heightMm+.05);
    return {...part,geometry};
  }):parts,[parts,underside,metrics.heightMm]);
  useEffect(()=>()=>{if(underside)preview.forEach(part=>part.geometry.dispose());},[preview,underside]);
  const prefix=p.test?'mx-fit-'+p.fit:'keycap-'+p.style+'-'+p.units+'u';
  const blank=p.style==='blank';
  return <ToolShell is3D title="מחולל מקשים למקלדת" badge="Keycaps · MX" onBack={onBack}
    subtitle="עצבו מקש עם דמות, סמל או כיתוב. הורידו STL לגוף אחד או 3MF עם חלקים לצביעה נפרדת."
    exports={<Export3DButtons parts={ready?parts:[]} toolId="3d-keycaps" onToast={setToast}
      filePrefix={prefix} modelTitle={prefix} singleColor={parts.length===1}/>}
    metaBar={<Metrics3DBar metrics={metrics} toast={toast}/>}
    toolbarExtras={<>
      {!p.test&&<button className={option(flip)} aria-pressed={flip} onClick={()=>setFlip(!flip)}>{flip?'חזרה לחזית':'מבט מלמטה'}</button>}
      <button className={option(p.test)} onClick={()=>{setFlip(false);update({test:!p.test});}}>{p.test?'חזרה למקש':'דוגמית חיבור'}</button>
    </>}
    canvas={()=><div className="relative h-[390px] w-full lg:h-full">
      <Viewport3D highAngle parts={preview} bedSizeMm={65} fitKey={String(underside)+p.test+p.units}
        emptyLabel={error||'בונה מודל תלת-ממד...'}/>
      <div role="status" className="pointer-events-none absolute bottom-11 sm:bottom-3 inset-x-0 mx-auto w-fit rounded-full bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-800 shadow">
        {error||(!ready?'מעדכן…':p.test?'דוגמית MX בלבד · 5 מ״מ':flip?'תחתית המקש · התצוגה הפוכה בלבד':<>{designs[p.style]} · <bdi>{p.units}u · {capWidth(p.units).toFixed(2)} × 18.1 mm</bdi></>)}
      </div>
    </div>}
    sidebar={<div className="space-y-4 text-xs text-slate-700">
      {!p.test&&<>
        <div className="flex items-center justify-between">
          <strong className="text-sm">עיצוב המקש</strong>
          <button className="flex cursor-pointer items-center gap-1 font-bold text-teal-700" onClick={()=>{
            setFlip(false);select((styles.indexOf(p.style)+1+Math.floor(Math.random()*14))%15);
          }}><Dices size={16}/> הפתע אותי</button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {groups.map((name,i)=><button key={name} className={option(group===i)} aria-pressed={group===i}
            onClick={()=>{setFlip(false);if(i!==group)select([0,9,15][i]);}}>{name}</button>)}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {styles.map((style,i)=>groupOf(i)===group&&<button key={style} aria-pressed={style===p.style}
            className={'flex cursor-pointer flex-col items-center rounded-xl border py-1 text-[11px] font-bold hover:border-teal-600 '+
              (style===p.style?'border-teal-700 bg-teal-50 text-teal-800 ring-1 ring-teal-700':'border-slate-200 bg-slate-50')}
            onClick={()=>{setFlip(false);select(i);}}>
            <img className="h-14 w-full object-contain" src={'./samples/capsart-'+i+'.webp'} alt=""/>{designs[style]}
          </button>)}
        </div>
        {p.style==='text'&&<label className="block font-bold">כיתוב קצר בעברית או באנגלית
          <input dir="auto" className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-base" value={p.label}
            maxLength={6} onChange={e=>update({label:e.target.value})} placeholder="א"/>
        </label>}
        <div className="flex gap-2">
          {(Object.keys(colors) as Array<keyof typeof colors>).slice(0,blank?1:p.style==='text'?2:['heart','paw'].includes(p.style)?3:4).map(key=>
            <label key={key} className="flex flex-1 flex-col gap-1 text-center font-semibold">
              <input type="color" className="h-8 w-full cursor-pointer" value={p[key]} onChange={e=>update({[key]:e.target.value})}/>{colors[key]}
            </label>)}
        </div>
        {blank?<Slider3D label="עומק השקע" value={p.dish} min={0} max={.8} step={.1} unit="מ״מ" onChange={dish=>update({dish})}/>:<>
          <Slider3D label="גודל העיצוב" value={p.scale} min={65} max={100} unit="%" onChange={scale=>update({scale})}/>
          <Slider3D label="גובה התבליט" value={p.relief} min={45} max={140} step={5} unit="%" onChange={relief=>update({relief})}/>
        </>}
        <div className="border-t border-slate-200 pt-3 font-bold">רוחב המקש · מתג מרכזי יחיד</div>
        <div className="grid grid-cols-4 gap-1" dir="ltr">{[1,1.25,1.5,1.75].map(units=>
          <button key={units} className={option(units===p.units)} onClick={()=>update({units})}>{units}u</button>)}</div>
        <Slider3D label="גובה הגוף" value={p.height} min={7} max={13} step={.5} unit="מ״מ" onChange={height=>update({height})}/>
        <Slider3D label="עובי הדופן בבסיס" value={p.wall} min={1} max={1.8} step={.1} unit="מ״מ" onChange={wall=>update({wall})}/>
      </>}
      <div className="space-y-3 rounded-xl bg-teal-50 p-3 leading-relaxed">
        <strong>{p.test?'בדיקת התאמה למתג':'חיבור צלב בסגנון MX'}</strong>
        <Slider3D label="תוספת לרוחב חריצי הצלב" value={p.fit} min={-.05} max={.2} step={.01} unit="מ״מ" onChange={fit=>update({fit})}/>
        <p>הדפיסו תחילה דוגמית באותו חומר ובאותן הגדרות. אם החיבור הדוק, הגדילו את המרווח. אל תפעילו כוח על המתג.</p>
        <button className={option(p.test)+' w-full'} onClick={()=>{setFlip(false);update({test:!p.test});}}>{p.test?'חזרה לעיצוב עם המרווח שנבחר':'הכנת דוגמית בלבד'}</button>
      </div>
      <button className="flex cursor-pointer items-center gap-1" onClick={()=>{setFlip(false);update(initialCap);}}><RotateCcw size={14}/> איפוס כל ההגדרות</button>
    </div>}/>;
}
