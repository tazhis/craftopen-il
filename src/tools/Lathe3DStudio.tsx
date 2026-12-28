import { useEffect, useMemo, useState } from 'react';
import { Wine } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  Export3DButtons,
  FilamentSwatchPicker,
  Metrics3DBar,
  Slider3D,
} from '../components/Studio3DControls';
import {
  buildLathe3DParts,
  type Lathe3DConfig,
  type LathePieceType,
  type LatheSurfaceStyle,
} from '../lib/lathe3d';
import { computeMeshMetrics, type MeshPart3D } from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';

const PIECES: Array<{ id: LathePieceType; label: string; defaultText: string; h: number; d: number }> = [
  { id: 'kiddush-goblet', label: 'גביע קידוש + תחתית', defaultText: 'שבת שלום', h: 138, d: 68 },
  { id: 'shabbat-candlesticks', label: 'זוג פמוטי שבת', defaultText: 'שבת קודש', h: 128, d: 62 },
  { id: 'havdalah-spice', label: 'מגדל בשמים להבדלה', defaultText: '', h: 145, d: 58 },
  { id: 'honey-dish', label: 'צלוחית דבש + מכסה', defaultText: 'שנה טובה', h: 78, d: 86 },
];

const SURFACES: Array<{ id: LatheSurfaceStyle; label: string }> = [
  { id: 'twist', label: 'ספירלה מפוסלת' },
  { id: 'fluted', label: 'גלי מעוצב' },
  { id: 'faceted', label: 'פאות גיאומטריות' },
  { id: 'smooth', label: 'חלק קלאסי' },
];

export function Lathe3DStudio({ onBack,candles=false }: { candles?:boolean; onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<Lathe3DConfig>({
    piece: candles?'shabbat-candlesticks':'kiddush-goblet',
    surface: 'twist',
    heightMm: candles?128:138,
    diameterMm: candles?62:68,
    addSaucer: true,
    text: candles?'שבת קודש':'שבת שלום',
    fontId: 'david-bold',
    baseColor: '#1E293B',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildLathe3DParts(cfg)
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
      is3D title={candles?"זוג פמוטי שבת":"גביע קידוש, בשמים ודבש"}
      subtitle={candles?"פמוטים דקורטיביים לנרות LED בלבד. אין להשתמש באש גלויה.":"גביע קידוש עם תחתית, מגדל בשמים וצלוחית דבש עם הקדשה עברית"}
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <Export3DButtons
          parts={parts}
          toolId={candles?"3d-candles":"3d-kiddush"}
          filePrefix={`judaica-lathe-${cfg.piece}`}
          modelTitle={`Ceremonial ${cfg.piece}`}
          onToast={showToast}
        />
      }
      metaBar={<Metrics3DBar metrics={metrics} toast={toast} />}
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
              <Wine className="h-3.5 w-3.5 text-brand-600" /> סוג הכלי
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {PIECES.filter(p=>(p.id==="shabbat-candlesticks")===candles).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setCfg((prev) => ({
                      ...prev,
                      piece: p.id,
                      heightMm: p.h,
                      diameterMm: p.d,
                      text: p.defaultText,
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-right text-xs font-bold cursor-pointer ${
                    cfg.piece === p.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">טקסטורת מעטפת</label>
            <div className="grid grid-cols-2 gap-1.5">
              {SURFACES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, surface: s.id }))}
                  className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                    cfg.surface === s.id
                      ? 'border-brand-600 bg-brand-50 text-brand-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {cfg.piece !== 'havdalah-spice' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">כיתוב עברי עגול על הכלי</label>
                <input aria-label="כיתוב עברי עגול על הכלי"
                  type="text"
                  value={cfg.text}
                  onChange={(e) => setCfg((p) => ({ ...p, text: e.target.value }))}
                  placeholder="למשל: שבת שלום"
                  className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold"
                />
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
            </>
          )}

          {(cfg.piece === 'kiddush-goblet' || cfg.piece === 'honey-dish') && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
              <span>{cfg.piece === 'kiddush-goblet' ? 'כלול תחתית תואמת על המשטח' : 'כלול מכסה תואם על המשטח'}</span>
              <input
                type="checkbox"
                checked={cfg.addSaucer}
                onChange={(e) => setCfg((p) => ({ ...p, addSaucer: e.target.checked }))}
                className="accent-brand-600"
              />
            </label>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <Slider3D label="גובה" value={cfg.heightMm} min={55} max={180} step={4} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, heightMm: v }))} />
            <Slider3D label="קוטר" value={cfg.diameterMm} min={48} max={110} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, diameterMm: v }))} />
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <FilamentSwatchPicker label="צבע גוף (פילמנט 1)" value={cfg.baseColor} onChange={(hex) => setCfg((p) => ({ ...p, baseColor: hex }))} />
            <FilamentSwatchPicker label="צבע עיטורי זהב וכיתוב (פילמנט 2)" value={cfg.accentColor} onChange={(hex) => setCfg((p) => ({ ...p, accentColor: hex }))} />
          </div>
        </div>
      }
      canvas={() => (
        <div className="h-full w-full min-h-[480px]">
          <Viewport3D parts={parts} bedSizeMm={250} />
        </div>
      )}
    />
  );
}
