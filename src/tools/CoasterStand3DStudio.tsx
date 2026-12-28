import { useEffect, useMemo, useState } from 'react';
import { Flower2 } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  Export3DButtons,
  FilamentSwatchPicker,
  Metrics3DBar,
  Slider3D,
} from '../components/Studio3DControls';
import {
  buildCoasterStand3DParts,
  type CoasterOutline,
  type CoasterStand3DConfig,
  type CoasterStandMode,
  type MandalaPattern,
} from '../lib/coaster3d';
import { computeMeshMetrics, type MeshPart3D } from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';

const PATTERNS: Array<{ id: MandalaPattern; label: string }> = [
  { id: 'star-lattice', label: 'מגן דוד שזור' },
  { id: 'moroccan-star', label: 'כוכב מרוקאי 8' },
  { id: 'sacred-petals', label: 'מנדלת לוטוס' },
  { id: 'hebrew-medallion', label: 'מדליון עברי' },
];

const OUTLINES: Array<{ id: CoasterOutline; label: string }> = [
  { id: 'circle', label: 'עגול' },
  { id: 'hexagon', label: 'משושה' },
  { id: 'octagon', label: 'מתומן' },
];

export function CoasterStand3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<CoasterStand3DConfig>({
    mode: 'mandala-coaster',
    outline: 'octagon',
    pattern: 'moroccan-star',
    diameterMm: 98,
    includeHolder: true,
    standAngleDeg: 64,
    standWidthMm: 82,
    text: 'לחיים',
    fontId: 'david-bold',
    baseColor: '#1E293B',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildCoasterStand3DParts(cfg)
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
      title="תחתיות מנדלה + מעמד טלפון ארגונומי 3D"
      subtitle="תחתיות כוסות עם דפוסי גיאומטריה קדושה/יודאיקה ומעמד אחסון ל-4 תחתיות, או מעמד טלפון עם חריץ טעינה ושם עברי"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <Export3DButtons
          parts={parts}
          toolId="3d-coaster"
          filePrefix={`craft-${cfg.mode}-${cfg.pattern}`}
          modelTitle={`CraftOpen ${cfg.mode}`}
          onToast={showToast}
        />
      }
      metaBar={<Metrics3DBar metrics={metrics} toast={toast} />}
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
              <Flower2 className="h-3.5 w-3.5 text-brand-600" /> מצב עבודה
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {([['mandala-coaster', 'תחתית מנדלה'], ['phone-stand', 'מעמד טלפון 3D']] as Array<[CoasterStandMode, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      mode: id,
                      text: id === 'phone-stand' ? 'השולחן שלי' : 'לחיים',
                    }))
                  }
                  className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                    cfg.mode === id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {cfg.mode === 'mandala-coaster' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">דפוס מנדלה בולט</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PATTERNS.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setCfg((p) => ({ ...p, pattern: pt.id }))}
                      className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                        cfg.pattern === pt.id
                          ? 'border-brand-600 bg-brand-50 text-brand-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">מתאר חיצוני</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {OUTLINES.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setCfg((p) => ({ ...p, outline: o.id }))}
                      className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                        cfg.outline === o.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {cfg.pattern === 'hebrew-medallion' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">כיתוב עברי במרכז</label>
                    <input aria-label="כיתוב עברי במרכז"
                      type="text"
                      value={cfg.text}
                      onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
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

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
                <span>כלול מעמד אחסון ל-4 תחתיות</span>
                <input
                  type="checkbox"
                  checked={cfg.includeHolder}
                  onChange={(e) => setCfg((p) => ({ ...p, includeHolder: e.target.checked }))}
                  className="accent-brand-600"
                />
              </label>

              <Slider3D label="קוטר תחתית" value={cfg.diameterMm} min={86} max={118} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, diameterMm: v }))} />
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">שם / כיתוב בגב המעמד</label>
                <input aria-label="שם / כיתוב בגב המעמד"
                  type="text"
                  value={cfg.text}
                  onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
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
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <Slider3D label="רוחב מעמד" value={cfg.standWidthMm} min={68} max={126} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, standWidthMm: v }))} />
                <Slider3D label="זווית צפייה" value={cfg.standAngleDeg} min={56} max={74} step={2} unit="°" onChange={(v) => setCfg((p) => ({ ...p, standAngleDeg: v }))} />
              </div>
            </>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <FilamentSwatchPicker label="צבע גוף (פילמנט 1)" value={cfg.baseColor} onChange={(hex) => setCfg((p) => ({ ...p, baseColor: hex }))} />
            <FilamentSwatchPicker label="צבע מנדלה / טקסט (פילמנט 2)" value={cfg.accentColor} onChange={(hex) => setCfg((p) => ({ ...p, accentColor: hex }))} />
          </div>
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
