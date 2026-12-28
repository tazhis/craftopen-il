import { useMemo, useState } from 'react';
import { Search, ArrowLeft } from 'lucide-react';
import { TOOL_CATEGORIES, TOOL_REGISTRY, TOOL_COUNT, supportsPrinting, type ToolCategory, type ToolRegistryEntry } from '../tools/registry';
import { ToolCardArt } from '../components/ToolCardArt';

interface CatalogPageProps {
  navigate: (route: string) => void;
  initialCategory?: 'הכל' | ToolCategory;
}

function matchesCategory(tool: ToolRegistryEntry, category: 'הכל' | ToolCategory) {
  return category === 'הכל' || tool.category === category ||
    (category === 'הדפסת תלת-ממד' && supportsPrinting(tool)) ||
    (category === 'חיתוך לייזר' && tool.formats.includes('SVG לייזר'));
}

export function CatalogPage({ navigate, initialCategory = 'הכל' }: CatalogPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'הכל' | ToolCategory>(initialCategory);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOL_REGISTRY.filter((t) => {
      if (!matchesCategory(t, category)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) || t.id.includes(q) || t.shortTitle.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.formats.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-800">
            {filtered.length} מתוך {TOOL_COUNT} כלים חינמיים ופתוחים ללא הרשמה
          </span>
          <h1 className="mt-2 font-serif-he text-3xl font-bold text-slate-900 sm:text-4xl">
            קטלוג הכלים של CraftOpen
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            כל הכלים פתוחים לשימוש מיידי — לייזר, הדפסת תלת-ממד (STL / 3MF צבעוני) וכלי עברית.
          </p>
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש כלי או פורמט (STL, 3MF, DXF, סידור...)"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {TOOL_CATEGORIES.map((cat) => {
          const count = TOOL_REGISTRY.filter(t => matchesCategory(t, cat)).length;
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {category === 'הדפסת תלת-ממד' && (
        <button
          type="button"
          onClick={() => navigate('/print-calculator')}
          className="mb-6 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-right text-sm text-slate-700 transition hover:border-amber-400 cursor-pointer"
        >
          <span><strong className="text-slate-900">רוצים למכור את ההדפסות?</strong> חשבו עלות, מחיר וכדאיות.</span>
          <span className="inline-flex items-center gap-1 font-bold text-amber-800">
            מחשבון הדפסה <ArrowLeft className="h-4 w-4" />
          </span>
        </button>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          לא נמצאו כלים התואמים לחיפוש ״{query}״.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => navigate(tool.route)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
            >
              <ToolCardArt id={tool.id} />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {tool.category}
                    </span>
                    {tool.badge && (
                      <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {tool.badge}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-amber-800 transition">{tool.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{tool.description}</p>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap gap-1">
                    {tool.formats.map((f) => (
                      <span key={f} className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {f}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:text-amber-700">
                    פתח כלי <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
