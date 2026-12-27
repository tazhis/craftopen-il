import { ShieldCheck, Check, Code2, Lock, Sparkles } from 'lucide-react';
import { BUNDLED_FONTS } from '../lib/fontEngine';

export function LicensePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-800">
        <ShieldCheck className="h-4 w-4" />
        MIT License + SIL OFL 1.1 Fonts
      </div>
      <h1 className="mt-4 font-serif-he text-4xl font-bold text-slate-900">
        קוד פתוח וחופש מסחרי מלא
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600">
        CraftOpen (יוצר פתוח) הוקם כדי להחזיר את הכוח ליוצרים. כל כלי, אלגוריתם, מסגרת וקטורית וקובץ
        ייצוא חופשיים לחלוטין לשימוש אישי ומסחרי — ללא דמי מנוי, ללא קרדיטים וללא הגבלה.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-emerald-900">
            <Check className="h-5 w-5 text-emerald-600" />
            מה מותר לכם לעשות?
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-emerald-950">
            <li>• למכור סידורים, קופסאות, מתנות ומזכרות שיוצרו באתר ללא הגבלת כמות וללא תמלוגים.</li>
            <li>• לשלוח קבצי SVG / DXF / PNG ישירות לבית דפוס, מפעל חיתוך או ללקוח.</li>
            <li>• להוריד, לשנות, להוסיף כלים ולארח עותק עצמאי של האתר (Self-Host) לעסק או לקהילה.</li>
            <li>• להשתמש בתוצרים למטרות חינוכיות, מוסדות, עמותות וקהילות.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Lock className="h-5 w-5 text-amber-600" />
            פרטיות ואבטחה
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>• 100% מהעיבוד מתבצע מקומית בדפדפן (Client-Side בלבד).</li>
            <li>• תמונות דיוקן, רשימות שמות וגופנים אישיים אינם מועלים לשום שרת.</li>
            <li>• בחירת אזור במפה פונה ל־OpenStreetMap ול־AWS לפי האזור המוצג. תמונות מפה שהעליתם מעובדות במכשיר. <a className="underline" href="./terrain-sources.txt" target="_blank" rel="noreferrer">מקורות הגבהים ורישיונות</a></li>
            <li>• עיצובים שמורים נשמרים ב-<code>localStorage</code> של הדפדפן שלכם וניתנים לגיבוי כקובץ JSON.</li>
            <li>• אפס קוקיז ואפס פרסומות; סטטיסטיקת כניסות והורדות אנונימית בלבד (GoatCounter קוד פתוח) — ללא שמות, ללא תמונות וללא פרטי עיצוב.</li>
          </ul>
        </div>
      </div>

      {/* Bundled Fonts table */}
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Sparkles className="h-5 w-5 text-amber-600" />
          גופנים עבריים מובנים ({BUNDLED_FONTS.length} קבצים · SIL OFL 1.1)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          כל הגופנים מאוחסנים מקומית כקבצי TrueType סטטיים (<code>.ttf</code>) כדי לעבוד במצב לא מקוון ולהמיר טקסט לנתיבים וקטוריים מדויקים בעזרת <code>opentype.js</code>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {BUNDLED_FONTS.map((f) => (
            <span
              key={f.id}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800"
              style={{ fontFamily: `"${f.family}", sans-serif`, fontWeight: f.weight }}
            >
              {f.label}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-5 text-sm text-slate-600">
        חיבור הגופים ויצירת הפתחים במודלים להדפסה נעשים בדפדפן בעזרת{' '}
        <a className="font-semibold text-teal-800 underline" href="./manifold-LICENSE.txt">Manifold 3D (Apache 2.0)</a>.
      </p>

      {/* Contributor Architecture */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-slate-100">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Code2 className="h-5 w-5 text-emerald-400" />
          רוצים להוסיף כלי חדש לקוד הפתוח?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          הארכיטקטורה מודולרית ונקייה: כל כלי הוא קובץ לוגיקה טהורה ב-<code>src/lib/</code>, ממשק
          React ב-<code>src/tools/</code> ורישום שורה אחת ב-<code>src/tools/registry.ts</code>.
        </p>
        <pre
          dir="ltr"
          className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-emerald-300"
        >{`src/
├── lib/           # Pure engines (hebrewBidi, hebrewDate, fontEngine, dxfExport, photoEngrave, siddurSvg, boxGenerator...)
├── tools/         # Tool workspaces + registry.ts (single source of truth)
├── components/    # Navbar, ToolShell, Footer
├── pages/         # HomePage, CatalogPage, LicensePage
└── public/fonts/  # Static SIL OFL 1.1 Hebrew TTF fonts`}</pre>
      </div>
    </div>
  );
}
