import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontsDir = path.resolve(__dirname, '../public/fonts');
fs.mkdirSync(fontsDir, { recursive: true });

const FONTS = [
  { family: 'Frank Ruhl Libre', weight: 400, file: 'FrankRuhlLibre-Regular.ttf', fallback: null },
  { family: 'Frank Ruhl Libre', weight: 700, file: 'FrankRuhlLibre-Bold.ttf', fallback: null },
  { family: 'David Libre', weight: 400, file: 'DavidLibre-Regular.ttf', fallback: null },
  { family: 'David Libre', weight: 700, file: 'DavidLibre-Bold.ttf', fallback: null },
  { family: 'Suez One', weight: 400, file: 'SuezOne-Regular.ttf', fallback: null },
  { family: 'Secular One', weight: 400, file: 'SecularOne-Regular.ttf', fallback: null },
  { family: 'Amatic SC', weight: 700, file: 'AmaticSC-Bold.ttf', fallback: null },
  { family: 'Heebo', weight: 400, file: 'Heebo-Regular.ttf', fallback: null },
  { family: 'Heebo', weight: 700, file: 'Heebo-Bold.ttf', fallback: null },
  { family: 'Rubik', weight: 700, file: 'Rubik-Bold.ttf', fallback: null },
  {
    family: 'Gveret Levin',
    weight: 400,
    file: 'GveretLevin-Regular.ttf',
    fallback: { family: 'Miriam Libre', weight: 700, file: 'MiriamLibre-Bold.ttf' },
  },
];

async function fetchStaticTtfUrl(family, weight) {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@${weight}&display=swap`;
  const res = await fetch(url, {
    headers: {
      // Legacy UA forces Google Fonts to serve static TTF instead of WOFF2
      'User-Agent': 'curl/7.68.0',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${family} ${weight}`);
  }
  const css = await res.text();
  // Prefer hebrew subset if multiple @font-face blocks exist, else take the first .ttf URL
  const blocks = css.split('@font-face').slice(1);
  let chosen = null;
  for (const b of blocks) {
    const match = b.match(/url\((https:\/\/[^)]+\.(?:ttf|otf))\)/i);
    if (!match) continue;
    if (!chosen) chosen = match[1];
    if (/0590-05FF/i.test(b) || /hebrew/i.test(b)) {
      chosen = match[1];
      break;
    }
  }
  if (!chosen) {
    const fallbackMatch = css.match(/url\((https:\/\/[^)]+)\)/i);
    if (fallbackMatch) return fallbackMatch[1];
    throw new Error(`No TTF URL found in CSS for ${family} ${weight}`);
  }
  return chosen;
}

async function downloadFont(spec) {
  const dest = path.join(fontsDir, spec.file);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 5000) {
    console.log(`SKIP (exists): ${spec.file}`);
    return spec;
  }
  const ttfUrl = await fetchStaticTtfUrl(spec.family, spec.weight);
  const res = await fetch(ttfUrl);
  if (!res.ok) throw new Error(`Failed downloading ${ttfUrl}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`OK: ${spec.file} (${Math.round(buf.length / 1024)} KB) <- ${ttfUrl}`);
  return spec;
}

const results = [];
for (const item of FONTS) {
  try {
    const ok = await downloadFont(item);
    results.push({ ...ok, status: 'ok' });
  } catch (err) {
    console.warn(`WARN: ${item.family} ${item.weight} failed (${err.message})`);
    if (item.fallback) {
      try {
        const fb = await downloadFont(item.fallback);
        results.push({ ...fb, status: 'fallback' });
      } catch (err2) {
        console.error(`ERR fallback: ${item.fallback.family} failed (${err2.message})`);
        results.push({ ...item.fallback, status: 'failed' });
      }
    } else {
      results.push({ ...item, status: 'failed' });
    }
  }
}

console.log('\nSummary:', results.map((r) => `${r.file}:${r.status}`).join(', '));
const failed = results.filter((r) => r.status === 'failed');
if (failed.length > 0) process.exit(1);
