declare global {
  interface Window {
    goatcounter?: {
      count: (vars: { path: string; title?: string; event?: boolean }) => void;
    };
    goatcounter_no_onload?: boolean;
  }
}

interface GoatEvent {
  path: string;
  title?: string;
  event?: boolean;
}

const rawEnvCode = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
  ?.VITE_GOATCOUNTER_CODE;

/**
 * Set your GoatCounter subdomain code here (e.g. 'craftopen' for craftopen.goatcounter.com)
 * or pass VITE_GOATCOUNTER_CODE at build time.
 */
export const GOATCOUNTER_CODE: string = (rawEnvCode ?? 'craftopen-il').trim();

let scriptInjected = false;
let pendingQueue: GoatEvent[] = [];

function isLocalhost(): boolean {
  if (typeof window === 'undefined') return true;
  const { hostname, protocol } = window.location;
  return (
    protocol === 'file:' ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1'
  );
}

/**
 * Normalizes a hash/route string for analytics: strips `#` and any `?query` params
 * (crucial so `?cfg=...` shared Hebrew design links never leave the user's browser).
 */
export function normalizeAnalyticsPath(route: string): string {
  const withoutHash = route.trim().replace(/^#/, '');
  const pathOnly = withoutHash.split('?')[0].trim();
  if (!pathOnly || pathOnly === '') return '/';
  return pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
}

function flushQueue(): void {
  if (typeof window === 'undefined' || !window.goatcounter?.count) return;
  const items = pendingQueue;
  pendingQueue = [];
  for (const ev of items) {
    window.goatcounter.count(ev);
  }
}

function sendEvent(ev: GoatEvent): void {
  if (!GOATCOUNTER_CODE || isLocalhost() || typeof window === 'undefined') return;
  initAnalytics();
  if (window.goatcounter?.count) {
    window.goatcounter.count(ev);
  } else {
    pendingQueue.push(ev);
  }
}

/**
 * Injects the lightweight, zero-cookie GoatCounter script once on production origins.
 */
export function initAnalytics(): void {
  if (!GOATCOUNTER_CODE || scriptInjected || isLocalhost() || typeof document === 'undefined') {
    return;
  }
  scriptInjected = true;
  window.goatcounter_no_onload = true;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
  script.dataset.goatcounterSettings = '{"no_onload":true}';
  script.onload = () => flushQueue();
  document.head.appendChild(script);
}

/**
 * Tracks a clean page/tool view (without any query string or user data).
 */
export function trackPageView(route: string): void {
  const cleanPath = normalizeAnalyticsPath(route);
  sendEvent({ path: cleanPath, event: false });
}

/**
 * Tracks an anonymous export/download event strictly by tool ID & file format.
 * Never sends filenames, user names, text contents, or photos.
 */
export function trackDownload(toolId: string, format: string): void {
  const safeTool = toolId.replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'unknown';
  const safeFmt = format.replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'file';
  sendEvent({
    path: `download/${safeTool}/${safeFmt}`,
    title: `Download ${safeTool} (${safeFmt})`,
    event: true,
  });
}
