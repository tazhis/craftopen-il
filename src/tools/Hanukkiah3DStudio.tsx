import { useEffect, useMemo, useState } from 'react';
import { Flame, AlertTriangle } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  Export3DButtons,
  FilamentSwatchPicker,
  Metrics3DBar,
  Slider3D,
} from '../components/Studio3DControls';
import {
  buildHanukkiah3DParts,
  type Hanukkiah3DConfig,
  type HanukkiahCandleType,
  type HanukkiahStyle,
} from '../lib/hanukkiah3d';
import { computeMeshMetrics, type MeshPart3D } from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';

const STYLES: Array<{ id: HanukkiahStyle; label: string }> = [
  { id: 'jerusalem-arches', label: 'שער ירושלים' },
  { id: 'modern-waves', label: 'גלים מודרניים' },
  { id: 'temple-menorah', label: 'מנורה קלאסית' },
];

const CANDLE_TYPES: Array<{ id: HanukkiahCandleType; label: string; minW: number }> = [
  { id: 'standard', label: 'נרות רגילים (10 מ״מ)', minW: 205 },
  { id: 'oil-cup', label: 'כוסיות שמן (17 מ״מ)', minW: 235 },
  { id: 'tealight', label: 'נרוני LED (40 מ״מ)', minW: 400 },
];

const INSCRIPTION_PRESETS = ['נס גדול היה פה', 'הנרות הללו קודש הם', 'חנוכה שמח', 'משפחת כהן'];

export function Hanukkiah3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<Hanukkiah3DConfig>({
    style: 'jerusalem-arches',
    candleType: 'standard',
    widthMm: 215,
    heightMm: 78,
    shamashLiftMm: 18,
    text: 'נס גדול היה פה',
    fontId: 'david-bold',
    baseColor: '#1E293B',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildHanukkiah3DParts(cfg)
        .then((next) => {
          if (cancelled) {
            disposeParts(next);
            return;
          }
          setParts((prev) => {
            disposeParts(prev);
            return next;
          });
        })
        .catch((err) => console.error(err));
    }, 90);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cfg]);

  useEffect(() => () => setParts((prev) => { disposeParts(prev); return []; }), []);

  const metrics = useMemo(() => computeMeshMetrics(parts), [parts]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  };

  return (
    <ToolShell
      title="מחולל חנוכייה תלת-ממדית מפוסלת"
      subtitle="3 עיצובים אדריכליים — שער ירושלים, גלים מודרניים וקני מנורה קלאסיים — עם 8 קנים שווים, שמש מוגבה והקדשה בעברית"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <Export3DButtons
          parts={parts}
          toolId="3d-hanukkiah"
          filePrefix={`hanukkiah-${cfg.style}`}
          modelTitle={`Hanukkiah ${cfg.style}`}
          onToast={showToast}
        />
      }
      metaBar={<Metrics3DBar metrics={metrics} toast={toast} />}
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
              <Flame className="h-3.5 w-3.5 text-brand-600" /> סגנון אדריכלי
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, style: s.id }))}
                  className={`rounded-xl border px-3 py-2 text-right text-xs font-bold cursor-pointer ${
                    cfg.style === s.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">סוג קנים / נרות</label>
            <div className="grid grid-cols-1 gap-1.5">
              {CANDLE_TYPES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      candleType: ct.id,
                      widthMm: Math.max(p.widthMm, ct.minW),
                    }))
                  }
                  className={`rounded-lg border px-2.5 py-1.5 text-right text-xs font-semibold cursor-pointer ${
                    cfg.candleType === ct.id
                      ? 'border-brand-600 bg-brand-50 text-brand-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {ct.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">כיתוב בחזית החנוכייה</label>
            <input aria-label="כיתוב בחזית החנוכייה"
              type="text"
              value={cfg.text}
              onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {INSCRIPTION_PRESETS.map((txt) => (
                <button
                  key={txt}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, text: txt }))}
                  className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                >
                  {txt}
                </button>
              ))}
            </div>
          </div>

          <select aria-label="גופן"
            value={cfg.fontId}
            onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {fonts.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
          </select>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <Slider3D label="רוחב כולל" value={cfg.widthMm} min={180} max={420} step={5} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, widthMm: v }))} />
            <Slider3D label="גובה גוף" value={cfg.heightMm} min={55} max={125} step={5} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, heightMm: v }))} />
            <Slider3D label="הגבהת שמש" value={cfg.shamashLiftMm} min={10} max={32} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, shamashLiftMm: v }))} />
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <FilamentSwatchPicker label="צבע גוף החנוכייה" value={cfg.baseColor} onChange={(hex) => setCfg((p) => ({ ...p, baseColor: hex }))} />
            <FilamentSwatchPicker label="צבע קנים, שמש וכיתוב" value={cfg.accentColor} onChange={(hex) => setCfg((p) => ({ ...p, accentColor: hex }))} />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>בטיחות אש:</strong> בהדפסת PLA/PETG השתמשו תמיד בכוסיות מתכת/זכוכית פנימיות או בנרוני LED — לא להניח להבה ישירה על פלסטיק.
            </span>
          </div>
        </div>
      }
      canvas={() => (
        <div className="h-full w-full min-h-[480px]">
          <Viewport3D parts={parts} bedSizeMm={cfg.candleType === 'tealight' ? 420 : 260} />
        </div>
      )}
    />
  );
}
