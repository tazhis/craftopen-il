import opentype from 'opentype.js';
import { splitGraphemes, toVisualOrder, type VisualOrderOptions } from './hebrewBidi.ts';

export type FontCategory = 'קלאסי לסידורים' | 'חגיגי' | 'מודרני' | 'כתב יד' | 'גופן אישי';

export interface FontSpec {
  id: string;
  label: string;
  family: string;
  weight: number;
  category: FontCategory;
  url: string;
  isCustom?: boolean;
}

export const BUNDLED_FONTS: FontSpec[] = [
  {
    id: 'frank-bold',
    label: 'פרנק ריהל (מודגש)',
    family: 'Frank Ruhl Libre',
    weight: 700,
    category: 'קלאסי לסידורים',
    url: './fonts/FrankRuhlLibre-Bold.ttf',
  },
  {
    id: 'frank-regular',
    label: 'פרנק ריהל (רגיל)',
    family: 'Frank Ruhl Libre',
    weight: 400,
    category: 'קלאסי לסידורים',
    url: './fonts/FrankRuhlLibre-Regular.ttf',
  },
  {
    id: 'david-bold',
    label: 'דוד ליברה (מודגש)',
    family: 'David Libre',
    weight: 700,
    category: 'קלאסי לסידורים',
    url: './fonts/DavidLibre-Bold.ttf',
  },
  {
    id: 'david-regular',
    label: 'דוד ליברה (רגיל)',
    family: 'David Libre',
    weight: 400,
    category: 'קלאסי לסידורים',
    url: './fonts/DavidLibre-Regular.ttf',
  },
  {
    id: 'suez',
    label: 'סואץ (Suez One)',
    family: 'Suez One',
    weight: 400,
    category: 'חגיגי',
    url: './fonts/SuezOne-Regular.ttf',
  },
  {
    id: 'secular',
    label: 'סקולר (Secular One)',
    family: 'Secular One',
    weight: 400,
    category: 'חגיגי',
    url: './fonts/SecularOne-Regular.ttf',
  },
  {
    id: 'heebo-bold',
    label: 'היבו (מודגש)',
    family: 'Heebo',
    weight: 700,
    category: 'מודרני',
    url: './fonts/Heebo-Bold.ttf',
  },
  {
    id: 'heebo-regular',
    label: 'היבו (רגיל)',
    family: 'Heebo',
    weight: 400,
    category: 'מודרני',
    url: './fonts/Heebo-Regular.ttf',
  },
  {
    id: 'rubik-bold',
    label: 'רוביק (מודגש)',
    family: 'Rubik',
    weight: 700,
    category: 'מודרני',
    url: './fonts/Rubik-Bold.ttf',
  },
  {
    id: 'amatic',
    label: 'אמטיק (כתב יד)',
    family: 'Amatic SC',
    weight: 700,
    category: 'כתב יד',
    url: './fonts/AmaticSC-Bold.ttf',
  },
  {
    id: 'gveret-levin',
    label: 'גברת לוין (כתב יד)',
    family: 'Gveret Levin',
    weight: 400,
    category: 'כתב יד',
    url: './fonts/GveretLevin-Regular.ttf',
  },
];

const fontRegistry = new Map<string, FontSpec>(BUNDLED_FONTS.map((f) => [f.id, f]));
const loadedFonts = new Map<string, opentype.Font>();
const loadingPromises = new Map<string, Promise<opentype.Font>>();
const customListeners = new Set<() => void>();

export function getAllFonts(): FontSpec[] {
  return Array.from(fontRegistry.values());
}

export function getFontSpec(fontId: string): FontSpec {
  return fontRegistry.get(fontId) ?? BUNDLED_FONTS[0];
}

export function subscribeCustomFonts(cb: () => void): () => void {
  customListeners.add(cb);
  return () => {
    customListeners.delete(cb);
  };
}

export async function loadFont(fontId: string): Promise<opentype.Font> {
  const existing = loadedFonts.get(fontId);
  if (existing) return existing;

  const inflight = loadingPromises.get(fontId);
  if (inflight) return inflight;

  const spec = getFontSpec(fontId);
  const promise = (async () => {
    const res = await fetch(spec.url);
    if (!res.ok) {
      throw new Error(`לא ניתן לטעון את הגופן ${spec.label} (HTTP ${res.status})`);
    }
    const buffer = await res.arrayBuffer();
    const font = opentype.parse(buffer);
    await prepareShaping(font, buffer);
    loadedFonts.set(fontId, font);
    return font;
  })();

  loadingPromises.set(fontId, promise);
  try {
    return await promise;
  } finally {
    loadingPromises.delete(fontId);
  }
}

export async function preloadDefaultFonts(): Promise<void> {
  await Promise.allSettled([loadFont('frank-bold'), loadFont('david-bold'), loadFont('heebo-bold')]);
}

/**
 * Registers a user-supplied .ttf or .otf font 100% client-side.
 */
export async function registerCustomFont(file: File): Promise<FontSpec> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.ttf') && !lower.endsWith('.otf')) {
    throw new Error('נא להעלות קובץ גופן בפורמט TTF או OTF');
  }
  const buffer = await file.arrayBuffer();
  const parsed = opentype.parse(buffer);
  await prepareShaping(parsed, buffer);
  const baseName = file.name.replace(/\.(ttf|otf)$/i, '').trim() || 'Custom Font';
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const familyName = `CraftCustom_${id}`;
  const blobUrl = URL.createObjectURL(new Blob([buffer], { type: 'font/ttf' }));

  try {
    const face = new FontFace(familyName, `url(${blobUrl})`);
    await face.load();
    document.fonts.add(face);
  } catch {
    // Even if CSS FontFace fails, opentype.js vector path rendering still succeeds.
  }

  const spec: FontSpec = {
    id,
    label: `${baseName} (אישי)`,
    family: familyName,
    weight: 400,
    category: 'גופן אישי',
    url: blobUrl,
    isCustom: true,
  };

  fontRegistry.set(id, spec);
  loadedFonts.set(id, parsed);
  for (const cb of customListeners) cb();
  return spec;
}

export interface GlyphRunItem {
  char: string;
  path: opentype.Path;
  x: number;
  width: number;
  bbox: opentype.BoundingBox;
}

export interface TextPathResult {
  d: string;
  widthMm: number;
  heightMm: number;
  effectiveFontSizeMm: number;
  bbox: { x1: number; y1: number; x2: number; y2: number };
  glyphs: GlyphRunItem[];
  visualText: string;
}

export interface TextToPathOptions {
  fontSizeMm: number;
  x: number;
  y: number;
  align?: 'center' | 'right' | 'left';
  maxWidthMm?: number;
  letterSpacingMm?: number;
  bidi?: VisualOrderOptions;
  verticalAlign?: 'baseline' | 'middle';
}

type HB = typeof import('harfbuzzjs');
const fonts = new WeakMap<opentype.Font, {hb:HB; face:InstanceType<HB['Font']>}>();
async function prepareShaping(font:opentype.Font, bytes:ArrayBuffer) {
  const hb=await import('harfbuzzjs');
  const face=new hb.Font(new hb.Face(new hb.Blob(bytes)));
  fonts.set(font,{hb,face});
}

// Shape Hebrew in logical order. HarfBuzz returns visual glyphs with GPOS
// advances and offsets in font units. Spacing belongs between clusters only.
function layout(font:opentype.Font, visual:string) {
  const shaper=fonts.get(font);
  const items:{glyph:opentype.Glyph; char:string; dx:number; dy:number; advance:number; end:boolean}[]=[];
  const runs=shaper && /[\u0591-\u05C7]/.test(visual)
    ? visual.split(/([\u0590-\u05FF]+)/).filter(Boolean) : [visual];
  for(const run of runs) {
    if(shaper && /[\u0591-\u05C7]/.test(run)) {
      const logical=splitGraphemes(run).reverse().join('');
      const buffer=new shaper.hb.Buffer();
      buffer.addText(logical);
      buffer.guessSegmentProperties();
      shaper.hb.shape(shaper.face,buffer);
      const glyphs=buffer.getGlyphInfosAndPositions();
      glyphs.forEach((p,i)=>items.push({
        glyph:font.glyphs.get(p.codepoint), char:logical[p.cluster],
        dx:p.xOffset??0,dy:-(p.yOffset??0),advance:p.xAdvance??0,
        end:p.cluster!==glyphs[i+1]?.cluster,
      }));
    } else {
      const glyphs=font.stringToGlyphs(run);
      glyphs.forEach((g,i)=>items.push({
        glyph:g,char:run[i]??'',dx:0,dy:0,end:true,
        advance:(g.advanceWidth??0)+(i+1<glyphs.length?font.getKerningValue(g,glyphs[i+1]):0),
      }));
    }
  }
  if(items.length) items[items.length-1].end=false;
  return items;
}

/**
 * Converts logical Hebrew/mixed text into pure vector SVG `<path d>` outlines
 * centered/aligned at `(x, y)` in millimeter coordinates. Automatically converts
 * RTL visual order and keeps combining niqqud attached.
 */
export function textToSvgPath(
  font: opentype.Font,
  text: string,
  opts: TextToPathOptions
): TextPathResult {
  const visualText = toVisualOrder(text, opts.bidi);
  const align = opts.align ?? 'center';
  const verticalAlign = opts.verticalAlign ?? 'baseline';
  const letterSpacingMm = opts.letterSpacingMm ?? 0;

  if (!visualText.trim()) {
    return {
      d: '',
      widthMm: 0,
      heightMm: 0,
      effectiveFontSizeMm: opts.fontSizeMm,
      bbox: { x1: opts.x, y1: opts.y, x2: opts.x, y2: opts.y },
      glyphs: [],
      visualText: '',
    };
  }

  let effectiveFontSize = opts.fontSizeMm;
  const glyphObjs = layout(font, visualText);
  let rawWidth = glyphObjs.reduce((sum,g)=>sum+g.advance*effectiveFontSize/font.unitsPerEm+(g.end?letterSpacingMm:0),0);

  if (opts.maxWidthMm && opts.maxWidthMm > 0 && rawWidth > opts.maxWidthMm) {
    const ratio = opts.maxWidthMm / rawWidth;
    effectiveFontSize *= ratio;
    rawWidth *= ratio;
  }

  const effSpacing =
    opts.maxWidthMm && opts.fontSizeMm > 0
      ? letterSpacingMm * (effectiveFontSize / opts.fontSizeMm)
      : letterSpacingMm;

  const scale = effectiveFontSize / font.unitsPerEm;
  let startX = opts.x;
  if (align === 'center') startX = opts.x - rawWidth / 2;
  else if (align === 'right') startX = opts.x - rawWidth;

  let baselineY = opts.y;
  if (verticalAlign === 'middle') {
    const capApprox = (font.ascender * 0.72 + font.descender * 0.15) * scale;
    baselineY = opts.y + capApprox / 2;
  }

  const combinedPath = new opentype.Path();
  const glyphsOut: GlyphRunItem[] = [];

  let cursorX = startX;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const item of glyphObjs) {
    const x=cursorX+item.dx*scale;
    const gPath=item.glyph.getPath(x,baselineY+item.dy*scale,effectiveFontSize);
    const bbox=gPath.getBoundingBox();
    const adv=item.advance*scale;
    if (gPath.commands.length > 0) {
      combinedPath.extend(gPath);
      if (bbox.x1 < minX) minX = bbox.x1;
      if (bbox.y1 < minY) minY = bbox.y1;
      if (bbox.x2 > maxX) maxX = bbox.x2;
      if (bbox.y2 > maxY) maxY = bbox.y2;
    }
    glyphsOut.push({
      char: item.char,
      path: gPath,
      x,
      width: adv,
      bbox,
    });
    cursorX += adv;
    if (item.end) cursorX += effSpacing;
  }

  const d = combinedPath.toPathData(3);
  if (!Number.isFinite(minX)) {
    return {
      d,
      widthMm: rawWidth,
      heightMm: 0,
      effectiveFontSizeMm: effectiveFontSize,
      bbox: { x1: startX, y1: baselineY, x2: startX + rawWidth, y2: baselineY },
      glyphs: glyphsOut,
      visualText,
    };
  }

  return {
    d,
    widthMm: Math.max(0, maxX - minX),
    heightMm: Math.max(0, maxY - minY),
    effectiveFontSizeMm: effectiveFontSize,
    bbox: { x1: minX, y1: minY, x2: maxX, y2: maxY },
    glyphs: glyphsOut,
    visualText,
  };
}
