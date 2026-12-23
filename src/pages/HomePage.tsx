import { useEffect, useState } from 'react';
import {
  BookOpen,
  Box,
  Tags,
  Scissors,
  Star,
  Languages,
  QrCode,
  Calculator,
  Check,
  X,
  ArrowLeft,
  ShieldCheck,
  Lock,
  Sparkles,
  Download,
  Share2,
  HelpCircle,
  MessageCircle,
  Heart,
} from 'lucide-react';
import { TOOL_REGISTRY, TOOL_COUNT, type ToolRegistryEntry } from '../tools/registry';
import { OCCASION_PRESETS, type OccasionPreset } from '../lib/siddurFrames';
import { buildSiddurOutputs, type SiddurConfig } from '../lib/siddurSvg';
import { gregorianToHebrewDate, getTodayIso } from '../lib/hebrewDate';
import { copyToClipboard } from '../lib/download';
import { buildWhatsAppInviteUrl } from '../lib/shareDesign';
import { LaserGuideModal } from '../components/LaserGuideModal';

interface HomePageProps {
  navigate: (route: string) => void;
  onLaunchSiddurPreset: (presetId: string, customName: string) => void;
}

export function ToolIcon({ icon, className }: { icon: ToolRegistryEntry['icon']; className?: string }) {
  switch (icon) {
    case 'book':
      return <BookOpen className={className} />;
    case 'box':
      return <Box className={className} />;
    case 'tags':
      return <Tags className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'qr':
      return <QrCode className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
  }
}

const COMPARE_ROWS = [
  { label: 'מחיר חודשי / קרדיטים', ours: '0 ₪ לתמיד — ללא הגבלה', typical: '45–169 ₪ לחודש + חבילות קרדיטים' },
  { label: 'גישה לכלים ללא הרשמה', ours: 'פתוח מיידית — אפילו ללא אימייל', typical: 'חומת הרשמה על כל כלי (גם החינמיים)' },
  { label: 'תפוגת קרדיטים', ours: 'אין קרדיטים בכלל', typical: 'קרדיטים פגים תוך 1–3 חודשים' },
  { label: 'רישיון מסחרי למכירת מוצרים', ours: 'מלא וחופשי (MIT) לכולם', typical: 'למנויים משלמים בלבד' },
  { label: 'פרטיות תמונות לקוחות וסידורים', ours: '100% בדפדפן — שום דבר לא עולה לשרת', typical: 'העלאה לענן חיצוני' },
  { label: 'ייצוא מקצועי ללייזר', ours: 'SVG Paths + DXF + PNG 300 DPI + הדמיית ווטסאפ', typical: 'SVG/3MF בכמות מוגבלת לפי קרדיט' },
  { label: 'קוד פתוח ושיתוף גופנים', ours: 'MIT + 11 גופנים + העלאת TTF/OTF אישי', typical: 'קוד סגור' },
];

export function HomePage({ navigate, onLaunchSiddurPreset }: HomePageProps) {
  const [demoPresetId, setDemoPresetId] = useState<string>('bar-mitzvah');
  const [demoName, setDemoName] = useState<string>('יוסף כהן');
  const [demoSvg, setDemoSvg] = useState<string>('');
  const [shareCopied, setShareCopied] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}#/` : '';
  const whatsappUrl = buildWhatsAppInviteUrl(
    'גיליתי כלי חינמי לגמרי בקוד פתוח לעיצוב סידורים בחריטה אישית, קופסאות לייזר, תגים ועוד — בלי הרשמה ובלי קרדיטים:',
    shareUrl
  );

  const handleShareSite = async () => {
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2200);
    }
  };

  const activePreset: OccasionPreset =
    OCCASION_PRESETS.find((p) => p.id === demoPresetId) ?? OCCASION_PRESETS[0];

  useEffect(() => {
    let cancelled = false;
    const today = getTodayIso();
    const hebDate = gregorianToHebrewDate(today).formatted;
    const cfg: SiddurConfig = {
      bookPresetId: 'rinat-medium',
      bookType: activePreset.bookType,
      widthMm: 115,
      heightMm: 165,
      includeSpine: false,
      spineWidthMm: 28,
      spineText: '',
      materialId: activePreset.materialId,
      frameStyle: activePreset.frameStyle,
      frameInsetMm: 6.5,
      frameStrokeMm: 0.45,
      ornament: activePreset.ornament,
      ornamentSizeMm: 11,
      titleFontId: 'frank-bold',
      bodyFontId: 'david-regular',
      titleSizeMm: 16,
      dedicationLine: activePreset.dedicationLine,
      dedicationSizeMm: 6.8,
      nameText: demoName.trim() || activePreset.nameText,
      nameSizeMm: 11.5,
      gregorianDate: today,
      dateText: hebDate,
      dateSizeMm: 6.2,
      quoteText: activePreset.quoteText,
      quoteSizeMm: 5.4,
      showPortrait: false,
      portraitHeightPct: 38,
      portraitMask: 'vignette-oval',
      showPortraitBorder: false,
      includeJigCut: false,
      jigMarginMm: 8,
      textOffsetY: 0,
    };

    buildSiddurOutputs(cfg, null, null)
      .then((res) => {
        if (!cancelled) setDemoSvg(res.svgPreview);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activePreset, demoName]);

  return (
    <div>
      {/* Hero + Live Interactive Siddur Demo */}
      <section className="atelier-grid relative overflow-hidden border-b border-slate-200/80">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:py-16">
          {/* Copy */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3.5 py-1 text-xs font-semibold text-emerald-800 shadow-xs">
              <ShieldCheck className="h-4 w-4" />
              100% חינם · קוד פתוח (MIT) · ללא הרשמה וללא קרדיטים
            </div>

            <h1 className="mt-5 font-serif-he text-4xl font-bold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem]">
              כלי הלייזר והיצירה של ישראל —{' '}
              <span className="text-amber-700">פתוחים וחינמיים</span> לכולם.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              סטודיו מקצועי לעיצוב <strong className="text-slate-900">סידורים בחריטה אישית</strong>,
              קופסאות אצבעות, תגים בכמויות, סטנסיל עברי, צורות יודאיקה ו-QR וקטורי.
              כל העיבוד רץ בדפדפן שלכם בפרטיות מלאה, עם ייצוא <strong className="text-slate-900">SVG Paths ו-DXF</strong>{' '}
              מוכן מיד ל-LightBurn ו-xTool.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/siddur')}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-amber-700 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                פתח את מחולל הסידורים
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/tools')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 cursor-pointer"
              >
                גלו את כל {TOOL_COUNT} הכלים
              </button>
              <button
                type="button"
                onClick={handleShareSite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 cursor-pointer"
              >
                {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {shareCopied ? 'הקישור הועתק!' : 'שתף עם חברים'}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800"
                title="שלח לחברים בווטסאפ"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <span className="hidden sm:inline">ווטסאפ</span>
              </a>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 text-right">
              <div>
                <div className="text-2xl font-bold text-slate-900 tabular-nums">0 ₪</div>
                <div className="text-xs text-slate-600">לתמיד, כולל מסחרי</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 tabular-nums">{TOOL_COUNT}</div>
                <div className="text-xs text-slate-600">כלים מלאים ללא נעילה</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-700 tabular-nums">100%</div>
                <div className="text-xs text-slate-600">מקומי בדפדפן</div>
              </div>
            </div>
          </div>

          {/* Live Interactive Homepage Mini-Demo */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                  הדגמה חיה · ללא התחברות
                </span>
                <h2 className="mt-1 text-base font-bold text-slate-900">נסו עכשיו — הקלידו שם לסידור</h2>
              </div>
              <span className="text-xs font-medium text-slate-400">115×165 מ״מ</span>
            </div>

            {/* Occasion pills */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {OCCASION_PRESETS.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setDemoPresetId(p.id);
                    setDemoName(p.nameText);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    demoPresetId === p.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Live name input */}
            <div className="mb-4 flex gap-2">
              <input
                type="text"
                value={demoName}
                onChange={(e) => setDemoName(e.target.value)}
                placeholder="הקלידו שם או הקדשה..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 outline-none transition focus:border-amber-600 focus:bg-white focus:ring-2 focus:ring-amber-200"
              />
            </div>

            {/* Real opentype.js vector SVG cover preview */}
            <div className="canvas-grid flex h-[310px] items-center justify-center rounded-2xl border border-slate-200 p-4">
              {demoSvg ? (
                <div
                  className="svg-preview-box flex h-full w-full items-center justify-center drop-shadow-xl"
                  dangerouslySetInnerHTML={{ __html: demoSvg }}
                />
              ) : (
                <div className="text-xs text-slate-500">טוען גופן עברי וקטורי...</div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onLaunchSiddurPreset(demoPresetId, demoName)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-700 cursor-pointer"
            >
              המשך עריכה מלאה כולל תמונה, מסגרות וייצוא
              <ArrowLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Beginner 1-Click Quick-Start Goals + 3-Step Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold tracking-wider text-amber-700">התחלה מהירה למתחילים</span>
            <h2 className="mt-1 font-serif-he text-2xl font-bold text-slate-900 sm:text-3xl">
              מה בא לכם להכין היום? מתחילים בקליק אחד
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
            איך פותחים ב-LightBurn / xTool?
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onLaunchSiddurPreset('bar-mitzvah', 'יוסף כהן')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">סידור לבר מצווה</div>
              <div className="text-xs text-slate-500">תבנית מוכנה + דיוקן</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onLaunchSiddurPreset('wedding', 'דוד ורחל')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <Heart className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">סידור לחתונה</div>
              <div className="text-xs text-slate-500">מגני דוד + טבעות</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/batch')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <Tags className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">מחזיקי מפתחות לכיתה / אירוע</div>
              <div className="text-xs text-slate-500">פריסה אוטומטית מרשימה</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/box')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <Box className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">קופסת עץ במידה מדויקת</div>
              <div className="text-xs text-slate-500">אצבעות + קיזוז קרף</div>
            </div>
          </button>
        </div>

        {/* 3-Step Beginner Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">1</span>
            <div className="text-sm font-semibold text-slate-800">בוחרים תבנית או מידת ספר</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">2</span>
            <div className="text-sm font-semibold text-slate-800">מקלידים שם (ואם רוצים — מעלים תמונה)</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">3</span>
            <div className="text-sm font-semibold text-slate-800">לוחצים הורדה ללייזר או הדמיה לווטסאפ</div>
          </div>
        </div>
      </section>

      {/* Open Source Comparison Matrix */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <span className="text-xs font-bold tracking-wider text-emerald-700">למה יוצר פתוח?</span>
          <h2 className="mt-2 font-serif-he text-3xl font-bold text-slate-900">
            בלי חומות תשלום. בלי קרדיטים. בלי נעילת כלים.
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            הכלי שנבנה ליוצרים הישראליים צריך לעבוד בשבילכם — מהר, מדויק, פרטי וללא מנוי חודשי.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">פרמטר</th>
                  <th className="bg-emerald-50/70 px-5 py-3.5 text-emerald-900">CraftOpen (יוצר פתוח)</th>
                  <th className="px-5 py-3.5 text-slate-500">פלטפורמות קרדיטים סגורות</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{row.label}</td>
                    <td className="bg-emerald-50/40 px-5 py-3.5 font-medium text-emerald-900">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                        {row.ours}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <X className="h-4 w-4 shrink-0 text-rose-400" />
                        {row.typical}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Full 8-Tool Showcase */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-wider text-amber-700">ארגז הכלים המלא</span>
            <h2 className="mt-1 font-serif-he text-3xl font-bold text-slate-900">
              {TOOL_COUNT} כלים אמיתיים ומוכנים לייצור
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/tools')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-700 hover:underline cursor-pointer"
          >
            צפייה בקטלוג עם סינון
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOL_REGISTRY.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => navigate(tool.route)}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-right transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
                tool.featured
                  ? 'border-amber-300 bg-gradient-to-br from-amber-50/80 to-white sm:col-span-2 lg:col-span-2'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
                      tool.featured
                        ? 'bg-slate-900 text-amber-400'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-amber-100 group-hover:text-amber-800'
                    }`}
                  >
                    <ToolIcon icon={tool.icon} className="h-5 w-5" />
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {tool.badge && (
                      <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {tool.badge}
                      </span>
                    )}
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      חינם
                    </span>
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{tool.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{tool.description}</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1">
                  {tool.formats.slice(0, 3).map((fmt) => (
                    <span key={fmt} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {fmt}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 group-hover:-translate-x-0.5 transition">
                  פתיחה <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Privacy & Engineering Pillar */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-4 rounded-3xl bg-slate-900 p-6 text-white sm:p-8 md:grid-cols-3">
          <div className="flex gap-3.5">
            <Lock className="h-6 w-6 shrink-0 text-emerald-400" />
            <div>
              <h3 className="font-bold">פרטיות תמונות מלאה</h3>
              <p className="mt-1 text-sm text-slate-300">
                תמונות של ילדים, משפחות ולקוחות מעובדות בדפדפן בלבד ואינן נשלחות לאף שרת.
              </p>
            </div>
          </div>
          <div className="flex gap-3.5">
            <Download className="h-6 w-6 shrink-0 text-amber-400" />
            <div>
              <h3 className="font-bold">נתיבים וקטוריים אמיתיים</h3>
              <p className="mt-1 text-sm text-slate-300">
                כל אות עברית מומרת ל-<code className="text-amber-300">&lt;path&gt;</code> בעזרת{' '}
                <code>opentype.js</code> — לא טקסט חי שנשבר ב-LightBurn או ב-Cricut.
              </p>
            </div>
          </div>
          <div className="flex gap-3.5">
            <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-400" />
            <div>
              <h3 className="font-bold">מוכן למכירה מסחרית</h3>
              <p className="mt-1 text-sm text-slate-300">
                רישיון MIT + גופני SIL OFL 1.1. מותר לייצר, למכור, לשלוח לבתי דפוס ולשנות קוד בחופשיות.
              </p>
            </div>
          </div>
        </div>
      </section>
      <LaserGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
