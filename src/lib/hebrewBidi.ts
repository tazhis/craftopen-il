export interface VisualOrderOptions {
  mirrorBrackets?: boolean;
  keepNumbersLtr?: boolean;
  keepLatinLtr?: boolean;
  stripNiqqud?: boolean;
}

export interface FixerProfile {
  id: 'lightburn' | 'cricut' | 'silhouette' | 'autocad';
  name: string;
  description: string;
  options: Required<VisualOrderOptions>;
  reverseLineOrder?: boolean;
}

export const FIXER_PROFILES: FixerProfile[] = [
  {
    id: 'lightburn',
    name: 'LightBurn / xTool Creative Space',
    description: 'מיישר עברית הפוכה, משמר מספרים ואנגלית משמאל לימין והופך סוגריים.',
    options: { mirrorBrackets: true, keepNumbersLtr: true, keepLatinLtr: true, stripNiqqud: false },
  },
  {
    id: 'cricut',
    name: 'Cricut Design Space',
    description: 'מתאים להדבקה ידנית ב-Cricut (מומלץ להסיר ניקוד במידת הצורך).',
    options: { mirrorBrackets: true, keepNumbersLtr: true, keepLatinLtr: true, stripNiqqud: false },
  },
  {
    id: 'silhouette',
    name: 'Silhouette Studio',
    description: 'שומר על רצף עברי תקין ומספרים, עם אפשרות להסרת ניקוד למניעת קטיעה.',
    options: { mirrorBrackets: true, keepNumbersLtr: true, keepLatinLtr: true, stripNiqqud: true },
  },
  {
    id: 'autocad',
    name: 'AutoCAD / DXF / Rhino',
    description: 'סדר ויזואלי מלא לייבוא ישיר בקובצי DXF/SHX ללא היפוך.',
    options: { mirrorBrackets: true, keepNumbersLtr: true, keepLatinLtr: true, stripNiqqud: true },
  },
];

const COMBINING_MARK_RE = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0300-\u036F]/;
const NIQQUD_RE = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g;
const HEBREW_CHAR_RE = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
const LATIN_OR_DIGIT_RE = /[A-Za-z0-9]/;
const DIGIT_RE = /[0-9]/;
const LATIN_RE = /[A-Za-z]/;

const BRACKET_MIRROR: Record<string, string> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '<': '>',
  '>': '<',
  '«': '»',
  '»': '«',
};

/**
 * Splits a string into grapheme clusters keeping Hebrew base letters attached
 * to combining niqqud / cantillation marks.
 */
export function splitGraphemes(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    if (COMBINING_MARK_RE.test(ch) && out.length > 0) {
      out[out.length - 1] += ch;
    } else {
      out.push(ch);
    }
  }
  return out;
}

export function hasHebrew(text: string): boolean {
  return HEBREW_CHAR_RE.test(text);
}

interface Run {
  kind: 'rtl' | 'ltr' | 'neutral';
  clusters: string[];
}

function classifyCluster(cluster: string, opts: Required<VisualOrderOptions>): 'rtl' | 'ltr' | 'neutral' {
  const base = cluster[0] ?? '';
  if (HEBREW_CHAR_RE.test(base)) return 'rtl';
  if (opts.keepNumbersLtr && DIGIT_RE.test(base)) return 'ltr';
  if (opts.keepLatinLtr && LATIN_RE.test(base)) return 'ltr';
  if (LATIN_OR_DIGIT_RE.test(base)) {
    return opts.keepLatinLtr || opts.keepNumbersLtr ? 'ltr' : 'rtl';
  }
  return 'neutral';
}

function mirrorCluster(cluster: string, enable: boolean): string {
  if (!enable || cluster.length !== 1) return cluster;
  return BRACKET_MIRROR[cluster] ?? cluster;
}

function toVisualLine(line: string, opts: Required<VisualOrderOptions>): string {
  const cleaned = opts.stripNiqqud ? line.replace(NIQQUD_RE, '') : line;
  if (!cleaned) return '';

  // Pure LTR line (no Hebrew at all) stays untouched
  if (!HEBREW_CHAR_RE.test(cleaned)) return cleaned;

  const clusters = splitGraphemes(cleaned);
  const kinds = clusters.map((c) => classifyCluster(c, opts));

  // Resolve neutral characters (spaces, dashes, quotes, brackets) inside an RTL base line:
  // A neutral between two LTR tokens belongs to LTR (e.g. "052-123 4567" or "xTool F1" or "12:30").
  const resolved: Array<'rtl' | 'ltr'> = kinds.map((k) => (k === 'neutral' ? 'rtl' : k));
  for (let i = 0; i < kinds.length; i++) {
    if (kinds[i] !== 'neutral') continue;
    const ch = clusters[i];
    if (opts.keepNumbersLtr && /[%₪$€£]/.test(ch) &&
        (DIGIT_RE.test(clusters[i-1] ?? '') || DIGIT_RE.test(clusters[i+1] ?? ''))) {
      resolved[i] = 'ltr';
      continue;
    }
    const isStrongLtrConnector =
      ch === '.' || ch === ',' || ch === ':' || ch === '/' || ch === '-' || ch === '+' || ch === '_' || ch === '@' || ch === ' ';
    if (!isStrongLtrConnector) continue;

    let prev = i - 1;
    while (prev >= 0 && kinds[prev] === 'neutral') prev--;
    let next = i + 1;
    while (next < kinds.length && kinds[next] === 'neutral') next++;

    if (prev >= 0 && next < kinds.length && kinds[prev] === 'ltr' && kinds[next] === 'ltr') {
      // Keep single spaces connecting Latin words or numbers LTR, and punctuation connecting LTR tokens LTR
      if (ch !== ' ' || (LATIN_RE.test(clusters[prev][0]) && LATIN_RE.test(clusters[next][0]))) {
        resolved[i] = 'ltr';
      }
      // Special case: decimal/time/phone e.g. "2026-12-23" or "3.5"
      if (ch !== ' ' && DIGIT_RE.test(clusters[prev][0]) && DIGIT_RE.test(clusters[next][0])) {
        resolved[i] = 'ltr';
      }
    }
  }

  // Group into contiguous runs
  const runs: Run[] = [];
  for (let i = 0; i < clusters.length; i++) {
    const k = resolved[i];
    const last = runs[runs.length - 1];
    if (last && last.kind === k) {
      last.clusters.push(clusters[i]);
    } else {
      runs.push({ kind: k, clusters: [clusters[i]] });
    }
  }

  // Base paragraph direction is RTL: emit runs in reverse order (rightmost run first in LTR visual coords)
  const output: string[] = [];
  for (let r = runs.length - 1; r >= 0; r--) {
    const run = runs[r];
    if (run.kind === 'ltr') {
      output.push(run.clusters.join(''));
    } else {
      for (let c = run.clusters.length - 1; c >= 0; c--) {
        output.push(mirrorCluster(run.clusters[c], opts.mirrorBrackets));
      }
    }
  }

  return output.join('');
}

/**
 * Converts logical Hebrew/mixed text into left-to-right visual order suitable
 * for opentype.js vector glyph placement and reversed-RTL software (LightBurn,
 * Cricut, Silhouette, AutoCAD).
 */
export function toVisualOrder(text: string, options?: VisualOrderOptions): string {
  const opts: Required<VisualOrderOptions> = {
    mirrorBrackets: options?.mirrorBrackets ?? true,
    keepNumbersLtr: options?.keepNumbersLtr ?? true,
    keepLatinLtr: options?.keepLatinLtr ?? true,
    stripNiqqud: options?.stripNiqqud ?? false,
  };
  return text
    .split(/\r?\n/)
    .map((line) => toVisualLine(line, opts))
    .join('\n');
}
