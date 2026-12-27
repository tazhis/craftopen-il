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
  ArrowLeft,
  ShieldCheck,
  Lock,
  Sparkles,
  Download,
  Share2,
  HelpCircle,
  MessageCircle,
  Layers,
  KeyRound,
  Lamp,
  CupSoda,
  Flame,
  Wine,
  Cookie,
  Type,
  Dices,
  Flower2,
  Orbit, Cable, Clock3, Bookmark, Sprout, Hexagon,
} from 'lucide-react';
import { starter } from '../lib/collection';
import { TOOL_REGISTRY, TOOL_COUNT, TOOL_3D_COUNT, type ToolRegistryEntry } from '../tools/registry';
import { OCCASION_PRESETS, type OccasionPreset } from '../lib/siddurFrames';
import { buildSiddurOutputs, type SiddurConfig } from '../lib/siddurSvg';
import { gregorianToHebrewDate, getTodayIso } from '../lib/hebrewDate';
import { copyToClipboard } from '../lib/download';
import { buildWhatsAppInviteUrl } from '../lib/shareDesign';
import { LaserGuideModal } from '../components/LaserGuideModal';
import { ToolCardArt } from '../components/ToolCardArt';
import { Viewport3D } from '../components/Viewport3D';
import { buildVessel3DParts } from '../lib/vessel3d';
import { buildHanukkiah3DParts } from '../lib/hanukkiah3d';
import { buildLathe3DParts } from '../lib/lathe3d';
import { buildDreidel3DParts } from '../lib/dreidel3d';
import type { MeshPart3D } from '../lib/export3d';
import { disposeParts } from '../lib/svgToThreeShapes';

interface HomePageProps {
  navigate: (route: string) => void;
  onLaunchSiddurPreset: (presetId: string, customName: string) => void;
}

type Hero3DDemoId = 'lantern' | 'vessel' | 'hanukkiah' | 'kiddush' | 'dreidel';

const HERO_3D_DEMOS: Array<{
  id: Hero3DDemoId;
  label: string;
  route: string;
  ctaLabel: string;
  bedSize: number;
}> = [
  { id: 'lantern', label: 'עששית LED', route: '/3d-lantern', ctaLabel: 'עיצוב עששית משלכם', bedSize: 180 },
  { id: 'vessel', label: 'ספירלת צדקה', route: '/3d-vessel', ctaLabel: 'פתיחת סטודיו קופת צדקה 3D', bedSize: 220 },
  { id: 'hanukkiah', label: 'חנוכיית ירושלים', route: '/3d-hanukkiah', ctaLabel: 'פתיחת מחולל החנוכיות 3D', bedSize: 260 },
  { id: 'kiddush', label: 'גביע קידוש', route: '/3d-kiddush', ctaLabel: 'פתיחת סטודיו Lathe קידוש ופמוטים', bedSize: 240 },
  { id: 'dreidel', label: 'סביבון נ-ג-ה-פ', route: '/3d-dreidel', ctaLabel: 'פתיחת מחולל הסביבון 3D', bedSize: 160 },
];

export function ToolIcon({ icon, className }: { icon: ToolRegistryEntry['icon']; className?: string }) {
  switch (icon) {
    case 'lantern': return <Lamp className={className} />;
    case 'gyro': return <Orbit className={className} />;
    case 'qr-stand': return <QrCode className={className} />;
    case 'honeycomb': return <Hexagon className={className} />;
    case 'bookmark': return <Bookmark className={className} />;
    case 'clock': return <Clock3 className={className} />;
    case 'trellis': return <Sprout className={className} />;
    case 'cables': return <Cable className={className} />;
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
    case 'keychain3d':
      return <KeyRound className={className} />;
    case 'mezuzah3d':
      return <Layers className={className} />;
    case 'lithophane3d':
      return <Lamp className={className} />;
    case 'vessel3d':
      return <CupSoda className={className} />;
    case 'hanukkiah3d':
      return <Flame className={className} />;
    case 'kiddush3d':
      return <Wine className={className} />;
    case 'cookie3d':
      return <Cookie className={className} />;
    case 'nameplate3d':
      return <Type className={className} />;
    case 'dreidel3d':
      return <Dices className={className} />;
    case 'coaster3d':
      return <Flower2 className={className} />;
  }
}

const PILLARS = [
  {
    title: 'חינם ופתוח ברישיון MIT',
    desc: 'ללא הרשמה, ללא מנויים וללא מגבלות — חופש מלא לשימוש אישי, חינוכי ומסחרי.',
    icon: ShieldCheck,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: `${TOOL_3D_COUNT} מנועי 3D + לייזר`,
    desc: 'מסידורים וקופסאות SVG/DXF ועד חנוכיות, גביעי קידוש, חותכני עוגיות, מזוזות, סביבונים וליטופן ב-3MF צבעוני.',
    icon: Layers,
    tone: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    title: 'עברית וקטורית אמיתית',
    desc: '11 גופנים עבריים מובנים + העלאת TTF/OTF אישי. המרה לנתיבים ותלת-ממד בלי אותיות הפוכות.',
    icon: Languages,
    tone: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    title: 'עיבוד מקומי בדפדפן',
    desc: 'התמונות, השמות והקבצים שלכם נשארים במכשיר. בחירת אזור במפה מקוונת טוענת מפות וגבהים מספקים חיצוניים.',
    icon: Lock,
    tone: 'bg-slate-100 text-slate-800 border-slate-200',
  },
];

export function HomePage({ navigate, onLaunchSiddurPreset }: HomePageProps) {
  const [heroTab, setHeroTab] = useState<'siddur' | '3d'>('3d');
  const [hero3dChoice, setHero3dChoice] = useState<Hero3DDemoId>('lantern');
  const [demoPresetId, setDemoPresetId] = useState<string>('bar-mitzvah');
  const [demoName, setDemoName] = useState<string>('יוסף כהן');
  const [demoSvg, setDemoSvg] = useState<string>('');
  const [hero3dParts, setHero3dParts] = useState<MeshPart3D[]>([]);
  const [shareCopied, setShareCopied] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}#/` : '';
  const whatsappUrl = buildWhatsAppInviteUrl(
    `הכנתי סטודיו חינמי בקוד פתוח (MIT) ליוצרי לייזר והדפסת תלת-ממד בישראל — ${TOOL_COUNT} כלים כולל חנוכיות 3D, גביעי קידוש ופמוטים, חותכני עוגיות בעברית, מזוזות, סביבונים, סידורים וליטופן:`,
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

  // Build selected 3D hero demo when the 3D tab is active
  useEffect(() => {
    if (heroTab !== '3d') return;
    let cancelled = false;
    const build = (): Promise<MeshPart3D[]> => {
      if (hero3dChoice === 'lantern') {
        return import('../lib/collection3d').then(({ buildCollection }) => buildCollection(starter('lantern')));
      }
      if (hero3dChoice === 'hanukkiah') {
        return buildHanukkiah3DParts({
          style: 'jerusalem-arches',
          candleType: 'standard',
          widthMm: 210,
          heightMm: 78,
          shamashLiftMm: 18,
          text: 'נס גדול היה פה',
          fontId: 'david-bold',
          baseColor: '#1E293B',
          accentColor: '#D4A438',
        });
      }
      if (hero3dChoice === 'kiddush') {
        return buildLathe3DParts({
          piece: 'kiddush-goblet',
          surface: 'twist',
          heightMm: 132,
          diameterMm: 66,
          addSaucer: true,
          text: 'שבת שלום',
          fontId: 'david-bold',
          baseColor: '#1E293B',
          accentColor: '#D4A438',
        });
      }
      if (hero3dChoice === 'dreidel') {
        return buildDreidel3DParts({
          style: 'crown',
          layout: 'assembled',
          letters: ['נ', 'ג', 'ה', 'פ'],
          bodyWidthMm: 38,
          fontId: 'david-bold',
          baseColor: '#1D4ED8',
          accentColor: '#D4A438',
        });
      }
      return buildVessel3DParts({
        mode: 'tzedakah',
        profile: 'twist',
        outerDiameterMm: 82,
        heightMm: 95,
        wallThicknessMm: 3.0,
        text: 'צדקה',
        fontId: 'david-bold',
        fontSizeMm: 16,
        letterSpacingMm: 1.1,
        baseColor: '#1E293B',
        accentColor: '#D4A438',
      });
    };

    build()
      .then((next) => {
        if (cancelled) {
          disposeParts(next);
          return;
        }
        setHero3dParts((prev) => {
          disposeParts(prev);
          return next;
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [heroTab, hero3dChoice]);

  useEffect(() => () => setHero3dParts((prev) => { disposeParts(prev); return []; }), []);

  const activeHero3d = HERO_3D_DEMOS.find((d) => d.id === hero3dChoice) ?? HERO_3D_DEMOS[0];

  return (
    <div>
      {/* Midnight Atelier Hero + 2-Tab Interactive Live Showcase */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#0B1120] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(212,164,56,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,164,56,0.16) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-[460px] w-[460px] rounded-full bg-amber-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/4 h-[340px] w-[340px] rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.06fr_0.94fr] lg:py-16">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              קוד פתוח (MIT) · {TOOL_COUNT} כלים ליצירה · 100% חינם
            </div>

            <h1 className="mt-5 font-serif-he text-4xl font-bold leading-[1.12] tracking-tight text-[#F8F6F1] sm:text-5xl lg:text-[3.55rem]">
              סטודיו לייזר ותלת-ממד{' '}
              <span className="bg-gradient-to-l from-[#F6DF93] via-[#D4A438] to-[#E6BC57] bg-clip-text text-transparent">
                ברמת סדנת בוטיק
              </span>{' '}
              — חינם לכולם.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              <strong className="text-white">{TOOL_3D_COUNT} מחוללים להדפסת תלת־ממד</strong> לעיצוב תאורה, שעוני קיר,
              ארגוניות, מתנות ויודאיקה. לצד אלה מחכים לכם סטודיו לסידורים וכלי חיתוך וחריטה בלייזר.
              מורידים ישירות מהדפדפן בקובצי <strong className="text-amber-300">SVG, DXF, STL ו־3MF צבעוני</strong>.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/tools/3d')}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 cursor-pointer"
              >
                <Layers className="h-4 w-4" />
                {TOOL_3D_COUNT} מחוללי תלת-ממד 3MF
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/siddur')}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-white/5 px-5 py-3.5 text-sm font-bold text-amber-100 backdrop-blur-xs transition hover:bg-white/10 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                סטודיו סידורים
              </button>
              <button
                type="button"
                onClick={() => navigate('/tools')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-transparent px-4 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-400 hover:text-white cursor-pointer"
              >
                כל {TOOL_COUNT} הכלים
              </button>
              <button
                type="button"
                onClick={handleShareSite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 cursor-pointer"
              >
                {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {shareCopied ? 'הקישור הועתק!' : 'שתף עם חברים'}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
                title="שלח לחברים בווטסאפ"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline">ווטסאפ</span>
              </a>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-800 pt-6 text-right">
              <div>
                <div className="text-2xl font-bold text-[#F6DF93] tabular-nums">0 ₪</div>
                <div className="text-xs text-slate-400">לתמיד, כולל מסחרי</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white tabular-nums">{TOOL_COUNT}</div>
                <div className="text-xs text-slate-400">כלים ({TOOL_3D_COUNT} מנועי 3D)</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-400 tabular-nums">100%</div>
                <div className="text-xs text-slate-400">מקומי בדפדפן</div>
              </div>
            </div>
          </div>

          {/* 2-Tab Interactive Live Hero Showcase */}
          <div className="rounded-3xl border border-amber-400/25 bg-[#121A2B]/90 p-5 shadow-2xl shadow-black/50 backdrop-blur-xs sm:p-6">
            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950/70 p-1">
              <button
                type="button"
                onClick={() => setHeroTab('siddur')}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  heroTab === 'siddur'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                תצוגת סידור חיה
              </button>
              <button
                type="button"
                onClick={() => setHeroTab('3d')}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  heroTab === '3d'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                תצוגת 3D חיה ({TOOL_3D_COUNT} מנועים)
              </button>
            </div>

            {heroTab === 'siddur' ? (
              <>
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
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-transparent'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="mb-3 flex gap-2">
                  <input aria-label="שם להדגמת עיצוב"
                    type="text"
                    value={demoName}
                    onChange={(e) => setDemoName(e.target.value)}
                    placeholder="הקלידו שם או הקדשה..."
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-sm font-medium text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
                  />
                </div>

                <div className="flex h-[310px] items-center justify-center rounded-2xl border border-slate-700/80 bg-[#ECEAE4] p-4 shadow-inner">
                  {demoSvg ? (
                    <div
                      className="svg-preview-box flex h-full w-full items-center justify-center drop-shadow-2xl"
                      dangerouslySetInnerHTML={{ __html: demoSvg }}
                    />
                  ) : (
                    <div className="text-xs text-slate-600">טוען גופן עברי וקטורי...</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchSiddurPreset(demoPresetId, demoName)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 cursor-pointer"
                >
                  המשך עריכה מלאה כולל תמונה, מסגרות וייצוא
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {HERO_3D_DEMOS.map((demo) => (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => setHero3dChoice(demo.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        hero3dChoice === demo.id
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-transparent'
                      }`}
                    >
                      {demo.label}
                    </button>
                  ))}
                </div>
                <div className="h-[346px] w-full overflow-hidden rounded-2xl border border-slate-700/80">
                  <Viewport3D
                    parts={hero3dParts}
                    bedSizeMm={activeHero3d.bedSize}
                    compact
                    autoRefit
                    emptyLabel="בונה מודל 3D..."
                  />
                </div>
                <button
                  type="button"
                  onClick={() => navigate(activeHero3d.route)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
                >
                  {activeHero3d.ctaLabel}
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </>
            )}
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
            onClick={() => navigate('/3d-terrain')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <Orbit className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">ממפה לתבליט 3D</div>
              <div className="text-xs text-slate-500">העלאת צילום או בחירת אזור</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/3d-qr-stand')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <QrCode className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">מעמד QR לדלפק</div>
              <div className="text-xs text-slate-500">קוד אישי עם בסיס נשלף</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/3d-cookie')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <Cookie className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">חותכן עוגיות + חותמת</div>
              <div className="text-xs text-slate-500">היפוך מראה אוטומטי בעברית</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onLaunchSiddurPreset('bar-mitzvah', 'יוסף כהן')}
            className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-slate-900 group-hover:text-amber-400">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">סידור לבר מצווה</div>
              <div className="text-xs text-slate-500">חריטת זהב + דיוקן ללייזר</div>
            </div>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">1</span>
            <div className="text-sm font-semibold text-slate-800">בוחרים מנוע 3D או כלי לייזר</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">2</span>
            <div className="text-sm font-semibold text-slate-800">מקלידים שם, מידה או מעלים תמונה</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">3</span>
            <div className="text-sm font-semibold text-slate-800">מורידים SVG / DXF / STL / 3MF צבעוני</div>
          </div>
        </div>
      </section>

      {/* Positive Open Source Feature Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <span className="text-xs font-bold tracking-wider text-emerald-700">בנוי על ידי יוצרים, בשביל יוצרים</span>
          <h2 className="mt-2 font-serif-he text-3xl font-bold text-slate-900">
            למה יוצר פתוח?
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            סביבת עבודה נקייה, מהירה ופרטית ללייזר ולהדפסת תלת-ממד — פתוחה לחלוטין לקהילה הישראלית.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${p.tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{p.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full tool gallery */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-wider text-amber-700">גלריית הכלים המלאה</span>
            <h2 className="mt-1 font-serif-he text-3xl font-bold text-slate-900">
              {TOOL_COUNT} כלים מעוצבים ומוכנים לייצור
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TOOL_REGISTRY.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => navigate(tool.route)}
              className={`group flex flex-col overflow-hidden rounded-2xl border text-right transition hover:-translate-y-0.5 hover:shadow-lg cursor-pointer bg-white ${
                tool.featured
                  ? 'border-amber-300 shadow-sm sm:col-span-2 lg:col-span-2'
                  : 'border-slate-200 hover:border-amber-300'
              }`}
            >
              <ToolCardArt id={tool.id} compact={!tool.featured} />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">{tool.category}</span>
                    <div className="flex flex-wrap gap-1">
                      {tool.badge && (
                        <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          {tool.badge}
                        </span>
                      )}
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        חינם
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-amber-800 transition">{tool.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{tool.description}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex flex-wrap gap-1">
                    {tool.formats.slice(0, 3).map((fmt) => (
                      <span key={fmt} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {fmt}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 group-hover:-translate-x-0.5 transition">
                    פתיחה <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                </div>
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
              <h3 className="font-bold">נתיבים וקטוריים ומודלים אטומים</h3>
              <p className="mt-1 text-sm text-slate-300">
                כל אות עברית מומרת ל-<code className="text-amber-300">&lt;path&gt;</code> ולגיאומטריית 3D אמיתית — מוכנה ל-LightBurn ול-Bambu Studio.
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
