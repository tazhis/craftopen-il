import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Download, Upload, Layers } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  KEYCHAIN_3D_ICONS,
  KEYCHAIN_3D_SHAPES,
  buildKeychain3DParts,
  type Keychain3DConfig,
  type Keychain3DIcon,
} from '../lib/keychain3d';
import {
  FILAMENT_SWATCHES,
  computeMeshMetrics,
  exportBinaryStl,
  exportMultiColor3mf,
  type MeshPart3D,
} from '../lib/export3d';
import { getAllFonts, registerCustomFont, subscribeCustomFonts, type FontSpec } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';
import { downloadBinaryFile, slugifyFilename } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function Keychain3DStudio({ onBack }: { onBack: () => void }) {
  const [fonts, setFonts] = useState<FontSpec[]>(() => getAllFonts());
  const [cfg, setCfg] = useState<Keychain3DConfig>({
    shape: 'pill',
    text: 'יוסף',
    fontId: 'rubik-bold',
    fontSizeMm: 12,
    widthMm: 66,
    heightMm: 26,
    baseThicknessMm: 3.2,
    textHeightMm: 1.4,
    textStyle: 'raised',
    addRim: true,
    rimWidthMm: 2.0,
    holeDiameterMm: 4.5,
    accentIcon: 'star',
    baseColor: '#1E293B',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => subscribeCustomFonts(() => setFonts(getAllFonts())), []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildKeychain3DParts(cfg)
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
    }, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cfg]);

  useEffect(() => {
    return () => {
      setParts((prev) => {
        disposeParts(prev);
        return [];
      });
    };
  }, []);

  const metrics = useMemo(() => computeMeshMetrics(parts), [parts]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 2600);
  };

  const handleExport3mf = () => {
    if (parts.length === 0) return;
    const data = exportMultiColor3mf(parts, `Keychain - ${cfg.text}`);
    downloadBinaryFile(data, `${slugifyFilename(`keychain-3d-${cfg.text}`, 'keychain-3d')}.3mf`, 'model/3mf');
    trackDownload('3d-keychain', '3mf');
    showToast('קובץ 3MF צבעוני ל-Bambu/Orca/Prusa ירד בהצלחה!');
  };

  const handleExportStl = () => {
    if (parts.length === 0) return;
    const stl = exportBinaryStl(parts);
    downloadBinaryFile(stl, `${slugifyFilename(`keychain-3d-${cfg.text}`, 'keychain-3d')}.stl`, 'model/stl');
    trackDownload('3d-keychain', 'stl');
    showToast('קובץ STL מוכן להדפסה ירד בהצלחה!');
  };

  const handleFontUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const spec = await registerCustomFont(file);
      setCfg((p) => ({ ...p, fontId: spec.id }));
      showToast(`הגופן "${spec.label}" נטען!`);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'שגיאה בטעינת גופן');
    }
  };

  return (
    <ToolShell
      title="מחזיק מפתחות תלת-ממד בעברית"
      subtitle="מודל מוכן להדפסה עם חור טבעת אמיתי, מסגרת היקפית וייצוא 3MF צבעוני ישירות ל-Bambu Studio / OrcaSlicer"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={handleExport3mf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" /> הורד 3MF צבעוני
          </button>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={handleExportStl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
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
          {toast && (
            <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-white">
              {toast}
            </span>
          )}
        </div>
      }
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">שם / טקסט בעברית</label>
            <input
              type="text"
              value={cfg.text}
              onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
              placeholder="הקלידו שם..."
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">צורה</label>
            <div className="grid grid-cols-2 gap-1.5">
              {KEYCHAIN_3D_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      shape: s.id,
                      widthMm: s.id === 'star-of-david' || s.id === 'heart' || s.id === 'hamsa' ? 46 : 66,
                      heightMm: s.id === 'star-of-david' || s.id === 'heart' ? 46 : s.id === 'hamsa' ? 54 : s.id === 'bubble' ? 24 : 26,
                    }))
                  }
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                    cfg.shape === s.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  } ${s.id === 'bubble' ? 'col-span-2' : ''}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">אייקון 3D קטן ליד השם</label>
            <div className="flex flex-wrap gap-1.5">
              {KEYCHAIN_3D_ICONS.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, accentIcon: ic.id as Keychain3DIcon }))}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    (cfg.accentIcon ?? 'none') === ic.id
                      ? 'border-amber-600 bg-amber-50 text-amber-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {ic.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">גופן</label>
              <select
                value={cfg.fontId}
                onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">סגנון טקסט</label>
              <select
                value={cfg.textStyle}
                onChange={(e) => setCfg((p) => ({ ...p, textStyle: e.target.value as 'raised' | 'flush' }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="raised">בולט מעל הבסיס</option>
                <option value="flush">שטוח (צבעוני דו-שכבתי)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fontInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-400 bg-amber-50/70 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" /> העלאת גופן אישי (.ttf/.otf)
          </button>
          <input ref={fontInputRef} type="file" accept=".ttf,.otf" className="hidden" onChange={(e) => handleFontUpload(e.target.files?.[0])} />

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <Slider label="רוחב (מ״מ)" value={cfg.widthMm} min={30} max={120} step={2} onChange={(v) => setCfg((p) => ({ ...p, widthMm: v }))} />
            <Slider label="גובה (מ״מ)" value={cfg.heightMm} min={20} max={90} step={2} onChange={(v) => setCfg((p) => ({ ...p, heightMm: v }))} />
            <Slider label="גודל גופן (מ״מ)" value={cfg.fontSizeMm} min={6} max={24} step={0.5} onChange={(v) => setCfg((p) => ({ ...p, fontSizeMm: v }))} />
            <Slider label="עובי בסיס (מ״מ)" value={cfg.baseThicknessMm} min={2.2} max={6} step={0.2} onChange={(v) => setCfg((p) => ({ ...p, baseThicknessMm: v }))} />
            {cfg.textStyle === 'raised' && (
              <Slider label="גובה אותיות (מ״מ)" value={cfg.textHeightMm} min={0.6} max={3} step={0.2} onChange={(v) => setCfg((p) => ({ ...p, textHeightMm: v }))} />
            )}
            <Slider label="קוטר חור לטבעת (מ״מ)" value={cfg.holeDiameterMm} min={0} max={8} step={0.5} onChange={(v) => setCfg((p) => ({ ...p, holeDiameterMm: v }))} />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
            <span>מסגרת היקפית בולטת</span>
            <input type="checkbox" checked={cfg.addRim} onChange={(e) => setCfg((p) => ({ ...p, addRim: e.target.checked }))} className="accent-amber-600" />
          </label>

          {/* Filament Color Pickers */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <SwatchRow label="צבע בסיס (פילמנט 1)" value={cfg.baseColor} onChange={(hex) => setCfg((p) => ({ ...p, baseColor: hex }))} />
            <SwatchRow label="צבע טקסט ומסגרת (פילמנט 2)" value={cfg.accentColor} onChange={(hex) => setCfg((p) => ({ ...p, accentColor: hex }))} />
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-[11px] text-emerald-900 border border-emerald-200">
            <Box className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>קובץ ה-3MF נשמר עם שיוך צבעים מוכן ל-AMS (Bambu Studio / OrcaSlicer / PrusaSlicer).</span>
          </div>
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

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-0.5 flex justify-between">
        <span className="text-slate-600">{label}</span>
        <span className="font-bold tabular-nums text-slate-900">{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
  );
}

function SwatchRow({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-bold text-slate-700">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {FILAMENT_SWATCHES.map((sw) => (
          <button
            key={sw.id}
            type="button"
            title={sw.label}
            onClick={() => onChange(sw.hex)}
            className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
              value.toUpperCase() === sw.hex.toUpperCase() ? 'scale-110 border-amber-600 shadow-xs' : 'border-slate-300'
            }`}
            style={{ backgroundColor: sw.hex }}
          />
        ))}
      </div>
    </div>
  );
}
