import { ShieldCheck, Lock, Sparkles } from 'lucide-react';
import { TOOL_COUNT } from '../tools/registry';

interface FooterProps {
  navigate: (route: string) => void;
}

export function Footer({ navigate }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Sparkles className="h-5 w-5 text-amber-600" />
              <span>CraftOpen</span>
              <span className="font-serif-he text-amber-700">יוצר פתוח</span>
            </div>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
              חבילת {TOOL_COUNT} כלי לייזר, הדפסת תלת-ממד (STL / 3MF צבעוני), יודאיקה ועברית ליוצרים בישראל.
              חינם לתמיד, קוד פתוח ברישיון MIT, ללא הרשמה ועם חופש מסחרי מלא.
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 border border-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" /> MIT Open Source
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                <Lock className="h-3.5 w-3.5" /> עיבוד מקומי
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">כלים מרכזיים</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-600">
              <button type="button" onClick={() => navigate('/siddur')} className="text-right hover:text-amber-700 cursor-pointer">
                מחולל הסידורים
              </button>
              <button type="button" onClick={() => navigate('/box')} className="text-right hover:text-amber-700 cursor-pointer">
                מחולל קופסאות
              </button>
              <button type="button" onClick={() => navigate('/batch')} className="text-right hover:text-amber-700 cursor-pointer">
                תגים בכמויות
              </button>
              <button type="button" onClick={() => navigate('/stencil')} className="text-right hover:text-amber-700 cursor-pointer">
                סטנסיל עברי
              </button>
              <button type="button" onClick={() => navigate('/judaica')} className="text-right hover:text-amber-700 cursor-pointer">
                צורות יודאיקה
              </button>
              <button type="button" onClick={() => navigate('/hebrew-fixer')} className="text-right hover:text-amber-700 cursor-pointer">
                עברית הפוכה
              </button>
              <button type="button" onClick={() => navigate('/qr')} className="text-right hover:text-amber-700 cursor-pointer">
                QR וקטורי
              </button>
              <button type="button" onClick={() => navigate('/3d-keychain')} className="text-right hover:text-amber-700 cursor-pointer">
                מחזיק מפתחות 3D
              </button>
              <button type="button" onClick={() => navigate('/3d-mezuzah')} className="text-right hover:text-amber-700 cursor-pointer">
                בית מזוזה 3D
              </button>
              <button type="button" onClick={() => navigate('/3d-lithophane')} className="text-right hover:text-amber-700 cursor-pointer">
                ליטופן מתמונה 3D
              </button>
              <button type="button" onClick={() => navigate('/3d-vessel')} className="text-right hover:text-amber-700 cursor-pointer">
                קופת צדקה / עציץ 3D
              </button>
              <button type="button" onClick={() => navigate('/print-pricing')} className="text-right hover:text-amber-700 cursor-pointer">
                הצעת מחיר להדפסת תלת־ממד
              </button>
              <button type="button" onClick={() => navigate('/workshop')} className="text-right hover:text-amber-700 cursor-pointer">
                מחשבון והגדרות
              </button>
              <button type="button" onClick={() => navigate('/print-calculator')} className="text-right hover:text-amber-700 cursor-pointer">
                כדאיות מכירה של הדפסות
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">גופנים וקוד פתוח</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              כל 11 הגופנים העבריים הכלולים בפלטפורמה מופצים ברישיון{' '}
              <strong className="text-slate-800">SIL OFL 1.1</strong> ומומרים ישירות בדפדפן לנתיבים
              וקטוריים (<code className="rounded bg-slate-100 px-1 text-xs">&lt;path&gt;</code>)
              כך שהקובץ נפתח בדיוק אותו הדבר ב-LightBurn, xTool, Cricut ו-AutoCAD.
            </p>
            <button
              type="button"
              onClick={() => navigate('/license')}
              className="mt-3 text-sm font-semibold text-amber-700 hover:underline cursor-pointer"
            >
              קראו את תנאי הרישיון הפתוח (MIT) ←
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <span>© 2026 CraftOpen · יוצר פתוח — פתוח לכל יוצר ויוצרת בישראל</span>
          <span>הקבצים שלכם מעובדים בדפדפן · המפה המקוונת נטענת מספקי מפות וגבהים</span>
        </div>
      </div>
    </footer>
  );
}
