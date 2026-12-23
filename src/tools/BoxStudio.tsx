import { useEffect, useState } from 'react';
import { Download, FileCode2 } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { generateBox, type BoxConfig, type BoxResult, type BoxStyle } from '../lib/boxGenerator';
import { getAllFonts } from '../lib/fontEngine';
import { downloadDxf, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

const STYLES: Array<{ id: BoxStyle; label: string }> = [
  { id: 'closed', label: 'סגורה (6 פאות)' },
  { id: 'open-top', label: 'פתוחה מלמעלה' },
  { id: 'lift-lid', label: 'מכסה נשלף' },
  { id: 'organizer', label: 'אורגנייזר עם מחיצות' },
];

export function BoxStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<BoxConfig>({
    style: 'open-top',
    innerWidthMm: 100,
    innerDepthMm: 80,
    innerHeightMm: 50,
    thicknessMm: 3,
    kerfMm: 0.15,
    fingerWidthMm: 12,
    dividersX: 1,
    dividersY: 1,
    frontLabel: 'מתנה באהבה',
    labelFontId: 'frank-bold',
    labelSizeMm: 12,
  });
  const [result, setResult] = useState<BoxResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    generateBox(cfg).then((res) => {
      if (!cancelled) setResult(res);
    });
    return () => {
      cancelled = true;
    };
  }, [cfg]);

  return (
    <ToolShell
      title="מחולל קופסאות אצבעות עם קיזוז קרף"
      subtitle="חישוב חיבורי אצבעות סימטריים, קיזוז קרן לייזר (Kerf), סידור אוטומטי על לוח והקדשה בעברית"
      badge="SVG + DXF"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSvg(result.svgLaser, `box-${cfg.innerWidthMm}x${cfg.innerDepthMm}x${cfg.innerHeightMm}.svg`);
              trackDownload('box', 'svg');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> הורד SVG ללייזר
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadDxf(result.dxf, `box-${cfg.innerWidthMm}x${cfg.innerDepthMm}x${cfg.innerHeightMm}.dxf`);
              trackDownload('box', 'dxf');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" /> הורד DXF
          </button>
        </>
      }
      metaBar={
        result && (
          <div className="flex flex-wrap gap-4 tabular-nums">
            <span><strong>חלקים:</strong> {result.panels.length}</span>
            <span><strong>שטח לוח:</strong> {result.totalWidthMm}×{result.totalHeightMm} מ״מ ({result.areaCm2} סמ״ר)</span>
            <span><strong>אורך חיתוך:</strong> {(result.cutLengthMm / 1000).toFixed(2)} מ׳</span>
          </div>
        )
      }
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">סוג קופסה</label>
            <div className="grid grid-cols-2 gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, style: s.id }))}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold cursor-pointer ${
                    cfg.style === s.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">רוחב פנימי</label>
              <input type="number" min={25} max={400} value={cfg.innerWidthMm} onChange={(e) => setCfg((p) => ({ ...p, innerWidthMm: Number(e.target.value) || 60 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">עומק פנימי</label>
              <input type="number" min={25} max={400} value={cfg.innerDepthMm} onChange={(e) => setCfg((p) => ({ ...p, innerDepthMm: Number(e.target.value) || 60 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">גובה פנימי</label>
              <input type="number" min={20} max={300} value={cfg.innerHeightMm} onChange={(e) => setCfg((p) => ({ ...p, innerHeightMm: Number(e.target.value) || 40 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">עובי חומר</label>
              <input type="number" step={0.1} min={1.5} max={12} value={cfg.thicknessMm} onChange={(e) => setCfg((p) => ({ ...p, thicknessMm: Number(e.target.value) || 3 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">קיזוז קרף</label>
              <input type="number" step={0.05} min={0} max={0.6} value={cfg.kerfMm} onChange={(e) => setCfg((p) => ({ ...p, kerfMm: Number(e.target.value) || 0 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">רוחב אצבע</label>
              <input type="number" min={5} max={40} value={cfg.fingerWidthMm} onChange={(e) => setCfg((p) => ({ ...p, fingerWidthMm: Number(e.target.value) || 12 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>

          {cfg.style === 'organizer' && (
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">מחיצות רוחב</label>
                <input type="number" min={0} max={5} value={cfg.dividersX} onChange={(e) => setCfg((p) => ({ ...p, dividersX: Number(e.target.value) || 0 }))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm tabular-nums" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">מחיצות עומק</label>
                <input type="number" min={0} max={5} value={cfg.dividersY} onChange={(e) => setCfg((p) => ({ ...p, dividersY: Number(e.target.value) || 0 }))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm tabular-nums" />
              </div>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <label className="block text-xs font-bold text-slate-700">חריטה על החזית (אופציונלי)</label>
            <input type="text" value={cfg.frontLabel} onChange={(e) => setCfg((p) => ({ ...p, frontLabel: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" placeholder="טקסט בעברית..." />
            <div className="grid grid-cols-2 gap-2">
              <select value={cfg.labelFontId} onChange={(e) => setCfg((p) => ({ ...p, labelFontId: e.target.value }))} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
                {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
              <input type="number" min={5} max={40} value={cfg.labelSizeMm} onChange={(e) => setCfg((p) => ({ ...p, labelSizeMm: Number(e.target.value) || 12 }))} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs tabular-nums" />
            </div>
          </div>
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
            טיפ קרף: לרוב מכונות הדיודה (10W–20W) בדיקט 3 מ״מ השתמשו ב-<strong>0.12–0.18 מ״מ</strong> לחיבור הדוק ללא דבק.
          </p>
        </div>
      }
      canvas={(zoom) => (
        <div
          className="rounded-xl bg-white p-4 shadow-md transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          {result ? (
            <div className="svg-preview-box max-h-[65vh]" dangerouslySetInnerHTML={{ __html: result.svgPreview }} />
          ) : (
            <span className="text-sm text-slate-500">מחשב פריסת פאות...</span>
          )}
        </div>
      )}
    />
  );
}
