import { useState } from 'react';
import { Box, LoaderCircle } from 'lucide-react';
import { exportBinaryStl, type MeshPart3D } from '../lib/export3d';
import { downloadBinaryFile } from '../lib/download';
import { trackDownload } from '../lib/analytics';
import { disposeParts } from '../lib/svgToThreeShapes';

export function StlDownload({ build, filename, tool, prepared }: {
  build: (() => Promise<MeshPart3D[]>) | null;
  filename: string;
  tool: string;
  prepared?: MeshPart3D[];
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const download = async () => {
    if (!build || busy) return;
    setError(false);
    setBusy(true);
    let model: MeshPart3D[] | undefined;
    try {
      await new Promise(resolve => setTimeout(resolve, 30));
      model = prepared ?? await build();
      downloadBinaryFile(exportBinaryStl(model), filename + '.stl', 'model/stl');
      trackDownload(tool, 'stl');
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      if (model && !prepared) disposeParts(model);
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" onClick={download} disabled={!build || busy} aria-busy={busy}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Box className="h-4 w-4" />}
        {busy ? 'מכין STL…' : 'STL להדפסה'}
      </button>
      {error && <span role="alert" className="text-xs text-red-800">הייצוא נכשל. בדקו את המידות ונסו שוב.</span>}
    </>
  );
}

export function PreviewModes<T extends string>({ value, options, onChange }: {
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label="מצב תצוגה" className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
      {options.map(([id, title]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}
          className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${id === value
            ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{title}</button>
      ))}
    </div>
  );
}
