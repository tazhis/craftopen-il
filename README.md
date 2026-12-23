# CraftOpen · יוצר פתוח

פלטפורמת קוד פתוח (**MIT**) וחינמית לחלוטין ליוצרים, בתי דפוס ובעלי מכונות לייזר וחיתוך בישראל.  
**בלי הרשמה. בלי קרדיטים. בלי חומות תשלום. עם רישיון מסחרי מלא וחופשי לייצור ומכירה.**

## מה כלול (8 כלים מלאים ומוכנים לייצור)

1. **סטודיו סידורים בחריטה אישית (`#/siddur`)** — מידות ספרים אמיתיות (רינת ישראל, קורן, סימנים, תהילים, חומש, מחברת A5 ומותאם אישית), 10 מסגרות פרמטריות, 8 עיטורים וקטוריים, המרת דיוקן חריטה (Atkinson / Jarvis / Floyd-Steinberg / Line Art / Threshold) עם 6 מסכות כולל וינייטה רכה, המרת תאריך לועזי לעברי בגימטריה אוטומטית, העלאת גופן `.ttf/.otf` אישי, שדרה, ג׳יג יישור לחיתוך, הדמיית לייזר חיה, ייצוא סדרתי מרשימת שמות, שמירות בלתי מוגבלות ב-`localStorage`, וייצוא **SVG וקטורי (Paths)**, **DXF**, **PNG 300 DPI** ו**הדמיית ווטסאפ ללקוח**.
2. **מחולל קופסאות אצבעות עם קיזוז קרף (`#/box`)** — סגורה, פתוחה, מכסה נשלף ומחלק (אורגנייזר), חיתוך מדויק לפי עובי חומר וקיזוז קרן לייזר, סידור אוטומטי על לוח, הקדשה עברית וייצוא SVG + DXF.
3. **ייצור תגים ומחזיקי מפתחות בכמויות (`#/batch`)** — הדבקת רשימת שמות וסידור אוטומטי (Nesting) על משטח הלייזר עם חישוב ניצולת שטח ו-6 צורות.
4. **סטנסיל עברי וטקסט מחובר (`#/stencil`)** — גשרים אוטומטיים לאותיות סגורות (`ם ס ט ק ף ה`) או חיבור/ריתוך אותיות עם פס בסיס/גב.
5. **צורות יודאיקה וישראל (`#/judaica`)** — מגן דוד, חמסה, רימון, מפת ישראל, חי ויונת שלום עם טקסט עברי, חור תלייה וקונטור חיתוך חיצוני.
6. **מתקן עברית הפוכה (`#/hebrew-fixer`)** — התאמה ל-LightBurn/xTool, Cricut, Silhouette ו-AutoCAD עם שמירה על מספרים, אנגלית, סוגריים וניקוד + ייצוא SVG וקטורי.
7. **מחולל QR וקטורי במילימטרים (`#/qr`)** — קישור, WhatsApp, Wi-Fi, איש קשר (vCard) וטקסט חופשי עם 3 סגנונות נקודות, מסגרת הקדשה וייצוא SVG / DXF / PNG.
8. **מחשבון תמחור (מע״מ 18%), הגדרות חומרים ו-Rotary (`#/workshop`)** — בסיס נתונים בטיחותי לדיודה / CO2 / סיב אופטי (כולל אזהרת רעילות PVC), תמחור מדרגות כמות ומחשבון סיבוב ל-LightBurn.

## פרטיות 100% מקומית

כל הקבצים, התמונות, הגופנים והעיצובים מעובדים ישירות בדפדפן שלכם. שום מידע לא עולה לשום שרת.

## פרסום האתר לחברים ב-30 שניות

- **Netlify Drop (הכי מהיר):** הריצו `npm run build && npm run zip`, היכנסו ל-[app.netlify.com/drop](https://app.netlify.com/drop) וגררו את התיקייה `dist` או את הקובץ `craftopen-dist.zip` לקבלת קישור חי מיידי.
- **Cloudflare Pages:** העלו את `dist` (רוחב פס חינמי ללא הגבלה לאתרים סטטיים).
- **GitHub Pages (אוטומטי):** דחפו לענף `main` והפעילו **Settings → Pages → Source: GitHub Actions** — הקובץ `.github/workflows/deploy.yml` יפרסם את האתר אוטומטית.

## הרצה מקומית

```bash
npm install
npm run dev
```

## בדיקות ובנייה

```bash
npm run verify
npm run build
```

---

## English Summary

**CraftOpen (`יוצר פתוח`)** is a 100% free, open-source (**MIT**), client-side Hebrew-first laser engraving & maker workbench built with React 19, Vite, TypeScript, Tailwind CSS v4, `opentype.js`, and `qrcode`. All Hebrew fonts are bundled locally (SIL OFL 1.1) and converted directly to true vector `<path>` outlines and AutoCAD R12 DXF with Y-axis inversion for LightBurn, xTool, Cricut, and Silhouette. No accounts, no credits, no server uploads, full commercial freedom.
