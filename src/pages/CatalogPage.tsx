import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { TOOL_REGISTRY, TOOL_COUNT } from '../tools/registry';
import { CategoryPills, ToolCard, matchesCategory, type CategoryFilter } from '../components/ToolCard';

interface CatalogPageProps {
  navigate: (route: string) => void;
  initialCategory?: CategoryFilter;
}

export function CatalogPage({ navigate, initialCategory = 'הכל' }: CatalogPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);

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
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-[2.75rem] sm:leading-tight">
            קטלוג הכלים של CraftOpen
          </h1>
          <p className="mt-2 text-base text-slate-600">
            כל הכלים פתוחים לשימוש מיידי: לייזר, הדפסת תלת-ממד (STL / 3MF צבעוני) וכלי עברית.
          </p>
        </div>

        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input aria-label="חיפוש כלי או פורמט"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש כלי או פורמט (STL, סידור...)"
            className="w-full rounded-full border border-slate-300 bg-white py-3 pl-4 pr-11 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
          />
        </div>
      </div>

      <div className="mb-4">
        <CategoryPills value={category} onChange={setCategory} />
      </div>
      <p className="mb-5 text-sm text-slate-600" role="status">
        {filtered.length} מתוך {TOOL_COUNT} כלים חינמיים ופתוחים ללא הרשמה
      </p>

      {category==='הדפסת תלת-ממד' && <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <a href="#/print-pricing" className="flex flex-wrap justify-between gap-2 rounded-2xl bg-slate-900 px-6 py-4 text-sm font-bold text-white transition hover:bg-brand-800">
          <span>מדפיסים בהזמנה?</span><span>הצעת מחיר ללקוח ←</span>
        </a>
        <a href="#/print-calculator" className="flex flex-wrap justify-between gap-2 rounded-2xl bg-brand-100 px-6 py-4 text-sm font-bold text-brand-950 transition hover:bg-brand-200">
          <span>רוצים למכור מוצר מודפס?</span><span>בדיקת עלות וכדאיות ←</span>
        </a>
      </div>}
      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          לא נמצאו כלים התואמים לחיפוש ״{query}״.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} />
          ))}
        </div>
      )}
    </div>
  );
}
