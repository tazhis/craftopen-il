import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Download, FolderOpen, Info, Link2, RotateCcw, Save, TriangleAlert } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { Viewport3D } from '../components/Viewport3D';
import { Export3DButtons, Metrics3DBar } from '../components/Studio3DControls';
import { useModelParts } from '../components/useModelParts';
import { starter, studios, readProject, type Project, type StudioId } from '../lib/collection';
import { buildCollection, collectionSvg } from '../lib/collection3d';
import { assembleQr, qrLayout } from '../lib/qrStand';
import { clockHands } from '../lib/studioPreview';
import { BUNDLED_FONTS } from '../lib/fontEngine';
import { computeMeshMetrics, FILAMENT_SWATCHES } from '../lib/export3d';
import { downloadJson, downloadSvg, copyToClipboard } from '../lib/download';
import { trackDownload } from '../lib/analytics';

const fontIds = BUNDLED_FONTS.map(f => f.id);
const action = 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-brand-400 hover:text-brand-900';
const field = 'mt-1 block w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-900 focus:border-brand-500';
const title = 'block text-xs font-bold text-slate-700';
const segment = (active: boolean) => 'cursor-pointer rounded-lg border px-1.5 py-2 text-xs font-semibold transition ' +
  (active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50');

type Field = typeof studios[StudioId]['fields'][string];
function Dimension({ spec, value, set }: { spec: Field; value: number; set: (v: number) => void }) {
  const { label, min, max, step, unit } = spec;
  const [draft, setDraft] = useState<string>();
  const commit = () => {
    const n = Number(draft);
    if (draft && Number.isFinite(n)) {
      const snapped = min + step * Math.round((n - min) / step);
      set(Number(Math.max(min, Math.min(snapped, max)).toFixed(3)));
    }
    setDraft(undefined);
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_4.4rem] items-center gap-3">
      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-slate-700">
        <span>{label} {unit && <span className="text-slate-500">({unit})</span>}</span>
        <input type="range" aria-label={label} min={min} max={max} step={step}
          value={value} onChange={e => set(+e.target.value)} className="w-full cursor-pointer" />
      </label>
      <input type="number" inputMode="decimal" dir="ltr" aria-label={'ערך מדויק · ' + label}
        min={min} max={max} step={step} value={draft ?? value}
        onChange={e => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-center text-sm font-semibold tabular-nums" />
    </div>
  );
}

function Paint({ color, name, select }: { color: string; name: string; select: (hex: string) => void }) {
  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 px-2 py-1.5">
        <input type="color" value={color} onChange={e => select(e.target.value)}
          className="h-8 w-8 cursor-pointer rounded-md bg-white" />
        <span className="flex-1 text-xs font-semibold text-slate-700">{name}<span className="block text-[11px] font-normal uppercase text-slate-500" dir="ltr">{color}</span></span>
      </label>
      <div className="grid grid-cols-5 gap-y-1.5">
        {FILAMENT_SWATCHES.map(sw => <button key={sw.id} type="button" aria-label={name + ' · ' + sw.label}
          aria-pressed={sw.hex.toLowerCase() === color.toLowerCase()} title={sw.label}
          className="mx-auto h-5 w-5 cursor-pointer rounded-full border border-slate-300 aria-pressed:ring-2 aria-pressed:ring-brand-600 aria-pressed:ring-offset-1"
          style={{ backgroundColor: sw.hex }} onClick={() => select(sw.hex)} />)}
      </div>
    </div>
  );
}

function brightness(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i+2), 16));
  return 0.299*r + 0.587*g + 0.114*b;
}

interface Props { kind: StudioId; shared: string | null; onBack: () => void }
export default function CollectionStudio({ kind, shared, onBack }: Props) {
  const studio = studios[kind];
  const isQr = kind === 'qr-stand';
  const toolId = '3d-' + kind;
  const [seed] = useState(() => shared && !isQr ? readProject(shared, kind, fontIds) : null);
  const [cfg, setCfg] = useState<Project>(() => seed ?? starter(kind));
  const [notice, setNotice] = useState<string | null>(
    shared && !seed ? 'קישור העיצוב אינו תקין. נפתח עיצוב לדוגמה.' : null);
  const [toast, setToast] = useState<string | null>(null);
  const [assembled, setAssembled] = useState(isQr);
  const [showHands, setShowHands] = useState(false);
  const [time, setTime] = useState('10:10');
  const [bed, setBed] = useState(220);
  const file = useRef<HTMLInputElement>(null);
  const qrEmpty = isQr && !cfg.data.trim();
  const { parts, ready, error, builtFor } = useModelParts(qrEmpty ? null : cfg, buildCollection);
  const metrics = useMemo(() => computeMeshMetrics(parts), [parts]);
  const overlay = useMemo(() => {
    if (!builtFor || !parts.length) return [];
    if (assembled) return assembleQr(parts, builtFor);
    if (showHands) return clockHands(builtFor, time);
    return [];
  }, [assembled, showHands, parts, builtFor, time]);
  useEffect(() => () => { overlay.forEach(p => p.geometry.dispose()); }, [overlay]);
  const preview = useMemo(() => qrEmpty ? [] : assembled ? overlay : showHands ? [...parts, ...overlay] : parts,
    [qrEmpty, assembled, overlay, showHands, parts]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const showText = studio.inscription && (kind !== 'gyro' || cfg.style === 0);
  const tooLarge = ready && Math.max(metrics.widthMm, metrics.depthMm) > bed;
  const patch = (next: Partial<Project>) => setCfg(prev => ({ ...prev, ...next }));
  const choose = (i: number) => {
    const example = starter(kind, i);
    patch({ style: i, colors: example.colors, values: example.values });
  };
  const openProject = async (upload: File) => {
    try {
      const project = upload.size <= 8192 && readProject(await upload.text(), kind, fontIds);
      if (!project) {
        setNotice('בחרו קובץ JSON שנשמר במחולל הזה. העיצוב הנוכחי נשמר על המסך.');
        return;
      }
      setCfg(project);
      setNotice(null);
      setToast('העיצוב נטען');
    } catch {
      setNotice('לא ניתן לקרוא את הקובץ שנבחר.');
    }
  };
  const share = async () => {
    const url = new URL(window.location.href);
    url.hash = '/' + toolId + '?cfg=' + encodeURIComponent(JSON.stringify(cfg));
    const ok = await copyToClipboard(url.href).catch(() => false);
    setToast(ok ? 'הקישור לעיצוב הועתק' : 'ההעתקה נכשלה. אפשר לשמור קובץ עיצוב.');
  };
  const exportSvg = async () => {
    try {
      downloadSvg(await collectionSvg(cfg), 'craftopen-' + kind + '.svg');
      trackDownload(toolId, 'svg');
      setToast('אדום לחיתוך, שחור לחריטה');
    } catch {
      setNotice('הכנת קובץ הלייזר נכשלה. בדקו את הכיתוב ואת המידות.');
    }
  };
  const qrPitch = useMemo(() => isQr && !qrEmpty ? qrLayout(cfg).pitch : 0, [cfg, isQr, qrEmpty]);
  const qrContrast = isQr && brightness(cfg.colors[0]) - brightness(cfg.colors[1]) < 100;
  const info = isQr ? 'רוחב משבצת ' + qrPitch.toFixed(2) + ' מ״מ · הייצוא תמיד בפריסה שטוחה'
    : showHands ? 'המחוגים והמנגנון להמחשה בלבד'
    : kind === 'gyro' ? (cfg.values.count + 1) + ' חלקים נפרדים במשטח אחד'
    : kind === 'cables' ? 'פתח תעלה ' + +(cfg.values.mouth * cfg.values.bore / 100).toFixed(2) + ' מ״מ'
    : kind === 'trellis' ? 'מרחק בין יתדות ' + +(cfg.values.diameter * 0.46).toFixed(1) + ' מ״מ'
    : undefined;
  const steep = kind === 'lantern' && cfg.values.turn * Math.PI * cfg.values.diameter / 360 > cfg.values.height - 11;

  return (
    <ToolShell is3D title={studio.title} subtitle={studio.description} onBack={onBack}
      badge={studio.laser ? 'הדפסה ולייזר' : 'הדפסת תלת־ממד'}
      exports={<>
        <Export3DButtons parts={ready ? parts : []} toolId={toolId} filePrefix={'craftopen-' + kind}
          modelTitle={studio.shortTitle} onToast={setToast} />
        {studio.laser && <button type="button" className={action + ' disabled:opacity-50'} disabled={!ready} onClick={exportSvg}>
          <Download className="h-3.5 w-3.5" /> SVG ללייזר
        </button>}
      </>}
      toolbarExtras={<>
        <button type="button" className={action} onClick={() => downloadJson(cfg, 'craftopen-' + kind + '.json')}>
          <Save size={14} /> שמירת עיצוב
        </button>
        <button type="button" className={action} onClick={() => file.current?.click()}>
          <FolderOpen size={14} /> פתיחת עיצוב
        </button>
        <input type="file" hidden ref={file} accept=".json,application/json" onChange={e => {
          const upload = e.target.files?.[0];
          if (upload) void openProject(upload);
          e.target.value = '';
        }} />
        {!isQr && <button type="button" className={action} onClick={share} title="הקישור יכלול גם את הטקסט האישי">
          <Link2 size={14} /> העתקת קישור
        </button>}
        {isQr && <div className="flex gap-1">
          {[true, false].map(mode => <button key={String(mode)} type="button"
            aria-pressed={assembled === mode} className={segment(assembled === mode)}
            onClick={() => setAssembled(mode)}>{mode ? 'מורכב' : 'פריסה להדפסה'}</button>)}
        </div>}
        {kind === 'clock' && <div className="flex items-center gap-2">
          <button type="button" className={segment(showHands)} aria-pressed={showHands}
            onClick={() => setShowHands(on => !on)}>הדמיית מחוגים</button>
          {showHands && <input type="time" aria-label="שעה להדמיה" dir="ltr" className={action}
            value={time} onChange={e => setTime(e.target.value)} />}
        </div>}
        {notice && <div className="flex w-full items-center gap-3 text-xs text-amber-900" role="alert">
          {notice}<button type="button" className="underline" onClick={() => setNotice(null)}>סגירה</button>
        </div>}
      </>}
      metaBar={<>
        {ready && <Metrics3DBar metrics={metrics} toast={null} extra={info} />}
        {tooLarge && <div className="flex items-center gap-1.5 font-semibold text-rose-700" role="alert">
          <TriangleAlert size={15} /> הפריסה חורגת ממשטח של {bed} מ״מ. הקטינו את המידות או בדקו סיבוב בסלייסר.
        </div>}
        {toast && <span role="status" className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white">{toast}</span>}
      </>}
      canvas={() => <div className="h-[390px] w-full lg:h-full">
        <Viewport3D parts={preview} bedSizeMm={bed} ledDiameterMm={kind === 'lantern' ? cfg.values.seat : undefined}
          fitKey={kind + '-' + assembled} emptyLabel={qrEmpty ? 'הזינו קישור או טקסט ליצירת הקוד' : error} />
      </div>}
      sidebar={<div className="space-y-4 text-sm">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className={title}>עיצובים להתחלה</span>
            <button type="button" onClick={() => setCfg(starter(kind))} className="flex cursor-pointer items-center gap-1 text-xs text-slate-600 hover:text-brand-800">
              <RotateCcw size={12} /> איפוס
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {studio.samples.map((sample, i) => {
              const active = cfg.style === i && cfg.colors.every((c, j) => c === sample.colors[j]) &&
                Object.entries(studio.fields).every(([key, f]) => cfg.values[key] === (sample.changes?.[key] ?? f.initial));
              return <button key={sample.name} type="button" aria-pressed={active} onClick={() => choose(i)}
                className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-slate-50 pb-1.5 text-xs font-bold text-slate-700 transition hover:border-brand-500 aria-pressed:border-brand-600 aria-pressed:bg-brand-50">
                <img src={'./samples/' + kind + '-' + i + '.webp'} alt=""
                  className="h-16 w-full object-contain py-1 transition group-hover:scale-105" />
                {sample.name}
              </button>;
            })}
          </div>
        </div>
        {isQr && <label className={title}>קישור או טקסט לקוד
          <input type="text" maxLength={120} dir="auto" value={cfg.data} onChange={e => patch({ data: e.target.value })} className={field} />
          {qrEmpty && <span className="text-rose-700">נדרש תוכן לקוד</span>}
          {(qrContrast || (!qrEmpty && qrPitch < 1.15)) && <span role="alert" className="mt-1 block text-amber-800">
            {qrContrast ? 'לסריקה טובה בחרו לוח בהיר וקוד כהה.' : 'הקוד צפוף. מומלץ להרחיב את הלוח או לקצר את התוכן.'}
          </span>}
        </label>}
        <div>
          <div className={title}>{studio.styleLabel}</div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {studio.styles.map((name, i) => <button type="button" key={name} aria-pressed={cfg.style === i}
              className={segment(cfg.style === i)} onClick={() => patch({ style: i })}>{name}</button>)}
          </div>
        </div>
        {showText && studio.inscription && <div className="grid grid-cols-[1.25fr_1fr] gap-2">
          <label className={title}>{studio.inscription[0]}
            <input type="text" value={cfg.text} maxLength={studio.inscription[2]} className={field} dir="auto"
              onChange={e => patch({ text: e.target.value })} />
          </label>
          <label className={title}>גופן
            <select className={field} value={cfg.font} onChange={e => patch({ font: e.target.value })}>
              {BUNDLED_FONTS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
        </div>}
        <div className="space-y-2.5 border-y border-slate-200 py-3">
          {Object.entries(studio.fields).map(([key, spec]) => <Dimension key={key} spec={spec} value={cfg.values[key]}
            set={v => patch({ values: { ...cfg.values, [key]: v } })} />)}
          {steep && <div className="text-xs text-amber-800">הצלעות בשיפוע חד. להדפסה קלה יותר הגדילו גובה או הקטינו את הפיתול.</div>}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <Paint name={isQr ? 'לוח' : 'גוף'} color={cfg.colors[0]} select={hex => patch({ colors: [hex, cfg.colors[1]] })} />
          <button type="button" className={action + ' mt-2'} title="החלפת צבעים" aria-label="החלפת צבעים"
            onClick={() => patch({colors: [cfg.colors[1],cfg.colors[0]]})}><ArrowLeftRight size={14} /></button>
          <Paint name={isQr ? 'קוד ובסיס' : 'הדגשה'} color={cfg.colors[1]} select={hex => patch({ colors: [cfg.colors[0], hex] })} />
        </div>
        <label className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs font-semibold text-slate-700">
          גודל משטח להדפסה
          <select className="rounded-lg border border-slate-200 px-2 py-1.5" value={bed} onChange={e => setBed(+e.target.value)}>
            {[180, 220, 256, 300, 350].map(mm => <option key={mm} value={mm}>{mm} × {mm} מ״מ</option>)}
          </select>
        </label>
        <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
          <Info className="mt-0.5 shrink-0" size={15}/><div>{studio.tip}
          {studio.laser && <p className="mt-1.5">בקובץ SVG אדום מיועד לחיתוך ושחור לחריטה. הקובץ ללא קיזוז קרף.</p>}</div>
        </div>
      </div>}
    />
  );
}
