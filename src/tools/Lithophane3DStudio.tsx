import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Layers, Upload, Sun } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  buildLithophane3DParts,
  type LithophaneConfig,
  type LithophaneMode,
} from '../lib/lithophane3d';
import { createSamplePortrait } from '../lib/photoEngrave';
import {
  computeMeshMetrics,
  exportBinaryStl,
  exportMultiColor3mf,
  type MeshPart3D,
} from '../lib/export3d';
import { disposeParts } from '../lib/svgToThreeShapes';
import { downloadBinaryFile } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function Lithophane3DStudio({ onBack }: { onBack: () => void }) {
  const [cfg, setCfg] = useState<LithophaneConfig>({
    mode: 'curved',
    widthMm: 95,
    heightMm: 110,
    minThicknessMm: 0.8,
    maxThicknessMm: 3.0,
    borderMm: 3.5,
    curveAngleDeg: 85,
    resolutionPx: 100,
    contrast: 16,
    negative: false,
  });
  const [sampleKind, setSampleKind] = useState<'bar-mitzvah' | 'couple'>('bar-mitzvah');
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [backlight, setBacklight] = useState(true);
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const src = uploadedImg ?? createSamplePortrait(sampleKind);
      const next = buildLithophane3DParts(src, cfg);
      setParts((prev) => {
        disposeParts(prev);
        return next;
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [cfg, sampleKind, uploadedImg]);

  useEffect(() => () => setParts((prev) => { disposeParts(prev); return []; }), []);

  const metrics = useMemo(() => computeMeshMetrics(parts), [parts]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  };

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setUploadedImg(img);
        showToast('התמונה נטענה מקומית בדפדפן!');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <ToolShell
      title="סטודיו ליטופן תלת-ממד מתמונה"
      subtitle="הופכים כל תמונה למודל תאורה אטום וסגור (Watertight STL / 3MF) — ישר, קשתי עומד או מחזיק מפתחות"
      badge="STL + 3MF"
      onBack={onBack}
      toolbarExtras={
        <button
          type="button"
          onClick={() => setBacklight((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
            backlight ? 'border-amber-500 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          {backlight ? 'תאורה אחורית (פעילה)' : 'הפעל תאורה אחורית'}
        </button>
      }
      exports={
        <>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={() => {
              downloadBinaryFile(exportBinaryStl(parts), `lithophane-${cfg.mode}.stl`, 'model/stl');
              trackDownload('3d-lithophane', 'stl');
              showToast('קובץ STL לליטופן ירד בהצלחה!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> הורד STL
          </button>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={() => {
              downloadBinaryFile(exportMultiColor3mf(parts, 'Lithophane'), `lithophane-${cfg.mode}.3mf`, 'model/3mf');
              trackDownload('3d-lithophane', '3mf');
              showToast('קובץ 3MF ירד בהצלחה!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" /> 3MF
          </button>
        </>
      }
      metaBar={
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span><strong>מידות:</strong> {metrics.widthMm}×{metrics.depthMm}×{metrics.heightMm} מ״מ</span>
          <span><strong>משולשים:</strong> {metrics.triangles.toLocaleString('he-IL')}</span>
          <span><strong>הערכת PLA:</strong> ~{metrics.estGramsPla} גרם</span>
          {toast && <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-white">{toast}</span>}
        </div>
      }
      sidebar={
        <div className="space-y-4 text-sm">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
          >
            <Upload className="h-4 w-4" /> העלאת תמונה (מקומי בפרטיות מלאה)
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />

          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => { setUploadedImg(null); setSampleKind('bar-mitzvah'); }} className={`rounded-lg border py-1.5 text-[11px] font-semibold cursor-pointer ${!uploadedImg && sampleKind === 'bar-mitzvah' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>דוגמה: דיוקן</button>
            <button type="button" onClick={() => { setUploadedImg(null); setSampleKind('couple'); }} className={`rounded-lg border py-1.5 text-[11px] font-semibold cursor-pointer ${!uploadedImg && sampleKind === 'couple' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>דוגמה: זוג</button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">סגנון ליטופן</label>
            <div className="grid grid-cols-3 gap-1.5">
              {([['flat', 'ישר'], ['curved', 'קשתי עומד'], ['keychain', 'מחזיק מפתחות']] as Array<[LithophaneMode, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      mode: id,
                      widthMm: id === 'keychain' ? 50 : 95,
                      heightMm: id === 'keychain' ? 58 : 110,
                    }))
                  }
                  className={`rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer ${
                    cfg.mode === id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <NumRange label="רוחב (מ״מ)" v={cfg.widthMm} min={40} max={160} step={5} onChange={(v) => setCfg((p) => ({ ...p, widthMm: v }))} />
            <NumRange label="גובה (מ״מ)" v={cfg.heightMm} min={40} max={160} step={5} onChange={(v) => setCfg((p) => ({ ...p, heightMm: v }))} />
            {cfg.mode === 'curved' && (
              <NumRange label="זווית קשת (°)" v={cfg.curveAngleDeg} min={45} max={150} step={5} onChange={(v) => setCfg((p) => ({ ...p, curveAngleDeg: v }))} />
            )}
            <NumRange label="עובי מינימלי / בהיר (מ״מ)" v={cfg.minThicknessMm} min={0.6} max={1.4} step={0.1} onChange={(v) => setCfg((p) => ({ ...p, minThicknessMm: v }))} />
            <NumRange label="עובי מקסימלי / כהה (מ״מ)" v={cfg.maxThicknessMm} min={2.0} max={4.2} step={0.2} onChange={(v) => setCfg((p) => ({ ...p, maxThicknessMm: v }))} />
            <NumRange label="מסגרת היקפית (מ״מ)" v={cfg.borderMm} min={0} max={8} step={0.5} onChange={(v) => setCfg((p) => ({ ...p, borderMm: v }))} />
            <NumRange label="ניגודיות" v={cfg.contrast} min={-40} max={70} step={2} onChange={(v) => setCfg((p) => ({ ...p, contrast: v }))} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">רזולוציית רשת (Mesh)</label>
            <select aria-label="רזולוציית רשת (Mesh)"
              value={cfg.resolutionPx}
              onChange={(e) => setCfg((p) => ({ ...p, resolutionPx: Number(e.target.value) }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value={80}>מהיר (80 פיקסל)</option>
              <option value={100}>מאוזן (100 פיקסל)</option>
              <option value={140}>גבוה (140 פיקסל)</option>
            </select>
          </div>

          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-950">
            הדפסה מומלצת: <strong>PLA לבן</strong>, מילוי <strong>100% Infill</strong>, שכבה 0.12 מ״מ ובמצב אנכי (בעיקר לקשתי) לאיכות מקסימלית.
          </p>
        </div>
      }
      canvas={() => (
        <div className="h-full w-full min-h-[480px]">
          <Viewport3D parts={parts} bedSizeMm={200} backlightMode={backlight} />
        </div>
      )}
    />
  );
}

function NumRange({
  label,
  v,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  v: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="mb-0.5 flex justify-between">
        <span className="text-slate-600">{label}</span>
        <span className="font-bold tabular-nums text-slate-900">{v}</span>
      </div>
      <input aria-label={label} type="range" min={min} max={max} step={step} value={v} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
  );
}
