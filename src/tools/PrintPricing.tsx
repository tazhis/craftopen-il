import { useState, type ReactNode } from 'react';
import { ArrowRight, Calculator, Clock3, Copy, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { exampleJob, initialJob, printQuote, type Material, type PrintJob } from '../lib/printPricing';
import { copyToClipboard } from '../lib/download';

const money=new Intl.NumberFormat('he-IL',{style:'currency',currency:'ILS'});
const ils=(n:number)=>money.format(n);
const labels=['חומרי גלם','חשמל','זמן מכונה','עתודה להדפסות חוזרות','עבודת גימור','אריזה ותוספות','הכנה ומשלוח'];
const colors=['#0f766e','#38bdf8','#475569','#f59e0b','#818cf8','#db7093','#b45309'];
const field='mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold text-slate-900 focus:outline-2 focus:outline-brand-600';
const action='inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-brand-600';
const panel='rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5';

function Value({name,val,set,limit=100000,integer=false,min=0}:{
  name:string;val:number;set:(x:number)=>void;limit?:number;integer?:boolean;min?:number;
}) {
  const [empty,clear]=useState(false);
  return <label className="block min-w-0 text-xs font-medium text-slate-600">{name}
    <input type="number" inputMode={integer?'numeric':'decimal'} dir="ltr" className={field} min={min} max={limit}
      step={integer?1:'any'} value={empty?'':val} onBlur={()=>clear(false)} onChange={e=>{
        clear(e.target.value==='');
        const v=Math.min(limit,Math.max(min,Number(e.target.value)));
        set(integer?Math.floor(v):v);
      }}/>
  </label>;
}

function Group({title,children}:{title:string; children:ReactNode}) {
  return <section className={panel}><h2 className="mb-4 font-bold">{title}</h2>
    <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">{children}</div>
  </section>;
}

export default function PrintPricing({shared,onBack}:{shared:string|null; onBack:()=>void}) {
  const [job,update]=useState(()=>initialJob(shared));
  const [name,setName]=useState('');
  const [status,setStatus]=useState('');
  const [reset,setReset]=useState(0);
  function change(p:Partial<PrintJob>) {update(prev=>({...prev,...p})); setStatus('');}
  function material(i:number,p:Partial<Material>) {
    change({materials:job.materials.map((m,j)=>j===i?{...m,...p}:m)});
  }
  const input=(key:Exclude<keyof PrintJob,'materials'>,label:string,limit?:number,integer=false,min=0)=>
    <Value name={label} val={job[key]} set={v=>change({[key]:v})} limit={limit} integer={integer} min={min}/>;
  const out=printQuote(job);
  const quote=[name.trim()||'הצעת מחיר להדפסת תלת־ממד',
    job.quantity+' יח׳ × '+ils(out.unit)+' כולל מע״מ',
    'לפני מע״מ '+ils(out.net),'מע״מ ('+job.vat+'%) '+ils(out.tax),'סה״כ לתשלום '+ils(out.total)].join('\n');
  return <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <button aria-label="חזרה לכלים" className={action} onClick={onBack}><ArrowRight size={18}/></button>
      <div className="flex-1 basis-64">
        <h1 className="text-2xl font-bold">הצעת מחיר להדפסת תלת־ממד</h1>
        <p className="mt-1 text-sm text-slate-600">הזינו משקל וזמן מהסלייסר ליחידה אחת, כולל תמיכות והחלפות צבע. התעריפים לדוגמה וניתנים לשינוי.</p>
      </div>
      <a className={action} href="#/print-calculator">כדאיות מכירה של מוצר</a>
      <a className={action} href="#/workshop">תמחור לייזר</a>
      <button className={action} onClick={()=>{update(exampleJob);setStatus('');setName('');setReset(n=>n+1);}}><RotateCcw size={14}/>איפוס לדוגמה</button>
    </div>
    {shared && !reset && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">משקל וזמן מהמחולל הם אומדן ראשוני ל־PLA. מומלץ לעדכן לפי נתוני הסלייסר לפני שליחת מחיר.</p>}
    <button type="button" onClick={()=>document.getElementById('print-summary')?.scrollIntoView({block:'start'})}
      className="sticky top-16 z-20 mb-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-md lg:hidden">
      <span>סה״כ <b className="text-brand-300">{ils(out.total)}</b></span><span>לפירוט ולהצעה ↓</span>
    </button>
    <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div key={reset} className="space-y-4">
        <section className={panel}>
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Printer size={18} className="text-brand-700"/>חומרים ליחידה</h2>
          {job.materials.map((m,i)=><div key={i} className="mb-3 grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2">
            <label className="text-xs text-slate-600">חומר {i+1}<input className={field} maxLength={32} dir="auto" value={m.name} onChange={e=>material(i,{name:e.target.value})}/></label>
            <Value name="משקל (גרם)" val={m.grams} limit={1e6} set={grams=>material(i,{grams})}/>
            <Value name="₪ לק״ג" val={m.perKg} set={perKg=>material(i,{perKg})}/>
            {job.materials.length>1 && <button aria-label={'הסרת חומר '+(i+1)} className="cursor-pointer p-2 text-slate-500 hover:text-red-700"
              onClick={()=>change({materials:job.materials.filter((_,j)=>j!==i)})}><Trash2 size={16}/></button>}
          </div>)}
          <button className={action} onClick={()=>change({materials:[...job.materials,{name:'',grams:0,perKg:90}]})}><Plus size={14}/>הוספת חומר או צבע</button>
        </section>
        <Group title="זמן הדפסה וחשמל ליחידה">
          {input('hours','שעות הדפסה',20000,true)}{input('minutes','דקות נוספות',59,true)}
          {input('machine','בלאי ומכונה (₪ לשעה)')}
          {input('watts','הספק ממוצע (W)')}{input('kWh','חשמל (₪ לקוט״ש)')}
          {input('reserve','עתודה להדפסה חוזרת (%)',100)}
          <p className="col-span-full text-xs text-slate-500">העתודה מתווספת לחומר, לחשמל ולזמן המכונה בלבד. הזינו תעריף מכונה ללא חשמל.</p>
        </Group>
        <Group title="עבודה והוצאות">
          {input('setup','הכנה להזמנה (דקות)')}{input('finishing','גימור ליחידה (דקות)')}{input('hourly','עבודה (₪ לשעה)')}
          {input('extras','אריזה ותוספות ליחידה (₪)')}{input('delivery','משלוח להזמנה (₪)')}
        </Group>
        <Group title="פרטי ההצעה">
          {input('quantity','כמות בהזמנה',10000,true,1)}{input('markup','תוספת על העלות (%)',1000)}{input('vat','מע״מ (%)',100)}
          <label className="col-span-full text-xs text-slate-600">שם העבודה (רשות)
            <input className={field} placeholder="למשל, תבליט מכתש רמון" value={name} maxLength={120} onChange={e=>{setName(e.target.value);setStatus('');}}/>
          </label>
        </Group>
      </div>
      <aside id="print-summary" className="scroll-mt-32 space-y-4 lg:sticky lg:top-20">
        <div className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-brand-300"><Calculator size={17}/>סה״כ להזמנה כולל מע״מ</h2>
          <output className="my-3 block break-words text-4xl font-bold tabular-nums" aria-live="polite">{ils(out.total)}</output>
          <div className="mb-4 text-sm text-slate-200">{job.quantity} יחידות · {ils(out.unit)} ליחידה</div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-700 pt-4 text-xs text-slate-300">
            {['עלות כוללת','רווח משוער','מחיר לפני מע״מ','מע״מ'].map((label,i)=><div key={label}>{label}
              <b className="mt-1 block text-base text-white">{ils([out.cost,out.profit,out.net,out.tax][i])}</b></div>)}
          </div>
          <button onClick={async()=>setStatus(await copyToClipboard(quote).catch(()=>false)?'המחיר הועתק ללא פירוט עלויות':'ההעתקה נחסמה. אפשר להעתיק מהתצוגה למטה.')}
            className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-300 p-3 text-sm font-bold text-slate-950 hover:bg-brand-200"><Copy size={16}/>העתקת הצעת מחיר ללקוח</button>
          {status && <p role="status" className="mt-2 text-xs">{status}</p>}
          <details className="mt-3 text-xs"><summary className="cursor-pointer">תצוגת ההצעה ללקוח</summary><p className="mt-2 whitespace-pre-line leading-6">{quote}</p></details>
        </div>
        <div className={panel}>
          <h2 className="font-bold">פירוט עלויות להזמנה</h2>
          <div className="my-3 flex items-center gap-2 text-xs text-slate-600"><Clock3 size={15}/>{Math.floor(Math.round(out.duration*60)/60)} שעות ו־{Math.round(out.duration*60)%60} דקות · {+out.grams.toFixed(2)} גרם</div>
          <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-slate-100">{out.costs.map((cost,i)=><div key={i} style={{width:(out.cost?100*cost/out.cost:0)+'%',background:colors[i]}}/>)}</div>
          {out.costs.map((cost,i)=><div key={i} className="mt-2 flex items-center gap-2 text-sm text-slate-700"><span className="h-2.5 w-2.5 rounded-full" style={{background:colors[i]}}/>{labels[i]}<b className="ms-auto tabular-nums">{ils(cost)}</b></div>)}
        </div>
      </aside>
    </div>
  </div>;
}
