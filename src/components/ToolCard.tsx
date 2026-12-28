import { ArrowLeft } from 'lucide-react';
import {
  TOOL_CATEGORIES,
  TOOL_REGISTRY,
  supportsPrinting,
  type ToolCategory,
  type ToolRegistryEntry,
} from '../tools/registry';
import { ToolCardArt } from './ToolCardArt';

export type CategoryFilter = 'הכל' | ToolCategory;

export function matchesCategory(tool: ToolRegistryEntry, category: CategoryFilter) {
  return category === 'הכל' || tool.category === category ||
    (category === 'הדפסת תלת-ממד' && supportsPrinting(tool)) ||
    (category === 'חיתוך לייזר' && tool.formats.includes('SVG לייזר'));
}

export function CategoryPills({
  value,
  onChange,
}: {
  value: CategoryFilter;
  onChange: (category: CategoryFilter) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="סינון לפי קטגוריה">
      {TOOL_CATEGORIES.map((cat) => {
        const active = value === cat;
        return (
          <button
            key={cat}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(cat)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition cursor-pointer ${
              active ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 shadow-card hover:text-slate-950'
            }`}
          >
            {cat}{' '}
            <span className={`tabular-nums ${active ? 'text-slate-300' : 'text-slate-500'}`}>
              {TOOL_REGISTRY.filter((t) => matchesCategory(t, cat)).length}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ToolCard({ tool, onOpen }: { tool: ToolRegistryEntry; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex flex-col rounded-3xl bg-white p-2.5 text-right shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover cursor-pointer"
    >
      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-[1.25rem]">
        <ToolCardArt id={tool.id} />
        {tool.badge && (
          <span className="absolute right-2.5 top-2.5 rounded-lg bg-slate-950/85 px-2.5 py-1 text-xs font-medium text-white">
            {tool.badge}
          </span>
        )}
      </div>
      <div className="flex w-full flex-1 items-end justify-between gap-4 px-3 pb-3 pt-4">
        <div className="min-w-0 self-start">
          <h3 className="text-lg font-bold leading-snug text-slate-900">{tool.title}</h3>
          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">{tool.description}</p>
          <p className="mt-3 text-xs font-medium text-slate-500">
            {tool.formats.map((format, i) => (
              <span key={format}>{i > 0 && ' · '}<bdi dir="rtl">{format}</bdi></span>
            ))}
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-900 text-slate-900 transition group-hover:bg-slate-900 group-hover:text-white">
          <ArrowLeft className="h-4 w-4" />
        </span>
      </div>
    </button>
  );
}
