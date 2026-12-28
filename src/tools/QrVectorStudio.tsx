import { useEffect, useState } from 'react';
import { Download, FileCode2, Image as ImageIcon } from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import {
  generateVectorQr,
  type QrConfig,
  type QrDotStyle,
  type QrMode,
  type QrResult,
} from '../lib/qrVector';
import { getAllFonts } from '../lib/fontEngine';
import { downloadDataUrl, downloadDxf, downloadSvg } from '../lib/download';
import { trackDownload } from '../lib/analytics';

const MODES: Array<{ id: QrMode; label: string }> = [
  { id: 'url', label: 'קישור' },
  { id: 'whatsapp', label: 'ווטסאפ' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'vcard', label: 'איש קשר' },
  { id: 'text', label: 'טקסט' },
];

export function QrVectorStudio({ onBack }: { onBack: () => void }) {
  const fonts = getAllFonts();
  const [cfg, setCfg] = useState<QrConfig>({
    mode: 'whatsapp',
    url: 'https://craftopen.example',
    waPhone: '050-1234567',
    waMessage: 'היי, אשמח להזמין סידור בחריטה אישית!',
    wifiSsid: 'Studio_WiFi',
    wifiPassword: '',
    wifiSecurity: 'WPA',
    vcardName: 'יוסי כהן',
    vcardPhone: '050-1234567',
    vcardEmail: 'hello@example.com',
    freeText: 'CraftOpen',
    sizeMm: 60,
    quietZoneModules: 4,
    dotStyle: 'rounded',
    errorCorrection: 'M',
    caption: 'סרקו לפתיחת ווטסאפ',
    fontId: 'heebo-bold',
    addPlaqueCut: true,
    cornerRadiusMm: 5,
  });
  const [result, setResult] = useState<QrResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    generateVectorQr(cfg).then((r) => {
      if (!cancelled) setResult(r);
    });
    return () => {
      cancelled = true;
    };
  }, [cfg]);

  const exportPng = () => {
    if (!result) return;
    const blob = new Blob([result.svgLaser], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const px = 1200;
      const py = Math.round((px * result.totalHeightMm) / result.totalWidthMm);
      const canvas = document.createElement('canvas');
      canvas.width = px;
      canvas.height = py;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, px, py);
      ctx.drawImage(img, 0, 0, px, py);
      URL.revokeObjectURL(url);
      downloadDataUrl(canvas.toDataURL('image/png'), `qr-${cfg.mode}.png`);
      trackDownload('qr', 'png');
    };
    img.src = url;
  };

  return (
    <ToolShell
      title="מחולל QR וקטורי במילימטרים"
      subtitle="קוד סריקה חד ומושלם לחריטת שלטי עץ, אקריליק וברזל — כולל מסגרת חיתוך וכיתוב עברי"
      badge="SVG + DXF + PNG"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadSvg(result.svgLaser, `qr-${cfg.mode}-${cfg.sizeMm}mm.svg`);
              trackDownload('qr', 'svg');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> SVG
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              if (!result) return;
              downloadDxf(result.dxf, `qr-${cfg.mode}-${cfg.sizeMm}mm.dxf`);
              trackDownload('qr', 'dxf');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" /> DXF
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5" /> PNG
          </button>
        </>
      }
      metaBar={
        result && (
          <div className="flex flex-wrap gap-4 tabular-nums">
            <span><strong>גודל שלט:</strong> {result.totalWidthMm}×{result.totalHeightMm} מ״מ</span>
            <span><strong>רשת QR:</strong> {result.moduleCount}×{result.moduleCount}</span>
          </div>
        )
      }
      sidebar={
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-100 p-1">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCfg((p) => ({ ...p, mode: m.id }))}
                className={`rounded-lg py-1.5 text-[11px] font-bold cursor-pointer ${
                  cfg.mode === m.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {cfg.mode === 'url' && (
            <input aria-label="כתובת אינטרנט" dir="ltr" type="url" value={cfg.url} onChange={(e) => setCfg((p) => ({ ...p, url: e.target.value }))} placeholder="https://..." className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          )}
          {cfg.mode === 'whatsapp' && (
            <div className="space-y-2">
              <input aria-label="מספר טלפון לוואטסאפ" dir="ltr" type="text" value={cfg.waPhone} onChange={(e) => setCfg((p) => ({ ...p, waPhone: e.target.value }))} placeholder="050-1234567" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              <textarea aria-label="הודעת וואטסאפ" rows={2} value={cfg.waMessage} onChange={(e) => setCfg((p) => ({ ...p, waMessage: e.target.value }))} placeholder="הודעה מוכנה..." className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
            </div>
          )}
          {cfg.mode === 'wifi' && (
            <div className="space-y-2">
              <input aria-label="שם רשת Wi-Fi" dir="ltr" type="text" value={cfg.wifiSsid} onChange={(e) => setCfg((p) => ({ ...p, wifiSsid: e.target.value }))} placeholder="שם רשת (SSID)" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              {cfg.wifiSecurity!=='nopass' && <input aria-label="סיסמת רשת Wi-Fi" dir="ltr" type="password" autoComplete="off" value={cfg.wifiPassword} onChange={(e) => setCfg((p) => ({ ...p, wifiPassword: e.target.value }))} placeholder="סיסמה" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />}
              <select aria-label="סוג אבטחת הרשת" value={cfg.wifiSecurity} onChange={(e) => setCfg((p) => ({ ...p, wifiSecurity: e.target.value as QrConfig['wifiSecurity'] }))} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">ללא סיסמה</option>
              </select>
            </div>
          )}
          {cfg.mode === 'vcard' && (
            <div className="space-y-2">
              <input aria-label="שם איש קשר" type="text" value={cfg.vcardName} onChange={(e) => setCfg((p) => ({ ...p, vcardName: e.target.value }))} placeholder="שם מלא" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              <input aria-label="טלפון איש קשר" dir="ltr" type="text" value={cfg.vcardPhone} onChange={(e) => setCfg((p) => ({ ...p, vcardPhone: e.target.value }))} placeholder="טלפון" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              <input aria-label="דואר אלקטרוני" dir="ltr" type="email" value={cfg.vcardEmail} onChange={(e) => setCfg((p) => ({ ...p, vcardEmail: e.target.value }))} placeholder="אימייל" className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
            </div>
          )}
          {cfg.mode === 'text' && (
            <textarea aria-label="טקסט לקוד" rows={3} value={cfg.freeText} onChange={(e) => setCfg((p) => ({ ...p, freeText: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">גודל QR (מ״מ)</label>
              <input aria-label="גודל QR (מ״מ)" type="number" min={25} max={200} value={cfg.sizeMm} onChange={(e) => setCfg((p) => ({ ...p, sizeMm: Number(e.target.value) || 60 }))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">תיקון שגיאות</label>
              <select aria-label="תיקון שגיאות" value={cfg.errorCorrection} onChange={(e) => setCfg((p) => ({ ...p, errorCorrection: e.target.value as QrConfig['errorCorrection'] }))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">סגנון נקודות</label>
            <div className="grid grid-cols-3 gap-1.5">
              {([['square', 'ריבועי'], ['rounded', 'מעוגל'], ['circle', 'עיגולים']] as Array<[QrDotStyle, string]>).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setCfg((p) => ({ ...p, dotStyle: id }))} className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${cfg.dotStyle === id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">כיתוב עברי מתחת לקוד</label>
            <input aria-label="כיתוב עברי מתחת לקוד" type="text" value={cfg.caption} onChange={(e) => setCfg((p) => ({ ...p, caption: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          </div>
          <select aria-label="גופן" value={cfg.fontId} onChange={(e) => setCfg((p) => ({ ...p, fontId: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
            {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
            <span>מסגרת שלט לחיתוך (קו אדום)</span>
            <input type="checkbox" checked={cfg.addPlaqueCut} onChange={(e) => setCfg((p) => ({ ...p, addPlaqueCut: e.target.checked }))} className="accent-brand-600" />
          </label>
        </div>
      }
      canvas={(zoom) => (
        <div
          className="rounded-xl bg-white p-5 shadow-md transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        >
          {result && (
            <div className="svg-preview-box max-h-[62vh]" dangerouslySetInnerHTML={{ __html: result.svgPreview }} />
          )}
        </div>
      )}
    />
  );
}
