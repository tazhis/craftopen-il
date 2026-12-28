import {useState,useMemo} from 'react';
import {ToolShell} from '../components/ToolShell';
import {Viewport3D} from '../components/Viewport3D';
import {Export3DButtons,Metrics3DBar,Slider3D} from '../components/Studio3DControls';
import {useModelParts} from '../components/useModelParts';
import {buildDie,initialDie,numbers,counts} from '../lib/dice';
import {computeMeshMetrics} from '../lib/export3d';

export default function DiceStudio({onBack}:{onBack:()=>void}){
  const [p,set]=useState(initialDie);
  const [toast,notify]=useState<string|null>(null);
  const {parts,ready,error}=useModelParts(p,buildDie);
  const metrics=useMemo(()=>computeMeshMetrics(parts),[parts]);
  const n=p.labels.length;
  const button='rounded-xl border border-slate-200 p-2 font-bold cursor-pointer hover:border-brand-500';
  return <ToolShell is3D onBack={onBack} title="סטודיו לקוביות משחק" badge={'D'+n}
    subtitle="בחרו מספר פאות וערכו את החריטה בכל פאה. השאירו שדה ריק לפאה חלקה."
    exports={<Export3DButtons parts={ready?parts:[]} filePrefix={'dice-d'+n} toolId="3d-dice" modelTitle={'D'+n} onToast={notify} singleColor={parts.length===1}/>}
    metaBar={<Metrics3DBar metrics={metrics} toast={toast}/>}
    canvas={()=><div className="relative h-[390px] lg:h-full"><Viewport3D parts={parts} bedSizeMm={100} fitKey={String(n)} emptyLabel={error||'בונה מודל תלת-ממד...'}/></div>}
    sidebar={<div className="space-y-4 text-sm">
      <strong>צורת הקובייה</strong>
      <div dir="ltr" className="grid grid-cols-5 gap-1">{counts.map(c=><button key={c} className={button+(c===n?' bg-slate-900 text-white':'')} onClick={()=>{if(c!==n)set({...p,labels:numbers(c)});}}>D{c}</button>)}</div>
      <Slider3D label="קוטר הכדור החוסם" min={22} max={75} unit="מ״מ" value={p.size} onChange={size=>set({...p,size})}/>
      <Slider3D label="עומק חריטה" min={.2} max={1} step={.05} unit="מ״מ" value={p.depth} onChange={depth=>set({...p,depth})}/>
      <Slider3D label="גודל כיתוב" min={50} max={100} unit="%" value={p.scale} onChange={scale=>set({...p,scale})}/>
      <div className="flex justify-around">{(['body','ink'] as const).map(key=><label key={key}>{key==='body'?'גוף':'חריטה'} <input type="color" value={p[key]} onChange={e=>set({...p,[key]:e.target.value})}/></label>)}</div>
      <div className="flex gap-1 text-xs">{['מספרים','אותיות','החלטות','ניקוי'].map((name,i)=><button key={name} className={button} onClick={()=>set({...p,labels:numbers(n).map((v,j)=>[v,'אבגדהוזחטיכלמנסעפצקר'[j],['כן','לא','אולי','מחר','עכשיו','שוב'][j%6],''][i])})}>{name}</button>)}</div>
      <div className="grid grid-cols-2 gap-2">{p.labels.map((v,i)=><label key={i} className="flex items-center gap-2 rounded-lg bg-slate-100 p-2">{i+1}
        <input className="min-w-0 flex-1 rounded-md bg-white p-2 text-center" dir="auto" maxLength={8} value={v} onChange={e=>set({...p,labels:p.labels.map((t,j)=>j===i?e.target.value:t)})}/></label>)}</div>
      <p className="text-xs text-slate-600">בדקו בסלייסר את קריאות האותיות ואת הפאה התחתונה. חריטות שונות עשויות להשפיע על האיזון.</p>
    </div>}/>;
}
