import { useEffect, useMemo, useState } from 'react';
import { Download, FileCode2, Sparkles } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import {
  BATCH_LIST_PRESETS,
  KEYCHAIN_SHAPES,
  PREVIEW_MATERIALS,
  TAG_MOTIFS,
  generateBatchKeychains,
  getShapeDefaultDims,
  type BatchConfig,
  type BatchResult, type BatchSheet,
  type PreviewMaterialId,
  type TagMotif,
} from '../lib/batchKeychain';
import { getAllFonts } from '../lib/fontEngine';
import { strToU8, zipSync } from 'fflate';
import { downloadDxf, downloadSvg, downloadBinaryFile } from '../lib/download';
import { trackDownload } from '../lib/analytics';
import { Viewport3D } from '../components/Viewport3D';
import { useModelParts } from '../components/useModelParts';
import { PreviewModes, StlDownload } from '../components/PrintControls';
import { buildBatch3DParts } from '../lib/batch3d';
import { exportBinaryStl } from '../lib/export3d';
import { disposeParts } from '../lib/svgToThreeShapes';
import { Slider3D } from '../components/Studio3DControls';

function downloadSheets(result:BatchResult,ext:'svg'|'dxf') {
  if(result.sheets.length===1) {
    const name='batch-keychains-'+result.count+'.'+ext;
    if(ext==='svg') downloadSvg(result.svgLaser,name);
    else downloadDxf(result.dxf,name);
  } else {
    const files=Object.fromEntries(result.sheets.map((s,i)=>[
      'sheet-'+String(i+1).padStart(3,'0')+'.'+ext,strToU8(ext==='svg'?s.svgLaser:s.dxf)
    ]));
    downloadBinaryFile(zipSync(files),'batch-'+ext+'.zip','application/zip');
  }
}

function buildView({ result, thickness, raised, material }: {
  result: BatchSheet; thickness: number; raised: number; material: typeof PREVIEW_MATERIALS[number];
}) {
  return buildBatch3DParts(result, thickness, raised, material.base, material.engrave);
}

export function BatchKeychainStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<BatchConfig>({
    namesText: 'נועה\nאורי\nתמר\nיובל\nעומר\nמאיה\nאיתן\nשירה\nאריאל\nרוני',
    shape: 'hamsa',
    tagWidthMm: 42,
    tagHeightMm: 54,
    holeDiameterMm: 4,
    gapMm: 4,
    bedWidthMm: 300,
    bedHeightMm: 200,
    fontId: 'david-bold',
    fontSizeMm: 9.5,
    subtitle: '',
    addInnerBorder: true,
    motif: 'hamsa-eye',
    previewMaterial: 'birch',
  });
  const [layout, setLayout] = useState<{ cfg: BatchConfig; result: BatchResult }>();
  const result = layout?.cfg === cfg ? layout.result : null;
  const [failed,setFailed]=useState('');
  const [page,setPage]=useState(0);
  const sheet=result?.sheets[page];
  const [view, setView] = useState<'laser' | 'print'>('laser');
  const [thickness, setThickness] = useState(3);
  const [raised, setRaised] = useState(0.8);
  const [packing,setPacking]=useState(0);
  const material = PREVIEW_MATERIALS.find(m => m.id === cfg.previewMaterial) ?? PREVIEW_MATERIALS[0];
  const input = useMemo(() => sheet ? { result:sheet, thickness, raised, material } : null,
    [sheet, thickness, raised, material]);
  const { parts, ready, error } = useModelParts(view === 'print' ? input : null, buildView);

  async function allPlates() {
    if (!result || packing) return;
    const files:Record<string,Uint8Array>={};
    try {
      for (const [i,plate] of result.sheets.entries()) {
        setPacking(i+1);
        await new Promise(resolve=>setTimeout(resolve,20));
        const bodies=await buildView({result:plate,thickness,raised,material});
        try {
          files['plate-'+String(i+1).padStart(3,'0')+'.stl']=new Uint8Array(exportBinaryStl(bodies));
        } finally { disposeParts(bodies); }
      }
      downloadBinaryFile(zipSync(files,{level:1}),'batch-stl.zip','application/zip');
      trackDownload('batch','stl');
    } catch {
      setFailed('הכנת הקבצים נכשלה. אפשר להוריד כל פלטה בנפרד.');
    } finally { setPacking(0); }
  }

  useEffect(() => {
    let cancelled = false;
    setFailed(''); setPage(0);
    generateBatchKeychains(cfg).then((r) => {
      if (!cancelled) setLayout({ cfg, result: r });
    }).catch((e) => { if (!cancelled) setFailed(e instanceof RangeError ? e.message : "יצירת הפריסה נכשלה. נסו גופן אחר."); });
    return () => {
      cancelled = true;
    };
  }, [cfg]);

  return (
    <ToolShell
      title="ייצור תגים ומחזיקי מפתחות בכמויות"
      subtitle="הדביקו רשימת שמות ובחרו צורה. אותה פריסה זמינה לחיתוך בלייזר ולהדפסה עם כיתוב בולט."
      badge="SVG · DXF · STL"
      is3D={view !== 'laser'}
      toolbarExtras={
        <>
          <PreviewModes<'laser' | 'print'> value={view} onChange={setView}
            options={[['laser', 'פריסת לייזר'], ['print', 'תצוגת הדפסה']]} />
          {result && result.sheetsNeeded>1 && <label className="text-xs font-bold">פלטה לתצוגה ול־STL
            <select className="mx-1 rounded-lg border p-1" value={page} onChange={e=>setPage(+e.target.value)}>
              {result.sheets.map((s,i)=><option key={i} value={i}>{i+1} מתוך {result.sheetsNeeded} · {s.count} תגים</option>)}
            </select>
            SVG ו־DXF כוללים את כל הפלטות ב־ZIP
          </label>}
          {(failed || error) && <span role="alert" className="text-xs text-red-800">{failed || error}</span>}
        </>
      }
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSheets(result,'svg');
              trackDownload('batch', 'svg');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> הורד SVG {result && result.sheetsNeeded>1 && "(ZIP)"}
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSheets(result,'dxf');
              trackDownload('batch', 'dxf');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" /> DXF {result && result.sheetsNeeded>1 && "(ZIP)"}
          </button>
          <StlDownload tool="batch" filename={`batch-keychains-${result?.count}-sheet-${page+1}`}
            prepared={view === 'print' && ready ? parts : undefined}
            build={input ? () => buildView(input) : null} />
          {result && result.sheetsNeeded>1 && <button disabled={!!packing} onClick={allPlates}
            className="rounded-xl border border-brand-700 px-3 py-2 text-xs font-bold text-brand-800 cursor-pointer disabled:opacity-60">
            {packing?'מכין פלטה '+packing+'…':'כל הפלטות · STL (ZIP)'}
          </button>}
        </>
      }
      metaBar={
        result && (
          <div className="flex flex-wrap gap-4 tabular-nums">
            <span><strong>פריטים:</strong> {result.count}</span>
            <span><strong>פלטות:</strong> {result.sheetsNeeded}</span>
            <span><strong>ניצולת שטח:</strong> {result.utilizationPct}%</span>
            <span><strong>משטח:</strong> {result.totalWidthMm}×{Math.round(result.totalHeightMm)} מ״מ</span>
          </div>
        )
      }
      sidebar={
        <div className="space-y-3.5 text-sm">
          {/* Quick Israeli list presets */}
          <div>
            <div className="mb-1.5 flex items-center gap-1 text-xs font-bold text-brand-800">
              <Sparkles className="h-3.5 w-3.5" /> ערכות מוכנות בקליק
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BATCH_LIST_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const dims = getShapeDefaultDims(preset.shape);
                    setCfg((p) => ({
                      ...p,
                      namesText: preset.namesText,
                      subtitle: preset.subtitle,
                      shape: preset.shape,
                      tagWidthMm: dims.width,
                      tagHeightMm: dims.height,
                      motif: preset.motif,
                      previewMaterial: preset.material,
                    }));
                  }}
                  className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              רשימת שמות <span className="font-normal text-slate-500">(מספור בתחילת שורה יוסר)</span>
            </label>
            <textarea aria-label="רשימת שמות"
              rows={4}
              value={cfg.namesText}
              onChange={(e) => setCfg((p) => ({ ...p, namesText: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">צורת תג (מתאים מידה אוטומטית)</label>
            <div className="grid grid-cols-2 gap-1.5">
              {KEYCHAIN_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    const dims = getShapeDefaultDims(s.id);
                    setCfg((p) => ({
                      ...p,
                      shape: s.id,
                      tagWidthMm: dims.width,
                      tagHeightMm: dims.height,
                    }));
                  }}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                    cfg.shape === s.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/60 p-3">
            <div className="text-xs font-bold text-brand-900">הדפסת תלת־ממד</div>
            <Slider3D label="עובי התג" min={2} max={6} step={0.2} value={thickness} unit="מ״מ" onChange={setThickness} />
            <Slider3D label="גובה הכיתוב והעיטורים" min={0.4} max={2} step={0.2} value={raised} unit="מ״מ" onChange={setRaised} />
            <p className="text-xs leading-5 text-brand-950">קובץ STL אחד לכל הרשימה, ללא צבעים. התאימו את רוחב המשטח למדפסת לפני ההורדה.</p>
          </div>

          {/* Material Preview Swatches */}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">תצוגת חומר</label>
            <div className="grid grid-cols-2 gap-1.5">
              {PREVIEW_MATERIALS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, previewMaterial: m.id as PreviewMaterialId }))}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    cfg.previewMaterial === m.id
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

          {/* Motif + Inner Border */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-slate-800">
              <span>מסגרת פנימית עדינה (Score)</span>
              <input
                type="checkbox"
                checked={cfg.addInnerBorder ?? true}
                onChange={(e) => setCfg((p) => ({ ...p, addInnerBorder: e.target.checked }))}
                className="accent-brand-600"
              />
            </label>
            <div>
              <span className="mb-1 block text-[11px] font-bold text-slate-600">עיטור / סמל חרוט</span>
              <div className="flex flex-wrap gap-1">
                {TAG_MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCfg((p) => ({ ...p, motif: m.id as TagMotif }))}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                      (cfg.motif ?? 'none') === m.id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">רוחב תא (מ״מ)</label>
              <input aria-label="רוחב תא (מ״מ)" type="number" min={18} max={150} value={cfg.tagWidthMm} onChange={(e) => setCfg((p) => ({ ...p, tagWidthMm: Number(e.target.value) || 42 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">גובה תא (מ״מ)</label>
              <input aria-label="גובה תא (מ״מ)" type="number" min={14} max={120} value={cfg.tagHeightMm} onChange={(e) => setCfg((p) => ({ ...p, tagHeightMm: Number(e.target.value) || 54 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">קוטר חור (מ״מ)</label>
              <input aria-label="קוטר חור (מ״מ)" type="number" step={0.5} min={0} max={12} value={cfg.holeDiameterMm} onChange={(e) => setCfg((p) => ({ ...p, holeDiameterMm: Number(e.target.value) || 0 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">מרווח בין תגים</label>
              <input aria-label="מרווח בין תגים" type="number" step={0.5} min={1.5} max={20} value={cfg.gapMm} onChange={(e) => setCfg((p) => ({ ...p, gapMm: Number(e.target.value) || 3 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">רוחב משטח (מ״מ)</label>
              <input aria-label="רוחב משטח (מ״מ)" type="number" min={100} max={1200} value={cfg.bedWidthMm} onChange={(e) => setCfg((p) => ({ ...p, bedWidthMm: Number(e.target.value) || 300 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">גובה משטח (מ״מ)</label>
              <input aria-label="גובה משטח (מ״מ)" type="number" min={100} max={900} value={cfg.bedHeightMm} onChange={(e) => setCfg((p) => ({ ...p, bedHeightMm: Number(e.target.value) || 200 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="גופן" value={cfg.fontId} onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
              {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
            <input aria-label="גודל גופן במ״מ" type="number" min={4} max={28} value={cfg.fontSizeMm} onChange={(e) => setCfg((p) => ({ ...p, fontSizeMm: Number(e.target.value) || 9 }))} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs tabular-nums" />
          </div>
          <input aria-label="שורה משנית"
            type="text"
            value={cfg.subtitle ?? ''}
            onChange={(e) => setCfg((p) => ({ ...p, subtitle: e.target.value }))}
            placeholder="שורה משנית קבועה לכל התגים (למשל: כיתה ב׳1)"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
      }
      canvas={(zoom) => view !== 'laser' ? (
        <div className="h-[420px] min-h-0 lg:h-full">
          <Viewport3D parts={parts} emptyLabel={error ?? undefined} fitKey={cfg.shape}
            bedSizeMm={Math.max(180, result?.totalWidthMm ?? 0, result?.totalHeightMm ?? 0)} />
        </div>
      ) : (
        <div
          className="my-auto w-full rounded-2xl bg-white p-3 shadow-md transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          {sheet && (
            <div className="laser-preview" dangerouslySetInnerHTML={{ __html: sheet.svgPreview }} />
          )}
        </div>
      )}
    />
  );
}
