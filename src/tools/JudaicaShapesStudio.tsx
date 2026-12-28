import { useEffect, useState } from 'react';
import { Download, FileCode2, Sparkles } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import {
  BLESSING_PRESETS,
  JUDAICA_MATERIALS,
  JUDAICA_SHAPES,
  generateJudaicaShape,
  type JudaicaConfig,
  type JudaicaDetailLevel,
  type JudaicaMaterialId,
  type JudaicaResult,
} from '../lib/judaicaShapes';
import { getAllFonts } from '../lib/fontEngine';
import { downloadDxf, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function JudaicaShapesStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<JudaicaConfig>({
    shape: 'hamsa',
    sizeMm: 135,
    text: 'ברכת הבית\nבזה המקום תהי\nברכה והצלחה',
    fontId: 'frank-bold',
    fontSizeMm: 13,
    addHole: true,
    holeDiameterMm: 4,
    addInnerBorder: true,
    detailLevel: 'ornate',
    twoLayerMode: false,
    previewMaterial: 'walnut-gold',
  });
  const [result, setResult] = useState<JudaicaResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    generateJudaicaShape(cfg).then((r) => {
      if (!cancelled) setResult(r);
    });
    return () => {
      cancelled = true;
    };
  }, [cfg]);

  return (
    <ToolShell
      title="צורות יודאיקה וישראל — סטודיו עיטור ודו-שכבתי"
      subtitle="חריטת פיליגרי עשירה, ברכות רב-שורתיות, מסגרות חרוטות ואפשרות למבנה דו-שכבתי (Shadow Frame) עם הדמיית אגוז וזהב"
      badge="פיליגרי + דו-שכבתי"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSvg(result.svgLaser, `judaica-${cfg.shape}.svg`);
              trackDownload('judaica', 'svg');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> הורד SVG
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadDxf(result.dxf, `judaica-${cfg.shape}.dxf`);
              trackDownload('judaica', 'dxf');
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
            <span><strong>מידה:</strong> {result.widthMm}×{result.heightMm} מ״מ</span>
            <span><strong>מצב:</strong> {cfg.twoLayerMode ? 'דו-שכבתי (2 שכבות)' : 'שכבה אחת'}</span>
            <span><strong>חיתוך:</strong> אדום #FF0000</span>
            <span><strong>חריטה:</strong> שחור #000000</span>
          </div>
        )
      }
      sidebar={
        <div className="space-y-3.5 text-sm">
          {/* 1-click blessing presets */}
          <div>
            <div className="mb-1.5 flex items-center gap-1 text-xs font-bold text-brand-800">
              <Sparkles className="h-3.5 w-3.5" /> ברכות מוכנות בקליק
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BLESSING_PRESETS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      shape: b.shape,
                      text: b.text,
                    }))
                  }
                  className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">בחירת צורה</label>
            <div className="grid grid-cols-2 gap-1.5">
              {JUDAICA_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      shape: s.id,
                      text: s.id === 'chai' ? 'חי' : p.text === 'חי' ? 'ברכה והצלחה' : p.text,
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-right text-xs font-bold cursor-pointer ${
                    cfg.shape === s.id
                      ? 'border-brand-600 bg-brand-50 text-brand-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>{s.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">ברכה / הקדשה (תומך בריבוי שורות)</label>
            <textarea aria-label="ברכה / הקדשה (תומך בריבוי שורות)"
              rows={3}
              value={cfg.text}
              onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {/* Detail Level & Material Preview */}
          <div className="grid grid-cols-2 gap-1.5">
            {([['ornate', 'עיטור פיליגרי עשיר'], ['minimal', 'מינימליסטי נקי']] as Array<[JudaicaDetailLevel, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCfg((p) => ({ ...p, detailLevel: id }))}
                className={`rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer ${
                  (cfg.detailLevel ?? 'ornate') === id
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">תצוגת חומר</label>
            <div className="grid grid-cols-2 gap-1.5">
              {JUDAICA_MATERIALS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, previewMaterial: m.id as JudaicaMaterialId }))}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    (cfg.previewMaterial ?? 'walnut-gold') === m.id
                      ? 'border-brand-600 bg-brand-50 text-brand-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                    style={{ backgroundColor: m.swatch }}
                  />
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-0.5 flex justify-between text-xs">
              <span className="text-slate-600">גודל צורה</span>
              <span className="font-bold tabular-nums">{cfg.sizeMm} מ״מ</span>
            </div>
            <input aria-label="גודל צורה" type="range" min={50} max={280} step={5} value={cfg.sizeMm} onChange={(e) => setCfg((p) => ({ ...p, sizeMm: Number(e.target.value) }))} className="w-full" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">גופן</label>
              <select aria-label="גופן" value={cfg.fontId} onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
                {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">גודל גופן</label>
              <input aria-label="גודל גופן" type="number" min={6} max={60} value={cfg.fontSizeMm} onChange={(e) => setCfg((p) => ({ ...p, fontSizeMm: Number(e.target.value) || 12 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs tabular-nums" />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-slate-800">
              <span>מצב דו-שכבתי (גב חרוט + מסגרת קדמית)</span>
              <input type="checkbox" checked={Boolean(cfg.twoLayerMode)} onChange={(e) => setCfg((p) => ({ ...p, twoLayerMode: e.target.checked }))} className="accent-brand-600" />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-slate-800 pt-1">
              <span>עיטורים ומסגרת חריטה פנימית</span>
              <input type="checkbox" checked={cfg.addInnerBorder} onChange={(e) => setCfg((p) => ({ ...p, addInnerBorder: e.target.checked }))} className="accent-brand-600" />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-slate-800 pt-1">
              <span>חור תלייה</span>
              <input type="checkbox" checked={cfg.addHole} onChange={(e) => setCfg((p) => ({ ...p, addHole: e.target.checked }))} className="accent-brand-600" />
            </label>
            {cfg.addHole && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">קוטר (מ״מ):</span>
                <input aria-label="קוטר חור במ״מ" type="number" step={0.5} min={2} max={12} value={cfg.holeDiameterMm} onChange={(e) => setCfg((p) => ({ ...p, holeDiameterMm: Number(e.target.value) || 4 }))} className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 tabular-nums" />
              </div>
            )}
          </div>
        </div>
      }
      canvas={(zoom) => (
        <div
          className="rounded-2xl bg-white p-5 shadow-md transition-transform duration-150"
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
