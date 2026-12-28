import { useEffect, useState } from 'react';
import { Download, FileCode2 } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import {
  generateStencilOrConnected,
  type StencilConfig,
  type StencilResult,
} from '../lib/stencilGenerator';
import { getAllFonts } from '../lib/fontEngine';
import { downloadDxf, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function HebrewStencilStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<StencilConfig>({
    mode: 'stencil',
    text: 'שלום כיתה א׳',
    fontId: 'heebo-bold',
    fontSizeMm: 26,
    bridgeWidthMm: 2.6,
    letterSpacingMm: 0.6,
    barHeightMm: 5,
    addOuterFrame: true,
    framePaddingMm: 10,
    addScoreJoints: true,
  });
  const [result, setResult] = useState<StencilResult | null>(null);

  const [failed,setFailed]=useState(false);
  useEffect(() => {
    setResult(null);
    setFailed(false);
    let cancelled = false;
    generateStencilOrConnected(cfg).then((r) => {
      if (!cancelled) setResult(r);
    }).catch(()=>{if(!cancelled) setFailed(true);});
    return () => {
      cancelled = true;
    };
  }, [cfg]);

  return (
    <ToolShell
      title="סטנסיל עברי וטקסט מחובר ללייזר"
      subtitle="זיהוי אוטומטי של איים פנימיים באותיות סגורות עם גשרים, או ריתוך אותיות לפס בסיס"
      badge="עברית חכמה"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSvg(result.svgLaser, `hebrew-${cfg.mode}.svg`);
              trackDownload('stencil', 'svg');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> SVG ללייזר
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadDxf(result.dxf, `hebrew-${cfg.mode}.dxf`);
              trackDownload('stencil', 'dxf');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" /> DXF
          </button>
        </>
      }
      metaBar={
        failed ? <span role="alert">לא ניתן ליצור מתאר תקין. נסו לשנות גודל, גופן או רוחב גשר.</span> : result && (
          <div className="flex flex-wrap gap-4 tabular-nums">
            <span><strong>מידות:</strong> {result.widthMm}×{result.heightMm} מ״מ</span>
            {cfg.mode === 'stencil' && (
              <span className="text-emerald-700 font-semibold">
                <strong>גשרים אוטומטיים לאיים:</strong> {result.detectedIslands}
              </span>
            )}
          </div>
        )
      }
      sidebar={
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setCfg((p) => ({ ...p, mode: 'stencil', addOuterFrame: true, letterSpacingMm: 0.6 }))}
              className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                cfg.mode === 'stencil' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              סטנסיל (עם גשרים)
            </button>
            <button
              type="button"
              onClick={() => setCfg((p) => ({ ...p, mode: 'connected', addOuterFrame: false, letterSpacingMm: -0.8 }))}
              className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                cfg.mode === 'connected' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              טקסט מחובר לחיתוך
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">טקסט</label>
            <input aria-label="טקסט"
              type="text"
              value={cfg.text}
              onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">גופן</label>
            <select aria-label="גופן"
              value={cfg.fontId}
              onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>

          <div>
            <div className="mb-0.5 flex justify-between text-xs">
              <span className="text-slate-600">גובה אות</span>
              <span className="font-bold tabular-nums">{cfg.fontSizeMm} מ״מ</span>
            </div>
            <input aria-label="גובה אות" type="range" min={12} max={70} step={1} value={cfg.fontSizeMm} onChange={(e) => setCfg((p) => ({ ...p, fontSizeMm: Number(e.target.value) }))} className="w-full" />
          </div>

          {cfg.mode === 'stencil' ? (
            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <span className="text-slate-600">רוחב גשר במתאר החיתוך</span>
                <span className="font-bold tabular-nums">{cfg.bridgeWidthMm} מ״מ</span>
              </div>
              <input aria-label="רוחב גשר במתאר החיתוך" type="range" min={1.2} max={6} step={0.2} value={cfg.bridgeWidthMm} onChange={(e) => setCfg((p) => ({ ...p, bridgeWidthMm: Number(e.target.value) }))} className="w-full" />
            </div>
          ) : (
            <>
              <div>
                <div className="mb-0.5 flex justify-between text-xs">
                  <span className="text-slate-600">חפיפת אותיות</span>
                  <span className="font-bold tabular-nums">{cfg.letterSpacingMm} מ״מ</span>
                </div>
                <input aria-label="חפיפת אותיות" type="range" min={-5} max={0} step={0.2} value={cfg.letterSpacingMm} onChange={(e) => setCfg((p) => ({ ...p, letterSpacingMm: Number(e.target.value) }))} className="w-full" />
              </div>
              <div>
                <div className="mb-0.5 flex justify-between text-xs">
                  <span className="text-slate-600">גובה פס בסיס</span>
                  <span className="font-bold tabular-nums">{cfg.barHeightMm} מ״מ</span>
                </div>
                <input aria-label="גובה פס בסיס" type="range" min={2} max={14} step={0.5} value={cfg.barHeightMm} onChange={(e) => setCfg((p) => ({ ...p, barHeightMm: Number(e.target.value) }))} className="w-full" />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={cfg.addScoreJoints} onChange={(e) => setCfg((p) => ({ ...p, addScoreJoints: e.target.checked }))} className="accent-amber-600" />
                קווי חריטה כחולים בנקודות חיבור
              </label>
            </>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={cfg.addOuterFrame} onChange={(e) => setCfg((p) => ({ ...p, addOuterFrame: e.target.checked }))} className="accent-amber-600" />
            מסגרת חיתוך חיצונית
          </label>
        </div>
      }
      canvas={(zoom) => (
        <div
          className="rounded-xl bg-white p-5 shadow-md transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          {result && (
            <div className="svg-preview-box max-h-[62vh]" dangerouslySetInnerHTML={{ __html: result.svgPreview }} />
          )}
        </div>
      )}
    />
  );
}
