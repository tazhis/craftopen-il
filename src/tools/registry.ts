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
    | 'vessel3d';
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
    id: '3d-keychain',
    route: '/3d-keychain',
    title: 'מחזיק מפתחות תלת-ממד בעברית',
    shortTitle: 'מחזיק מפתחות 3D',
    description:
      '6 צורות עם חור טבעת אמיתי, מסגרת היקפית, טקסט עברי בולט או שטוח, 11 גופנים + העלאת גופן אישי וייצוא 3MF צבעוני ל-Bambu/Orca/Prusa.',
    category: 'הדפסת תלת-ממד',
    icon: 'keychain3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: '3d-mezuzah',
    route: '/3d-mezuzah',
    title: 'בית מזוזה תלת-ממד לפי גודל קלף',
    shortTitle: 'בית מזוזה 3D',
    description:
      'חלל פנימי מדויק לקלפי 10/12/15/20 ס״מ, 3 סגנונות (קלאסי/מודרני/מחורץ), לשוניות הברגה ואות ש׳ בולטת — מודפס שטוח ללא תמיכות.',
    category: 'הדפסת תלת-ממד',
    icon: 'mezuzah3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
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
    badge: 'חדש · 3D',
  },
  {
    id: '3d-vessel',
    route: '/3d-vessel',
    title: 'קופת צדקה, כוס עטים ועציץ 3D',
    shortTitle: 'כלי שולחן 3D',
    description:
      'קופת צדקה עם מכסה נפרד וחריץ מטבעות, כוס עטים מעוצבת או עציץ סוקולנט עם חור ניקוז והקדשה עברית בולטת ב-2 צבעים.',
    category: 'הדפסת תלת-ממד',
    icon: 'vessel3d',
    formats: ['3MF צבעוני', 'Binary STL'],
    badge: 'חדש · 3D',
  },
  {
    id: 'box',
    route: '/box',
    title: 'מחולל קופסאות אצבעות עם קיזוז קרף',
    shortTitle: 'קופסאות לייזר',
    description:
      'קופסה סגורה, פתוחה, מכסה נשלף ואורגנייזר עם חוצצים. קיזוז קרן לייזר מדויק (Kerf), סידור אוטומטי על לוח והקדשה בעברית.',
    category: 'חיתוך לייזר',
    icon: 'box',
    formats: ['SVG Cut', 'DXF'],
  },
  {
    id: 'batch',
    route: '/batch',
    title: 'ייצור תגים ומחזיקי מפתחות בכמויות',
    shortTitle: 'תגים מרשימה',
    description:
      'מדביקים רשימת שמות ומקבלים פריסה אוטומטית (Nesting) על משטח הלייזר עם אחוז ניצולת חומר, 6 צורות וטקסט עברי וקטורי.',
    category: 'חיתוך לייזר',
    icon: 'tags',
    formats: ['SVG Cut/Engrave', 'DXF'],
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
    title: 'צורות יודאיקה וישראל',
    shortTitle: 'צורות יודאיקה',
    description:
      'מגן דוד, חמסה סימטרית, רימון, מפת ישראל, חי ויונת שלום עם חריטת הקדשה עברית, מסגרת פנימית וחור תלייה מוכנים לחיתוך.',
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
