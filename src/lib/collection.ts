/** Shared catalog, printable ranges and starter designs for the parametric studios. */
export const studioIds = ['lantern', 'gyro', 'qr-stand', 'honeycomb', 'clock', 'trellis', 'bookmark', 'cables'] as const;
export type StudioId = typeof studioIds[number];
export type Values = Record<string, number>;
type Palette = [string, string];

const range = (label: string, min: number, max: number, initial: number, step = 1, unit = 'מ״מ') =>
  ({ label, min, max, initial, step, unit });

interface Studio {
  title: string;
  shortTitle: string;
  description: string;
  tip: string;
  styleLabel: string;
  styles: [string, string, string];
  fields: Record<string, ReturnType<typeof range>>;
  samples: Array<{ name: string; colors: Palette; changes?: Values }>;
  inscription?: [string, string, number];
  laser?: boolean;
}
const navy = '#1E293B', gold = '#D4A438', ivory = '#F8FAFC', clay = '#C2410C';
const mint = '#8EA392', ocean = '#166478', cherry = '#9F1239', plum = '#653C78';

export const studios: Record<StudioId, Studio> = {
  lantern: {
    title: 'עששית ספירלית לנר LED',
    shortTitle: 'עששית LED',
    description: 'אהיל פתוח עם צלעות מתפתלות, טבעות צבע ומושב עגול לפי קוטר הנר.',
    tip: 'לנר LED על סוללה בלבד. אין להכניס להבה או מקור חום. השאירו מעט חופש סביב הנר ובדקו בסלייסר את הגשרים בשפה העליונה.',
    styleLabel: 'דוגמת הצלעות', styles: ['שתי וערב', 'ספירלה', 'זיגזג'],
    fields: {
      diameter: range('קוטר חיצוני', 74, 124, 88, 2),
      height: range('גובה', 80, 184, 116, 2),
      seat: range('קוטר פנימי למושב הנר', 32, 50, 41),
      count: range('צלעות בכל שכבה', 12, 28, 18, 1, ''),
      width: range('רוחב צלע', 2, 5, 3.4, 0.2),
      turn: range('זווית פיתול', 15, 90, 64, 1, '°'),
    },
    samples: [
      { name: 'תחרה', colors: [ivory, gold] },
      { name: 'גל ים', colors: [ocean, ivory], changes: { diameter: 98, height: 140, count: 26, width: 4.6, turn: 78 } },
      { name: 'שקיעה', colors: [clay, gold], changes: { diameter: 96, height: 100, count: 22, width: 4, turn: 44 } },
    ],
  },
  gyro: {
    title: 'ספינר טבעות בהדפסה אחת',
    shortTitle: 'ספינר טבעות',
    description: 'טבעות מסתובבות זו בתוך זו עם מרווח מתכוונן וליבה עם שם, פרח או חור לאצבע.',
    tip: 'מדפיסים את כל הטבעות יחד, בלי תמיכות במרווחים. התחילו במרווח 0.5 מ״מ ובדקו את פיצוי השכבה הראשונה בסלייסר. חכו לקירור לפני שחרור עדין.',
    styleLabel: 'מרכז הספינר', styles: ['שם', 'פרח', 'חור לאצבע'],
    inscription: ['שם קצר', 'נועה', 10],
    fields: {
      diameter: range('קוטר חיצוני', 66, 112, 84, 2),
      count: range('מספר טבעות סביב הליבה', 2, 6, 4, 1, ''),
      height: range('גובה טבעות', 7, 15, 10),
      gap: range('מרווח רדיאלי', 0.3, 0.7, 0.5, 0.05),
    },
    samples: [
      { name: 'מסלול', colors: [ocean, '#F5BD54'] },
      { name: 'פריחה', colors: [plum, '#E8BBDC'], changes: { count: 5, diameter: 96 } },
      { name: 'טורבו', colors: [navy, '#48D6BA'], changes: { count: 3, diameter: 78, height: 12 } },
    ],
  },
  'qr-stand': {
    title: 'מעמד QR לדלפק',
    shortTitle: 'מעמד QR',
    description: 'קוד מובלט לקישור או לטקסט עם כיתוב אישי, לוח נשלף ובסיס תואם. אפשר לראות את ההרכבה ולייצא את החלקים פרוסים.',
    tip: 'הדפיסו את הקוד בצבע כהה על רקע בהיר. הרכיבו את הלשונית בחריץ ובדקו סריקה בטלפון לפני הדפסת סדרה. קובץ הפרויקט מכיל גם את תוכן הקוד.',
    styleLabel: 'חלק עליון', styles: ['מעוגל', 'קשת', 'פינות קטומות'],
    inscription: ['כיתוב מתחת לקוד', 'סרקו אותי', 32],
    fields: {
      width: range('רוחב הלוח', 68, 132, 92, 2),
      plate: range('עובי הלוח', 2, 5, 3, 0.2),
      rise: range('גובה הקוד והכיתוב', 0.4, 1.2, 0.8, 0.2),
      foot: range('עומק הבסיס', 30, 60, 42, 2),
      gap: range('תוספת לרוחב החריץ', 0.2, 0.8, 0.4, 0.05),
    },
    samples: [
      { name: 'קלאסי', colors: [ivory, navy] },
      { name: 'בוטיק', colors: ['#FFF2DB', cherry], changes: { width: 110, foot: 52 } },
      { name: 'מיני', colors: ['#DEF4EB', '#11383E'], changes: { width: 76, foot: 34, plate: 2.6 } },
    ],
  },
  honeycomb: {
    title: 'ארגונית כוורת מדורגת',
    shortTitle: 'ארגונית כוורת',
    description: 'תאי משושה מחוברים לעטים, למכחולים ולכלי עבודה. התאימו את הפתח הפנימי, הדפנות והפרש הגבהים.',
    tip: 'רוחב התא נמדד בין שתי דפנות מקבילות מבפנים. בדקו את המידה הכוללת מול משטח ההדפסה. הפרש גובה אפס יוצר תאים אחידים.',
    styleLabel: 'פריסת התאים', styles: ['כוורת · 7', 'מדרגות · 5', 'שלישייה · 3'],
    fields: {
      cell: range('רוחב פנימי לתא', 22, 60, 38, 2),
      height: range('גובה התא הגבוה', 56, 136, 100, 2),
      drop: range('הפרש גובה בין מדרגות', 0, 24, 18),
      wall: range('עובי דופן לתא', 1.6, 3.2, 2, 0.2),
      rim: range('גובה שפה צבעונית', 1, 6, 3),
    },
    samples: [
      { name: 'כוורת', colors: [mint, '#F7E6BF'] },
      { name: 'סטודיו', colors: [navy, gold], changes: { cell: 44, height: 118, drop: 24 } },
      { name: 'מכחולים', colors: [clay, '#FFE6CC'], changes: { cell: 32, height: 126, drop: 12 } },
    ],
  },
  clock: {
    title: 'לוח שעון קיר בעיצוב אישי',
    shortTitle: 'שעון קיר',
    description: 'לוח עם חור לציר של מנגנון שעון, ספרות, סימוני דקות והקדשה. אפשר גם לחתוך ולחרוט בלייזר.',
    tip: 'מדדו את הקוטר והאורך של ציר המנגנון ובדקו שיש מרווח למחוגים מעל התבליט. המודל כולל את הלוח בלבד.',
    styleLabel: 'מתאר הלוח', styles: ['פרח', 'עגול', 'מצולע'],
    inscription: ['הקדשה', 'הזמן שלנו', 24], laser: true,
    fields: {
      diameter: range('קוטר', 110, 240, 180, 2),
      bore: range('קוטר חור לציר', 6, 14, 8.4, 0.2),
      thickness: range('עובי הלוח', 2, 6, 3, 0.2),
      rise: range('גובה הספרות', 0.4, 1.6, 0.8, 0.2),
      interval: range('ספרה בכל כמה שעות', 1, 3, 1, 1, ''),
    },
    samples: [
      { name: 'חמנייה', colors: ['#F9E2B5', '#913C24'] },
      { name: 'חצות', colors: [navy, gold], changes: { diameter: 200, interval: 3 } },
      { name: 'צפון', colors: [ocean, ivory], changes: { diameter: 146, interval: 2 } },
    ],
  },
  trellis: {
    title: 'סבכה למטפסים בעציץ',
    shortTitle: 'סבכה לעציץ',
    description: 'רשת גיאומטרית לצמחים, עם שתי יתדות, קושרות וכיתוב לבחירתכם. נפרסת שטוח להדפסה או לחיתוך.',
    tip: 'מדדו את פתח העציץ. המרחק בין מרכזי היתדות הוא 46% מקוטר הרשת. אפשר למחוק את הכיתוב לקבלת רשת פתוחה.',
    styleLabel: 'דוגמת הרשת', styles: ['מעוינים', 'כוורת', 'קרני שמש'],
    inscription: ['שם הצמח', 'פוטוס', 18], laser: true,
    fields: {
      diameter: range('קוטר הרשת', 76, 152, 116, 2),
      reach: range('אורך יתדות מתחת לרשת', 36, 94, 66, 2),
      strut: range('רוחב קושרת', 1.8, 4, 2.6, 0.2),
      count: range('צפיפות הדוגמה', 3, 7, 5, 1, ''),
      thickness: range('עובי הסבכה', 2, 6, 3.2, 0.2),
    },
    samples: [
      { name: 'קיסוס', colors: ['#197561', '#F4DF9E'] },
      { name: 'דבש', colors: [gold, navy], changes: { diameter: 128, count: 6, reach: 76 } },
      { name: 'זריחה', colors: [clay, ivory], changes: { diameter: 98, count: 4, reach: 54 } },
    ],
  },
  bookmark: {
    title: 'סימנייה אישית עם חלון מעוטר',
    shortTitle: 'סימנייה אישית',
    description: 'סימנייה דקה עם משפט בעברית, חלון צורני וחור לסרט. ייצוא גם לקובץ חיתוך וחריטה בגודל אמיתי.',
    tip: 'להנחה בין דפי ספר בחרו גוף דק ותבליט נמוך. אפשר להשחיל סרט בחור העגול בקצה.',
    styleLabel: 'חלון בקצה', styles: ['לב', 'כוכב', 'פרח'],
    inscription: ['שם או משפט', 'רק עוד פרק אחד', 40], laser: true,
    fields: {
      length: range('אורך כולל', 100, 208, 154, 2),
      width: range('רוחב הגוף', 22, 42, 30, 2),
      hole: range('קוטר חור לסרט', 3, 7, 4.5, 0.5),
      thickness: range('עובי הסימנייה', 0.6, 2, 1, 0.2),
      rise: range('גובה התבליט', 0.2, 0.8, 0.4, 0.2),
    },
    samples: [
      { name: 'רומן', colors: [cherry, '#FCE6CE'] },
      { name: 'לילה', colors: [navy, gold], changes: { width: 26, length: 174 } },
      { name: 'גן', colors: [mint, ivory], changes: { width: 34, length: 140 } },
    ],
  },
  cables: {
    title: 'מסרק כבלים לשולחן',
    shortTitle: 'מסרק כבלים',
    description: 'תעלות פתוחות עם צוואר צר לקליטת כבלים. בחרו את מספר הכבלים, קוטר התעלות ושיטת ההצמדה.',
    tip: 'מדדו את הכבל כולל הבידוד והשאירו מרווח. לחומר קשיח בחרו פתח רחב או השחילו את הכבל מהקצה. ברגים, אזיקונים ודבק בנפרד.',
    styleLabel: 'שיטת חיבור', styles: ['ברגים', 'הדבקה', 'אזיקונים'],
    fields: {
      count: range('תעלות', 2, 12, 6, 1, ''),
      bore: range('קוטר פנימי לתעלה', 3, 12, 6, 0.5),
      mouth: range('רוחב הפתח ביחס לקוטר', 60, 100, 85, 5, '%'),
      spacing: range('מרווח בין תעלות', 3, 9, 6),
      height: range('עובי המסרק', 5, 18, 10),
    },
    samples: [
      { name: 'סדנה', colors: [navy, '#FFAF48'] },
      { name: 'שולחן', colors: [ocean, '#A6E3CE'], changes: { count: 4, bore: 4.5, mouth: 95 } },
      { name: 'סטודיו', colors: [plum, '#EEBAD5'], changes: { count: 8, bore: 8, spacing: 5 } },
    ],
  },
};

export interface Project {
  version: 1;
  kind: StudioId;
  style: number;
  values: Values;
  colors: Palette;
  font: string;
  text: string;
  data: string;
}

export function starter(kind: StudioId, index = 0): Project {
  const { fields, samples, inscription } = studios[kind];
  const sample = samples[index];
  const values = Object.fromEntries(Object.entries(fields).map(([key, field]) =>
    [key, sample.changes?.[key] ?? field.initial]));
  return {
    version: 1, kind, style: index, values, colors: [...sample.colors],
    font: 'rubik-bold', text: inscription?.[1] ?? '',
    data: kind === 'qr-stand' ? 'https://tazhis.github.io/craftopen-il/' : '',
  };
}

/** Rebuild from the same whitelist and step grid used by the form. Never pass arbitrary JSON to WASM. */
export function readProject(json: string, kind: StudioId, fonts: string[]): Project | null {
  if (json.length > 4096) return null;
  try {
    const p = JSON.parse(json);
    const studio = studios[kind];
    if (p?.version !== 1 || p.kind !== kind || !Number.isInteger(p.style) || !studio.styles[p.style] ||
      !fonts.includes(p.font) || typeof p.text !== 'string' || p.text.length > (studio.inscription?.[2] ?? 0) ||
      typeof p.data !== 'string' || p.data.length > (kind === 'qr-stand' ? 120 : 0) ||
      !Array.isArray(p.colors) || p.colors.length !== 2 ||
      !p.colors.every((c: unknown) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))) return null;
    const values: Values = {};
    for (const [key, { min, max, step }] of Object.entries(studio.fields)) {
      const n = p.values?.[key];
      const steps = (n - min) / step;
      if (!Number.isFinite(n) || n < min || n > max || Math.abs(steps - Math.round(steps)) > 1e-6) return null;
      values[key] = n;
    }
    return { version: 1, kind, style: p.style, values, colors: p.colors, font: p.font, text: p.text, data: p.data };
  } catch {
    return null;
  }
}
