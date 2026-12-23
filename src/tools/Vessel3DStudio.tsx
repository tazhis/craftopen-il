import { useEffect, useMemo, useState } from 'react';
import { Download, Layers } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  buildVessel3DParts,
  type Vessel3DConfig,
  type VesselMode,
  type VesselProfile,
} from '../lib/vessel3d';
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

export function Vessel3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<Vessel3DConfig>({
    mode: 'tzedakah',
    profile: 'octagon',
    outerDiameterMm: 80,
    heightMm: 95,
    wallThicknessMm: 3.0,
    text: 'צדקה',
    fontId: 'david-bold',
    fontSizeMm: 16,
    letterSpacingMm: 1.1,
    baseColor: '#1E293B',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildVessel3DParts(cfg)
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
      title="קופת צדקה, כוס עטים ועציץ 3D עם הקדשה"
      subtitle="קופת צדקה עם מכסה נפרד וחריץ מטבעות, כוס עטים מעוצבת או עציץ סוקולנט עם חור ניקוז — ב-3MF צבעוני"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={() => {
              downloadBinaryFile(exportMultiColor3mf(parts, `Vessel ${cfg.mode}`), `${slugifyFilename(`vessel-${cfg.mode}-${cfg.text}`)}.3mf`, 'model/3mf');
              trackDownload('3d-vessel', '3mf');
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
              downloadBinaryFile(exportBinaryStl(parts), `${slugifyFilename(`vessel-${cfg.mode}-${cfg.text}`)}.stl`, 'model/stl');
              trackDownload('3d-vessel', 'stl');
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
            <label className="mb-1.5 block text-xs font-bold text-slate-700">סוג המוצר</label>
            <div className="grid grid-cols-3 gap-1.5">
              {([['tzedakah', 'קופת צדקה'], ['pencup', 'כוס עטים'], ['planter', 'עציץ סוקולנט']] as Array<[VesselMode, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      mode: id,
                      fontId: id === 'pencup' ? 'secular' : 'david-bold',
                      text: id === 'tzedakah' ? 'צדקה' : id === 'planter' ? 'צמיחה' : 'השולחן שלי',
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

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">פרופיל חתך</label>
            <div className="grid grid-cols-2 gap-1.5">
              {([['circle', 'עגול חלק'], ['hexagon', 'משושה'], ['octagon', 'מתומן'], ['fluted', 'גלי מעוצב'], ['twist', 'ספירלה מעוצבת']] as Array<[VesselProfile, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, profile: id }))}
                  className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                    cfg.profile === id ? 'border-amber-600 bg-amber-50 text-amber-950' : 'border-slate-200 bg-white text-slate-700'
                  } ${id === 'twist' ? 'col-span-2' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">טקסט / הקדשה בעברית</label>
            <input type="text" value={cfg.text} onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold" />
          </div>

          <select value={cfg.fontId} onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
            {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div>
              <div className="mb-0.5 flex justify-between"><span className="text-slate-600">גודל גופן (מ״מ)</span><span className="font-bold tabular-nums">{cfg.fontSizeMm}</span></div>
              <input type="range" min={8} max={24} step={0.5} value={cfg.fontSizeMm} onChange={(e) => setCfg((p) => ({ ...p, fontSizeMm: Number(e.target.value) }))} className="w-full" />
            </div>
            <div>
              <div className="mb-0.5 flex justify-between"><span className="text-slate-600">ריווח אותיות (מ״מ)</span><span className="font-bold tabular-nums">{cfg.letterSpacingMm}</span></div>
              <input type="range" min={0} max={3} step={0.1} value={cfg.letterSpacingMm} onChange={(e) => setCfg((p) => ({ ...p, letterSpacingMm: Number(e.target.value) }))} className="w-full" />
            </div>
            <div>
              <div className="mb-0.5 flex justify-between"><span className="text-slate-600">קוטר חיצוני (מ״מ)</span><span className="font-bold tabular-nums">{cfg.outerDiameterMm}</span></div>
              <input type="range" min={55} max={120} step={2} value={cfg.outerDiameterMm} onChange={(e) => setCfg((p) => ({ ...p, outerDiameterMm: Number(e.target.value) }))} className="w-full" />
            </div>
            <div>
              <div className="mb-0.5 flex justify-between"><span className="text-slate-600">גובה (מ״מ)</span><span className="font-bold tabular-nums">{cfg.heightMm}</span></div>
              <input type="range" min={55} max={140} step={5} value={cfg.heightMm} onChange={(e) => setCfg((p) => ({ ...p, heightMm: Number(e.target.value) }))} className="w-full" />
            </div>
            <div>
              <div className="mb-0.5 flex justify-between"><span className="text-slate-600">עובי דופן (מ״מ)</span><span className="font-bold tabular-nums">{cfg.wallThicknessMm}</span></div>
              <input type="range" min={2.4} max={4.5} step={0.2} value={cfg.wallThicknessMm} onChange={(e) => setCfg((p) => ({ ...p, wallThicknessMm: Number(e.target.value) }))} className="w-full" />
            </div>
          </div>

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
              <div className="mb-1 text-[11px] font-bold text-slate-700">צבע טקסט, שפה ומכסה</div>
              <div className="flex flex-wrap gap-1.5">
                {FILAMENT_SWATCHES.map((sw) => (
                  <button key={sw.id} type="button" title={sw.label} onClick={() => setCfg((p) => ({ ...p, accentColor: sw.hex }))} className={`h-6 w-6 rounded-full border-2 cursor-pointer ${cfg.accentColor.toUpperCase() === sw.hex.toUpperCase() ? 'border-amber-600 scale-110' : 'border-slate-300'}`} style={{ backgroundColor: sw.hex }} />
                ))}
              </div>
            </div>
          </div>
          {cfg.mode === 'tzedakah' && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
              המכסה ממוקם אוטומטית לצד הקופה על המשטח עם חריץ מטבעות מדויק (`28×3.2 מ״מ`) ושפת הידוק פנימית.
            </p>
          )}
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
