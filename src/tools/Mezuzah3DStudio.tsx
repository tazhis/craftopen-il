import { useEffect, useMemo, useState } from 'react';
import { Download, Layers } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  KLAF_PRESETS,
  buildMezuzah3DParts,
  type Mezuzah3DConfig,
  type MezuzahStyle,
} from '../lib/mezuzah3d';
import {
  FILAMENT_SWATCHES,
  computeMeshMetrics,
  exportBinaryStl,
  exportMultiColor3mf,
  type MeshPart3D,
} from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';
import { downloadBinaryFile, slugifyFilename } from '../lib/download';
import { trackDownload } from '../lib/analytics';

const STYLES: Array<{ id: MezuzahStyle; label: string }> = [
  { id: 'arched', label: 'קשת קלאסית' },
  { id: 'modern', label: 'מודרני' },
  { id: 'fluted', label: 'גלי מפוסל' },
  { id: 'jerusalem', label: 'שער ירושלים' },
];

export function Mezuzah3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<Mezuzah3DConfig>({
    presetId: '12cm',
    klafLengthMm: 120,
    scrollDiameterMm: 14,
    wallThicknessMm: 2.6,
    style: 'arched',
    showShin: true,
    bottomText: '',
    fontId: 'david-bold',
    addScrewTabs: true,
    baseColor: '#F8FAFC',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildMezuzah3DParts(cfg)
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
      title="בית מזוזה תלת-ממד לפי גודל קלף"
      subtitle="חלל פנימי חלול ומדויק לגודל הקלף, מודפס שטוח ללא תמיכות, עם לשוניות בורג ואות ש׳ בולטת ב-3MF צבעוני"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={() => {
              const data = exportMultiColor3mf(parts, `Mezuzah ${cfg.klafLengthMm}mm`);
              downloadBinaryFile(data, `${slugifyFilename(`mezuzah-${cfg.klafLengthMm}mm`)}.3mf`, 'model/3mf');
              trackDownload('3d-mezuzah', '3mf');
              showToast('קובץ 3MF צבעוני ירד בהצלחה!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" /> 3MF צבעוני
          </button>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={() => {
              downloadBinaryFile(exportBinaryStl(parts), `${slugifyFilename(`mezuzah-${cfg.klafLengthMm}mm`)}.stl`, 'model/stl');
              trackDownload('3d-mezuzah', 'stl');
              showToast('קובץ STL ירד בהצלחה!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> STL
          </button>
        </>
      }
      metaBar={
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span><strong>מידות:</strong> {metrics.widthMm}×{metrics.depthMm}×{metrics.heightMm} מ״מ</span>
          <span><strong>הערכת PLA:</strong> ~{metrics.estGramsPla} גרם</span>
          <span><strong>זמן משוער:</strong> ~{metrics.estMinutes} דק׳</span>
          {toast && <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-white">{toast}</span>}
        </div>
      }
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">גודל קלף</label>
            <select
              value={cfg.presetId}
              onChange={(e) => {
                const preset = KLAF_PRESETS.find((k) => k.id === e.target.value);
                if (!preset) return;
                setCfg((p) => ({
                  ...p,
                  presetId: preset.id,
                  klafLengthMm: preset.klafLengthMm,
                  scrollDiameterMm: preset.scrollDiameterMm,
                }));
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {KLAF_PRESETS.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="mb-1 block text-slate-600">אורך קלף (מ״מ)</label>
              <input type="number" min={70} max={220} value={cfg.klafLengthMm} onChange={(e) => setCfg((p) => ({ ...p, presetId: 'custom', klafLengthMm: Number(e.target.value) || 120 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-slate-600">קוטר קלף (מ״מ)</label>
              <input type="number" min={10} max={22} value={cfg.scrollDiameterMm} onChange={(e) => setCfg((p) => ({ ...p, presetId: 'custom', scrollDiameterMm: Number(e.target.value) || 14 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 tabular-nums" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">עיצוב גוף המזוזה</label>
            <div className="grid grid-cols-2 gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      style: s.id,
                      addTrimBands: s.id === 'jerusalem' ? true : p.addTrimBands,
                    }))
                  }
                  className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                    cfg.style === s.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800">
            <label className="flex cursor-pointer items-center justify-between">
              <span>אות ש׳ בולטת למעלה</span>
              <input type="checkbox" checked={cfg.showShin} onChange={(e) => setCfg((p) => ({ ...p, showShin: e.target.checked }))} className="accent-amber-600" />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>לשוניות הברגה (חורי 3.3 מ״מ)</span>
              <input type="checkbox" checked={cfg.addScrewTabs} onChange={(e) => setCfg((p) => ({ ...p, addScrewTabs: e.target.checked }))} className="accent-amber-600" />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>פסי עיטור זהב עליון/תחתון</span>
              <input type="checkbox" checked={Boolean(cfg.addTrimBands)} onChange={(e) => setCfg((p) => ({ ...p, addTrimBands: e.target.checked }))} className="accent-amber-600" />
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">שם משפחה בתחתית (אופציונלי)</label>
            <input type="text" value={cfg.bottomText} onChange={(e) => setCfg((p) => ({ ...p, bottomText: e.target.value }))} placeholder="למשל: כהן" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          </div>

          <select value={cfg.fontId} onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
            {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div>
              <div className="mb-1 text-[11px] font-bold text-slate-700">צבע גוף</div>
              <div className="flex flex-wrap gap-1.5">
                {FILAMENT_SWATCHES.map((sw) => (
                  <button key={sw.id} type="button" title={sw.label} onClick={() => setCfg((p) => ({ ...p, baseColor: sw.hex }))} className={`h-6 w-6 rounded-full border-2 cursor-pointer ${cfg.baseColor.toUpperCase() === sw.hex.toUpperCase() ? 'border-amber-600 scale-110' : 'border-slate-300'}`} style={{ backgroundColor: sw.hex }} />
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1 text-[11px] font-bold text-slate-700">צבע ש׳ וטקסט</div>
              <div className="flex flex-wrap gap-1.5">
                {FILAMENT_SWATCHES.map((sw) => (
                  <button key={sw.id} type="button" title={sw.label} onClick={() => setCfg((p) => ({ ...p, accentColor: sw.hex }))} className={`h-6 w-6 rounded-full border-2 cursor-pointer ${cfg.accentColor.toUpperCase() === sw.hex.toUpperCase() ? 'border-amber-600 scale-110' : 'border-slate-300'}`} style={{ backgroundColor: sw.hex }} />
                ))}
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-950">
            הדפסה מומלצת: <strong>ללא תמיכות</strong> עם גב המזוזה על המשטח, שכבה 0.16–0.20 מ״מ ו-3 קירות.
          </p>
        </div>
      }
      canvas={() => (
        <div className="h-full w-full min-h-[480px]">
          <Viewport3D parts={parts} bedSizeMm={220} />
        </div>
      )}
    />
  );
}
