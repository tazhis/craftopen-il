import { useEffect, useMemo, useState } from 'react';
import { Dices } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  Export3DButtons,
  FilamentSwatchPicker,
  Metrics3DBar,
  Slider3D,
} from '../components/Studio3DControls';
import {
  buildDreidel3DParts,
  type Dreidel3DConfig,
  type DreidelLayout,
  type DreidelStyle,
} from '../lib/dreidel3d';
import { computeMeshMetrics, type MeshPart3D } from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';

const STYLES: Array<{ id: DreidelStyle; label: string }> = [
  { id: 'crown', label: 'כתר מלכותי' },
  { id: 'octagon-spin', label: 'מתומן מאוזן' },
  { id: 'classic', label: 'קלאסי' },
];

export function Dreidel3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<Dreidel3DConfig>({
    style: 'crown',
    layout: 'split-flat',
    letters: ['נ', 'ג', 'ה', 'פ'],
    bodyWidthMm: 36,
    fontId: 'david-bold',
    baseColor: '#1D4ED8',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildDreidel3DParts(cfg)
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

  const updateLetter = (index: number, val: string) => {
    setCfg((p) => {
      const next: [string, string, string, string] = [...p.letters];
      next[index] = val.slice(0, 2);
      return { ...p, letters: next };
    });
  };

  return (
    <ToolShell
      title="מחולל סביבון תלת-ממד מאוזן (נ-ג-ה-פ)"
      subtitle="סביבון מאוזן עם חוד סיבוב מדויק, 4 אותיות עבריות בולטות ומצב הדפסה מפוצל ללא תמיכות (Split-Flat Snap-Fit)"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <Export3DButtons
          parts={parts}
          toolId="3d-dreidel"
          filePrefix={`dreidel-${cfg.letters.join('')}`}
          modelTitle="CraftOpen Dreidel"
          onToast={showToast}
        />
      }
      metaBar={<Metrics3DBar metrics={metrics} toast={toast} />}
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
              <Dices className="h-3.5 w-3.5 text-amber-600" /> פריסת הדפסה
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {([['split-flat', 'מפוצל (ללא תמיכות!)'], ['assembled', 'מורכב לתצוגה']] as Array<[DreidelLayout, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, layout: id }))}
                  className={`rounded-lg border py-2 text-[11px] font-bold cursor-pointer ${
                    cfg.layout === id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">עיצוב גוף</label>
            <div className="grid grid-cols-3 gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, style: s.id }))}
                  className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                    cfg.style === s.id
                      ? 'border-amber-600 bg-amber-50 text-amber-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700">
              <span>4 האותיות על הדפנות</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, letters: ['נ', 'ג', 'ה', 'פ'] }))}
                  className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900 cursor-pointer"
                >
                  ישראל (נ-ג-ה-פ)
                </button>
                <button
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, letters: ['נ', 'ג', 'ה', 'ש'] }))}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 cursor-pointer"
                >
                  חו״ל (נ-ג-ה-ש)
                </button>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {cfg.letters.map((ch, idx) => (
                <input aria-label="אות לפאת הסביבון"
                  key={idx}
                  type="text"
                  maxLength={2}
                  value={ch}
                  onChange={(e) => updateLetter(idx, e.target.value)}
                  className="rounded-lg border border-slate-300 py-2 text-center text-base font-bold"
                />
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

          <div className="border-t border-slate-100 pt-3">
            <Slider3D label="רוחב גוף הסביבון" value={cfg.bodyWidthMm} min={26} max={54} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, bodyWidthMm: v }))} />
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <FilamentSwatchPicker label="צבע גוף (פילמנט 1)" value={cfg.baseColor} onChange={(hex) => setCfg((p) => ({ ...p, baseColor: hex }))} />
            <FilamentSwatchPicker label="צבע אותיות, כתר וידית (פילמנט 2)" value={cfg.accentColor} onChange={(hex) => setCfg((p) => ({ ...p, accentColor: hex }))} />
          </div>

          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
            במצב <strong>מפוצל (ללא תמיכות)</strong> הגוף מודפס הפוך על כתף שטוחה עם החוד כלפי מעלה (45°), והידית נכנסת בלחץ/טיפת דבק עם פין מרכוז!
          </p>
        </div>
      }
      canvas={() => (
        <div className="h-full w-full min-h-[480px]">
          <Viewport3D parts={parts} bedSizeMm={180} />
        </div>
      )}
    />
  );
}
