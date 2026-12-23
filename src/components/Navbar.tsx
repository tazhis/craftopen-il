import { useEffect, useState } from 'react';
import { Menu, X, Sparkles, ShieldCheck } from 'lucide-react';
import { TOOL_COUNT, TOOL_3D_COUNT } from '../tools/registry';

interface NavbarProps {
  currentRoute: string;
  navigate: (route: string) => void;
}

const NAV_ITEMS = [
  { route: '/', label: 'דף הבית' },
  { route: '/siddur', label: 'סידורים' },
  { route: '/tools/3d', label: `תלת-ממד (${TOOL_3D_COUNT})` },
  { route: '/tools', label: `כל הכלים (${TOOL_COUNT})` },
  { route: '/license', label: 'קוד פתוח' },
];

export function Navbar({ currentRoute, navigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [currentRoute]);

  const isActive = (itemRoute: string) => {
    if (itemRoute === '/') return currentRoute === '/';
    if (itemRoute === '/tools/3d') {
      return (
        currentRoute === '/tools/3d' ||
        ['/3d-keychain', '/3d-mezuzah', '/3d-lithophane', '/3d-vessel'].includes(currentRoute)
      );
    }
    if (itemRoute === '/tools') {
      return (
        currentRoute === '/tools' ||
        ['/box', '/batch', '/stencil', '/judaica', '/hebrew-fixer', '/qr', '/workshop'].includes(currentRoute)
      );
    }
    return currentRoute === itemRoute;
  };

  const handleNav = (route: string) => {
    navigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#FAF9F6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex shrink-0 items-center gap-2.5 text-right whitespace-nowrap transition-opacity hover:opacity-85 cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-sm">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-900">
              CraftOpen
              <span className="text-slate-400 font-normal text-sm">|</span>
              <span className="font-serif-he text-amber-700">יוצר פתוח</span>
            </span>
          </span>
          <span className="hidden items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 xl:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% חינם · קוד פתוח
          </span>
        </button>

        {/* Desktop Single-Row Navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="ניווט ראשי">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-200/60 hover:text-slate-950'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Primary CTA */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNav('/siddur')}
            className="hidden shrink-0 whitespace-nowrap rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 sm:inline-flex cursor-pointer"
          >
            התחל לעצב בחינם
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden cursor-pointer"
            aria-label="פתח תפריט"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.route);
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`rounded-lg px-3 py-2.5 text-right text-sm font-medium cursor-pointer ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
