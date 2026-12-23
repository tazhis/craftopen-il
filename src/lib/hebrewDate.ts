export interface HebrewDateParts {
  day: string;
  month: string;
  year: string;
  dayNum: number;
  yearNum: number;
  formatted: string;
}

const HUNDREDS: Array<[number, string]> = [
  [400, 'ת'],
  [300, 'ש'],
  [200, 'ר'],
  [100, 'ק'],
];

const TENS: Array<[number, string]> = [
  [90, 'צ'],
  [80, 'פ'],
  [70, 'ע'],
  [60, 'ס'],
  [50, 'נ'],
  [40, 'מ'],
  [30, 'ל'],
  [20, 'כ'],
  [10, 'י'],
];

const ONES: Array<[number, string]> = [
  [9, 'ט'],
  [8, 'ח'],
  [7, 'ז'],
  [6, 'ו'],
  [5, 'ה'],
  [4, 'ד'],
  [3, 'ג'],
  [2, 'ב'],
  [1, 'א'],
];

/**
 * Converts a positive integer (1..999, or Hebrew year like 5787 -> modulo 1000)
 * to Hebrew Gematria with proper ט״ו / ט״ז exceptions and geresh/gershayim.
 */
export function toHebrewGematria(num: number, includePunctuation = true): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  let n = Math.floor(num);
  if (n >= 1000) {
    n = n % 1000;
  }
  if (n === 0) return '';

  let letters = '';

  for (const [val, ch] of HUNDREDS) {
    while (n >= val) {
      letters += ch;
      n -= val;
    }
  }

  if (n === 15) {
    letters += 'טו';
    n = 0;
  } else if (n === 16) {
    letters += 'טז';
    n = 0;
  } else {
    for (const [val, ch] of TENS) {
      if (n >= val) {
        letters += ch;
        n -= val;
        break;
      }
    }
    for (const [val, ch] of ONES) {
      if (n >= val) {
        letters += ch;
        n -= val;
        break;
      }
    }
  }

  if (!includePunctuation || letters.length === 0) return letters;
  if (letters.length === 1) return `${letters}׳`;
  return `${letters.slice(0, -1)}״${letters.slice(-1)}`;
}

const MONTH_NAME_MAP: Record<string, string> = {
  Tishri: 'בתשרי',
  Tishrei: 'בתשרי',
  Heshvan: 'בחשוון',
  Cheshvan: 'בחשוון',
  Kislev: 'בכסלו',
  Tevet: 'בטבת',
  Shevat: 'בשבט',
  Adar: 'באדר',
  'Adar I': 'באדר א׳',
  'Adar II': 'באדר ב׳',
  Nisan: 'בניסן',
  Iyar: 'באייר',
  Iyyar: 'באייר',
  Sivan: 'בסיוון',
  Tamuz: 'בתמוז',
  Tammuz: 'בתמוז',
  Av: 'באב',
  Elul: 'באלול',
};

const MONTH_CLEAN_MAP: Record<string, string> = {
  Tishri: 'תשרי',
  Tishrei: 'תשרי',
  Heshvan: 'חשוון',
  Cheshvan: 'חשוון',
  Kislev: 'כסלו',
  Tevet: 'טבת',
  Shevat: 'שבט',
  Adar: 'אדר',
  'Adar I': 'אדר א׳',
  'Adar II': 'אדר ב׳',
  Nisan: 'ניסן',
  Iyar: 'אייר',
  Iyyar: 'אייר',
  Sivan: 'סיוון',
  Tamuz: 'תמוז',
  Tammuz: 'תמוז',
  Av: 'אב',
  Elul: 'אלול',
};

/**
 * Converts a Gregorian ISO date string ("YYYY-MM-DD") to an exact Hebrew date
 * in gematria using the runtime's built-in ICU Hebrew calendar.
 */
export function gregorianToHebrewDate(isoDate: string): HebrewDateParts {
  const parts = isoDate.split('-').map((s) => Number(s));
  const date =
    parts.length === 3 && parts.every((v) => Number.isFinite(v))
      ? new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0))
      : new Date();

  const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const formattedParts = fmt.formatToParts(date);
  const rawDay = Number(formattedParts.find((p) => p.type === 'day')?.value ?? '1');
  const rawMonth = formattedParts.find((p) => p.type === 'month')?.value ?? 'Tevet';
  const rawYear = Number(formattedParts.find((p) => p.type === 'year')?.value ?? '5787');

  const day = toHebrewGematria(rawDay, true);
  const year = toHebrewGematria(rawYear, true);
  const monthWithBet = MONTH_NAME_MAP[rawMonth] ?? `ב${rawMonth}`;
  const monthClean = MONTH_CLEAN_MAP[rawMonth] ?? rawMonth;

  return {
    day,
    month: monthClean,
    year,
    dayNum: rawDay,
    yearNum: rawYear,
    formatted: `${day} ${monthWithBet} ${year}`,
  };
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
