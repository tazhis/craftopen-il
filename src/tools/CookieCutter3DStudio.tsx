import { useEffect, useMemo, useState } from 'react';
import { Cookie, Sparkles } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  Export3DButtons,
  FilamentSwatchPicker,
  Metrics3DBar,
  Slider3D,
} from '../components/Studio3DControls';
import {
  COOKIE_PRESETS,
  COOKIE_SHAPES,
  buildCookieCutter3DParts,
  type CookieCutter3DConfig,
} from '../lib/cookie3d';
import { computeMeshMetrics, type MeshPart3D } from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';

export function CookieCutter3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<CookieCutter3DConfig>({
    shape: 'hamsa',
    sizeMm: 78,
    cutterDepthMm: 14,
    bladeThicknessMm: 0.95,
    includeStamp: true,
    stampText: 'שבת\nשלום',
    mirrorStamp: true,
    fontId: 'rubik-bold',
    fontSizeMm: 11.5,
    cutterColor: '#F472B6',
    stampColor: '#F8FAFC',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildCookieCutter3DParts(cfg)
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
      title="חותכן עוגיות + חותמת בצק בעברית 3D"
      subtitle="סט דו-חלקי מדויק: חותכן עם שפת אחיזה רחבה ולהב חד (0.95 מ״מ) + חותמת פנימית עם היפוך מראה אוטומטי לבצק!"
      badge="ללא תמיכות · 3MF + STL"
      onBack={onBack}
      exports={
        <Export3DButtons
          parts={parts}
          toolId="3d-cookie"
          filePrefix={`cookie-${cfg.shape}-${cfg.stampText}`}
          modelTitle={`Cookie Cutter ${cfg.shape}`}
          onToast={showToast}
        />
      }
      metaBar={
        <Metrics3DBar
          metrics={metrics}
          toast={toast}
          extra={cfg.mirrorStamp ? 'מצב מראה פעיל (קריא על הבצק)' : 'תצוגה רגילה'}
        />
      }
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <div className="mb-1.5 flex items-center gap-1 text-xs font-bold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" /> תבניות לחגים ואירועים
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COOKIE_PRESETS.map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      shape: pr.shape,
                      stampText: pr.text,
                    }))
                  }
                  className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
              <Cookie className="h-3.5 w-3.5 text-amber-600" /> צורת העוגייה
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {COOKIE_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, shape: s.id }))}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-bold cursor-pointer ${
                    cfg.shape === s.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800">
            <label className="flex cursor-pointer items-center justify-between">
              <span>כלול חותמת הטבעה + ידית אחיזה</span>
              <input
                type="checkbox"
                checked={cfg.includeStamp}
                onChange={(e) => setCfg((p) => ({ ...p, includeStamp: e.target.checked }))}
                className="accent-amber-600"
              />
            </label>
            {cfg.includeStamp && (
              <label className="flex cursor-pointer items-center justify-between">
                <span>היפוך מראה אוטומטי (לקריאה על העוגייה)</span>
                <input
                  type="checkbox"
                  checked={cfg.mirrorStamp}
                  onChange={(e) => setCfg((p) => ({ ...p, mirrorStamp: e.target.checked }))}
                  className="accent-amber-600"
                />
              </label>
            )}
          </div>

          {cfg.includeStamp && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">טקסט על החותמת (תומך 2 שורות)</label>
                <textarea aria-label="טקסט על החותמת (תומך 2 שורות)"
                  rows={2}
                  value={cfg.stampText}
                  onChange={(e) => setCfg((p) => ({ ...p, stampText: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold"
                />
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
            </>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <Slider3D label="גודל עוגייה" value={cfg.sizeMm} min={52} max={118} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, sizeMm: v }))} />
            <Slider3D label="עומק חיתוך" value={cfg.cutterDepthMm} min={10} max={20} step={1} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, cutterDepthMm: v }))} />
            <Slider3D label="עובי להב עליון" value={cfg.bladeThicknessMm} min={0.8} max={1.6} step={0.05} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, bladeThicknessMm: v }))} />
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <FilamentSwatchPicker label="צבע חותכן" value={cfg.cutterColor} onChange={(hex) => setCfg((p) => ({ ...p, cutterColor: hex }))} />
            <FilamentSwatchPicker label="צבע חותמת וידית" value={cfg.stampColor} onChange={(hex) => setCfg((p) => ({ ...p, stampColor: hex }))} />
          </div>

          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
            <strong>טיפ אפייה:</strong> להדפיס ב-PETG או PLA בטוח למזון, לשטוף במים פושרים בלבד (לא במדיח), ולקמח קלות לפני הטבעה.
          </p>
        </div>
      }
      canvas={() => (
        <div className="h-full w-full min-h-[480px]">
          <Viewport3D parts={parts} bedSizeMm={240} />
        </div>
      )}
    />
  );
}
