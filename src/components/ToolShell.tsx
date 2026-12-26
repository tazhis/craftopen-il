import { useRef, useState, type ReactNode } from 'react';
import { ZoomIn, ZoomOut, Maximize2, ArrowRight, Eye, SlidersHorizontal } from 'lucide-react';

interface ToolShellProps {
  title: string;
  subtitle: string;
  badge?: string;
  onBack?: () => void;
  sidebar: ReactNode;
  toolbarExtras?: ReactNode;
  is3D?: boolean;
  exports?: ReactNode;
  metaBar?: ReactNode;
  canvas: (zoom: number) => ReactNode;
}

export function ToolShell({
  title,
  subtitle,
  badge,
  onBack,
  sidebar,
  toolbarExtras,
  is3D,
  exports,
  metaBar,
  canvas,
}: ToolShellProps) {
  const [zoom, setZoom] = useState(1);
  const previewRef = useRef<HTMLElement>(null);
  const editorRef = useRef<HTMLElement>(null);
  const hasModel = is3D !== undefined;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Header strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              title="חזרה לכל הכלים"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
              {badge && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  {badge}
                </span>
              )}
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                0 ₪ · ללא הרשמה
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{subtitle}</p>
          </div>
        </div>
        {exports && <div className="flex flex-wrap items-center gap-2 max-sm:[&_button]:px-2.5">{exports}</div>}
      </div>

      {hasModel && (
        <nav aria-label="ניווט בעורך" className="sticky top-16 z-30 mb-2 flex gap-2 bg-[#FAF9F6] py-2 lg:hidden">
          <button type="button" onClick={() => previewRef.current?.scrollIntoView({ block: 'start' })}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800">
            <Eye className="h-4 w-4" /> תצוגה מקדימה
          </button>
          <button type="button" onClick={() => editorRef.current?.scrollIntoView({ block: 'start' })}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white">
            <SlidersHorizontal className="h-4 w-4" /> עריכת העיצוב
          </button>
        </nav>
      )}

      {/* Main Split Workbench (RTL: sidebar appears on RIGHT, canvas on LEFT) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[410px_minmax(0,1fr)]">
        {/* Controls Sidebar (Right side in RTL) */}
        <aside ref={editorRef} className="flex min-w-0 scroll-mt-32 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:max-h-[max(460px,calc(100dvh-180px))] lg:overflow-y-auto">
          {sidebar}
        </aside>

        {/* Preview Stage (Left side in RTL) */}
        <section ref={previewRef} className={`flex min-h-[460px] min-w-0 scroll-mt-32 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:h-[calc(100dvh-180px)] ${hasModel ? 'order-first lg:order-none' : ''}`}>
          {/* Canvas Toolbar */}
          {(!is3D || toolbarExtras) && <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">{toolbarExtras}</div>
            {!is3D && <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.15) * 100) / 100))}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                title="הקטנה"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[46px] text-center text-xs font-semibold tabular-nums text-slate-700">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.2, Math.round((z + 0.15) * 100) / 100))}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                title="הגדלה"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                title="התאמה למסך"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>}
          </div>}

          {/* Interactive Stage */}
          <div className={is3D ? 'relative min-h-0 flex-1 p-2' : 'canvas-grid relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-5 sm:p-8'}>
            {canvas(zoom)}
          </div>

          {/* Footer Meta Bar */}
          {metaBar && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
              {metaBar}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
