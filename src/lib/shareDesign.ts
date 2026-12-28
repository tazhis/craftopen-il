import type { SiddurConfig } from './siddurSvg';

import { FRAME_STYLES, ORNAMENT_OPTIONS } from './siddurFrames.ts';

const numeric = new Set(['widthMm','heightMm','spineWidthMm','frameInsetMm','frameStrokeMm',
  'ornamentSizeMm','titleSizeMm','dedicationSizeMm','nameSizeMm','dateSizeMm','quoteSizeMm',
  'portraitHeightPct','jigMarginMm','textOffsetY']);
const flags=new Set(['includeSpine','showPortrait','showPortraitBorder','includeJigCut']);
const choices:Record<string,string[]>={
  frameStyle:FRAME_STYLES.map(v=>v.id),ornament:ORNAMENT_OPTIONS.map(v=>v.id),
  portraitMask:['vignette-oval','oval','circle','arch','rounded-rect','shield'],
  bookType:['סידור','תהילים','חומש','מחברת'],
};
function valid(key:string,v:unknown) {
  if(flags.has(key)) return typeof v==='boolean';
  if(numeric.has(key)) {
    const min=key==='textOffsetY'?-300:['widthMm','heightMm'].includes(key)?30:key.endsWith('SizeMm')?0.1:0;
    return typeof v==='number' && Number.isFinite(v) && v>=min && v<=500;
  }
  return typeof v==='string' && v.length<=2000 && (!choices[key] || choices[key].includes(v));
}

const SHARED_KEYS: Array<keyof SiddurConfig> = [
  'bookPresetId',
  'bookType',
  'widthMm',
  'heightMm',
  'includeSpine',
  'spineWidthMm',
  'spineText',
  'materialId',
  'frameStyle',
  'frameInsetMm',
  'frameStrokeMm',
  'ornament',
  'ornamentSizeMm',
  'titleFontId',
  'bodyFontId',
  'titleSizeMm',
  'dedicationLine',
  'dedicationSizeMm',
  'nameText',
  'nameSizeMm',
  'gregorianDate',
  'dateText',
  'dateSizeMm',
  'quoteText',
  'quoteSizeMm',
  'showPortrait',
  'portraitHeightPct',
  'portraitMask',
  'showPortraitBorder',
  'includeJigCut',
  'jigMarginMm',
  'textOffsetY',
];

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) {
    b64 += '=';
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes the compact text/layout fields of a SiddurConfig into a UTF-8 safe
 * base64url string suitable for `#/siddur?cfg=...` shareable links.
 */
export function encodeSiddurConfig(cfg: SiddurConfig): string {
  const payload: Partial<Record<keyof SiddurConfig, unknown>> = {};
  for (const key of SHARED_KEYS) {
    payload[key] = cfg[key];
  }
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

/**
 * Decodes a base64url-encoded SiddurConfig safely, returning null on invalid input.
 */
export function decodeSiddurConfig(encoded: string): Partial<SiddurConfig> | null {
  if (!encoded || encoded.length>40000 || !encoded.trim()) return null;
  try {
    const bytes = base64UrlToBytes(encoded.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const out: Record<string, unknown> = {};
    for (const key of SHARED_KEYS) {
      if (key in parsed && parsed[key] !== undefined) {
        if(!valid(key,parsed[key])) return null;
        out[key] = parsed[key];
      }
    }
    return Object.keys(out).length ? out as Partial<SiddurConfig> : null;
  } catch {
    return null;
  }
}

export function buildShareableSiddurUrl(cfg: SiddurConfig): string {
  const encoded = encodeSiddurConfig(cfg);
  return `${window.location.origin}${window.location.pathname}#/siddur?cfg=${encoded}`;
}

export function buildWhatsAppInviteUrl(message: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`;
}
