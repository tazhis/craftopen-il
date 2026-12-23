import { useEffect, useState } from 'react';
import { Download, FileCode2 } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import {
  KEYCHAIN_SHAPES,
  generateBatchKeychains,
  type BatchConfig,
  type BatchResult,
} from '../lib/batchKeychain';
import { getAllFonts } from '../lib/fontEngine';
import { downloadDxf, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function BatchKeychainStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<BatchConfig>({
    namesText: 'נועה\nאורי\nתמר\nיובל\nעומר\nמאיה\nאיתן\nשירה\nאריאל\nרוני',
    shape: 'pill',
    tagWidthMm: 62,
    tagHeightMm: 22,
    holeDiameterMm: 4,
    gapMm: 3.5,
    bedWidthMm: 300,
    bedHeightMm: 200,
    fontId: 'rubik-bold',
    fontSizeMm: 9,
    subtitle: '',
  });
  const [result, setResult] = useState<BatchResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    generateBatchKeychains(cfg).then((r) => {
      if (!cancelled) setResult(r);
    });
    return () => {
      cancelled = true;
    };
  }, [cfg]);

  return (
    <ToolShell
      title="ייצור תגים ומחזיקי מפתחות בכמויות"
      subtitle="הדביקו רשימת שמות — סידור אוטומטי על משטח הלייזר עם חיתוך אדום וחריטה שחורה וקטורית"
      badge="Nesting אוטומטי"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSvg(result.svgLaser, `batch-keychains-${result.count}.svg`);
              trackDownload('batch', 'svg');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> הורד SVG
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadDxf(result.dxf, `batch-keychains-${result.count}.dxf`);
              trackDownload('batch', 'dxf');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" /> DXF
          </button>
        </>
      }
      metaBar={
        result && (
          <div className="flex flex-wrap gap-4 tabular-nums">
            <span><strong>כמות פריטים:</strong> {result.count}</span>
            <span><strong>פלטות נדרשות:</strong> {result.sheetsNeeded}</span>
            <span><strong>ניצולת שטח:</strong> {result.utilizationPct}%</span>
            <span><strong>מידת משטח:</strong> {result.totalWidthMm}×{Math.round(result.totalHeightMm)} מ״מ</span>
          </div>
        )
      }
      sidebar={
        <div className="space-y-3 text-sm">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">רשימת שמות (שם בכל שורה או מופרד בפסיק)</label>
            <textarea
              rows={5}
              value={cfg.namesText}
              onChange={(e) => setCfg((p) => ({ ...p, namesText: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">צורת תג</label>
            <div className="grid grid-cols-3 gap-1.5">
              {KEYCHAIN_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, shape: s.id }))}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    cfg.shape === s.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">רוחב תג (מ״מ)</label>
              <input type="number" min={18} max={150} value={cfg.tagWidthMm} onChange={(e) => setCfg((p) => ({ ...p, tagWidthMm: Number(e.target.value) || 55 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">גובה תג (מ״מ)</label>
              <input type="number" min={12} max={120} value={cfg.tagHeightMm} onChange={(e) => setCfg((p) => ({ ...p, tagHeightMm: Number(e.target.value) || 22 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">קוטר חור (מ״מ)</label>
              <input type="number" step={0.5} min={0} max={12} value={cfg.holeDiameterMm} onChange={(e) => setCfg((p) => ({ ...p, holeDiameterMm: Number(e.target.value) || 0 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">מרווח בין תגים</label>
              <input type="number" step={0.5} min={1.5} max={20} value={cfg.gapMm} onChange={(e) => setCfg((p) => ({ ...p, gapMm: Number(e.target.value) || 3 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">רוחב משטח לייזר</label>
              <input type="number" min={100} max={1200} value={cfg.bedWidthMm} onChange={(e) => setCfg((p) => ({ ...p, bedWidthMm: Number(e.target.value) || 300 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">גובה משטח לייזר</label>
              <input type="number" min={100} max={900} value={cfg.bedHeightMm} onChange={(e) => setCfg((p) => ({ ...p, bedHeightMm: Number(e.target.value) || 200 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={cfg.fontId} onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
              {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
            <input type="number" min={4} max={28} value={cfg.fontSizeMm} onChange={(e) => setCfg((p) => ({ ...p, fontSizeMm: Number(e.target.value) || 9 }))} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs tabular-nums" />
          </div>
          <input
            type="text"
            value={cfg.subtitle ?? ''}
            onChange={(e) => setCfg((p) => ({ ...p, subtitle: e.target.value }))}
            placeholder="שורה משנית קבועה לכל התגים (למשל: כיתה ב׳1)"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
      }
      canvas={(zoom) => (
        <div
          className="rounded-xl bg-white p-4 shadow-md transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          {result && (
            <div className="svg-preview-box max-h-[65vh]" dangerouslySetInnerHTML={{ __html: result.svgPreview }} />
          )}
        </div>
      )}
    />
  );
}
