import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { TOOL_COUNT, PRINTABLE_COUNT } from '../tools/registry';

interface NavbarProps {
  currentRoute: string;
  navigate: (route: string) => void;
}

const NAV_ITEMS = [
  { route: '/', label: 'דף הבית' },
  { route: '/siddur', label: 'סידורים' },
  { route: '/tools/3d', label: `תלת-ממד (${PRINTABLE_COUNT})` },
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
      return currentRoute === '/tools/3d' || currentRoute.startsWith('/3d-');
    }
    if (itemRoute === '/tools') {
      return (
        currentRoute === '/tools' ||
        ['/box', '/batch', '/stencil', '/judaica', '/hebrew-fixer', '/qr', '/workshop', '/print-calculator'].includes(currentRoute)
      );
    }
    return currentRoute === itemRoute;
  };

  const handleNav = (route: string) => {
    navigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex shrink-0 items-center gap-2.5 text-right whitespace-nowrap transition-opacity hover:opacity-85 cursor-pointer"
        >
          <LogoMark />
          <span className="flex items-center gap-2.5 font-display text-base font-bold text-slate-900">
            CraftOpen
            <span aria-hidden="true" className="h-4 w-px bg-slate-300" />
            יוצר פתוח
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
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-600 hover:text-slate-950'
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
            className="hidden shrink-0 whitespace-nowrap rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 sm:inline-flex cursor-pointer"
          >
            התחל לעצב בחינם
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-800 lg:hidden cursor-pointer"
            aria-label={mobileOpen ? 'סגור תפריט' : 'פתח תפריט'}
            aria-expanded={mobileOpen}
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
                    active ? 'bg-slate-100 text-slate-950' : 'text-slate-700 hover:bg-slate-50'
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
