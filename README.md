# CraftOpen · יוצר פתוח

פלטפורמת קוד פתוח (**MIT**) וחינמית לחלוטין ליוצרי **לייזר, חריטה והדפסת תלת-ממד** בישראל.  
כל הכלים פועלים 100% בדפדפן בפרטיות מלאה, עם רישיון מסחרי חופשי לייצור ומכירה.

## מה כלול (12 כלים מלאים)

### הדפסת תלת-ממד (3MF צבעוני + Binary STL)
1. **מחזיק מפתחות תלת-ממד בעברית (`#/3d-keychain`)** — 6 צורות עם חור טבעת אמיתי, מסגרת היקפית, טקסט עברי בולט/שטוח, 11 גופנים + העלאת `.ttf/.otf` אישי וייצוא **3MF צבעוני** מוכן ל-Bambu Studio / OrcaSlicer / PrusaSlicer + **Binary STL**.
2. **בית מזוזה תלת-ממד לפי גודל קלף (`#/3d-mezuzah`)** — קלפי 10/12/15/20 ס״מ או מידה אישית, 3 עיצובים (קשת קלאסית, מודרני, מחורץ), לשוניות הברגה ואות ש׳ בולטת — מודפס שטוח ללא תמיכות.
3. **סטודיו ליטופן תלת-ממד מתמונה (`#/3d-lithophane`)** — ישר, קשתי עומד או מחזיק מפתחות מתמונה אישית (100% מקומי בדפדפן), כולל הדמיית תאורה אחורית חיה ורשת סגורה אטומה (`Watertight`).
4. **קופת צדקה, כוס עטים ועציץ 3D (`#/3d-vessel`)** — 4 פרופילי חתך, מכסה נפרד עם חריץ מטבעות לקופת הצדקה, חור ניקוז לעציץ והקדשה עברית ב-2 צבעים.

### לייזר, יודאיקה ועזרי סדנה (SVG Paths + DXF + PNG)
5. **סטודיו סידורים בחריטה אישית (`#/siddur`)** — 10 מידות ספר אמיתיות, 10 מסגרות וקטוריות, 8 עיטורים, המרת דיוקן (Atkinson / Jarvis / Floyd-Steinberg / Line Art / Threshold), תאריך עברי אוטומטי בגימטריה, שדרה, ג׳יג יישור, ייצוא סדרתי, קישורי שיתוף אישיים (`#/siddur?cfg=...`) והדמיית ווטסאפ ללקוח.
6. **מחולל קופסאות אצבעות עם קיזוז קרף (`#/box`)** — סגורה, פתוחה, מכסה נשלף ואורגנייזר עם מחיצות.
7. **ייצור תגים ומחזיקי מפתחות בכמויות (`#/batch`)** — סידור אוטומטי (Nesting) על משטח הלייזר עם אחוז ניצולת.
8. **סטנסיל עברי וטקסט מחובר (`#/stencil`)** — גשרים אוטומטיים לאיים סגורים (`ם ס ט ק ף`) או חיבור אותיות לפס בסיס.
9. **צורות יודאיקה וישראל (`#/judaica`)** — מגן דוד, חמסה סימטרית, רימון, מפת ישראל, חי ויונת שלום.
10. **מתקן עברית הפוכה RTL (`#/hebrew-fixer`)** — התאמה ל-LightBurn/xTool, Cricut, Silhouette ו-AutoCAD + SVG וקטורי.
11. **מחולל QR וקטורי במילימטרים (`#/qr`)** — קישור, WhatsApp, Wi-Fi, vCard וטקסט עם 3 סגנונות מודולים.
12. **מחשבון תמחור (מע״מ 18%), הגדרות חומרים ו-Rotary (`#/workshop`)** — כולל אזהרות בטיחות (PVC).

## פרסום ושיתוף

- **אתר חי (GitHub Pages):** https://tazhis.github.io/craftopen-il/
- **Netlify Drop:** הריצו `npm run build && npm run zip` וגררו את `craftopen-dist.zip` ל-[app.netlify.com/drop](https://app.netlify.com/drop).

## הרצה מקומית ובדיקות

```bash
npm install
npm run dev
npm run verify
npm run build
```

---

## English Summary

**CraftOpen (`יוצר פתוח`)** is a 100% free, open-source (**MIT**), client-side Hebrew-first **Laser & 3D Printing** maker suite built with React 19, Vite, TypeScript, Tailwind CSS v4, Three.js, `fflate`, `opentype.js`, and `qrcode`. Exports true vector SVG paths, AutoCAD R12 DXF, watertight Binary STL, and AMS Multi-Color 3MF archives — all directly in the browser with complete privacy.
