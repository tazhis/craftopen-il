import { studioIds, studios, type StudioId } from '../lib/collection.ts';

export type ToolCategory =
  | 'הדפסת תלת-ממד'
  | 'יודאיקה וחריטה'
  | 'חיתוך לייזר'
  | 'עברית וטקסט'
  | 'עזרי סדנה';

export interface ToolRegistryEntry {
  id: string;
  route: string;
  title: string;
  shortTitle: string;
  description: string;
  category: ToolCategory;
  icon:
    | StudioId
    | 'book'
    | 'box'
    | 'tags'
    | 'scissors'
    | 'star'
    | 'languages'
    | 'qr'
    | 'calculator'
    | 'keychain3d'
    | 'mezuzah3d'
    | 'lithophane3d'
    | 'vessel3d'
    | 'hanukkiah3d'
    | 'kiddush3d'
    | 'cookie3d'
    | 'nameplate3d'
    | 'dreidel3d'
    | 'coaster3d';
  formats: string[];
  featured?: boolean;
  badge?: string;
}

export const TOOL_CATEGORIES: Array<'הכל' | ToolCategory> = [
  'הכל',
  'הדפסת תלת-ממד',
  'יודאיקה וחריטה',
  'חיתוך לייזר',
  'עברית וטקסט',
  'עזרי סדנה',
];

export const TOOL_REGISTRY: ToolRegistryEntry[] = [
  {
    id: 'siddur',
    route: '/siddur',
    title: 'סטודיו סידורים בחריטה אישית',
    shortTitle: 'מחולל הסידורים',
    description:
      'עיצוב סידור, תהילים, חומש ומחברת במידות ספר אמיתיות, 10 מסגרות וקטוריות, המרת דיוקן חריטה, תאריך עברי אוטומטי, שדרה, ג׳יג יישור וייצוא סדרתי.',
    category: 'יודאיקה וחריטה',
    icon: 'book',
    formats: ['SVG Paths', 'DXF', 'PNG 300 DPI', 'הדמיה לווטסאפ'],
    featured: true,
    badge: 'כלי דגל',
  },
  {
    id: '3d-keycaps', route: '/3d-keycaps', icon: 'box',
    title: 'מחולל מקשים למקלדת · Keycaps', shortTitle: 'מקשים למקלדת',
    category: 'הדפסת תלת-ממד', badge: 'MX · K270',
    description: 'עיצוב מקלדת שלמה ל־MX או Logitech K270 עם ערכות פיראטים, חיות, אותיות ותמונות משלכם. חריטה, הבלטה וייצוא סטים להדפסה.',
    formats: ['3MF צבעוני', 'Binary STL'],
  },
  {
    id: '3d-terrain', route: '/3d-terrain', icon: 'box',
    title: 'ממפה לתבליט תלת־ממדי', shortTitle: 'מפות ותבליטים',
    category: 'הדפסת תלת-ממד', badge: 'חדש · טופוגרפיה',
    description: 'הדפסת מסלול GPX על תבליט, העלאת צילום מפה, חיתוך והבלטת קווים או בחירת אזור בעולם לפי נתוני גובה. הדפסת תבליט רציף או מדורג עם בסיס שטוח.',
    formats: ['3MF', 'Binary STL'],
  },
  {
    id: '3d-topology', route: '/3d-topology', icon: 'box',
    title: 'מחולל טופולוגיה ומסבכים', shortTitle: 'טופולוגיה 3D',
    category: 'הדפסת תלת-ממד', badge: 'חדש · TPMS',
    description: 'מבנים נקבוביים מסוג Gyroid, Diamond, Schwarz P ו־I-WP או אופטימיזציה של מסבך לפי עיגונים וכיוון כוח. חתכים בגובה לבחירה.',
    formats: ['3MF', 'Binary STL', 'SVG לייזר'],
  },
  ...studioIds.map((kind): ToolRegistryEntry => {
    const { title, shortTitle, description, laser } = studios[kind];
    const id = '3d-' + kind;
    return {
      id, route: '/' + id, title, shortTitle, description, icon: kind,
      category: 'הדפסת תלת-ממד', badge: 'חדש',
      formats: ['3MF צבעוני', 'Binary STL', ...(laser ? ['SVG לייזר'] : [])],
    };
  }),
  {
    id: '3d-hanukkiah',
    route: '/3d-hanukkiah',
    title: 'חנוכייה תלת-ממדית מפוסלת',
    shortTitle: 'חנוכייה 3D',
    description:
      '3 סגנונות אדריכליים (שער ירושלים, גלים מודרניים וקני מנורה), 8 קנים שווים + שמש מוגבה, התאמה לנרות/שמן/LED והקדשה עברית בחזית.',
    category: 'הדפסת תלת-ממד',
    icon: 'hanukkiah3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id:'3d-dice', route:'/3d-dice', title:'סטודיו לקוביות משחק', shortTitle:'קוביות משחק', description:'בחרו בין 4 ל־20 פאות וחרטו מספרים, אותיות או מילים משלכם בכל פאה.', category:'הדפסת תלת-ממד', icon:'box', formats:['3MF צבעוני','Binary STL'], badge:'חדש',
  },
  {
    id:'3d-candles', route:'/3d-candles', title:'זוג פמוטי שבת לנרות LED', shortTitle:'פמוטי שבת', description:'זוג פמוטים דקורטיביים עם כיתוב עברי, צבעים ומבחר גימורים. לנרות LED בלבד.', category:'הדפסת תלת-ממד', icon:'kiddush3d', formats:['3MF צבעוני','Binary STL'],
  },
  {
    id: '3d-kiddush',
    route: '/3d-kiddush',
    title: 'גביע קידוש, בשמים ודבש',
    shortTitle: 'גביע קידוש 3D',
    description:
      'חריטה סיבובית פרמטרית: גביע קידוש עם תחתית, מגדל בשמים להבדלה וצלוחית דבש — עם פיסול ספירלי וכיתוב עגול.',
    category: 'הדפסת תלת-ממד',
    icon: 'kiddush3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: '3d-cookie',
    route: '/3d-cookie',
    title: 'חותכן עוגיות + חותמת בצק בעברית',
    shortTitle: 'חותכן עוגיות 3D',
    description:
      'סט דו-חלקי מוכן להדפסה: חותכן עם להב 0.95 מ״מ ושפת אחיזה + חותמת פנימית עם היפוך מראה אוטומטי לחגים, חמסה, רימון וסביבון.',
    category: 'הדפסת תלת-ממד',
    icon: 'cookie3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: '3d-nameplate',
    route: '/3d-nameplate',
    title: 'שלט דלת, שלט שולחני ואותיות עומדות',
    shortTitle: 'שלטי 3D ואותיות',
    description:
      'שלט כניסה בארבע צורות כולל אליפסה, שלט שולחני זוויתי או אותיות עומדות על בסיס עם הקדשה.',
    category: 'הדפסת תלת-ממד',
    icon: 'nameplate3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: '3d-dreidel',
    route: '/3d-dreidel',
    title: 'סביבון תלת-ממד מאוזן (נ-ג-ה-פ)',
    shortTitle: 'סביבון 3D',
    description:
      'סביבון מאוזן לסיבוב ארוך עם אותיות נ-ג-ה-פ / נ-ג-ה-ש או אותיות אישיות ומצב הדפסה מפוצל (Split-Flat) ללא תמיכות.',
    category: 'הדפסת תלת-ממד',
    icon: 'dreidel3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: '3d-coaster',
    route: '/3d-coaster',
    title: 'תחתיות מנדלה + מעמד טלפון 3D',
    shortTitle: 'מנדלה ומעמד 3D',
    description:
      'תחתיות כוסות עם מנדלות גיאומטריות/מגן דוד שזור ומעמד ל-4 תחתיות, או מעמד טלפון ארגונומי עם חריץ כבל טעינה ושם עברי.',
    category: 'הדפסת תלת-ממד',
    icon: 'coaster3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: '3d-keychain',
    route: '/3d-keychain',
    title: 'מחזיק מפתחות תלת-ממד בעברית',
    shortTitle: 'מחזיק מפתחות 3D',
    description:
      '7 צורות כולל בועת שם צמודה, חור טבעת אמיתי, אייקון 3D ליד השם, 11 גופנים + העלאת גופן אישי וייצוא 3MF צבעוני ל-Bambu/Orca/Prusa.',
    category: 'הדפסת תלת-ממד',
    icon: 'keychain3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: '3D · AMS',
  },
  {
    id: '3d-mezuzah',
    route: '/3d-mezuzah',
    title: 'בית מזוזה תלת-ממד לפי גודל קלף',
    shortTitle: 'בית מזוזה 3D',
    description:
      'מידות לקלפי 10/12/15/20 ס״מ, ארבעה סגנונות, לשוניות הברגה, אות ש׳ ופסי עיטור צמודים לקימור.',
    category: 'הדפסת תלת-ממד',
    icon: 'mezuzah3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: '3D · AMS',
  },
  {
    id: '3d-lithophane',
    route: '/3d-lithophane',
    title: 'סטודיו ליטופן תלת-ממד מתמונה',
    shortTitle: 'ליטופן 3D',
    description:
      'הופך כל תמונה למודל תאורה אטום (Watertight) — ישר, קשתי עומד או מחזיק מפתחות, עם הדמיית תאורה אחורית חיה בדפדפן.',
    category: 'הדפסת תלת-ממד',
    icon: 'lithophane3d',
    formats: ['Binary STL', '3MF'],
    badge: '3D',
  },
  {
    id: '3d-vessel',
    route: '/3d-vessel',
    title: 'קופת צדקה, כוס עטים ועציץ 3D',
    shortTitle: 'כלי שולחן 3D',
    description:
      'שמונה פרופילים כולל ריבוע חלק, פסים אנכיים וספירלה. קופה עם מכסה וחריץ מטבעות, כוס עטים או עציץ מתרחב עם חור ניקוז.',
    category: 'הדפסת תלת-ממד',
    icon: 'vessel3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: '3D · AMS',
  },
  {
    id: 'box',
    route: '/box',
    title: 'קופסאות ללייזר ולהדפסה בתלת־ממד',
    shortTitle: 'קופסאות ללייזר ולהדפסה',
    description:
      'קופסה סגורה, פתוחה, מכסה נשלף או ארגונית עם מחיצות. תצוגה מורכבת, חיבורי אצבעות עם קיזוז קרף ללייזר ומודל להדפסה.',
    category: 'חיתוך לייזר',
    icon: 'box',
    formats: ['SVG Cut', 'DXF', 'STL'],
  },
  {
    id: 'batch',
    route: '/batch',
    title: 'ייצור תגים ומחזיקי מפתחות בכמויות',
    shortTitle: 'תגים מרשימה',
    description:
      'הופכים רשימת שמות לתגים עם כיתוב ממורכז ועיטורים. פריסה אוטומטית ללייזר או להדפסה בתלת־ממד.',
    category: 'חיתוך לייזר',
    icon: 'tags',
    formats: ['SVG Cut/Engrave', 'DXF', 'STL'],
  },
  {
    id: 'stencil',
    route: '/stencil',
    title: 'סטנסיל עברי וטקסט מחובר',
    shortTitle: 'סטנסיל ומחובר',
    description:
      'זיהוי איים פנימיים באותיות עבריות (ם, ס, ט, ק, ף) והוספת גשרים אוטומטיים, או חיבור אותיות לפס בסיס לחיתוך שלם.',
    category: 'עברית וטקסט',
    icon: 'scissors',
    formats: ['SVG Cut', 'DXF'],
  },
  {
    id: 'judaica',
    route: '/judaica',
    title: 'צורות יודאיקה וישראל — דו-שכבתי',
    shortTitle: 'צורות יודאיקה',
    description:
      'מגן דוד, חמסה, רימון, מפת ישראל, חי ויונת שלום עם חריטת פיליגרי עשירה, ברכות רב-שורתיות ומצב דו-שכבתי (Shadow Frame).',
    category: 'יודאיקה וחריטה',
    icon: 'star',
    formats: ['SVG Cut/Engrave', 'DXF'],
  },
  {
    id: 'hebrew-fixer',
    route: '/hebrew-fixer',
    title: 'מתקן עברית הפוכה (RTL)',
    shortTitle: 'עברית הפוכה',
    description:
      'מתאים טקסט עברי משולב במספרים, אנגלית, סוגריים וניקוד ל-LightBurn, xTool, Cricut, Silhouette ו-AutoCAD + הורדת SVG וקטורי.',
    category: 'עברית וטקסט',
    icon: 'languages',
    formats: ['העתקה מיידית', 'SVG Paths'],
  },
  {
    id: 'qr',
    route: '/qr',
    title: 'מחולל QR וקטורי במילימטרים',
    shortTitle: 'QR וקטורי',
    description:
      'קישור, WhatsApp, Wi-Fi, vCard וטקסט חופשי עם 3 סגנונות מודולים, כיתוב עברי, מסגרת שלט לחיתוך וייצוא נקי ללייזר.',
    category: 'עזרי סדנה',
    icon: 'qr',
    formats: ['SVG Vector', 'DXF', 'PNG'],
  },
  {
    id: 'print-pricing', route: '/print-pricing',
    title: 'תמחור הדפסות תלת־ממד', shortTitle: 'תמחור הדפסות',
    description: 'מחשבון ל־FDM ול־PLA לפי משקל וזמן מהסלייסר, צבעים, חשמל, בלאי, עבודה, רווח ומע״מ. כולל הצעת מחיר ללקוח, בדיקת כדאיות מכירה ותחזית רווח חודשית.',
    category: 'עזרי סדנה', icon: 'calculator', badge: 'חדש',
    formats: ['חישוב חי', 'הצעת מחיר'],
  },
  {
    id: 'workshop',
    route: '/workshop',
    title: 'תמחור (מע״מ 18%), הגדרות ו-Rotary',
    shortTitle: 'מחשבון והגדרות',
    description:
      'מחשבון רווחיות ישראלי עם מדרגות כמות, מאגר הגדרות חיתוך/חריטה עם אזהרות בטיחות (PVC) ומחשבון Rotary ל-LightBurn.',
    category: 'עזרי סדנה',
    icon: 'calculator',
    formats: ['חישוב חי', 'מאגר בטיחות'],
  },
];

export const TOOL_COUNT = TOOL_REGISTRY.length;
export const TOOL_3D_COUNT = TOOL_REGISTRY.filter((t) => t.category === 'הדפסת תלת-ממד').length;
export function supportsPrinting(tool: ToolRegistryEntry) {
  return tool.formats.some(format => format.includes('STL'));
}
export const PRINTABLE_COUNT = TOOL_REGISTRY.filter(supportsPrinting).length;
