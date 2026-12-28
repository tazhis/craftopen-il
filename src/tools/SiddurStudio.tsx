import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  FileCode2,
  Layers,
  Play,
  Square,
  Save,
  Trash2,
  Upload,
  AlertTriangle,
  Sparkles,
  Copy,
  BookOpen,
  Type,
  Frame,
  Flame,
  FolderOpen,
  ListChecks,
  Share2,
  HelpCircle,
  Link2,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { ToolShell } from '../components/ToolShell';
import { LaserGuideModal } from '../components/LaserGuideModal';
import {
  BOOK_PRESETS,
  COVER_MATERIALS,
  FRAME_STYLES,
  OCCASION_PRESETS,
  ORNAMENT_OPTIONS,
  type BookType,
} from '../lib/siddurFrames';
import {
  buildSiddurOutputs,
  getMaterial,
  renderClientMockupPng,
  renderLaserPng300Dpi,
  type SiddurConfig,
} from '../lib/siddurSvg';
import {
  ALGORITHM_OPTIONS,
  DEFAULT_PORTRAIT_PARAMS,
  MASK_OPTIONS,
  createSamplePortrait,
  processPortraitForLaser,
  type PortraitParams,
} from '../lib/photoEngrave';
import {
  getAllFonts,
  registerCustomFont,
  subscribeCustomFonts,
  type FontSpec,
} from '../lib/fontEngine';
import { getTodayIso, gregorianToHebrewDate } from '../lib/hebrewDate';
import { downloadDataUrl, downloadDxf, downloadJson, downloadSvg, copyToClipboard, slugifyFilename } from '../lib/download';
import { buildShareableSiddurUrl, decodeSiddurConfig } from '../lib/shareDesign';
import { trackDownload } from '../lib/analytics';

const CREATION_STEPS: Array<{ id: TabId; label: string }> = [
  { id: 'book', label: 'ספר וחומר' },
  { id: 'text', label: 'טקסט ותאריך' },
  { id: 'frame', label: 'מסגרת ועיטור' },
  { id: 'portrait', label: 'דיוקן' },
  { id: 'laser', label: 'לייזר וייצוא' },
];

type TabId = 'book' | 'text' | 'frame' | 'portrait' | 'laser' | 'saved';

interface SavedDesign {
  id: string;
  label: string;
  savedAt: string;
  config: SiddurConfig;
  portraitParams: PortraitParams;
}

const STORAGE_KEY = 'craftopen_siddur_designs_v1';

function loadSavedDesigns(): SavedDesign[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface SiddurStudioProps {
  initialPresetId?: string | null;
  initialName?: string | null;
  initialEncodedConfig?: string | null;
  onBack: () => void;
}

export function SiddurStudio({
  initialPresetId,
  initialName,
  initialEncodedConfig,
  onBack,
}: SiddurStudioProps) {
  const initialPreset =
    OCCASION_PRESETS.find((p) => p.id === initialPresetId) ?? OCCASION_PRESETS[0];
  const todayIso = useMemo(() => getTodayIso(), []);
  const sharedInitial = useMemo(
    () => (initialEncodedConfig ? decodeSiddurConfig(initialEncodedConfig) : null),
    [initialEncodedConfig]
  );

  const [activeTab, setActiveTab] = useState<TabId>('book');
  const [fonts, setFonts] = useState<FontSpec[]>(() => getAllFonts());
  const [wireframe, setWireframe] = useState(false);
  const [laserSim, setLaserSim] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(() => (sharedInitial ? 'נטען עיצוב משותף!' : null));
  const [isExporting, setIsExporting] = useState(false);

  const [config, setConfig] = useState<SiddurConfig>(() => {
    const base: SiddurConfig = {
      bookPresetId: 'rinat-medium',
      bookType: initialPreset.bookType,
      widthMm: 115,
      heightMm: 165,
      includeSpine: false,
      spineWidthMm: 28,
      spineText: '',
      materialId: initialPreset.materialId,
      frameStyle: initialPreset.frameStyle,
      frameInsetMm: 6.5,
      frameStrokeMm: 0.45,
      ornament: initialPreset.ornament,
      ornamentSizeMm: 11,
      titleFontId: 'frank-bold',
      bodyFontId: 'david-regular',
      titleSizeMm: 16,
      dedicationLine: initialPreset.dedicationLine,
      dedicationSizeMm: 6.8,
      nameText: initialName?.trim() || initialPreset.nameText,
      nameSizeMm: 11.5,
      gregorianDate: todayIso,
      dateText: gregorianToHebrewDate(todayIso).formatted,
      dateSizeMm: 6.2,
      quoteText: initialPreset.quoteText,
      quoteSizeMm: 5.4,
      showPortrait: initialPreset.showPortrait,
      portraitHeightPct: 37,
      portraitMask: 'vignette-oval',
      showPortraitBorder: false,
      includeJigCut: false,
      jigMarginMm: 8,
      textOffsetY: 0,
    };
    return sharedInitial ? { ...base, ...sharedInitial } : base;
  });

  const [portraitParams, setPortraitParams] = useState<PortraitParams>(() => ({
    ...DEFAULT_PORTRAIT_PARAMS,
    invert: getMaterial(sharedInitial?.materialId ?? initialPreset.materialId).recommendedInvert,
  }));

  const [sampleKind, setSampleKind] = useState<'bar-mitzvah' | 'couple'>(initialPreset.samplePortrait);
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [portraitUrls, setPortraitUrls] = useState<{ preview: string | null; laser: string | null }>({
    preview: null,
    laser: null,
  });

  const [buildFailed,setBuildFailed]=useState(false);
  const [built, setBuilt] = useState<{
    svgPreview: string;
    svgLaser: string;
    dxf: string;
    totalWidthMm: number;
    totalHeightMm: number;
  } | null>(null);

  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>(() => loadSavedDesigns());
  const [batchNames, setBatchNames] = useState('יוסף כהן\nדוד לוי\nאברהם מזרחי');
  const [batchProgress, setBatchProgress] = useState<string | null>(null);

  const fontFileRef = useRef<HTMLInputElement>(null);
  const portraitFileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  useEffect(() => {
    if (!sharedInitial) return;
    const t = setTimeout(() => setToast((cur) => (cur === 'נטען עיצוב משותף!' ? null : cur)), 3200);
    return () => clearTimeout(t);
  }, [sharedInitial]);

  const handleShareDesign = async () => {
    const url = buildShareableSiddurUrl(config);
    const ok = await copyToClipboard(url);
    showToast(ok ? 'קישור לעיצוב הועתק! שלחו לחבר או ללקוח' : 'לא ניתן להעתיק אוטומטית');
  };

  useEffect(() => {
    return subscribeCustomFonts(() => setFonts(getAllFonts()));
  }, []);

  const material = useMemo(() => getMaterial(config.materialId), [config.materialId]);

  // Process portrait (debounced slightly for smooth slider scrubbing at 150 DPI preview)
  useEffect(() => {
    if (!config.showPortrait) {
      setPortraitUrls({ preview: null, laser: null });
      return;
    }
    const timer = setTimeout(() => {
      const source = uploadedImg ?? createSamplePortrait(sampleKind);
      const approxW = Math.max(36, Math.min(90, config.widthMm * 0.56));
      const approxH = Math.max(40, Math.min(100, config.heightMm * (config.portraitHeightPct / 100)));
      const res = processPortraitForLaser(
        source,
        approxW,
        approxH,
        { ...portraitParams, mask: config.portraitMask, dpi: 150 },
        material.engraveHex
      );
      setPortraitUrls({ preview: res.previewDataUrl, laser: res.laserMonoDataUrl });
    }, 55);
    return () => clearTimeout(timer);
  }, [
    config.showPortrait,
    config.widthMm,
    config.heightMm,
    config.portraitHeightPct,
    config.portraitMask,
    portraitParams,
    material.engraveHex,
    sampleKind,
    uploadedImg,
  ]);

  // Rebuild SVG & DXF whenever config or processed portrait updates
  useEffect(() => {
    let cancelled = false;
    setBuildFailed(false);
    buildSiddurOutputs(config, portraitUrls.preview, portraitUrls.laser, { wireframe })
      .then((res) => {
        if (!cancelled) setBuilt(res);
      })
      .catch((err) => {
          if(!cancelled){setBuilt(null);setBuildFailed(true);}
        console.error(err);
      });
    return () => {
      cancelled = true;
    };
  }, [config, portraitUrls, wireframe]);

  const applyOccasion = (presetId: string) => {
    const p = OCCASION_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    const mat = getMaterial(p.materialId);
    setConfig((prev) => ({
      ...prev,
      bookType: p.bookType,
      dedicationLine: p.dedicationLine,
      nameText: p.nameText,
      quoteText: p.quoteText,
      frameStyle: p.frameStyle,
      ornament: p.ornament,
      materialId: p.materialId,
      showPortrait: p.showPortrait,
    }));
    setSampleKind(p.samplePortrait);
    setPortraitParams((prev) => ({ ...prev, invert: mat.recommendedInvert }));
    showToast(`הוחלה תבנית: ${p.label}`);
  };

  const applyBookPreset = (presetId: string) => {
    const bp = BOOK_PRESETS.find((x) => x.id === presetId);
    if (!bp) return;
    setConfig((prev) => ({
      ...prev,
      bookPresetId: bp.id,
      bookType: bp.id === 'custom' ? prev.bookType : bp.bookType,
      widthMm: bp.widthMm,
      heightMm: bp.heightMm,
      spineWidthMm: bp.spineMm,
    }));
  };

  const handleGregorianChange = (iso: string) => {
    const heb = gregorianToHebrewDate(iso).formatted;
    setConfig((prev) => ({ ...prev, gregorianDate: iso, dateText: heb }));
  };

  const handleMaterialChange = (matId: string) => {
    const mat = getMaterial(matId);
    setConfig((prev) => ({ ...prev, materialId: matId }));
    setPortraitParams((prev) => ({ ...prev, invert: mat.recommendedInvert }));
  };

  const handleFontUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const spec = await registerCustomFont(file);
      setConfig((prev) => ({ ...prev, titleFontId: spec.id }));
      showToast(`הגופן "${spec.label}" נטען בהצלחה!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'שגיאה בטעינת הגופן');
    }
  };

  const handlePortraitUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setUploadedImg(img);
        setConfig((prev) => ({ ...prev, showPortrait: true }));
        showToast('התמונה נטענה מקומית בדפדפן (ללא העלאה לשרת)');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // High-resolution 300 DPI portrait builder for final export
  const highResPortrait = () => {
    let pPrev = portraitUrls.preview;
    let pLaser = portraitUrls.laser;
    if (config.showPortrait) {
      const source = uploadedImg ?? createSamplePortrait(sampleKind);
      const approxW = Math.max(36, Math.min(90, config.widthMm * 0.56));
      const approxH = Math.max(40, Math.min(100, config.heightMm * (config.portraitHeightPct / 100)));
      const hi = processPortraitForLaser(
        source,
        approxW,
        approxH,
        { ...portraitParams, mask: config.portraitMask, dpi: 300 },
        material.engraveHex
      );
      pPrev = hi.previewDataUrl;
      pLaser = hi.laserMonoDataUrl;
    }
    return {pPrev,pLaser};
  };

  const buildHighResForExport = () => {
    const {pPrev,pLaser}=highResPortrait();
    return buildSiddurOutputs(config,pPrev,pLaser,{wireframe:false});
  };

  const baseName = slugifyFilename(`${config.bookType}-${config.nameText}`, 'siddur');

  const handleExportSvg = async () => {
    setIsExporting(true);
    try {
      const hi = await buildHighResForExport();
      downloadSvg(hi.svgLaser, `${baseName}-laser.svg`);
      trackDownload('siddur', 'svg');
      showToast('קובץ SVG וקטורי ללייזר הורד בהצלחה!');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportDxf = async () => {
    setIsExporting(true);
    try {
      const hi = await buildHighResForExport();
      downloadDxf(hi.dxf, `${baseName}.dxf`);
      trackDownload('siddur', 'dxf');
      showToast('קובץ DXF (R12) הורד בהצלחה!');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPng300 = async () => {
    setIsExporting(true);
    try {
      const hi = await buildHighResForExport();
      const png = await renderLaserPng300Dpi(hi.svgEngrave, hi.totalWidthMm, hi.totalHeightMm);
      downloadDataUrl(png, `${baseName}-300dpi.png`);
      trackDownload('siddur', 'png300');
      showToast('תמונת חריטה 300 DPI הורדה בהצלחה!');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportMockup = async () => {
    setIsExporting(true);
    try {
      const hi = await buildHighResForExport();
      const mockup = await renderClientMockupPng(config, hi.svgPreview, hi.totalWidthMm, hi.totalHeightMm);
      downloadDataUrl(mockup, `${baseName}-mockup-whatsapp.png`);
      trackDownload('siddur', 'mockup');
      showToast('הדמיית סטודיו לווטסאפ הורדה בהצלחה!');
    } finally {
      setIsExporting(false);
    }
  };

  const handleBatchExport = async () => {
    const names = batchNames
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) {
      showToast('נא להזין לפחות שם אחד ברשימה');
      return;
    }
    setIsExporting(true);
    try {
      const {pPrev,pLaser}=highResPortrait();
      for (let i = 0; i < names.length; i++) {
        setBatchProgress(`מייצא ${i + 1} מתוך ${names.length}: ${names[i]}`);
        const cfgItem = { ...config, nameText: names[i] };
        const res = await buildSiddurOutputs(cfgItem,pPrev,pLaser);
        downloadSvg(res.svgLaser, `${slugifyFilename(`${cfgItem.bookType}-${names[i]}`)}.svg`);
        await new Promise((r) => setTimeout(r, 220));
      }
      trackDownload('siddur', 'batch-svg');
      setBatchProgress(null);
      showToast(`יוצאו ${names.length} קבצי SVG סדרתיים בהצלחה!`);
    } finally {
      setIsExporting(false);
    }
  };

  const saveCurrentDesign = () => {
    const entry: SavedDesign = {
      id: `sid-${Date.now()}`,
      label: `${config.bookType} — ${config.nameText || 'ללא שם'}`,
      savedAt: new Date().toLocaleString('he-IL'),
      config,
      portraitParams,
    };
    const next = [entry, ...savedDesigns];
    setSavedDesigns(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    showToast('העיצוב נשמר מקומית בדפדפן (ללא הגבלה!)');
  };

  const loadDesign = (d: SavedDesign) => {
    setUploadedImg(null);
    setConfig(d.config);
    setPortraitParams(d.portraitParams);
    showToast(d.config.showPortrait ? 'העיצוב נטען עם דיוקן לדוגמה. בחרו מחדש את התמונה האישית.' : `נטען: ${d.label}`);
  };

  const deleteDesign = (id: string) => {
    const next = savedDesigns.filter((d) => d.id !== id);
    setSavedDesigns(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const TABS: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'book', label: 'ספר', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'text', label: 'טקסט', icon: <Type className="h-3.5 w-3.5" /> },
    { id: 'frame', label: 'מסגרת', icon: <Frame className="h-3.5 w-3.5" /> },
    { id: 'portrait', label: 'דיוקן', icon: <ImageIcon className="h-3.5 w-3.5" /> },
    { id: 'laser', label: 'לייזר', icon: <Flame className="h-3.5 w-3.5" /> },
    { id: 'saved', label: 'שמורים', icon: <FolderOpen className="h-3.5 w-3.5" /> },
  ];

  return (
    <ToolShell
      title="סטודיו סידורים בחריטה אישית"
      subtitle="מידות אמיתיות של ספרי קודש, דיוקן לחריטה, ג׳יג יישור, שדרה, תאריך עברי וייצוא וקטורי ללא הגבלה"
      badge="כלי דגל · חינם"
      onBack={onBack}
      exports={
        <>
          <button
            type="button"
            disabled={isExporting || !built}
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> SVG ללייזר
          </button>
          <button
            type="button"
            disabled={isExporting || !built}
            onClick={handleExportDxf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" /> DXF
          </button>
          <button
            type="button"
            disabled={isExporting || !built}
            onClick={handleExportPng300}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5" /> PNG 300 DPI
          </button>
          <button
            type="button"
            disabled={isExporting || !built}
            onClick={handleExportMockup}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" /> הדמיה לווטסאפ
          </button>
        </>
      }
      toolbarExtras={
        <>
          {initialEncodedConfig!=null && !sharedInitial &&
            <span role="alert" className="text-xs font-bold text-red-800">קישור העיצוב פגום. נטענה תבנית ברירת המחדל.</span>}
          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              wireframe
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {wireframe ? 'תצוגת לייזר (פעיל)' : 'תצוגת שכבות LightBurn'}
          </button>
          <button
            type="button"
            onClick={() => setLaserSim((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              laserSim
                ? 'border-brand-600 bg-brand-50 text-brand-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {laserSim ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {laserSim ? 'עצור הדמיית לייזר' : 'הדמיית חריטה'}
          </button>
          <button
            type="button"
            onClick={saveCurrentDesign}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" /> שמור
          </button>
          <button
            type="button"
            onClick={handleShareDesign}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" /> שתף עיצוב
          </button>
            <span className="text-xs text-slate-600">שמירה ושיתוף אינם כוללים תמונות וגופנים אישיים. יש לטעון אותם מחדש.</span>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-900 hover:bg-brand-100 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" /> מדריך LightBurn
          </button>
        </>
      }
      metaBar={
        <>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span>
              <strong>גודל כריכה:</strong> {config.widthMm}×{config.heightMm} מ״מ
            </span>
            {config.includeSpine && (
              <span>
                <strong>שדרה:</strong> {config.spineWidthMm} מ״מ
              </span>
            )}
            {built && (
              <span>
                <strong>משטח ייצוא:</strong> {Math.round(built.totalWidthMm)}×{Math.round(built.totalHeightMm)} מ״מ
              </span>
            )}
            <span>
              <strong>חומר:</strong> {material.label}
            </span>
          </div>
          {toast && (
            <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-white">
              {toast}
            </span>
          )}
        </>
      }
      sidebar={
        <>
          {/* Compact Icon Tab Strip */}
          <div className="grid grid-cols-6 gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB: BOOK & OCCASION */}
          {activeTab === 'book' && (
            <div className="space-y-4 text-sm">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">תבנית אירוע מהירה</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {OCCASION_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyOccasion(p.id)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-brand-500 hover:bg-brand-50 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">סוג הספר (כותרת ראשית)</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['סידור', 'תהילים', 'חומש', 'מחברת'] as BookType[]).map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, bookType: bt }))}
                      className={`rounded-lg py-1.5 text-xs font-bold transition cursor-pointer ${
                        config.bookType === bt
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">מידת ספר (הוצאות ישראליות)</label>
                <select aria-label="מידת ספר (הוצאות ישראליות)"
                  value={config.bookPresetId}
                  onChange={(e) => applyBookPreset(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-600"
                >
                  {BOOK_PRESETS.map((bp) => (
                    <option key={bp.id} value={bp.id}>
                      {bp.label} ({bp.widthMm}×{bp.heightMm} מ״מ)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">רוחב (מ״מ)</label>
                  <input aria-label="רוחב (מ״מ)"
                    type="number"
                    min={45}
                    max={300}
                    value={config.widthMm}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, bookPresetId: 'custom', widthMm: Number(e.target.value) || 100 }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">גובה (מ״מ)</label>
                  <input aria-label="גובה (מ״מ)"
                    type="number"
                    min={65}
                    max={380}
                    value={config.heightMm}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, bookPresetId: 'custom', heightMm: Number(e.target.value) || 150 }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Cover material selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">חומר וצבע כריכה</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {COVER_MATERIALS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleMaterialChange(m.id)}
                      className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-right text-[11px] font-semibold transition cursor-pointer ${
                        config.materialId === m.id
                          ? 'border-brand-600 bg-brand-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                        style={{
                          background: `linear-gradient(135deg, ${m.baseHex} 55%, ${m.engraveHex} 55%)`,
                        }}
                      />
                      <span className="leading-tight">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Spine toggle */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-bold text-slate-800">
                  <span>הוספת חריטה לשדרת הספר (Spine)</span>
                  <input
                    type="checkbox"
                    checked={config.includeSpine}
                    onChange={(e) => setConfig((prev) => ({ ...prev, includeSpine: e.target.checked }))}
                    className="h-4 w-4 accent-brand-600"
                  />
                </label>
                {config.includeSpine && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-600 shrink-0">רוחב שדרה (מ״מ):</label>
                      <input aria-label="רוחב שדרה (מ״מ):"
                        type="number"
                        min={10}
                        max={80}
                        value={config.spineWidthMm}
                        onChange={(e) => setConfig((prev) => ({ ...prev, spineWidthMm: Number(e.target.value) || 24 }))}
                        className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums"
                      />
                    </div>
                    <input aria-label="כיתוב על השדרה"
                      type="text"
                      value={config.spineText}
                      onChange={(e) => setConfig((prev) => ({ ...prev, spineText: e.target.value }))}
                      placeholder="טקסט על השדרה (ריק = אוטומטי)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: TEXT & FONTS */}
          {activeTab === 'text' && (
            <div className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">שורת פתיחה / הקדשה</label>
                <input aria-label="שורת פתיחה / הקדשה"
                  type="text"
                  value={config.dedicationLine}
                  onChange={(e) => setConfig((prev) => ({ ...prev, dedicationLine: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">שם מודגש</label>
                <input aria-label="שם מודגש"
                  type="text"
                  value={config.nameText}
                  onChange={(e) => setConfig((prev) => ({ ...prev, nameText: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">תאריך לועזי (המרה אוטומטית)</label>
                  <input aria-label="תאריך לועזי (המרה אוטומטית)"
                    type="date"
                    value={config.gregorianDate}
                    onChange={(e) => handleGregorianChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">תאריך עברי על הכריכה</label>
                  <input aria-label="תאריך עברי על הכריכה"
                    type="text"
                    value={config.dateText}
                    onChange={(e) => setConfig((prev) => ({ ...prev, dateText: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">פסוק / שורה תחתונה (אופציונלי)</label>
                <input aria-label="פסוק / שורה תחתונה (אופציונלי)"
                  type="text"
                  value={config.quoteText}
                  onChange={(e) => setConfig((prev) => ({ ...prev, quoteText: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">גופן כותרת ושם</label>
                  <select aria-label="גופן כותרת ושם"
                    value={config.titleFontId}
                    onChange={(e) => setConfig((prev) => ({ ...prev, titleFontId: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {fonts.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">גופן הקדשה ותאריך</label>
                  <select aria-label="גופן הקדשה ותאריך"
                    value={config.bodyFontId}
                    onChange={(e) => setConfig((prev) => ({ ...prev, bodyFontId: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {fonts.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => fontFileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-400 bg-brand-50/70 px-3 py-2 text-xs font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                העלה גופן אישי (.ttf / .otf) — מקומי וחינם
              </button>
              <input
                ref={fontFileRef}
                type="file"
                accept=".ttf,.otf"
                className="hidden"
                onChange={(e) => handleFontUpload(e.target.files?.[0])}
              />

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <RangeField
                  label="גודל כותרת ראשית"
                  value={config.titleSizeMm}
                  min={8}
                  max={28}
                  step={0.5}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, titleSizeMm: v }))}
                />
                <RangeField
                  label="גודל שם מודגש"
                  value={config.nameSizeMm}
                  min={6}
                  max={22}
                  step={0.5}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, nameSizeMm: v }))}
                />
                <RangeField
                  label="גודל הקדשה"
                  value={config.dedicationSizeMm}
                  min={3.5}
                  max={12}
                  step={0.2}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, dedicationSizeMm: v }))}
                />
                <RangeField
                  label="גודל תאריך"
                  value={config.dateSizeMm}
                  min={3.5}
                  max={10}
                  step={0.2}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, dateSizeMm: v }))}
                />
              </div>
            </div>
          )}

          {/* TAB: FRAME & ORNAMENTS */}
          {activeTab === 'frame' && (
            <div className="space-y-4 text-sm">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">סגנון מסגרת (10 מסגרות וקטוריות)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {FRAME_STYLES.map((fs) => (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, frameStyle: fs.id }))}
                      className={`rounded-lg border px-2.5 py-2 text-right text-xs font-semibold transition cursor-pointer ${
                        config.frameStyle === fs.id
                          ? 'border-brand-600 bg-brand-50 text-brand-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {fs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">עיטור עליון (8 סמלים)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {ORNAMENT_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, ornament: o.id }))}
                      className={`rounded-lg border px-2.5 py-1.5 text-right text-xs font-semibold transition cursor-pointer ${
                        config.ornament === o.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <RangeField
                  label="מרווח מסגרת משולי הספר"
                  value={config.frameInsetMm}
                  min={3.5}
                  max={16}
                  step={0.5}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, frameInsetMm: v }))}
                />
                <RangeField
                  label="עובי קו מסגרת"
                  value={config.frameStrokeMm}
                  min={0.2}
                  max={1.2}
                  step={0.05}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, frameStrokeMm: v }))}
                />
                <RangeField
                  label="גודל עיטור"
                  value={config.ornamentSizeMm}
                  min={6}
                  max={22}
                  step={0.5}
                  unit="מ״מ"
                  onChange={(v) => setConfig((prev) => ({ ...prev, ornamentSizeMm: v }))}
                />
              </div>
            </div>
          )}

          {/* TAB: PORTRAIT */}
          {activeTab === 'portrait' && (
            <div className="space-y-3 text-sm">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900">
                <span>שילוב דיוקן / תמונה לחריטה</span>
                <input
                  type="checkbox"
                  checked={config.showPortrait}
                  onChange={(e) => setConfig((prev) => ({ ...prev, showPortrait: e.target.checked }))}
                  className="h-4 w-4 accent-brand-600"
                />
              </label>

              {config.showPortrait && (
                <>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => portraitFileRef.current?.click()}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" /> העלאת תמונה מהמחשב
                    </button>
                    <input
                      ref={portraitFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePortraitUpload(e.target.files?.[0])}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedImg(null);
                        setSampleKind('bar-mitzvah');
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        !uploadedImg && sampleKind === 'bar-mitzvah'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      דוגמה: בר מצווה
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedImg(null);
                        setSampleKind('couple');
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        !uploadedImg && sampleKind === 'couple'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      דוגמה: זוג חתונה
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">אלגוריתם חריטה ללייזר</label>
                    <select aria-label="אלגוריתם חריטה ללייזר"
                      value={portraitParams.algorithm}
                      onChange={(e) =>
                        setPortraitParams((prev) => ({
                          ...prev,
                          algorithm: e.target.value as PortraitParams['algorithm'],
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {ALGORITHM_OPTIONS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">צורת מסכה</label>
                    <div className="grid grid-cols-3 gap-1">
                      {MASK_OPTIONS.map((mk) => (
                        <button
                          key={mk.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, portraitMask: mk.id }))}
                          className={`rounded-lg border py-1 text-[11px] font-semibold cursor-pointer ${
                            config.portraitMask === mk.id
                              ? 'border-brand-600 bg-brand-50 text-brand-950'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {mk.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={portraitParams.invert}
                        onChange={(e) => setPortraitParams((prev) => ({ ...prev, invert: e.target.checked }))}
                        className="accent-brand-600"
                      />
                      היפוך לזהב/כסף על כהה
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={config.showPortraitBorder}
                        onChange={(e) => setConfig((prev) => ({ ...prev, showPortraitBorder: e.target.checked }))}
                        className="accent-brand-600"
                      />
                      מסגרת דקה
                    </label>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-2">
                    <RangeField
                      label="גודל דיוקן"
                      value={config.portraitHeightPct}
                      min={22}
                      max={48}
                      step={1}
                      unit="%"
                      onChange={(v) => setConfig((prev) => ({ ...prev, portraitHeightPct: v }))}
                    />
                    <RangeField
                      label="בהירות"
                      value={portraitParams.brightness}
                      min={-60}
                      max={60}
                      step={2}
                      unit=""
                      onChange={(v) => setPortraitParams((prev) => ({ ...prev, brightness: v }))}
                    />
                    <RangeField
                      label="ניגודיות"
                      value={portraitParams.contrast}
                      min={-40}
                      max={80}
                      step={2}
                      unit=""
                      onChange={(v) => setPortraitParams((prev) => ({ ...prev, contrast: v }))}
                    />
                    <RangeField
                      label="סף (Threshold)"
                      value={portraitParams.threshold}
                      min={40}
                      max={220}
                      step={2}
                      unit=""
                      onChange={(v) => setPortraitParams((prev) => ({ ...prev, threshold: v }))}
                    />
                    <RangeField
                      label="זום תמונה"
                      value={portraitParams.zoom}
                      min={0.6}
                      max={2.4}
                      step={0.05}
                      unit="×"
                      onChange={(v) => setPortraitParams((prev) => ({ ...prev, zoom: v }))}
                    />
                    <RangeField
                      label="הזזה אנכית"
                      value={portraitParams.panY}
                      min={-60}
                      max={60}
                      step={2}
                      unit=""
                      onChange={(v) => setPortraitParams((prev) => ({ ...prev, panY: v }))}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB: LASER, JIG & BATCH */}
          {activeTab === 'laser' && (
            <div className="space-y-4 text-sm">
              {/* Safety alert */}
              <div className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <strong>בטיחות לייזר ({material.label}):</strong> {material.safetyNote}
                </div>
              </div>

              {/* Alignment Jig cut */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-slate-900">
                  <span>הוסף מסגרת חיתוך לג׳יג יישור (קרטון/דיקט)</span>
                  <input
                    type="checkbox"
                    checked={config.includeJigCut}
                    onChange={(e) => setConfig((prev) => ({ ...prev, includeJigCut: e.target.checked }))}
                    className="h-4 w-4 accent-brand-600"
                  />
                </label>
                {config.includeJigCut && (
                  <div className="mt-2">
                    <RangeField
                      label="שולי ג׳יג מסביב לספר"
                      value={config.jigMarginMm}
                      min={4}
                      max={25}
                      step={1}
                      unit="מ״מ"
                      onChange={(v) => setConfig((prev) => ({ ...prev, jigMarginMm: v }))}
                    />
                  </div>
                )}
              </div>

              {/* Recommended laser settings */}
              <div>
                <h3 className="mb-1.5 text-xs font-bold text-slate-700">הגדרות לייזר מומלצות ({material.label})</h3>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-right text-[11px]">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="px-2 py-1.5">מכונה</th>
                        <th className="px-2 py-1.5">עוצמה</th>
                        <th className="px-2 py-1.5">מהירות</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {material.settings.map((s) => (
                        <tr key={s.machine}>
                          <td className="px-2 py-1.5 font-semibold text-slate-900">{s.machine}</td>
                          <td className="px-2 py-1.5 tabular-nums text-slate-700">{s.powerPct}</td>
                          <td className="px-2 py-1.5 tabular-nums text-slate-700">{s.speedMmS} מ״מ/ש</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Batch names export */}
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <ListChecks className="h-4 w-4 text-brand-600" />
                  ייצוא סדרתי מרשימת שמות (למשפחה/אירוע)
                </h3>
                <textarea aria-label="רשימת שמות לייצוא סדרתי"
                  rows={3}
                  value={batchNames}
                  onChange={(e) => setBatchNames(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-2 text-xs"
                  placeholder="שם בכל שורה..."
                />
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleBatchExport}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-400" />
                  {batchProgress ?? 'הורד קבצי SVG לכל השמות ברשימה'}
                </button>
              </div>
            </div>
          )}

          {/* TAB: SAVED DESIGNS (Unlimited LocalStorage) */}
          {activeTab === 'saved' && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  שמורים בדפדפן ({savedDesigns.length} · ללא הגבלה)
                </span>
                <button
                  type="button"
                  onClick={saveCurrentDesign}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  <Save className="h-3 w-3" /> שמור נוכחי
                </button>
              </div>

              {savedDesigns.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  עדיין לא שמרתם עיצובים. השמירה מקומית לחלוטין וללא מגבלת כמות!
                </div>
              ) : (
                <div className="space-y-2">
                  {savedDesigns.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => loadDesign(d)}
                        className="flex-1 text-right cursor-pointer"
                      >
                        <div className="text-xs font-bold text-slate-900">{d.label}</div>
                        <div className="text-[10px] text-slate-500">{d.savedAt}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadJson(d, `${slugifyFilename(d.label)}.json`)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                        title="גיבוי JSON"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDesign(d.id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="מחיקה"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Guided Step-by-Step Footer for Beginners */}
          {(() => {
            const stepIdx = CREATION_STEPS.findIndex((s) => s.id === activeTab);
            if (stepIdx === -1) return null;
            const prevStep = stepIdx > 0 ? CREATION_STEPS[stepIdx - 1] : null;
            const nextStep = stepIdx < CREATION_STEPS.length - 1 ? CREATION_STEPS[stepIdx + 1] : null;
            return (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
                {prevStep ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(prevStep.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                    הקודם
                  </button>
                ) : (
                  <span />
                )}
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  שלב {stepIdx + 1} מתוך {CREATION_STEPS.length}
                </span>
                {nextStep ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(nextStep.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-700 cursor-pointer"
                  >
                    הבא: {nextStep.label}
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isExporting || !built}
                    onClick={handleExportSvg}
                    className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    סיום והורדה
                  </button>
                )}
              </div>
            );
          })()}

          <LaserGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
        </>
      }
      canvas={(zoom) => (
        <div
          className="relative flex h-full w-full overflow-auto [container-type:size]"
          dir="ltr"
        >
          {built ? (
            <div className="relative m-auto shrink-0 overflow-hidden rounded-lg shadow-2xl shadow-slate-900/20" style={{width:`min(${100*zoom}cqw, ${100*zoom*built.totalWidthMm/built.totalHeightMm}cqh)`,aspectRatio:String(built.totalWidthMm/built.totalHeightMm)}}>
              <div
                className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: built.svgPreview }}
              />
              {laserSim && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <div className="laser-scan-beam absolute inset-x-0 h-0.5 bg-amber-400 shadow-[0_0_16px_4px_rgba(251,191,36,0.95)]">
                    <span className="absolute left-1/2 -top-1.5 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_18px_6px_rgba(251,191,36,0.95)]" />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-white px-6 py-4 text-sm text-slate-500 shadow-sm">
              {buildFailed?'לא ניתן להציג את העיצוב. בחרו גופן או תבנית אחרים.':'טוען מנוע וקטורי וגופנים עבריים...'}
            </div>
          )}
        </div>
      )}
    />
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-bold tabular-nums text-slate-900">
          {value} {unit}
        </span>
      </div>
      <input aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  );
}
