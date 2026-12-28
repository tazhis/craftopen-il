import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw, Undo2 } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import { Export3DButtons, Metrics3DBar, Slider3D } from '../components/Studio3DControls';
import { useModelParts } from '../components/useModelParts';
import { computeMeshMetrics } from '../lib/export3d';
import { buildKeycap, faceDown, type Cap } from '../lib/keycaps';
import { fitKey, type Model } from '../lib/keyboard';
import { packs } from '../lib/keyArt';
import { KeyDesigner, option } from '../components/KeyDesigner';
import { useKeyboard } from '../components/useKeyboard';
import { caption, KeyboardMap } from '../components/KeyboardMap';
import { trackDownload } from '../lib/analytics';

const mounts={MX:'צלב MX',V:'רגיל · V',F:'קצר · F1',tile:'לוחית להדבקה'};
const field='min-w-0 rounded-lg border border-slate-200 bg-white p-2 font-bold text-slate-800';
type Props={onBack:()=>void};
export default function KeycapStudio({onBack}:Props){
  const [model,setModel]=useState<Model>('MX');
  return <Studio key={model} model={model} switchModel={setModel} onBack={onBack}/>;
}

function Studio({model,switchModel,onBack}:Props&{model:Model;switchModel:(m:Model)=>void}){
  const {keys,board,undo,active,key,p,flip,setFlip,toast,setToast,busy,count,tiles,saveError,update,selectKey,commit,apply,downloadSet}=useKeyboard(model);
  const [pattern,setPattern]=useState('en');
  const [scope,setScope]=useState('all');
  const [expanded,setExpanded]=useState(true);
  const {parts,ready,error,builtFor}=useModelParts(p,buildKeycap);
  const metrics=useMemo(()=>computeMeshMetrics(parts),[parts]);
  const underside=(flip||p.test)!==faceDown(builtFor??p);
  const preview=useMemo(()=>underside?parts.map(part=>({...part,
    geometry:part.geometry.clone().rotateX(Math.PI).translate(0,0,metrics.heightMm+.05)
  })):parts,[parts,underside,metrics.heightMm]);
  useEffect(()=>()=>{if(underside)preview.forEach(part=>part.geometry.dispose());},[preview,underside]);
  const prefix=p.test?'mx-fit-'+p.fit:[model,active.replace(/[^a-z0-9]/gi,c=>c.charCodeAt(0).toString(16)),p.mount,p.art?'icon':p.style].join('-');
  const chosen=board[active];
  const changed=chosen!==p;
  const auto=fitKey(model,key);
  const mx=p.mount==='MX';
  const setButtons=<div className="flex flex-wrap items-center gap-1.5 text-xs">
    <strong className="ms-1 me-auto">הסט שלי · {count} <span className="font-normal text-slate-500">מתוכם {tiles} לוחיות</span></strong>
    {busy?<span role="status">{busy}</span>:<>
      <button disabled={!count} className={option(true)} onClick={()=>downloadSet('stl')}>סט STL</button>
      <button disabled={!count} className={option()} onClick={()=>downloadSet('3mf')}>סט 3MF</button>
    </>}
  </div>;
  return <ToolShell is3D title="מחולל מקשים למקלדת" badge="Keycaps · MX / K270" onBack={onBack}
    subtitle="בחרו מקש במפה, עצבו אותו והוסיפו לסט. אפשר גם להחיל עיצוב אחד על המקלדת כולה."
    exports={<><span className="text-xs font-bold">{p.test?'דוגמית':'מקש '+active}</span>
      <Export3DButtons parts={ready?parts:[]} toolId="3d-keycaps" onToast={setToast}
      filePrefix={prefix} modelTitle={prefix} singleColor={parts.length===1}/></>}
    metaBar={<Metrics3DBar metrics={metrics} toast={toast}/>}
    toolbarExtras={<>
      <select aria-label="דגם מקלדת" disabled={!!busy} className={field+' text-xs'} value={model} onChange={e=>switchModel(e.target.value as Model)}>
        <option value="MX">MX · 104</option><option value="K270">Logitech K270</option>
      </select>
      <select dir="ltr" aria-label="מקש פעיל" className={field+' text-xs'} value={active} onChange={e=>selectKey(e.target.value)}>
        {keys.map(k=><option key={k.id} value={k.id}>{k.id}{board[k.id]?' •':''}</option>)}
      </select>
      {!p.test&&<button className={option(flip)} aria-pressed={flip} onClick={()=>setFlip(!flip)}>{flip?'חזרה לחזית':'מבט מלמטה'}</button>}
      {mx&&<button className={option(p.test)} onClick={()=>{setFlip(false);update({test:!p.test});}}>{p.test?'חזרה למקש':'דוגמית חיבור'}</button>}
      <button className={option(expanded)} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>מפת מקשים <ChevronDown className="inline" size={13}/></button>
    </>}
    canvas={()=><div className="flex h-full flex-col gap-2 lg:overflow-y-auto">
      <div className="relative min-h-[320px] flex-1 lg:min-h-[245px] lg:[&>div:first-child]:min-h-0">
        <Viewport3D highAngle parts={preview} bedSizeMm={65} fitKey={String(underside)+p.test+p.units}
          emptyLabel={error||'בונה מודל תלת-ממד...'}/>
        <div role="status" className="pointer-events-none absolute bottom-11 sm:bottom-3 inset-x-0 mx-auto w-fit rounded-full bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-800 shadow">
          {error||(!ready?'מעדכן…':p.test?'דוגמית MX בלבד · 5 מ״מ':<><bdi>{active}</bdi> · {flip?'תחתית':caption(p)} · {mx?p.units+'u':mounts[p.mount!]}</>)}
        </div>
      </div>
      {setButtons}
      {expanded&&<>
        <KeyboardMap keys={keys} board={board} active={active} onSelect={selectKey}/>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
          <span>🟢 מקש בסט</span><span>🟠 לוחית</span>
          <span className="me-auto">{saveError?'השמירה המקומית נכשלה. הורידו לפני היציאה.':'הסט נשמר בדפדפן לפי דגם'}</span>
          <button disabled={!undo} className="cursor-pointer disabled:opacity-40" onClick={()=>undo&&commit(undo)}><Undo2 className="inline" size={13}/> ביטול</button>
          <button disabled={!count} className="cursor-pointer disabled:opacity-40" onClick={()=>commit({})}>ניקוי הסט</button>
        </div>
      </>}
    </div>}
    sidebar={<div className="space-y-3 text-xs text-slate-700">
      {!p.test&&<>
        <div className="sticky -top-4 z-10 -mx-1 flex items-center gap-2 border-b border-slate-100 bg-white px-1 py-2">
          <bdi className="me-auto text-base font-black">{active}</bdi>
          {chosen&&<button className={option()} onClick={()=>{const next={...board};delete next[active];commit(next);}}>הסרה</button>}
          <button disabled={!ready||!changed} className="rounded-lg bg-brand-700 px-4 py-2 font-bold text-white cursor-pointer disabled:opacity-50"
            onClick={()=>commit({...board,[active]:p})}>{chosen?changed?'עדכון בסט':'נשמר בסט':'הוספה לסט'}</button>
        </div>
        <details className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <summary className="cursor-pointer font-bold text-slate-900">עיצוב מקלדת שלמה וערכות מוכנות</summary>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <select aria-label="אזור במקלדת" className={field} value={scope} onChange={e=>setScope(e.target.value)}>
              <option value="all">כל המקלדת</option><option value="letters">A–Z</option><option value="row">השורה הנוכחית</option><option value="wasd">WASD</option>
            </select>
            <select aria-label="ערכת עיצוב" className={field} value={pattern} onChange={e=>setPattern(e.target.value)}>
              <option value="current">העיצוב הנוכחי</option><option value="en">כיתוב באנגלית</option><option value="he">אותיות בעברית</option>
              <option value="animals">חיות</option>{packs.map((pack,i)=><option key={i} value={i}>{pack.title}</option>)}
            </select>
            <button disabled={!ready} className={option(true)} onClick={()=>apply(scope,pattern)}>החלה על הסט</button>
            <button className={option()} onClick={()=>apply('pirates','0')}>שלישיית פיראטים</button>
          </div>
          <p className="mt-2 leading-relaxed">ההחלה מחליפה את העיצובים באזור הנבחר ומתאימה את החיבור לכל מקש. ניתן לבטל דרך המפה. סט גדול יחולק למשטחים של 200×200 מ״מ בקובץ ZIP.</p>
        </details>
        <label className="flex items-center justify-between font-bold">סוג חלק
          <select className={field} value={p.mount} onChange={e=>update({mount:e.target.value as Cap['mount']})}>
            {(model==='MX'?['MX','tile'] as const:['V','F','tile'] as const).map(m=><option key={m} value={m}>{mounts[m]}{m===auto.mount?' · מומלץ':''}</option>)}
          </select>
        </label>
        {p.mount==='tile'&&<p className="rounded-lg bg-amber-50 p-2">לוחית להדבקה על המקש הקיים, ללא תפסים או מייצבים.</p>}
        {p.mount!==auto.mount&&<p className="text-amber-800">בחירה ידנית שונה מהחלק המומלץ למיקום הזה. בדקו את המידות.</p>}
        {model==='K270'&&<p className="rounded-lg bg-brand-50 p-2 leading-relaxed">
          K270 · Y-R0042 · מידות התפסים הן אומדן מתמונות. <a className="font-bold underline" href="./samples/K270-Fit.stl" download onClick={()=>trackDownload('3d-keycaps','fit-stl')}>הורדת דוגמיות F1 ו־V</a>
        </p>}
        <KeyDesigner key={active} p={p} update={patch=>{setFlip(false);update(patch);}}/>
        {faceDown(p)&&<p>הקובץ מיוצא עם הפנים למשטח. בדקו את פרטי החריטה בשכבה הראשונה בסלייסר.</p>}
        {mx&&<>
          <div className="border-t border-slate-200 pt-3 font-bold">רוחב המקש · מתג מרכזי יחיד</div>
          <div className="grid grid-cols-4 gap-1" dir="ltr">{[1,1.25,1.5,1.75].map(units=>
            <button key={units} className={option(units===p.units)} onClick={()=>update({units})}>{units}u</button>)}</div>
          <Slider3D label="גובה הגוף" value={p.height} min={7} max={13} step={.5} unit="מ״מ" onChange={height=>update({height})}/>
          <Slider3D label="עובי הדופן בבסיס" value={p.wall} min={1} max={1.8} step={.1} unit="מ״מ" onChange={wall=>update({wall})}/>
        </>}
      </>}
      {mx&&<div className="space-y-3 rounded-xl bg-brand-50 p-3 leading-relaxed">
        <strong>בדיקת התאמה למתג MX</strong>
        <Slider3D label="תוספת לרוחב חריצי הצלב" value={p.fit} min={-.05} max={.2} step={.01} unit="מ״מ" onChange={fit=>update({fit})}/>
        <p>הדפיסו תחילה דוגמית באותן הגדרות. אם החיבור הדוק, הגדילו את המרווח. אל תפעילו כוח על המתג.</p>
        <button className={option(p.test)+' w-full'} onClick={()=>{setFlip(false);update({test:!p.test});}}>{p.test?'חזרה לעיצוב עם המרווח שנבחר':'הכנת דוגמית בלבד'}</button>
      </div>}
      <button className="flex cursor-pointer items-center gap-1" onClick={()=>{setFlip(false);update({...fitKey(model,key),art:undefined,engraving:0});}}><RotateCcw size={14}/> איפוס המקש</button>
    </div>}/>;
}
