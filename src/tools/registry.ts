export type ToolCategory = 'יודאיקה וחריטה' | 'חיתוך לייזר' | 'עברית וטקסט' | 'עזרי סדנה';

export interface ToolRegistryEntry {
  id: string;
  route: string;
  title: string;
  shortTitle: string;
  description: string;
  category: ToolCategory;
  icon: 'book' | 'box' | 'tags' | 'scissors' | 'star' | 'languages' | 'qr' | 'calculator';
  formats: string[];
  featured?: boolean;
  badge?: string;
}

export const TOOL_CATEGORIES: Array<'הכל' | ToolCategory> = [
  'הכל',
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
      'זיהוי איים פנימיים באותיות עבריות (ם, ס, ט, ק, ף, ה) והוספת גשרים אוטומטיים, או חיבור אותיות לפס בסיס/ריתוך לחיתוך שלם.',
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
      'מגן דוד, חמסה, רימון, מפת ישראל, חי ויונת שלום עם חריטת הקדשה עברית, מסגרת פנימית וחור תלייה מוכנים לחיתוך.',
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
