import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, CircleHelp, RotateCcw, XCircle } from 'lucide-react';
import {
  DEFAULT_PRINT_PRICING,
  PRINT_PRICING_LIMITS,
  VAT_PCT,
  calculatePrintPricing,
  clampPrintField,
  outcomeAtPrice,
  restorePrintPricing,
  type CheckStatus,
  type PrintPricingInputs,
  type Verdict,
} from '../lib/printSellability';

const STORAGE_KEY = 'craftopen_print_calculator_v1';

type NumericKey = {
  [K in keyof PrintPricingInputs]: PrintPricingInputs[K] extends number ? K : never;
}[keyof PrintPricingInputs];

const MATERIALS = [
  { name: 'PLA', price: 80 },
  { name: 'PETG', price: 85 },
  { name: 'ASA / ABS', price: 110 },
  { name: 'TPU', price: 130 },
];

const VERDICTS: Record<Verdict, { title: string; text: string; tone: string }> = {
  incomplete: { title: 'חסרים נתונים', text: 'הזינו משקל, זמן הדפסה ומחיר מכירה.', tone: 'text-slate-300' },
  loss: { title: 'הפסד בכל מכירה', text: 'העלו את המחיר או הוזילו את הייצור.', tone: 'text-rose-300' },
  change: { title: 'רווחי, אבל צריך שינוי', text: 'לפחות בדיקה אחת נכשלה.', tone: 'text-rose-300' },
  caution: { title: 'אפשר למכור, עם הסתייגות', text: 'יש נקודות שכדאי לשפר.', tone: 'text-amber-300' },
  unchecked: { title: 'רווחי, והבדיקה עוד לא הושלמה', text: 'השלימו את הבדיקות החסרות.', tone: 'text-amber-300' },
  good: { title: 'נראה כדאי למכירה', text: 'כל הבדיקות עברו לפי הנתונים שהזנתם.', tone: 'text-emerald-300' },
};

const STATUS: Record<CheckStatus, { icon: typeof CheckCircle2; label: string; tone: string }> = {
  good: { icon: CheckCircle2, label: 'תקין', tone: 'text-emerald-700' },
  warn: { icon: AlertTriangle, label: 'לשיפור', tone: 'text-amber-700' },
  bad: { icon: XCircle, label: 'בעיה', tone: 'text-rose-700' },
  missing: { icon: CircleHelp, label: 'חסר מידע', tone: 'text-slate-500' },
};

function loadSaved(): PrintPricingInputs {
  try {
    return restorePrintPricing(localStorage.getItem(STORAGE_KEY));
  } catch {
    return { ...DEFAULT_PRINT_PRICING };
  }
}


import { initialJob, type Material } from '../lib/printPricing';
import { copyToClipboard } from '../lib/download';

function savedMaterials():Material[]{
  try{
    const items=JSON.parse(localStorage.getItem(STORAGE_KEY+'_colors')||'[]');
    return items.filter((m:Material)=>typeof m?.name==='string'&&[m.grams,m.perKg].every(v=>Number.isFinite(v)&&v>=0&&v<=1e6));
  }catch{return [];}
}

export default function PrintPricing({shared,onBack}:{shared:string|null;onBack:()=>void}){
  const [tab,show]=useState(0);
  const [name,setName]=useState('');
  const [status,message]=useState('');
  const [markup,setMarkup]=useState(false);
  const [additional,colors]=useState<Material[]>(()=>shared?[]:savedMaterials());
  const [input,setInput]=useState(()=>{
    const saved=loadSaved();
    if(!shared)return saved;
    const job=initialJob(shared);
    return {...saved,plateGrams:job.materials[0].grams,plateHours:job.hours,plateMinutes:job.minutes,unitsPerPlate:1,quantity:1,hasSaleRights:false};
  });
  useEffect(()=>{
    message('');
    if(shared)return;
    try{
      localStorage.setItem(STORAGE_KEY,JSON.stringify({...input,hasSaleRights:false}));
      localStorage.setItem(STORAGE_KEY+'_colors',JSON.stringify(additional));
    }catch{message('השמירה בדפדפן חסומה');}
  },[input,additional,shared]);
  const result=useMemo(()=>calculatePrintPricing(input,additional),[input,additional]);
  const update = (patch: Partial<PrintPricingInputs>) => setInput((current) => ({ ...current, ...patch }));
  const field = (key: NumericKey, label: string, unit: string, hint?: string) => (
    <NumberField
      label={label}
      unit={unit}
      hint={hint}
      value={input[key]}
      min={PRINT_PRICING_LIMITS[key]?.[0] ?? 0}
      max={PRINT_PRICING_LIMITS[key]?.[1]}
      onChange={(value) => update({ [key]: clampPrintField(key, value) })}
    />
  );

  const { outcome, verdict } = result;
  const verdictView = VERDICTS[verdict];
  const profitTone = outcome.profit > 0 ? 'text-emerald-400' : 'text-rose-300';

  const recommendedRounded=result.recommendedPrice===null?null:Math.ceil(result.recommendedPrice*100-1e-8)/100;
  const q=input.quantity;
  const total=Math.round(q*input.sellingPrice*100)/100;
  const net=Math.round(outcome.netRevenue*q*100)/100;
  const ils=(v:number)=>v.toFixed(2)+' ₪';
  const quote=[name.trim()||'הצעת מחיר להדפסת תלת־ממד',q+' יחידות × '+ils(input.sellingPrice),
    ...(input.vatRegistered?['לפני מע״מ '+ils(net),'מע״מ ('+input.vatRate+'%) '+ils(total-net)]:[]),
    'סה״כ לתשלום '+ils(total)].join('\n');

  const scenarios = [
    { label: 'מחיר איזון (ללא רווח)', price: result.breakEvenPrice },
    { label: `ליעד של ${input.targetMarginPct}% רווח`, price: result.recommendedPrice },
    { label: 'המחיר שלכם', price: input.sellingPrice, current: true },
    ...(input.marketLow > 0 ? [{ label: 'מחיר נמוך בשוק', price: input.marketLow }] : []),
    ...(input.marketHigh > 0 ? [{ label: 'מחיר גבוה בשוק', price: input.marketHigh }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="חזרה לכל הכלים"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <div>

            <h1 className="text-2xl font-bold">תמחור הדפסות תלת־ממד וכדאיות מכירה</h1>
            <p className="text-sm text-slate-600">פיתוח מדדי הכדאיות בשיתוף <a className="underline" href="https://github.com/AlexRudyak">Alexander Rudyak</a> · <a className="underline" href="#/contributors">התורמים לפרויקט</a></p>
          </div>
        </div>
        <button
          type="button"

          onClick={()=>{setInput({...DEFAULT_PRINT_PRICING});colors([]);setName('');show(0);}}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> חזרה לערכי הדוגמה
        </button>
      </div>


      {shared&&<p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm">משקל וזמן מהמחולל הם אומדן ליחידה. עדכנו לפי הסלייסר. ההגדרות כאן זמניות.</p>}
      <div className="mb-4 flex gap-1 rounded-xl bg-slate-100 p-1">
        {['תמחור והצעה','עלויות מתקדמות','כדאיות עסקית'].map((label,i)=>
          <button key={label} aria-pressed={tab===i} onClick={()=>show(i)} className={'flex-1 rounded-lg px-1 py-3 text-sm font-bold cursor-pointer '+(tab===i?'bg-slate-900 text-white':'hover:bg-white')}>{label}</button>)}
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="space-y-4">

          {tab===0&&<>
          <Section title="ההדפסה" note="העתיקו את הנתונים של המשטח כולו מתוכנת החיתוך (Slicer), כולל תמיכות וניקוי צבעים.">
            <div className="sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-slate-700">מחיר התחלתי לפי חומר</span>
              <div className="flex flex-wrap gap-2">
                {MATERIALS.map((material) => (
                  <button
                    key={material.name}
                    type="button"
                    onClick={() => update({ spoolPricePerKg: material.price })}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-amber-500 cursor-pointer"
                  >
                    <bdi>{material.name}</bdi> · {material.price} ₪
                  </button>
                ))}
              </div>
            </div>
            {field('spoolPricePerKg', 'מחיר חומר', '₪ לק״ג')}

            {field('plateGrams','משקל החומר הראשון במשטח','גרם')}
            {additional.map((m,i)=>{
              const edit=(patch:Partial<Material>)=>colors(additional.map((v,j)=>j===i?{...v,...patch}:v));
              return <div key={i} className="col-span-full grid grid-cols-2 gap-2">
                <input className="rounded-lg border p-2" aria-label="שם חומר נוסף" placeholder="חומר או צבע" value={m.name} onChange={e=>edit({name:e.target.value})}/>
                <button className="text-red-700" onClick={()=>colors(additional.filter((_,j)=>j!==i))}>הסרת חומר</button>
                <NumberField label="משקל נוסף" unit="גרם" min={0} value={m.grams} onChange={v=>edit({grams:clampPrintField('plateGrams',v)})}/>
                <NumberField label="מחיר חומר נוסף" unit="₪ לק״ג" min={0} value={m.perKg} onChange={v=>edit({perKg:clampPrintField('spoolPricePerKg',v)})}/>
              </div>;
            })}
            <button className="col-span-full rounded-xl bg-teal-50 p-2 font-bold text-teal-800" onClick={()=>colors([...additional,{name:'',grams:0,perKg:90}])}>+ הוספת חומר או צבע</button>
            {field('plateHours', 'זמן הדפסה: שעות', 'שעות')}
            {field('plateMinutes', 'זמן הדפסה: דקות', 'דקות')}
            {field('unitsPerPlate', 'יחידות במשטח', 'יח׳')}

            {field('quantity','כמות בהזמנה','יח׳','העלות לפי חלק יחסי של המשטח')}
          </Section>
          <Section title="המכירה">
            <fieldset className="sm:col-span-2">
              <legend className="mb-1 text-xs font-semibold text-slate-700">סוג העסק</legend>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                {[
                  { value: true, label: `עוסק מורשה (מע״מ ${input.vatRate}%)` },
                  { value: false, label: 'עוסק פטור' },
                ].map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={input.vatRegistered === option.value}
                    onClick={() => update({ vatRegistered: option.value })}
                    className={`rounded-lg px-2 py-2 text-xs font-bold cursor-pointer ${
                      input.vatRegistered === option.value ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {input.vatRegistered
                  ? 'הזינו עלויות לפני מע״מ, ומחירי מכירה כולל מע״מ.'
                  : 'הזינו עלויות כולל מע״מ, כפי ששילמתם.'}
              </p>
            </fieldset>

            {input.vatRegistered&&field('vatRate','מע״מ','%')}
            {field('sellingPrice','מחיר מכירה ליחידה','₪','זהו המחיר בהצעה ללקוח')}
            <div className="col-span-full flex gap-2">
              <button className="underline" onClick={()=>setMarkup(!markup)}>{markup?'מעבר ליעד שולי רווח':'מעבר לתוספת על העלות'}</button>
            </div>
            {markup?<NumberField label="יעד תוספת על העלות לפני עמלות" unit="%" min={0} max={900}
              value={+(100*input.targetMarginPct/(100-input.targetMarginPct)).toFixed(2)}
              onChange={v=>{const n=Math.max(0,Math.min(900,v));update({targetMarginPct:100*n/(100+n)});}}/>:field('targetMarginPct','יעד שולי רווח','%')}
            <p className="text-xs">יעד שולי רווח {input.targetMarginPct.toFixed(2)}% · תוספת {(100*input.targetMarginPct/(100-input.targetMarginPct)).toFixed(2)}% על העלות ללא עמלות. המחיר המומלץ מפצה גם על עמלות.</p>
          </Section></>}
          {tab===1&&<>
          <Section title="זמן ותקלות">
            {field('printHourRate', 'תעריף לשעת הדפסה', '₪ לשעה', 'מעבר לחשמל ולשחיקת המדפסת')}
            {field('failurePct', 'הדפסות שנכשלות', '%')}
          </Section>

          <Section title="המדפסת">
            {field('printerPrice', 'מחיר המדפסת', '₪')}
            {field('printerLifeHours', 'אורך חיים משוער', 'שעות')}
            {field('powerWatts', 'צריכת חשמל ממוצעת', 'ואט')}
            {field('electricityPerKwh', 'מחיר חשמל', '₪ לקוט״ש')}
            {field('maintenancePerHour', 'תחזוקה וחלפים', '₪ לשעה')}
          </Section>

          <Section title="עבודה ותוספות">
            {field('setupMinutesPerPlate', 'הכנה ופינוי למשטח', 'דקות')}
            {field('laborMinutesPerUnit', 'גימור ואריזה ליחידה', 'דקות')}
            {field('laborRatePerHour', 'שכר עבודה', '₪ לשעה')}
            {field('partsPerUnit', 'חלקים נלווים ליחידה', '₪', 'טבעת, מגנט, נורה')}
            {field('packagingPerUnit', 'אריזה ליחידה', '₪')}
            {field('shippingPerUnit', 'משלוח ליחידה בלבד', '₪')}

            {field('orderSetup','הכנה חד־פעמית להזמנה','דקות')}
            {field('delivery','משלוח להזמנה','₪')}
            {field('feePct', 'עמלת אתר וסליקה', '%')}
            {field('feeFixed', 'עמלה קבועה לעסקה', '₪')}
          </Section>

          </>}
          {tab===2&&<>
          <Section title="השוק והכמות" note="השדות האלה משמשים לבדיקת הכדאיות. השאירו 0 במה שעוד לא ידוע.">
            {field('marketLow', 'מחיר נמוך של מוצר דומה', '₪')}
            {field('marketHigh', 'מחיר גבוה של מוצר דומה', '₪')}
            {field('monthlyDemand', 'מכירות צפויות בחודש', 'יח׳')}
            {field('fixedMonthlyCosts', 'הוצאות קבועות בחודש', '₪', 'מנויים, דוכן, פרסום')}
            {field('printers', 'מספר מדפסות', '')}
            {field('printHoursPerDay', 'שעות הדפסה ביום', 'שעות')}
            {field('printDaysPerMonth', 'ימי הדפסה בחודש', 'ימים')}
            {field('minProfitPerPrintHour', 'רווח מינימלי לשעת הדפסה', '₪')}
            <label className="flex items-start gap-2.5 text-sm text-slate-700 sm:col-span-2 cursor-pointer">
              <input
                type="checkbox"
                checked={input.hasSaleRights}
                onChange={(event) => update({ hasSaleRights: event.target.checked })}
                className="mt-0.5 h-4 w-4 shrink-0 accent-amber-700"
              />
              הדגם שלי, או שיש לי רישיון שמתיר למכור אותו
            </label>
          </Section>

          </>}
          {tab!==2&&<Section title="הצעת מחיר ללקוח">
            <input className="col-span-full rounded-lg border p-2" placeholder="שם העבודה (רשות)" value={name} onChange={e=>{setName(e.target.value);message('');}}/>
            <p className="col-span-full whitespace-pre-line text-sm">{quote}</p>
            <button disabled={!total} className="rounded-xl bg-teal-700 p-3 text-sm font-bold text-white" onClick={async()=>message(await copyToClipboard(quote).catch(()=>false)?'ההצעה הועתקה':'אפשר להעתיק את הטקסט ידנית')}>העתקת הצעת מחיר ללקוח</button>
            <span role="status">{status}</span>
            <a href="#/workshop" className="underline">תמחור לייזר</a>
          </Section>}
        </div>

        <div className="space-y-4">
          <section aria-label="תוצאה" className="rounded-2xl bg-slate-900 p-6 text-white shadow-md">

            <p className="mb-2 text-sm text-teal-200">סה״כ להזמנה {ils(total)} · רווח משוער {ils(outcome.profit*q)}</p>
            <h2 className={`text-xl font-bold ${verdictView.tone}`} aria-live="polite">{verdictView.title}</h2>
            <p className="mt-0.5 text-sm text-slate-300">{verdictView.text}</p>

            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-slate-700 pt-5">
              <Stat label="עלות ליחידה"><Money value={result.unitCost} /></Stat>
              <Stat label="רווח ליחידה" tone={profitTone}><Money value={outcome.profit} /></Stat>
              <Stat label="שולי רווח" tone={profitTone}><span dir="ltr">{outcome.marginPct.toFixed(0)}%</span></Stat>
              <Stat label="רווח לשעת הדפסה" tone={profitTone}><Money value={result.profitPerPrintHour} /></Stat>
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700 pt-5">
              {recommendedRounded === null ? (
                <p className="text-sm text-rose-300">אי אפשר להגיע ליעד הרווח עם העמלות האלה, בשום מחיר.</p>
              ) : (
                <>
                  <div>
                    <div className="text-xs font-semibold text-amber-400">
                      מחיר מומלץ ליעד שלכם{input.vatRegistered ? ' (כולל מע״מ)' : ''}
                    </div>
                    <div className="text-3xl font-bold tabular-nums"><Money value={recommendedRounded} /></div>
                  </div>
                  <button
                    type="button"
                    disabled={input.sellingPrice === recommendedRounded}
                    onClick={() => update({ sellingPrice: recommendedRounded })}
                    className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-default disabled:bg-slate-700 disabled:text-slate-300 cursor-pointer"
                  >
                    {input.sellingPrice === recommendedRounded ? 'זה המחיר שלכם' : 'השתמשו במחיר הזה'}
                  </button>
                </>
              )}
            </div>
          </section>

          {tab===2&&<>
          <Panel title="בדיקת כדאיות למכירה">
            <ul className="divide-y divide-slate-100">
              {result.checks.map((check) => {
                const status = STATUS[check.status];
                const Icon = status.icon;
                return (
                  <li key={check.id} className="flex items-start gap-3 px-4 py-3">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${status.tone}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-bold text-slate-900">{check.title}</span>
                        <span className={`text-xs font-semibold ${status.tone}`}>{status.label}</span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{check.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="השוואת מחירים">
            <table className="w-full text-right text-xs">
              <thead className="text-slate-500">
                <tr className="border-b border-slate-100">
                  <th scope="col" className="px-4 py-2">תרחיש</th>
                  <th scope="col" className="px-2 py-2">מחיר</th>
                  <th scope="col" className="px-2 py-2">רווח</th>
                  <th scope="col" className="px-4 py-2">שוליים</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {scenarios.map((row) => {
                  const at = row.price === null ? null : outcomeAtPrice(input, result.unitCost, row.price);
                  // Avoid "-0.00" at the break-even price
                  const profit = at && Math.abs(at.profit) < 0.005 ? 0 : at?.profit ?? 0;
                  return (
                    <tr key={row.label} className={'current' in row ? 'bg-amber-50 font-bold' : ''}>
                      <th scope="row" className="px-4 py-2 font-semibold text-slate-900">{row.label}</th>
                      {at ? (
                        <>
                          <td className="px-2 py-2"><Money value={at.price} /></td>
                          <td className={`px-2 py-2 ${profit < 0 ? 'text-rose-700' : ''}`}><Money value={profit} /></td>
                          <td className="px-4 py-2"><span dir="ltr">{profit === 0 ? 0 : at.marginPct.toFixed(0)}%</span></td>
                        </>
                      ) : (
                        <td colSpan={3} className="px-2 py-2 text-slate-500">לא ניתן להשגה</td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>

          <Panel title="תמונה חודשית">
            <dl className="grid grid-cols-2 gap-4 p-4 text-slate-900">
              <Stat light label="כושר ייצור">{result.monthlyCapacity.toLocaleString('en-US')} יח׳</Stat>
              <Stat light label="מכירות אפשריות">
                {result.monthlySales === null ? '—' : `${result.monthlySales.toLocaleString('en-US')} יח׳`}
              </Stat>
              <Stat light label="רווח חודשי" tone={(result.monthlyProfit ?? 0) < 0 ? 'text-rose-700' : ''}>
                {result.monthlyProfit === null ? '—' : <Money value={result.monthlyProfit} digits={0} />}
              </Stat>
              <Stat light label="לכיסוי הוצאות קבועות">
                {result.unitsToCoverFixed === null ? '—' : `${result.unitsToCoverFixed.toLocaleString('en-US')} יח׳`}
              </Stat>
            </dl>
          </Panel>

          </>}
          <Panel title="ממה מורכבת העלות">
            <ul className="space-y-3 p-4">
              {result.costs.map((cost) => {
                const share = result.unitCost > 0 ? (cost.amount / result.unitCost) * 100 : 0;
                return (
                  <li key={cost.id}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700">{cost.label}</span>
                      <span className="tabular-nums text-slate-900"><Money value={cost.amount} /></span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-amber-600" style={{ width: `${share}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <p className="text-xs leading-relaxed text-slate-500">
            ערכי הדוגמה הם הערכות, ולכן כדאי להחליף אותם בנתונים שלכם. הרווח מחושב אחרי שכר העבודה ותעריף שעות ההדפסה שהזנתם, ולפני מס הכנסה
            וביטוח לאומי. הבדיקה משווה את הנתונים שהזנתם ואינה חוזה ביקוש. העלויות הקבועות החודשיות מנוכות רק מהרווח החודשי. בפעילות חודשית מניחים הזמנות בגודל שהזנתם.
          </p>
        </div>
      </div>
    </div>
  );
}

function Money({ value, digits = 2 }: { value: number; digits?: number }) {
  const text = value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return <span dir="ltr" className="whitespace-nowrap">₪ {text}</span>;
}

function Stat({ label, tone = '', light, children }: { label: string; tone?: string; light?: boolean; children: ReactNode }) {
  return (
    <div>
      <dt className={`text-xs ${light ? 'text-slate-500' : 'text-slate-400'}`}>{label}</dt>
      <dd className={`mt-0.5 font-bold tabular-nums ${light ? 'text-base' : 'text-2xl'} ${tone}`}>{children}</dd>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <h2 className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700">{title}</h2>
      {children}
    </section>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {note && <p className="mt-1 text-xs leading-relaxed text-slate-500">{note}</p>}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

interface NumberFieldProps {
  label: string;
  unit: string;
  hint?: string;
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
}

/** Keeps the typed text while editing, so a field can be cleared before a new number is entered. */
function NumberField({ label, unit, hint, value, min, max, onChange }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-700">
        {label}{unit && <span className="font-normal text-slate-500"> ({unit})</span>}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step="any"
        min={min}
        max={max}
        value={draft ?? value}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => {
          setDraft(event.target.value);
          onChange(parseFloat(event.target.value) || 0);
        }}
        onBlur={() => setDraft(null)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200"
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}
