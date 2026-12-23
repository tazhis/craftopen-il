import { useEffect } from 'react';
import { X, Layers, Image as ImageIcon, ShieldAlert, FileCheck2 } from 'lucide-react';

interface LaserGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function LaserGuideModal({ open, onClose }: LaserGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="laser-guide-title"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              מתחילים בכיף
            </span>
            <h2 id="laser-guide-title" className="mt-1 font-serif-he text-xl font-bold text-slate-900 sm:text-2xl">
              מדריך 30 שניות: מהעלאה ועד חריטה מושלמת
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="סגור מדריך"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Guide Cards */}
        <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-600" />
              פתיחה ב-LightBurn / xTool
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              גוררים את קובץ ה-<span dir="ltr" className="font-mono font-semibold">SVG</span> ישירות למשטח העבודה. המידות כבר במילימטרים מדויקים והטקסט העברי מומר לנתיבים (<code className="rounded bg-white px-1">&lt;path&gt;</code>) כך שהוא לעולם לא יתהפך.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Layers className="h-4 w-4 shrink-0 text-blue-600" />
              מקרא צבעי שכבות
            </div>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-600">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-black" />
                <span><strong>שחור:</strong> חריטת מילוי (<span dir="ltr" className="font-mono">Fill</span>)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-600" />
                <span><strong>אדום:</strong> חיתוך (<span dir="ltr" className="font-mono">Line</span> לג׳יג/קופסה/תג)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
                <span><strong>כחול:</strong> קו עזר ומיקום (כבו <span dir="ltr" className="font-mono">Output</span> לפני חריטה)</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <ImageIcon className="h-4 w-4 shrink-0 text-amber-600" />
              חריטת דיוקן (300 DPI)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              כשמשלבים תמונה, הפעילו ב-LightBurn את מצב <strong dir="ltr" className="font-mono text-slate-900">Pass-Through</strong> — האתר כבר ביצע המרה מדויקת (<span dir="ltr">Atkinson / Jarvis</span>) שלא כדאי לעבד שוב.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-center gap-2 font-bold text-amber-950 text-sm">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              בטיחות לפני הכול (PU ולא PVC)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
              חובה לוודא שהכריכה עשויה <strong>PU</strong> ולא PVC/ויניל (שפולט גז כלור רעיל ומאכל את המכונה). תמיד בצעו בדיקת טסט קטנה לפני חריטה על ספר שלם.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-6 py-3">
          <span className="text-[11px] text-slate-500">טיפ: אפשר ללחוץ Esc או מחוץ לחלון כדי לסגור</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-amber-700 cursor-pointer"
          >
            הבנתי, בואו נתחיל!
          </button>
        </div>
      </div>
    </div>
  );
}
