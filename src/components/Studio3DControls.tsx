import { Download, Layers } from 'lucide-react';
import {
  FILAMENT_SWATCHES,
  exportBinaryStl,
  exportMultiColor3mf,
  type MeshMetrics3D,
  type MeshPart3D,
} from '../lib/export3d';
import { downloadBinaryFile, slugifyFilename } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function Slider3D({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-0.5 flex justify-between text-xs">
        <span className="text-slate-600">{label}</span>
        <span className="font-bold tabular-nums text-slate-900">
          <bdi dir="ltr">{value}</bdi>
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  );
}

export function FilamentSwatchPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-bold text-slate-700">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {FILAMENT_SWATCHES.map((sw) => (
          <button
            key={sw.id}
            type="button"
            title={sw.label}
            onClick={() => onChange(sw.hex)}
            className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
              value.toUpperCase() === sw.hex.toUpperCase()
                ? 'scale-110 border-amber-600 shadow-xs'
                : 'border-slate-300'
            }`}
            style={{ backgroundColor: sw.hex }}
          />
        ))}
      </div>
    </div>
  );
}

export function Export3DButtons({
  parts,
  toolId,
  filePrefix,
  modelTitle,
  singleColor = false,
  onToast,
}: {
  parts: MeshPart3D[];
  toolId: string;
  filePrefix: string;
  modelTitle: string;
  singleColor?: boolean;
  onToast: (msg: string) => void;
}) {
  const disabled = parts.length === 0;
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          const bytes = exportMultiColor3mf(parts, modelTitle);
          downloadBinaryFile(bytes, `${slugifyFilename(filePrefix, toolId)}.3mf`, 'model/3mf');
          trackDownload(toolId, '3mf');
          onToast(singleColor ? 'קובץ 3MF ירד בהצלחה' : 'קובץ 3MF צבעוני ל-Bambu/Orca/Prusa ירד בהצלחה!');
        }}
        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
      >
        <Layers className="h-3.5 w-3.5" /> {singleColor ? '3MF' : '3MF צבעוני'}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          const buf = exportBinaryStl(parts);
          downloadBinaryFile(buf, `${slugifyFilename(filePrefix, toolId)}.stl`, 'model/stl');
          trackDownload(toolId, 'stl');
          onToast('קובץ STL אטום להדפסה ירד בהצלחה!');
        }}
        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" /> STL
      </button>
    </>
  );
}

export function Metrics3DBar({
  metrics,
  toast,
  extra,
}: {
  metrics: MeshMetrics3D;
  toast: string | null;
  extra?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 tabular-nums">
      <span>
        <strong>מידות:</strong> {metrics.widthMm}×{metrics.depthMm}×{metrics.heightMm} מ״מ
      </span>
      <span>
        <strong>הערכת PLA:</strong> ~{metrics.estGramsPla} גרם
      </span>
      <span>
        <strong>זמן משוער:</strong> ~{metrics.estMinutes} דק׳
      </span>
      <span>
        <strong>משולשים:</strong> {metrics.triangles.toLocaleString('en-US')}
      </span>
      {extra && <span className="text-slate-600">{extra}</span>}
      {metrics.estGramsPla>0 && metrics.estMinutes>0 &&
        <a className="font-bold text-teal-800 underline" target="_blank" rel="noopener"
          href={'#/print-pricing?cfg='+metrics.estGramsPla+','+Math.round(metrics.estMinutes)}>תמחור לפי האומדן ↗</a>}
      {toast && (
        <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-white">
          {toast}
        </span>
      )}
    </div>
  );
}
