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
import { CategoryPills, ToolCard, matchesCategory, type CategoryFilter } from '../components/ToolCard';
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

/** Real renders of starter designs, scattered around the headline on wide screens. */
const HERO_RENDERS = [
  { src: 'lantern-0', className: 'left-[1%] top-[6%] w-60', delay: '0s' },
  { src: 'capsart-3', className: 'left-[17%] top-[52%] w-44', delay: '-3s' },
  { src: 'topology-1', className: 'left-[-3%] top-[56%] w-52', delay: '-1.5s' },
  { src: 'gyro-0', className: 'right-[1%] top-[5%] w-56', delay: '-2s' },
  { src: 'terrainart-0', className: 'right-[-3%] top-[54%] w-60', delay: '-4s' },
  { src: 'capsart-4', className: 'right-[18%] top-[56%] w-40', delay: '-1s' },
];

const QUICK_START = [
  { title: 'ממפה לתבליט 3D', desc: 'העלאת צילום או בחירת אזור', icon: Orbit, route: '/3d-terrain' },
  { title: 'מעמד QR לדלפק', desc: 'קוד אישי עם בסיס נשלף', icon: QrCode, route: '/3d-qr-stand' },
  { title: 'חותכן עוגיות + חותמת', desc: 'היפוך מראה אוטומטי בעברית', icon: Cookie, route: '/3d-cookie' },
  { title: 'סידור לבר מצווה', desc: 'חריטת זהב + דיוקן ללייזר', icon: BookOpen, route: null },
];

const STEPS = [
  'בוחרים מנוע 3D או כלי לייזר',
  'מקלידים שם, מידה או מעלים תמונה',
  'מורידים SVG / DXF / STL / 3MF צבעוני',
];

const GALLERY_PREVIEW = 9;

const PILLARS = [
  {
    title: 'חינם ופתוח ברישיון MIT',
    desc: 'ללא הרשמה, ללא מנויים וללא מגבלות — חופש מלא לשימוש אישי, חינוכי ומסחרי.',
    icon: ShieldCheck,
  },
  {
    title: `${TOOL_3D_COUNT} מנועי 3D + לייזר`,
    desc: 'מסידורים וקופסאות SVG/DXF ועד חנוכיות, גביעי קידוש, חותכני עוגיות, מזוזות, סביבונים וליטופן ב-3MF צבעוני.',
    icon: Layers,
  },
  {
    title: 'עברית וקטורית אמיתית',
    desc: '11 גופנים עבריים מובנים + העלאת TTF/OTF אישי. המרה לנתיבים ותלת-ממד בלי אותיות הפוכות.',
    icon: Languages,
  },
  {
    title: 'עיבוד מקומי בדפדפן',
    desc: 'התמונות, השמות והקבצים שלכם נשארים במכשיר. בחירת אזור במפה מקוונת טוענת מפות וגבהים מספקים חיצוניים.',
    icon: Lock,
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
  const [category, setCategory] = useState<CategoryFilter>('הכל');
  const [showAll, setShowAll] = useState(false);

  const galleryTools = TOOL_REGISTRY.filter((t) => matchesCategory(t, category));
  const visibleTools = showAll ? galleryTools : galleryTools.slice(0, GALLERY_PREVIEW);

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

  const choiceClass = (active: boolean) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition cursor-pointer ${
      active ? 'bg-brand-100 text-brand-900' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
    }`;

  return (
    <div>
      {/* Hero */}
      <section className="hero-wash relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 mx-auto hidden h-[500px] max-w-[1500px] lg:block">
          {HERO_RENDERS.map((r) => (
            <img
              key={r.src}
              src={`./samples/${r.src}.webp`}
              alt=""
              className={`hero-float absolute ${r.className}`}
              style={{ animationDelay: r.delay }}
            />
          ))}
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-4 pt-14 text-center sm:px-6 lg:pt-20">
          <h1 className="mx-auto max-w-2xl text-balance text-4xl font-bold leading-[1.15] text-slate-900 sm:text-5xl lg:text-[3.5rem]">
            סטודיו לייזר <span className="whitespace-nowrap">ותלת-ממד</span> ברמת סדנת בוטיק. חינם לכולם.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-slate-600 sm:text-lg">
            {TOOL_3D_COUNT} מחוללים להדפסת תלת־ממד לעיצוב תאורה, שעוני קיר, ארגוניות, מתנות ויודאיקה, ולצידם
            סטודיו לסידורים וכלי חיתוך וחריטה בלייזר.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/tools/3d')}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-7 py-3.5 text-base font-bold text-white transition hover:bg-brand-700 cursor-pointer"
            >
              {TOOL_3D_COUNT} מחוללי תלת-ממד
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/siddur')}
              className="inline-flex items-center gap-2 rounded-full border border-slate-900 bg-white/60 px-7 py-3.5 text-base font-bold text-slate-900 transition hover:bg-white cursor-pointer"
            >
              סטודיו סידורים
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-slate-600">
            <span>קוד פתוח (MIT) · {TOOL_COUNT} כלים ליצירה · 100% חינם</span>
            <button
              type="button"
              onClick={handleShareSite}
              className="inline-flex items-center gap-1.5 text-slate-800 transition hover:text-brand-700 cursor-pointer"
            >
              {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              {shareCopied ? 'הקישור הועתק!' : 'שתף עם חברים'}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-800 transition hover:text-brand-700"
              title="שלח לחברים בווטסאפ"
            >
              <MessageCircle className="h-4 w-4" />
              ווטסאפ
            </a>
          </div>
        </div>

        {/* Live showcase */}
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
          <div className="grid gap-2 rounded-3xl bg-white p-2.5 shadow-card-hover lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="order-last flex min-w-0 flex-col p-3 sm:p-5 lg:order-none">
              <div className="grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1">
                {([['3d', 'תצוגת 3D חיה'], ['siddur', 'תצוגת סידור חיה']] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={heroTab === id}
                    onClick={() => setHeroTab(id)}
                    className={`rounded-full py-2 text-sm font-semibold transition cursor-pointer ${
                      heroTab === id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {heroTab === '3d' ? (
                <>
                  <h2 className="mt-7 font-display text-2xl font-bold text-slate-900">בחרו דגם וסובבו אותו</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    הדגמים נבנים ישירות בדפדפן, באותם מנועים שיוצרים את קובצי ההדפסה.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {HERO_3D_DEMOS.map((demo) => (
                      <button
                        key={demo.id}
                        type="button"
                        aria-pressed={hero3dChoice === demo.id}
                        onClick={() => setHero3dChoice(demo.id)}
                        className={choiceClass(hero3dChoice === demo.id)}
                      >
                        {demo.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(activeHero3d.route)}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 cursor-pointer lg:mt-auto"
                  >
                    {activeHero3d.ctaLabel}
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <h2 className="mt-7 font-display text-2xl font-bold text-slate-900">הקלידו שם וראו את הכריכה</h2>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {OCCASION_PRESETS.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={demoPresetId === p.id}
                        onClick={() => {
                          setDemoPresetId(p.id);
                          setDemoName(p.nameText);
                        }}
                        className={choiceClass(demoPresetId === p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <input
                    aria-label="שם להדגמת עיצוב"
                    type="text"
                    value={demoName}
                    onChange={(e) => setDemoName(e.target.value)}
                    placeholder="הקלידו שם או הקדשה..."
                    className="mt-4 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
                  />
                  <button
                    type="button"
                    onClick={() => onLaunchSiddurPreset(demoPresetId, demoName)}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 cursor-pointer lg:mt-auto"
                  >
                    המשך עריכה מלאה וייצוא
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            <div className="h-[360px] min-w-0 overflow-hidden rounded-[1.25rem] bg-stage sm:h-[460px]">
              {heroTab === '3d' ? (
                <Viewport3D
                  parts={hero3dParts}
                  bedSizeMm={activeHero3d.bedSize}
                  compact
                  autoRefit
                  emptyLabel="בונה מודל 3D..."
                />
              ) : (
                <div className="flex h-full items-center justify-center p-6">
                  {demoSvg ? (
                    <div
                      className="svg-preview-box flex h-full w-full items-center justify-center drop-shadow-2xl"
                      dangerouslySetInnerHTML={{ __html: demoSvg }}
                    />
                  ) : (
                    <div className="text-sm text-slate-600">טוען גופן עברי וקטורי...</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quick start */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            מה בא לכם להכין היום?
          </h2>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
            איך פותחים ב-LightBurn / xTool?
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_START.map(({ title, desc, icon: Icon, route }) => (
            <button
              key={title}
              type="button"
              onClick={() => (route ? navigate(route) : onLaunchSiddurPreset('bar-mitzvah', 'יוסף כהן'))}
              className="group flex items-center gap-3.5 rounded-2xl bg-white p-4 text-right shadow-card transition hover:shadow-card-hover cursor-pointer"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 transition group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-base font-bold text-slate-900">{title}</span>
                <span className="block text-sm text-slate-600">{desc}</span>
              </span>
            </button>
          ))}
        </div>

        <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-3 text-sm font-medium text-slate-700">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-300 text-sm font-bold text-slate-900">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      {/* Tool gallery */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">
          {TOOL_COUNT} כלים מעוצבים ומוכנים לייצור
        </h2>
        <div className="mb-7 mt-5">
          <CategoryPills value={category} onChange={setCategory} />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} />
          ))}
        </div>

        {galleryTools.length > visibleTools.length && (
          <div className="mt-9 text-center">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="rounded-full border border-slate-900 px-7 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-900 hover:text-white cursor-pointer"
            >
              הצגת כל {galleryTools.length} הכלים
            </button>
          </div>
        )}
      </section>

      {/* Why CraftOpen */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">למה יוצר פתוח?</h2>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          סביבת עבודה נקייה, מהירה ופרטית ללייזר ולהדפסת תלת-ממד, פתוחה לחלוטין לקהילה הישראלית.
        </p>
        <div className="mt-9 grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map(({ title, desc, icon: Icon }) => (
            <div key={title}>
              <Icon className="h-7 w-7 text-brand-600" strokeWidth={1.75} />
              <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy, file quality and commercial use */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="grid grid-cols-1 gap-8 rounded-3xl bg-slate-900 p-7 text-white sm:p-10 md:grid-cols-3">
          <div>
            <Lock className="h-6 w-6 text-brand-400" />
            <h3 className="mt-4 text-lg font-bold">פרטיות תמונות מלאה</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              תמונות של ילדים, משפחות ולקוחות מעובדות בדפדפן בלבד ואינן נשלחות לאף שרת.
            </p>
          </div>
          <div>
            <Download className="h-6 w-6 text-brand-400" />
            <h3 className="mt-4 text-lg font-bold">נתיבים וקטוריים ומודלים אטומים</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              כל אות עברית מומרת ל-<code className="text-brand-300">&lt;path&gt;</code> ולגיאומטריית 3D אמיתית, מוכנה ל-LightBurn ול-Bambu Studio.
            </p>
          </div>
          <div>
            <ShieldCheck className="h-6 w-6 text-brand-400" />
            <h3 className="mt-4 text-lg font-bold">מוכן למכירה מסחרית</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              רישיון MIT + גופני SIL OFL 1.1. מותר לייצר, למכור, לשלוח לבתי דפוס ולשנות קוד בחופשיות.
            </p>
          </div>
        </div>
      </section>
      <LaserGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
