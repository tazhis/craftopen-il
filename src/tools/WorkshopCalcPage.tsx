import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Flame, RotateCw, Search, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  LASER_SETTINGS_DB,
  calculateJobPricing,
  calculateRotarySetup,
  type PricingInputs,
} from '../lib/laserSettingsData';

type Tab = 'pricing' | 'materials' | 'rotary';

export function WorkshopCalcPage({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('pricing');

  // Pricing inputs (pre-filled with realistic custom Siddur engraving job in ILS)
  const [pricing, setPricing] = useState<PricingInputs>({
    materialCostIls: 0,
    productCostIls: 32,
    packagingCostIls: 5,
    machineMinutes: 8,
    machineRatePerHourIls: 65,
    laborMinutes: 10,
    laborRatePerHourIls: 85,
    wastePct: 5,
    profitMarginPct: 55,
    vatPct: 18,
    quantity: 1,
  });

  const pOut = useMemo(() => calculateJobPricing(pricing), [pricing]);

  // Materials filter
  const [matSearch, setMatSearch] = useState('');
  const [machineFilter, setMachineFilter] = useState<string>('הכל');
  const filteredMaterials = useMemo(() => {
    const q = matSearch.trim().toLowerCase();
    return LASER_SETTINGS_DB.filter((m) => {
      if (machineFilter !== 'הכל' && m.machine !== machineFilter) return false;
      if (!q) return true;
      return m.material.toLowerCase().includes(q) || m.notes.toLowerCase().includes(q) || m.operation.includes(q);
    });
  }, [matSearch, machineFilter]);

  // Rotary calculator
  const [rotMode, setRotMode] = useState<'roller' | 'chuck'>('roller');
  const [objDia, setObjDia] = useState(76);
  const [rollerDia, setRollerDia] = useState(20);
  const [stepsPerRot, setStepsPerRot] = useState(3200);
  const rotOut = useMemo(
    () => calculateRotarySetup(rotMode, objDia, rollerDia, stepsPerRot),
    [rotMode, objDia, rollerDia, stepsPerRot]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">מחשבון סדנה, הגדרות לייזר ו-Rotary</h1>
            <p className="text-sm text-slate-600">תמחור מדויק בשקלים כולל מע״מ 18%, מאגר בטיחות חומרים ומחשבון סיבוב ל-LightBurn</p>
          </div>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button type="button" onClick={() => setTab('pricing')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${tab === 'pricing' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'}`}>
            <Calculator className="h-3.5 w-3.5" /> תמחור לייזר
          </button>
          <button type="button" onClick={() => setTab('materials')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${tab === 'materials' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'}`}>
            <Flame className="h-3.5 w-3.5" /> הגדרות חומרים
          </button>
          <button type="button" onClick={() => setTab('rotary')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${tab === 'rotary' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'}`}>
            <RotateCw className="h-3.5 w-3.5" /> מחשבון Rotary
          </button>
        </div>
      </div>

      <a href="#/print-pricing" className="mb-4 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">מחשבון תמחור הדפסות תלת־ממד ←</a>
      {/* TAB 1: PRICING */}
      {tab === 'pricing' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-2">
            <NumInput label="עלות מוצר בסיס (למשל סידור ריק, ₪)" value={pricing.productCostIls} onChange={(v) => setPricing((p) => ({ ...p, productCostIls: v }))} />
            <NumInput label="חומר גלם נוסף / לוח (₪)" value={pricing.materialCostIls} onChange={(v) => setPricing((p) => ({ ...p, materialCostIls: v }))} />
            <NumInput label="אריזה ושקית מתנה (₪)" value={pricing.packagingCostIls} onChange={(v) => setPricing((p) => ({ ...p, packagingCostIls: v }))} />
            <NumInput label="בלאי / פחת (%)" value={pricing.wastePct} onChange={(v) => setPricing((p) => ({ ...p, wastePct: v }))} />
            <NumInput label="זמן מכונה ליחידה (דקות)" value={pricing.machineMinutes} onChange={(v) => setPricing((p) => ({ ...p, machineMinutes: v }))} />
            <NumInput label="עלות שעת מכונה (₪)" value={pricing.machineRatePerHourIls} onChange={(v) => setPricing((p) => ({ ...p, machineRatePerHourIls: v }))} />
            <NumInput label="זמן עבודה ועיצוב (דקות)" value={pricing.laborMinutes} onChange={(v) => setPricing((p) => ({ ...p, laborMinutes: v }))} />
            <NumInput label="תעריף עבודה לשעה (₪)" value={pricing.laborRatePerHourIls} onChange={(v) => setPricing((p) => ({ ...p, laborRatePerHourIls: v }))} />
            <NumInput label="תוספת לעלות לפני הנחה (%)" value={pricing.profitMarginPct} onChange={(v) => setPricing((p) => ({ ...p, profitMarginPct: v }))} />
            <NumInput label="מע״מ (%)" value={pricing.vatPct} onChange={(v) => setPricing((p) => ({ ...p, vatPct: v }))} />
            <NumInput label="כמות בהזמנה (יחידות)" value={pricing.quantity} onChange={(v) => setPricing((p) => ({ ...p, quantity: Math.max(1, Math.round(v)) }))} />
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-md">
              <div className="text-xs font-semibold text-amber-400">מחיר ליחידה אחרי {pOut.discountPct}% הנחה (כולל מע״מ {pricing.vatPct}%)</div>
              <div className="mt-1 text-4xl font-bold tabular-nums">
                {pOut.priceWithVatUnit.toFixed(2)} ₪
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-700 pt-4 text-xs">
                <div>
                  <span className="text-slate-400">עלות ייצור ישירה:</span>
                  <div className="font-bold tabular-nums text-white">{pOut.directCostUnit.toFixed(2)} ₪</div>
                </div>
                <div>
                  <span className="text-slate-400">מחיר לפני מע״מ:</span>
                  <div className="font-bold tabular-nums text-white">{pOut.priceBeforeVatUnit.toFixed(2)} ₪</div>
                </div>
                <div>
                  <span className="text-slate-400">רווח משוער ליחידה:</span>
                  <div className="font-bold tabular-nums text-emerald-400">{pOut.profitUnit.toFixed(2)} ₪</div>
                </div>
                <div>
                  <span className="text-slate-400">סה״כ הזמנה ({pricing.quantity}):</span>
                  <div className="font-bold tabular-nums text-amber-300">{pOut.totalOrderWithVat.toFixed(2)} ₪</div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700">
                מדרגות כמות · ההנחה מוגבלת למחיר העלות
              </div>
              <table className="w-full text-right text-xs">
                <thead className="text-slate-500">
                  <tr className="border-b border-slate-100">
                    <th className="px-4 py-2">כמות</th>
                    <th className="px-4 py-2">הנחה</th>
                    <th className="px-4 py-2">ליחידה (כולל מע״מ)</th>
                    <th className="px-4 py-2">סה״כ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {pOut.tiers.map((t) => (
                    <tr key={t.qty}>
                      <td className="px-4 py-2 font-bold text-slate-900">{t.qty} יח׳</td>
                      <td className="px-4 py-2 text-emerald-700"><span dir="ltr" className="inline-block">{t.discountPct > 0 ? `-${t.discountPct}%` : '—'}</span></td>
                      <td className="px-4 py-2">{t.unitPriceVat.toFixed(2)} ₪</td>
                      <td className="px-4 py-2 font-semibold">{t.totalVat.toFixed(2)} ₪</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MATERIALS DB */}
      {tab === 'materials' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input aria-label="חיפוש חומר"
                type="search"
                value={matSearch}
                onChange={(e) => setMatSearch(e.target.value)}
                placeholder="חפשו חומר (למשל: דמוי עור, דיקט, אקריליק, PVC)..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm"
              />
            </div>
            <select aria-label="סינון לפי מכונה"
              value={machineFilter}
              onChange={(e) => setMachineFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="הכל">כל המכונות</option>
              <option value="דיודה 10W">דיודה 10W</option>
              <option value="דיודה 20W">דיודה 20W</option>
              <option value="CO2 40W">CO2 40W</option>
              <option value="CO2 60W">CO2 60W</option>
              <option value="Fiber / MOPA">Fiber / MOPA</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">חומר</th>
                    <th className="px-3 py-3">פעולה</th>
                    <th className="px-3 py-3">עובי</th>
                    <th className="px-3 py-3">מכונה</th>
                    <th className="px-3 py-3">עוצמה</th>
                    <th className="px-3 py-3">מהירות (מ״מ/ש)</th>
                    <th className="px-3 py-3">בטיחות</th>
                    <th className="px-4 py-3">הערות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMaterials.map((row) => (
                    <tr key={row.id} className={row.safety === 'danger' ? 'bg-rose-50/70' : 'hover:bg-slate-50'}>
                      <td className="px-4 py-3 font-bold text-slate-900">{row.material}</td>
                      <td className="px-3 py-3">{row.operation}</td>
                      <td className="px-3 py-3">{row.thicknessMm}</td>
                      <td className="px-3 py-3 font-medium">{row.machine}</td>
                      <td className="px-3 py-3 tabular-nums font-bold"><span dir="ltr" className="inline-block">{row.powerPct}</span></td>
                      <td className="px-3 py-3 tabular-nums"><span dir="ltr" className="inline-block">{row.speedMmS}</span></td>
                      <td className="px-3 py-3">
                        {row.safety === 'safe' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> בטוח
                          </span>
                        )}
                        {row.safety === 'caution' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                            <AlertTriangle className="h-3 w-3" /> זהירות
                          </span>
                        )}
                        {row.safety === 'danger' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800 border border-rose-300">
                            <ShieldAlert className="h-3 w-3" /> סכנה
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            * ערכי פתיחה מומלצים בלבד. מומלץ לבצע בדיקת קו/מטריצה קטנה (Material Test) לפני כל ייצור סדרתי.
          </p>
        </div>
      )}

      {/* TAB 3: ROTARY CALCULATOR */}
      {tab === 'rotary' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button type="button" onClick={() => setRotMode('roller')} className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${rotMode === 'roller' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Roller (גלגלים)</button>
              <button type="button" onClick={() => setRotMode('chuck')} className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${rotMode === 'chuck' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Chuck (פוטר)</button>
            </div>
            <NumInput label="קוטר המוצר / כוס (מ״מ)" value={objDia} onChange={setObjDia} />
            {rotMode === 'roller' && (
              <NumInput label="קוטר גלגלון ה-Roller (מ״מ)" value={rollerDia} onChange={setRollerDia} />
            )}
            <NumInput label="Steps per Rotation (צעדים לסיבוב)" value={stepsPerRot} onChange={setStepsPerRot} />
          </div>

          <div className="flex flex-col justify-center rounded-2xl bg-slate-900 p-6 text-white shadow-md space-y-4">
            <div>
              <div className="text-xs text-amber-400 font-semibold">היקף המוצר (רוחב חריטה מקסימלי)</div>
              <div className="text-3xl font-bold tabular-nums">{rotOut.objectCircumferenceMm.toFixed(1)} מ״מ</div>
            </div>
            <div className="border-t border-slate-700 pt-4">
              <div className="text-xs text-slate-400">מ״מ לסיבוב מלא (mm per rotation)</div>
              <div className="text-2xl font-bold tabular-nums">{rotOut.mmPerRotation.toFixed(1)} מ״מ</div>
            </div>
            {rotMode === 'roller' && (
              <div className="border-t border-slate-700 pt-4">
                <div className="text-xs text-emerald-400">Steps לסיבוב מוצר מותאם</div>
                <div className="text-2xl font-bold tabular-nums">{rotOut.stepsPerRotationAdjusted}</div>
              </div>
            )}
            <p className="rounded-xl bg-slate-800 p-3 text-xs text-slate-300 leading-relaxed">
              {rotOut.note}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function NumInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
      <input
        type="number" aria-label={label} min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0,parseFloat(e.target.value) || 0))}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums outline-none focus:border-amber-600"
      />
    </div>
  );
}
