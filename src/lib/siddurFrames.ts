export type BookType = 'סידור' | 'תהילים' | 'חומש' | 'מחברת';

export interface BookPreset {
  id: string;
  label: string;
  publisher: string;
  bookType: BookType;
  widthMm: number;
  heightMm: number;
  spineMm: number;
  notes?: string;
}

export const BOOK_PRESETS: BookPreset[] = [
  { id: 'rinat-pocket', label: 'רינת ישראל — כיס', publisher: 'רינת ישראל', bookType: 'סידור', widthMm: 85, heightMm: 125, spineMm: 24 },
  { id: 'rinat-medium', label: 'רינת ישראל — בינוני', publisher: 'רינת ישראל', bookType: 'סידור', widthMm: 115, heightMm: 165, spineMm: 28 },
  { id: 'rinat-large', label: 'רינת ישראל — גדול', publisher: 'רינת ישראל', bookType: 'סידור', widthMm: 140, heightMm: 205, spineMm: 32 },
  { id: 'koren-compact', label: 'קורן — קומפקטי', publisher: 'קורן', bookType: 'סידור', widthMm: 100, heightMm: 145, spineMm: 26 },
  { id: 'koren-std', label: 'קורן — סטנדרטי', publisher: 'קורן', bookType: 'סידור', widthMm: 125, heightMm: 180, spineMm: 30 },
  { id: 'simanim-med', label: 'סימנים / כוונת הלב', publisher: 'פלדהיים', bookType: 'סידור', widthMm: 120, heightMm: 175, spineMm: 30 },
  { id: 'tehillim-pocket', label: 'תהילים כיס', publisher: 'סטנדרטי', bookType: 'תהילים', widthMm: 75, heightMm: 110, spineMm: 16 },
  { id: 'tehillim-med', label: 'תהילים בינוני', publisher: 'סטנדרטי', bookType: 'תהילים', widthMm: 105, heightMm: 150, spineMm: 20 },
  { id: 'chumash-std', label: 'חומש סטנדרטי', publisher: 'עוז והדר / קורן', bookType: 'חומש', widthMm: 145, heightMm: 215, spineMm: 36 },
  { id: 'notebook-a5', label: 'מחברת A5 דמוי עור', publisher: 'כללי', bookType: 'מחברת', widthMm: 148, heightMm: 210, spineMm: 18 },
  { id: 'custom', label: 'מידה מותאמת אישית', publisher: 'חופשי', bookType: 'סידור', widthMm: 115, heightMm: 165, spineMm: 28 },
];

export interface LaserSettingRow {
  machine: string;
  powerPct: string;
  speedMmS: string;
  passes: number;
  notes: string;
}

export interface CoverMaterial {
  id: string;
  label: string;
  baseHex: string;
  secondaryHex: string;
  stitchHex: string;
  engraveHex: string;
  recommendedInvert: boolean;
  safetyNote: string;
  settings: LaserSettingRow[];
}

export const COVER_MATERIALS: CoverMaterial[] = [
  {
    id: 'black-gold',
    label: 'שחור + חריטת זהב',
    baseHex: '#15161A',
    secondaryHex: '#25272E',
    stitchHex: '#3F424B',
    engraveHex: '#DFB658',
    recommendedInvert: true,
    safetyNote: 'חובה לוודא שהציפוי הוא PU (פוליאוריתן) ולא PVC! PVC פולט גז כלור רעיל ומאכל את המכונה.',
    settings: [
      { machine: 'דיודה 10W', powerPct: '22–30%', speedMmS: '100–140', passes: 1, notes: 'חשיפת שכבת הזהב ללא שריפה עמוקה' },
      { machine: 'דיודה 20W', powerPct: '16–22%', speedMmS: '150–200', passes: 1, notes: 'פוקוס מדויק ו-Air Assist נמוך' },
      { machine: 'CO2 40W', powerPct: '12–16%', speedMmS: '300–380', passes: 1, notes: 'מהירות גבוהה לגימור נקי' },
      { machine: 'Fiber / MOPA', powerPct: '15–25%', speedMmS: '1200–1800', passes: 1, notes: 'תדירות 30–40kHz לחשיפת זהב חדה' },
      { machine: 'xTool F1 (IR/Blue)', powerPct: '35% IR / 20% Blue', speedMmS: '400–600', passes: 1, notes: 'מומלץ בדיקת טסט קטנה בגב הכריכה' },
    ],
  },
  {
    id: 'black-silver',
    label: 'שחור + חריטת כסף',
    baseHex: '#131518',
    secondaryHex: '#23262C',
    stitchHex: '#475569',
    engraveHex: '#D8DEE6',
    recommendedInvert: true,
    safetyNote: 'וודאו כי הכריכה מדמוי עור PU מתאים ללייזר ולא ויניל/PVC.',
    settings: [
      { machine: 'דיודה 10W', powerPct: '20–28%', speedMmS: '100–140', passes: 1, notes: 'טסט קטן לפני הפעלה מלאה' },
      { machine: 'דיודה 20W', powerPct: '15–20%', speedMmS: '160–220', passes: 1, notes: '300 DPI מומלץ לדיוקן' },
      { machine: 'CO2 40W', powerPct: '12–15%', speedMmS: '320–400', passes: 1, notes: 'ניגוב עדין עם מגבון לח לאחר החריטה' },
      { machine: 'xTool F1', powerPct: '30–40% IR', speedMmS: '450–650', passes: 1, notes: 'ללא סימני פיח' },
    ],
  },
  {
    id: 'navy-gold',
    label: 'כחול נייבי + זהב',
    baseHex: '#12223C',
    secondaryHex: '#1D355B',
    stitchHex: '#3B5680',
    engraveHex: '#E5BF64',
    recommendedInvert: true,
    safetyNote: 'כריכות כחולות בעלות שכבת פויל רגישות לחום — התחילו בעוצמה נמוכה ועלו בהדרגה.',
    settings: [
      { machine: 'דיודה 10W', powerPct: '24–32%', speedMmS: '100–130', passes: 1, notes: 'בדקו שקיבלתם כיסוי זהב אחיד' },
      { machine: 'דיודה 20W', powerPct: '17–23%', speedMmS: '150–190', passes: 1, notes: 'אוורור מלא מומלץ' },
      { machine: 'CO2 40W', powerPct: '13–17%', speedMmS: '300–360', passes: 1, notes: 'קונטרסט יוקרתי לבר מצווה' },
    ],
  },
  {
    id: 'navy-silver',
    label: 'כחול נייבי + כסף',
    baseHex: '#142338',
    secondaryHex: '#203756',
    stitchHex: '#476285',
    engraveHex: '#DCE3EC',
    recommendedInvert: true,
    safetyNote: 'חיתוך/חריטה רק על PU ללא כלור (PVC).',
    settings: [
      { machine: 'דיודה 10W', powerPct: '24–30%', speedMmS: '100–140', passes: 1, notes: 'מתאים מאוד לדקויות קטנות' },
      { machine: 'CO2 40W', powerPct: '12–16%', speedMmS: '320–380', passes: 1, notes: 'השתמשו בניקוי עדין בספוג מלמין לח' },
    ],
  },
  {
    id: 'cognac-dark',
    label: 'חום קוניאק + צריבה כהה',
    baseHex: '#7A4728',
    secondaryHex: '#945834',
    stitchHex: '#B8845E',
    engraveHex: '#231309',
    recommendedInvert: false,
    safetyNote: 'בעור/PU חום בהיר הצריבה כהה יותר — מומלץ לבטל "היפוך תמונה" (Invert).',
    settings: [
      { machine: 'דיודה 10W', powerPct: '28–38%', speedMmS: '90–120', passes: 1, notes: 'מייצר צריבה עמוקה במראה וינטג׳' },
      { machine: 'דיודה 20W', powerPct: '20–26%', speedMmS: '140–180', passes: 1, notes: 'סרט מגן מונע הילת עשן' },
      { machine: 'CO2 40W', powerPct: '14–18%', speedMmS: '280–340', passes: 1, notes: 'מצוין ל-Atkinson 300 DPI' },
    ],
  },
  {
    id: 'burgundy-gold',
    label: 'בורדו יין + זהב',
    baseHex: '#4E1824',
    secondaryHex: '#692232',
    stitchHex: '#8C4152',
    engraveHex: '#E5BF64',
    recommendedInvert: true,
    safetyNote: 'וודאו כי הציפוי הוא PU ולא דמוי עור PVC.',
    settings: [
      { machine: 'דיודה 10W', powerPct: '24–30%', speedMmS: '100–130', passes: 1, notes: 'גימור מלכותי לכלות ובת מצווה' },
      { machine: 'CO2 40W', powerPct: '13–17%', speedMmS: '300–350', passes: 1, notes: 'אפשר לעבור פעם אחת או שתיים חלשות' },
    ],
  },
  {
    id: 'walnut-wood',
    label: 'כריכת עץ אגוז + צריבה',
    baseHex: '#5A3A24',
    secondaryHex: '#6F4930',
    stitchHex: '#3C2617',
    engraveHex: '#1F1108',
    recommendedInvert: false,
    safetyNote: 'עץ טבעי — בטוח לחריטה, חובה מנדף/אוורור ו-Air Assist להפחתת סימני פיח.',
    settings: [
      { machine: 'דיודה 10W', powerPct: '45–60%', speedMmS: '70–100', passes: 1, notes: 'פוקוס מעט מדויק לפרטים דקים' },
      { machine: 'דיודה 20W', powerPct: '32–42%', speedMmS: '120–160', passes: 1, notes: 'ליטוש קל בנייר 320 לאחר החריטה' },
      { machine: 'CO2 40W', powerPct: '20–26%', speedMmS: '250–320', passes: 1, notes: 'עומק צריבה מורגש ביד' },
    ],
  },
];

export type FrameStyleId =
  | 'jerusalem-filigree'
  | 'royal-arch-sunburst'
  | 'temple-columns'
  | 'star-of-david-border'
  | 'botanical-vine'
  | 'jerusalem-gate'
  | 'pomegranate-corners'
  | 'classic-double'
  | 'art-deco-modern'
  | 'none';

export const FRAME_STYLES: Array<{ id: FrameStyleId; label: string }> = [
  { id: 'jerusalem-filigree', label: 'פיליגרן ירושלים' },
  { id: 'royal-arch-sunburst', label: 'קשת וקרני שמש' },
  { id: 'temple-columns', label: 'עמודי המקדש' },
  { id: 'star-of-david-border', label: 'מסגרת מגני דוד' },
  { id: 'botanical-vine', label: 'עלים ופרחים' },
  { id: 'jerusalem-gate', label: 'שער הקשת' },
  { id: 'pomegranate-corners', label: 'פינות רימונים' },
  { id: 'classic-double', label: 'קלאסי כפול' },
  { id: 'art-deco-modern', label: 'מודרני מדורג' },
  { id: 'none', label: 'ללא מסגרת' },
];

export type OrnamentId =
  | 'crown'
  | 'star-of-david'
  | 'pomegranate'
  | 'menorah'
  | 'floral'
  | 'candle'
  | 'rings'
  | 'none';

export const ORNAMENT_OPTIONS: Array<{ id: OrnamentId; label: string }> = [
  { id: 'crown', label: 'כתר תורה' },
  { id: 'star-of-david', label: 'מגן דוד' },
  { id: 'floral', label: 'עיטור פרחוני' },
  { id: 'pomegranate', label: 'רימון' },
  { id: 'menorah', label: 'מנורה' },
  { id: 'rings', label: 'טבעות נישואין' },
  { id: 'candle', label: 'נר נשמה' },
  { id: 'none', label: 'ללא' },
];

export interface OccasionPreset {
  id: string;
  label: string;
  bookType: BookType;
  dedicationLine: string;
  nameText: string;
  quoteText: string;
  frameStyle: FrameStyleId;
  ornament: OrnamentId;
  materialId: string;
  samplePortrait: 'bar-mitzvah' | 'couple';
  showPortrait: boolean;
}

export const OCCASION_PRESETS: OccasionPreset[] = [
  {
    id: 'bar-mitzvah',
    label: 'בר מצווה',
    bookType: 'סידור',
    dedicationLine: 'לכבוד בר המצווה של',
    nameText: 'יוסף כהן',
    quoteText: 'יגדיל תורה ויאדיר',
    frameStyle: 'royal-arch-sunburst',
    ornament: 'crown',
    materialId: 'navy-gold',
    samplePortrait: 'bar-mitzvah',
    showPortrait: true,
  },
  {
    id: 'bat-mitzvah',
    label: 'בת מצווה',
    bookType: 'תהילים',
    dedicationLine: 'לכבוד בת המצווה של',
    nameText: 'שירה לוי',
    quoteText: 'אשת חיל מי ימצא',
    frameStyle: 'botanical-vine',
    ornament: 'floral',
    materialId: 'burgundy-gold',
    samplePortrait: 'bar-mitzvah',
    showPortrait: false,
  },
  {
    id: 'wedding',
    label: 'חתונה',
    bookType: 'סידור',
    dedicationLine: 'לכבוד חתונתם של',
    nameText: 'דוד ורחל',
    quoteText: 'עוד ישמע בערי יהודה',
    frameStyle: 'star-of-david-border',
    ornament: 'rings',
    materialId: 'black-gold',
    samplePortrait: 'couple',
    showPortrait: true,
  },
  {
    id: 'memorial',
    label: 'לעילוי נשמת',
    bookType: 'סידור',
    dedicationLine: 'לעילוי נשמת',
    nameText: 'אברהם בן יצחק ז״ל',
    quoteText: 'תנצב״ה',
    frameStyle: 'temple-columns',
    ornament: 'candle',
    materialId: 'black-silver',
    samplePortrait: 'bar-mitzvah',
    showPortrait: false,
  },
  {
    id: 'shabbat-chatan',
    label: 'שבת חתן',
    bookType: 'סידור',
    dedicationLine: 'מזכרת משבת חתן',
    nameText: 'משפחת אברהמי',
    quoteText: 'ושמחת בחגך והיית אך שמח',
    frameStyle: 'jerusalem-filigree',
    ornament: 'star-of-david',
    materialId: 'cognac-dark',
    samplePortrait: 'couple',
    showPortrait: false,
  },
  {
    id: 'personal',
    label: 'מתנה אישית',
    bookType: 'מחברת',
    dedicationLine: 'מוקדש באהבה ל',
    nameText: 'תמר מזרחי',
    quoteText: 'כי בי ירבו ימיך',
    frameStyle: 'art-deco-modern',
    ornament: 'pomegranate',
    materialId: 'walnut-wood',
    samplePortrait: 'bar-mitzvah',
    showPortrait: false,
  },
];

export interface VectorShapeGroup {
  paths: string[];
  fillPaths?: string[];
}

function n(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

function rectPath(x: number, y: number, w: number, h: number): string {
  return `M ${n(x)} ${n(y)} L ${n(x + w)} ${n(y)} L ${n(x + w)} ${n(y + h)} L ${n(x)} ${n(y + h)} Z`;
}

function starOfDavidPath(cx: number, cy: number, r: number): string {
  const pts = (rotOffset: number) => {
    const arr: string[] = [];
    for (let i = 0; i < 3; i++) {
      const a = ((i * 120 + rotOffset) * Math.PI) / 180;
      arr.push(`${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
    }
    return `M ${arr[0]} L ${arr[1]} L ${arr[2]} Z`;
  };
  return `${pts(-90)} ${pts(90)}`;
}

function diamondPath(cx: number, cy: number, r: number): string {
  return `M ${n(cx)} ${n(cy - r)} L ${n(cx + r)} ${n(cy)} L ${n(cx)} ${n(cy + r)} L ${n(cx - r)} ${n(cy)} Z`;
}

function cornerFlourish(x: number, y: number, sx: number, sy: number, s: number): string {
  return [
    `M ${n(x)} ${n(y + sy * s)}`,
    `Q ${n(x)} ${n(y)} ${n(x + sx * s)} ${n(y)}`,
    `M ${n(x + sx * s * 0.25)} ${n(y + sy * s * 0.85)}`,
    `Q ${n(x + sx * s * 0.15)} ${n(y + sy * s * 0.15)} ${n(x + sx * s * 0.85)} ${n(y + sy * s * 0.25)}`,
    `M ${n(x + sx * s * 0.42)} ${n(y + sy * s * 0.62)}`,
    `Q ${n(x + sx * s * 0.25)} ${n(y + sy * s * 0.25)} ${n(x + sx * s * 0.62)} ${n(y + sy * s * 0.42)}`,
    `M ${n(x + sx * s * 0.12)} ${n(y + sy * s * 0.12)}`,
    `L ${n(x + sx * s * 0.3)} ${n(y + sy * s * 0.3)}`,
  ].join(' ');
}

function miniPomegranate(cx: number, cy: number, r: number): string {
  return [
    `M ${n(cx)} ${n(cy + r)}`,
    `C ${n(cx - r * 1.15)} ${n(cy + r * 0.7)}, ${n(cx - r * 1.05)} ${n(cy - r * 0.55)}, ${n(cx - r * 0.28)} ${n(cy - r * 0.68)}`,
    `L ${n(cx - r * 0.38)} ${n(cy - r * 1.05)}`,
    `L ${n(cx - r * 0.12)} ${n(cy - r * 0.85)}`,
    `L ${n(cx)} ${n(cy - r * 1.12)}`,
    `L ${n(cx + r * 0.12)} ${n(cy - r * 0.85)}`,
    `L ${n(cx + r * 0.38)} ${n(cy - r * 1.05)}`,
    `L ${n(cx + r * 0.28)} ${n(cy - r * 0.68)}`,
    `C ${n(cx + r * 1.05)} ${n(cy - r * 0.55)}, ${n(cx + r * 1.15)} ${n(cy + r * 0.7)}, ${n(cx)} ${n(cy + r)} Z`,
  ].join(' ');
}

/**
 * Generates parametric 9-slice vector frame geometry in exact millimeter coordinates.
 */
export function generateFramePaths(
  styleId: FrameStyleId,
  w: number,
  h: number,
  inset: number
): VectorShapeGroup {
  if (styleId === 'none') return { paths: [], fillPaths: [] };

  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const iw = Math.max(20, x1 - x0);
  const ih = Math.max(20, y1 - y0);
  const cx = w / 2;
  const minSide = Math.min(iw, ih);
  const gap = Math.max(2.2, minSide * 0.032);
  const paths: string[] = [];
  const fillPaths: string[] = [];

  switch (styleId) {
    case 'classic-double': {
      paths.push(rectPath(x0, y0, iw, ih));
      paths.push(rectPath(x0 + gap, y0 + gap, iw - gap * 2, ih - gap * 2));
      const dR = gap * 0.85;
      fillPaths.push(diamondPath(x0 + gap / 2, y0 + gap / 2, dR * 0.55));
      fillPaths.push(diamondPath(x1 - gap / 2, y0 + gap / 2, dR * 0.55));
      fillPaths.push(diamondPath(x0 + gap / 2, y1 - gap / 2, dR * 0.55));
      fillPaths.push(diamondPath(x1 - gap / 2, y1 - gap / 2, dR * 0.55));
      break;
    }

    case 'jerusalem-filigree': {
      paths.push(rectPath(x0, y0, iw, ih));
      paths.push(rectPath(x0 + gap, y0 + gap, iw - gap * 2, ih - gap * 2));
      const s = Math.max(9, minSide * 0.16);
      paths.push(cornerFlourish(x0 + gap * 1.15, y0 + gap * 1.15, 1, 1, s));
      paths.push(cornerFlourish(x1 - gap * 1.15, y0 + gap * 1.15, -1, 1, s));
      paths.push(cornerFlourish(x0 + gap * 1.15, y1 - gap * 1.15, 1, -1, s));
      paths.push(cornerFlourish(x1 - gap * 1.15, y1 - gap * 1.15, -1, -1, s));
      // Top & bottom center diamonds
      fillPaths.push(diamondPath(cx, y0 + gap * 0.5, gap * 0.55));
      fillPaths.push(diamondPath(cx, y1 - gap * 0.5, gap * 0.55));
      break;
    }

    case 'royal-arch-sunburst': {
      paths.push(rectPath(x0, y0, iw, ih));
      const innerX0 = x0 + gap;
      const innerX1 = x1 - gap;
      const innerY0 = y0 + gap;
      const innerY1 = y1 - gap;
      const archRx = (innerX1 - innerX0) / 2;
      const archRy = Math.min(archRx * 0.72, (innerY1 - innerY0) * 0.25);
      const springY = innerY0 + archRy;
      paths.push(
        `M ${n(innerX0)} ${n(innerY1)} L ${n(innerX0)} ${n(springY)} A ${n(archRx)} ${n(archRy)} 0 0 1 ${n(innerX1)} ${n(springY)} L ${n(innerX1)} ${n(innerY1)} Z`
      );
      // Sunburst rays inside upper arch corners
      const numRays = 7;
      for (let i = 0; i < numRays; i++) {
        const ang = (Math.PI * (0.12 + (i / (numRays - 1)) * 0.76));
        const rx = cx + Math.cos(ang) * (archRx * 0.96);
        const ry = springY - Math.sin(ang) * (archRy * 0.94);
        const tx = cx + Math.cos(ang) * (archRx * 0.72);
        const ty = springY - Math.sin(ang) * (archRy * 0.68);
        paths.push(`M ${n(tx)} ${n(ty)} L ${n(rx)} ${n(ry)}`);
      }
      // Corner accents in top spandrels
      const rSp = Math.max(2, gap * 0.75);
      paths.push(diamondPath(innerX0 + rSp * 1.4, innerY0 + rSp * 1.4, rSp));
      paths.push(diamondPath(innerX1 - rSp * 1.4, innerY0 + rSp * 1.4, rSp));
      break;
    }

    case 'temple-columns': {
      const colW = Math.max(4.5, iw * 0.065);
      paths.push(rectPath(x0, y0, iw, ih));
      // Left & right columns
      paths.push(rectPath(x0 + gap * 0.8, y0 + gap * 2.4, colW, ih - gap * 4.8));
      paths.push(rectPath(x1 - gap * 0.8 - colW, y0 + gap * 2.4, colW, ih - gap * 4.8));
      // Vertical flutes
      const flutes = 2;
      for (let f = 1; f <= flutes; f++) {
        const fxL = x0 + gap * 0.8 + (colW * f) / (flutes + 1);
        const fxR = x1 - gap * 0.8 - colW + (colW * f) / (flutes + 1);
        paths.push(`M ${n(fxL)} ${n(y0 + gap * 3.1)} L ${n(fxL)} ${n(y1 - gap * 3.1)}`);
        paths.push(`M ${n(fxR)} ${n(y0 + gap * 3.1)} L ${n(fxR)} ${n(y1 - gap * 3.1)}`);
      }
      // Capitals & bases
      const capW = colW * 1.38;
      const capH = gap * 1.05;
      paths.push(rectPath(x0 + gap * 0.8 - (capW - colW) / 2, y0 + gap * 1.35, capW, capH));
      paths.push(rectPath(x1 - gap * 0.8 - colW - (capW - colW) / 2, y0 + gap * 1.35, capW, capH));
      paths.push(rectPath(x0 + gap * 0.8 - (capW - colW) / 2, y1 - gap * 2.4, capW, capH));
      paths.push(rectPath(x1 - gap * 0.8 - colW - (capW - colW) / 2, y1 - gap * 2.4, capW, capH));
      // Top & bottom architrave beams
      paths.push(`M ${n(x0 + gap * 0.8 + colW)} ${n(y0 + gap * 1.8)} L ${n(x1 - gap * 0.8 - colW)} ${n(y0 + gap * 1.8)}`);
      paths.push(`M ${n(x0 + gap * 0.8 + colW)} ${n(y1 - gap * 1.8)} L ${n(x1 - gap * 0.8 - colW)} ${n(y1 - gap * 1.8)}`);
      break;
    }

    case 'star-of-david-border': {
      const band = Math.max(4.5, minSide * 0.068);
      paths.push(rectPath(x0, y0, iw, ih));
      paths.push(rectPath(x0 + band, y0 + band, iw - band * 2, ih - band * 2));
      const rStar = band * 0.34;
      const step = band * 1.35;
      // Top & bottom stars
      const hCount = Math.max(3, Math.floor((iw - band * 1.4) / step));
      const hStart = cx - ((hCount - 1) * step) / 2;
      for (let i = 0; i < hCount; i++) {
        const sx = hStart + i * step;
        paths.push(starOfDavidPath(sx, y0 + band / 2, rStar));
        paths.push(starOfDavidPath(sx, y1 - band / 2, rStar));
      }
      // Left & right stars
      const vCount = Math.max(4, Math.floor((ih - band * 2.4) / step));
      const vStart = y0 + ih / 2 - ((vCount - 1) * step) / 2;
      for (let i = 0; i < vCount; i++) {
        const sy = vStart + i * step;
        paths.push(starOfDavidPath(x0 + band / 2, sy, rStar));
        paths.push(starOfDavidPath(x1 - band / 2, sy, rStar));
      }
      break;
    }

    case 'botanical-vine': {
      paths.push(rectPath(x0, y0, iw, ih));
      paths.push(rectPath(x0 + gap * 0.9, y0 + gap * 0.9, iw - gap * 1.8, ih - gap * 1.8));
      const s = Math.max(9, minSide * 0.14);
      const leafCluster = (px: number, py: number, sx: number, sy: number) => {
        const leaf = (ox: number, oy: number, dx: number, dy: number) =>
          `M ${n(px + sx * ox)} ${n(py + sy * oy)} Q ${n(px + sx * (ox + dx * 0.55 - dy * 0.35))} ${n(py + sy * (oy + dy * 0.55 + dx * 0.35))} ${n(px + sx * (ox + dx))} ${n(py + sy * (oy + dy))} Q ${n(px + sx * (ox + dx * 0.55 + dy * 0.35))} ${n(py + sy * (oy + dy * 0.55 - dx * 0.35))} ${n(px + sx * ox)} ${n(py + sy * oy)} Z`;
        fillPaths.push(leaf(1, 1, s * 0.5, s * 0.1));
        fillPaths.push(leaf(1, 1, s * 0.1, s * 0.5));
        fillPaths.push(leaf(1.2, 1.2, s * 0.38, s * 0.38));
        paths.push(`M ${n(px + sx * 1)} ${n(py + sy * s * 0.85)} Q ${n(px + sx * 1)} ${n(py + sy * 1)} ${n(px + sx * s * 0.85)} ${n(py + sy * 1)}`);
      };
      leafCluster(x0 + gap * 0.9, y0 + gap * 0.9, 1, 1);
      leafCluster(x1 - gap * 0.9, y0 + gap * 0.9, -1, 1);
      leafCluster(x0 + gap * 0.9, y1 - gap * 0.9, 1, -1);
      leafCluster(x1 - gap * 0.9, y1 - gap * 0.9, -1, -1);
      break;
    }

    case 'jerusalem-gate': {
      paths.push(rectPath(x0, y0, iw, ih));
      const pad = gap * 1.1;
      const gx0 = x0 + pad;
      const gx1 = x1 - pad;
      const gy0 = y0 + pad;
      const gy1 = y1 - pad;
      const springY = gy0 + Math.min((gx1 - gx0) * 0.42, (gy1 - gy0) * 0.24);
      // Pointed Jerusalem gate arch
      paths.push(
        `M ${n(gx0)} ${n(gy1)} L ${n(gx0)} ${n(springY)} Q ${n(gx0)} ${n(gy0 + (springY - gy0) * 0.2)} ${n(cx)} ${n(gy0)} Q ${n(gx1)} ${n(gy0 + (springY - gy0) * 0.2)} ${n(gx1)} ${n(springY)} L ${n(gx1)} ${n(gy1)} Z`
      );
      const p2 = pad * 0.55;
      paths.push(
        `M ${n(gx0 + p2)} ${n(gy1 - p2)} L ${n(gx0 + p2)} ${n(springY + p2 * 0.3)} Q ${n(gx0 + p2)} ${n(gy0 + p2 * 1.5)} ${n(cx)} ${n(gy0 + p2 * 1.05)} Q ${n(gx1 - p2)} ${n(gy0 + p2 * 1.5)} ${n(gx1 - p2)} ${n(springY + p2 * 0.3)} L ${n(gx1 - p2)} ${n(gy1 - p2)} Z`
      );
      fillPaths.push(starOfDavidPath(cx, gy0 + p2 * 0.32, Math.max(1.5, p2 * 0.6)));
      break;
    }

    case 'pomegranate-corners': {
      paths.push(rectPath(x0, y0, iw, ih));
      paths.push(rectPath(x0 + gap * 1.1, y0 + gap * 1.1, iw - gap * 2.2, ih - gap * 2.2));
      const rP = Math.max(3.2, minSide * 0.048);
      const off = gap * 1.1 + rP * 1.35;
      fillPaths.push(miniPomegranate(x0 + off, y0 + off, rP));
      fillPaths.push(miniPomegranate(x1 - off, y0 + off, rP));
      fillPaths.push(miniPomegranate(x0 + off, y1 - off, rP));
      fillPaths.push(miniPomegranate(x1 - off, y1 - off, rP));
      break;
    }

    case 'art-deco-modern': {
      const step = Math.max(3, minSide * 0.045);
      // Stepped corner outer border
      paths.push(
        [
          `M ${n(x0 + step * 1.6)} ${n(y0)}`,
          `L ${n(x1 - step * 1.6)} ${n(y0)}`,
          `L ${n(x1 - step * 1.6)} ${n(y0 + step * 0.8)}`,
          `L ${n(x1 - step * 0.8)} ${n(y0 + step * 0.8)}`,
          `L ${n(x1 - step * 0.8)} ${n(y0 + step * 1.6)}`,
          `L ${n(x1)} ${n(y0 + step * 1.6)}`,
          `L ${n(x1)} ${n(y1 - step * 1.6)}`,
          `L ${n(x1 - step * 0.8)} ${n(y1 - step * 1.6)}`,
          `L ${n(x1 - step * 0.8)} ${n(y1 - step * 0.8)}`,
          `L ${n(x1 - step * 1.6)} ${n(y1 - step * 0.8)}`,
          `L ${n(x1 - step * 1.6)} ${n(y1)}`,
          `L ${n(x0 + step * 1.6)} ${n(y1)}`,
          `L ${n(x0 + step * 1.6)} ${n(y1 - step * 0.8)}`,
          `L ${n(x0 + step * 0.8)} ${n(y1 - step * 0.8)}`,
          `L ${n(x0 + step * 0.8)} ${n(y1 - step * 1.6)}`,
          `L ${n(x0)} ${n(y1 - step * 1.6)}`,
          `L ${n(x0)} ${n(y0 + step * 1.6)}`,
          `L ${n(x0 + step * 0.8)} ${n(y0 + step * 1.6)}`,
          `L ${n(x0 + step * 0.8)} ${n(y0 + step * 0.8)}`,
          `L ${n(x0 + step * 1.6)} ${n(y0 + step * 0.8)}`,
          'Z',
        ].join(' ')
      );
      const inner = step * 1.15;
      paths.push(rectPath(x0 + inner, y0 + inner, iw - inner * 2, ih - inner * 2));
      break;
    }
  }

  return { paths, fillPaths };
}

/**
 * Generates centered vector ornament geometry in millimeter coordinates.
 */
export function generateOrnamentPaths(
  id: OrnamentId,
  cx: number,
  cy: number,
  sizeMm: number
): VectorShapeGroup {
  if (id === 'none' || sizeMm <= 0) return { paths: [], fillPaths: [] };
  const s = sizeMm / 2;

  switch (id) {
    case 'star-of-david':
      return {
        paths: [
          starOfDavidPath(cx, cy, s * 0.9),
          `M ${n(cx - s * 2.4)} ${n(cy)} L ${n(cx - s * 1.15)} ${n(cy)}`,
          `M ${n(cx + s * 1.15)} ${n(cy)} L ${n(cx + s * 2.4)} ${n(cy)}`,
        ],
        fillPaths: [],
      };

    case 'crown':
      return {
        paths: [
          `M ${n(cx - s * 1.1)} ${n(cy + s * 0.55)} L ${n(cx - s * 1.25)} ${n(cy - s * 0.35)} L ${n(cx - s * 0.5)} ${n(cy + s * 0.08)} L ${n(cx)} ${n(cy - s * 0.65)} L ${n(cx + s * 0.5)} ${n(cy + s * 0.08)} L ${n(cx + s * 1.25)} ${n(cy - s * 0.35)} L ${n(cx + s * 1.1)} ${n(cy + s * 0.55)} Z`,
          `M ${n(cx - s * 1.1)} ${n(cy + s * 0.72)} L ${n(cx + s * 1.1)} ${n(cy + s * 0.72)}`,
        ],
        fillPaths: [
          diamondPath(cx, cy - s * 0.85, s * 0.16),
          diamondPath(cx - s * 1.26, cy - s * 0.52, s * 0.13),
          diamondPath(cx + s * 1.26, cy - s * 0.52, s * 0.13),
        ],
      };

    case 'pomegranate':
      return {
        paths: [
          miniPomegranate(cx, cy + s * 0.08, s * 0.72),
          `M ${n(cx - s * 2.4)} ${n(cy + s * 0.08)} L ${n(cx - s * 1.1)} ${n(cy + s * 0.08)}`,
          `M ${n(cx + s * 1.1)} ${n(cy + s * 0.08)} L ${n(cx + s * 2.4)} ${n(cy + s * 0.08)}`,
        ],
        fillPaths: [],
      };

    case 'menorah': {
      const branches = [1.0, 0.72, 0.44].map((f) => {
        const rx = s * 1.2 * f;
        const topY = cy - s * 0.58;
        const baseY = cy + s * (0.28 - f * 0.12);
        return `M ${n(cx - rx)} ${n(topY)} C ${n(cx - rx)} ${n(baseY + s * 0.25)}, ${n(cx + rx)} ${n(baseY + s * 0.25)}, ${n(cx + rx)} ${n(topY)}`;
      });
      return {
        paths: [
          `M ${n(cx)} ${n(cy - s * 0.65)} L ${n(cx)} ${n(cy + s * 0.78)}`,
          `M ${n(cx - s * 0.65)} ${n(cy + s * 0.78)} L ${n(cx + s * 0.65)} ${n(cy + s * 0.78)}`,
          ...branches,
        ],
        fillPaths: [],
      };
    }

    case 'floral':
      return {
        paths: [
          `M ${n(cx - s * 2.7)} ${n(cy)} Q ${n(cx - s * 1.6)} ${n(cy - s * 0.55)} ${n(cx - s * 0.65)} ${n(cy)} Q ${n(cx - s * 1.6)} ${n(cy + s * 0.55)} ${n(cx - s * 2.7)} ${n(cy)}`,
          `M ${n(cx + s * 2.7)} ${n(cy)} Q ${n(cx + s * 1.6)} ${n(cy - s * 0.55)} ${n(cx + s * 0.65)} ${n(cy)} Q ${n(cx + s * 1.6)} ${n(cy + s * 0.55)} ${n(cx + s * 2.7)} ${n(cy)}`,
        ],
        fillPaths: [
          diamondPath(cx, cy, s * 0.45),
          diamondPath(cx - s * 1.65, cy, s * 0.22),
          diamondPath(cx + s * 1.65, cy, s * 0.22),
        ],
      };

    case 'candle':
      return {
        paths: [
          rectPath(cx - s * 0.28, cy - s * 0.12, s * 0.56, s * 0.92),
          `M ${n(cx - s * 1.9)} ${n(cy + s * 0.42)} L ${n(cx - s * 0.6)} ${n(cy + s * 0.42)}`,
          `M ${n(cx + s * 0.6)} ${n(cy + s * 0.42)} L ${n(cx + s * 1.9)} ${n(cy + s * 0.42)}`,
        ],
        fillPaths: [
          `M ${n(cx)} ${n(cy - s * 0.88)} Q ${n(cx + s * 0.34)} ${n(cy - s * 0.34)} ${n(cx)} ${n(cy - s * 0.16)} Q ${n(cx - s * 0.34)} ${n(cy - s * 0.34)} ${n(cx)} ${n(cy - s * 0.88)} Z`,
        ],
      };

    case 'rings': {
      const r = s * 0.56;
      const circle = (ox: number) =>
        `M ${n(cx + ox - r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx + ox + r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 0 ${n(cx + ox - r)} ${n(cy)} Z`;
      return {
        paths: [
          circle(-s * 0.36),
          circle(s * 0.36),
          `M ${n(cx - s * 2.5)} ${n(cy)} L ${n(cx - s * 1.2)} ${n(cy)}`,
          `M ${n(cx + s * 1.2)} ${n(cy)} L ${n(cx + s * 2.5)} ${n(cy)}`,
        ],
        fillPaths: [],
      };
    }
  }
}
