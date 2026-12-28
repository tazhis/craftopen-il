import { useEffect, useState } from 'react';
import { Copy, Check, Download, ArrowRight } from 'lucide-react';
import { FIXER_PROFILES, toVisualOrder } from '../lib/hebrewBidi';
import { getAllFonts, loadFont, textToSvgPath } from '../lib/fontEngine';
import { copyToClipboard, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

export function HebrewFixerTool({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [profileId, setProfileId] = useState(FIXER_PROFILES[0].id);
  const [input, setInput] = useState('לכבוד בר המצווה של יוסף (2026) — LightBurn v2.0!');
  const [stripNiqqud, setStripNiqqud] = useState(false);
  const [mirrorBrackets, setMirrorBrackets] = useState(true);
  const [keepNumbersLtr, setKeepNumbersLtr] = useState(true);
  const [keepLatinLtr, setKeepLatinLtr] = useState(true);
  const [fontId, setFontId] = useState('frank-bold');
  const [copied, setCopied] = useState(false);
  const [svgPathPreview, setSvgPathPreview] = useState('');

  const profile = FIXER_PROFILES.find((p) => p.id === profileId) ?? FIXER_PROFILES[0];

  const selectProfile = (id: typeof profileId) => {
    setProfileId(id);
    const p = FIXER_PROFILES.find((x) => x.id === id);
    if (p) {
      setStripNiqqud(p.options.stripNiqqud);
      setMirrorBrackets(p.options.mirrorBrackets);
      setKeepNumbersLtr(p.options.keepNumbersLtr);
      setKeepLatinLtr(p.options.keepLatinLtr);
    }
  };

  const fixedOutput = toVisualOrder(input, {
    mirrorBrackets,
    keepNumbersLtr,
    keepLatinLtr,
    stripNiqqud,
  });

  useEffect(() => {
    let cancelled = false;
    loadFont(fontId).then((font) => {
      if (cancelled) return;
      const lines = (input.trim() ? input : 'דוגמה').split(/\r?\n/);
      const lineH = 18;
      const paths = lines.map((ln, idx) =>
        textToSvgPath(font, ln, {
          fontSizeMm: 14,
          x: 100,
          y: 22 + idx * lineH,
          align: 'center',
          maxWidthMm: 185,
          bidi: { mirrorBrackets, keepNumbersLtr, keepLatinLtr, stripNiqqud },
        })
      );
      const totalH = Math.max(40, lines.length * lineH + 24);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="${totalH}mm" viewBox="0 0 200 ${totalH}">
  <g fill="#0F172A">${paths.map((p) => `<path d="${p.d}" />`).join('')}</g>
</svg>`;
      setSvgPathPreview(svg);
    });
    return () => {
      cancelled = true;
    };
  }, [input, fontId, mirrorBrackets, keepNumbersLtr, keepLatinLtr, stripNiqqud]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(fixedOutput);
    if (ok) {
      trackDownload('hebrew-fixer', 'copy');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">מתקן עברית הפוכה (RTL)</h1>
          <p className="text-sm text-slate-600">
            ל-LightBurn, xTool, Cricut, Silhouette ו-AutoCAD — כולל שמירת מספרים, אנגלית, סוגריים וניקוד + הורדת SVG וקטורי
          </p>
        </div>
      </div>

      {/* Software Presets */}
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {FIXER_PROFILES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectProfile(p.id)}
            className={`rounded-xl border p-3 text-right transition cursor-pointer ${
              profileId === p.id
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
            }`}
          >
            <div className="text-xs font-bold">{p.name}</div>
            <div className={`mt-1 text-[11px] ${profileId === p.id ? 'text-slate-300' : 'text-slate-500'}`}>
              {p.description}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <label className="mb-2 block text-sm font-bold text-slate-900">הדביקו טקסט רגיל בעברית:</label>
          <textarea aria-label="הדביקו טקסט רגיל בעברית:"
            rows={5}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-base text-slate-900 outline-none focus:border-amber-600 focus:bg-white"
            placeholder="כתבו כאן..."
          />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-700">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={mirrorBrackets} onChange={(e) => setMirrorBrackets(e.target.checked)} className="accent-amber-600" />
              היפוך סוגריים
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={keepNumbersLtr} onChange={(e) => setKeepNumbersLtr(e.target.checked)} className="accent-amber-600" />
              שמור מספרים LTR
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={keepLatinLtr} onChange={(e) => setKeepLatinLtr(e.target.checked)} className="accent-amber-600" />
              שמור אנגלית LTR
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={stripNiqqud} onChange={(e) => setStripNiqqud(e.target.checked)} className="accent-amber-600" />
              הסר ניקוד
            </label>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-bold text-slate-900">תוצאה מוכנה להדבקה</label>
                <span dir="ltr" className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {profile.name}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'הועתק!' : 'העתק טקסט'}
              </button>
            </div>
            <textarea aria-label="טקסט מתוקן להעתקה"
              readOnly
              dir="ltr"
              rows={5}
              value={fixedOutput}
              className="w-full rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 font-mono text-base text-slate-900 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Direct SVG Vector Path Alternative */}
      <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">מעדיפים אפס התעסקות? הורידו ישירות SVG וקטורי (Paths)</h2>
            <p className="text-xs text-slate-600">כל אות מומרת לצורה וקטורית סגורה — לא תתבלבל באף תוכנה בעולם.</p>
          </div>
          <div className="flex items-center gap-2">
            <select aria-label="גופן"
              value={fontId}
              onChange={(e) => setFontId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold"
            >
              {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
            <button
              type="button"
              disabled={!svgPathPreview}
              onClick={() => {
                downloadSvg(svgPathPreview, 'hebrew-fixed-vector.svg');
                trackDownload('hebrew-fixer', 'svg');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> הורד SVG וקטורי
            </button>
          </div>
        </div>
        {svgPathPreview && (
          <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-4">
            <div className="svg-preview-box max-h-36" dangerouslySetInnerHTML={{ __html: svgPathPreview }} />
          </div>
        )}
      </div>
    </div>
  );
}
