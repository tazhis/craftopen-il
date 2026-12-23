import { useEffect, useMemo, useState } from 'react';
import { Type } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import {
  Export3DButtons,
  FilamentSwatchPicker,
  Metrics3DBar,
  Slider3D,
} from '../components/Studio3DControls';
import {
  buildNameplate3DParts,
  type DoorPlaqueShape,
  type Nameplate3DConfig,
  type NameplateMode,
  type PlaqueEmblem,
} from '../lib/nameplate3d';
import { computeMeshMetrics, type MeshPart3D } from '../lib/export3d';
import { getAllFonts } from '../lib/fontEngine';
import { disposeParts } from '../lib/svgToThreeShapes';

const MODES: Array<{ id: NameplateMode; label: string; line1: string; line2: string; w: number; h: number; t: number }> = [
  { id: 'door-plaque', label: 'שלט דלת לבית', line1: 'משפחת כהן', line2: 'כאן גרים בכיף', w: 160, h: 92, t: 4.5 },
  { id: 'desk-wedge', label: 'שלט שולחני זוויתי', line1: 'ד״ר יעל לוי', line2: 'מנהלת פיתוח', w: 165, h: 46, t: 10 },
  { id: 'standing-script', label: 'אותיות עומדות 3D', line1: 'משפחה', line2: 'אהבה · ברכה · שלום', w: 175, h: 46, t: 16 },
];

const PLAQUE_SHAPES: Array<{ id: DoorPlaqueShape; label: string }> = [
  { id: 'arch', label: 'קשת בוטיק' },
  { id: 'rounded-rect', label: 'מלבן מעוגל' },
  { id: 'hexagon', label: 'משושה' },
];

const EMBLEMS: Array<{ id: PlaqueEmblem; label: string }> = [
  { id: 'hamsa', label: 'חמסה' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'heart', label: 'לב' },
  { id: 'crown', label: 'כתר' },
  { id: 'none', label: 'ללא' },
];

export function Nameplate3DStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<Nameplate3DConfig>({
    mode: 'door-plaque',
    plaqueShape: 'arch',
    emblem: 'hamsa',
    line1: 'משפחת כהן',
    line2: 'כאן גרים בכיף',
    widthMm: 160,
    heightMm: 92,
    thicknessMm: 4.5,
    addMountHoles: false,
    fontId: 'david-bold',
    baseColor: '#1E293B',
    accentColor: '#D4A438',
  });
  const [parts, setParts] = useState<MeshPart3D[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      buildNameplate3DParts(cfg)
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
      title="שלט דלת, שלט שולחני ואותיות עומדות 3D"
      subtitle="שלט כניסה לבית עם מסגרת וסמל, שלט מנהלים זוויתי לשולחן, או אותיות עבריות עבות עומדות על מעמד — ב-2 צבעי פילמנט"
      badge="3MF צבעוני + STL"
      onBack={onBack}
      exports={
        <Export3DButtons
          parts={parts}
          toolId="3d-nameplate"
          filePrefix={`sign3d-${cfg.mode}-${cfg.line1}`}
          modelTitle={`Sign3D ${cfg.line1}`}
          onToast={showToast}
        />
      }
      metaBar={<Metrics3DBar metrics={metrics} toast={toast} />}
      sidebar={
        <div className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
              <Type className="h-3.5 w-3.5 text-amber-600" /> סוג השלט
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      mode: m.id,
                      line1: m.line1,
                      line2: m.line2,
                      widthMm: m.w,
                      heightMm: m.h,
                      thicknessMm: m.t,
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-right text-xs font-bold cursor-pointer ${
                    cfg.mode === m.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">שורה ראשית</label>
              <input
                type="text"
                value={cfg.line1}
                onChange={(e) => setCfg((p) => ({ ...p, line1: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">שורה משנית (אופציונלי)</label>
              <input
                type="text"
                value={cfg.line2}
                onChange={(e) => setCfg((p) => ({ ...p, line2: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {cfg.mode === 'door-plaque' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">צורת שלט</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PLAQUE_SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setCfg((p) => ({ ...p, plaqueShape: s.id }))}
                      className={`rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer ${
                        cfg.plaqueShape === s.id
                          ? 'border-amber-600 bg-amber-50 text-amber-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">סמל עליון בולט</label>
                <div className="flex flex-wrap gap-1.5">
                  {EMBLEMS.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setCfg((p) => ({ ...p, emblem: e.id }))}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        cfg.emblem === e.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
                <span>חורי הברגה בצדדים (4 מ״מ)</span>
                <input
                  type="checkbox"
                  checked={cfg.addMountHoles}
                  onChange={(e) => setCfg((p) => ({ ...p, addMountHoles: e.target.checked }))}
                  className="accent-amber-600"
                />
              </label>
            </>
          )}

          <select
            value={cfg.fontId}
            onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {fonts.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
          </select>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <Slider3D label="רוחב" value={cfg.widthMm} min={90} max={230} step={5} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, widthMm: v }))} />
            <Slider3D label={cfg.mode === 'standing-script' ? 'גובה אותיות' : 'גובה'} value={cfg.heightMm} min={32} max={130} step={2} unit="מ״מ" onChange={(v) => setCfg((p) => ({ ...p, heightMm: v }))} />
            {cfg.mode !== 'desk-wedge' && (
              <Slider3D
                label={cfg.mode === 'standing-script' ? 'עובי אותיות' : 'עובי בסיס'}
                value={cfg.thicknessMm}
                min={cfg.mode === 'standing-script' ? 10 : 3.4}
                max={cfg.mode === 'standing-script' ? 24 : 8}
                step={cfg.mode === 'standing-script' ? 1 : 0.4}
                unit="מ״מ"
                onChange={(v) => setCfg((p) => ({ ...p, thicknessMm: v }))}
              />
            )}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <FilamentSwatchPicker label="צבע בסיס (פילמנט 1)" value={cfg.baseColor} onChange={(hex) => setCfg((p) => ({ ...p, baseColor: hex }))} />
            <FilamentSwatchPicker label="צבע טקסט ועיטור (פילמנט 2)" value={cfg.accentColor} onChange={(hex) => setCfg((p) => ({ ...p, accentColor: hex }))} />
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
