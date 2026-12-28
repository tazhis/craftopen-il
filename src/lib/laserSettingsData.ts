export type SafetyLevel = 'safe' | 'caution' | 'danger';

export interface MaterialSettingEntry {
  id: string;
  material: string;
  operation: 'חריטה' | 'חיתוך';
  thicknessMm: string;
  machine: 'דיודה 10W' | 'דיודה 20W' | 'CO2 40W' | 'CO2 60W' | 'Fiber / MOPA';
  powerPct: string;
  speedMmS: string;
  passes: number;
  safety: SafetyLevel;
  notes: string;
}

export const LASER_SETTINGS_DB: MaterialSettingEntry[] = [
  { id: '1', material: 'דמוי עור PU (סידורים/מחברות)', operation: 'חריטה', thicknessMm: 'כריכה', machine: 'דיודה 10W', powerPct: '22–30%', speedMmS: '100–140', passes: 1, safety: 'caution', notes: 'וודאו PU בלבד ללא PVC! טסט קטן בגב הספר.' },
  { id: '2', material: 'דמוי עור PU (סידורים/מחברות)', operation: 'חריטה', thicknessMm: 'כריכה', machine: 'דיודה 20W', powerPct: '16–22%', speedMmS: '150–200', passes: 1, safety: 'caution', notes: '300 DPI + Atkinson לחשיפת זהב/כסף.' },
  { id: '3', material: 'דמוי עור PU (סידורים/מחברות)', operation: 'חריטה', thicknessMm: 'כריכה', machine: 'CO2 40W', powerPct: '12–16%', speedMmS: '300–380', passes: 1, safety: 'caution', notes: 'אוורור חובה. ניגוב עדין בספוג לח.' },
  { id: '4', material: 'דיקט ליבנה (Birch Plywood)', operation: 'חיתוך', thicknessMm: '3 מ״מ', machine: 'דיודה 10W', powerPct: '90–100%', speedMmS: '4–6', passes: 1, safety: 'safe', notes: 'Air Assist מלא לקצה נקי ללא פיח.' },
  { id: '5', material: 'דיקט ליבנה (Birch Plywood)', operation: 'חיתוך', thicknessMm: '3 מ״מ', machine: 'דיודה 20W', powerPct: '90–100%', speedMmS: '10–14', passes: 1, safety: 'safe', notes: 'דבק פנים יבש ללייזר (Laser-grade) עדיף.' },
  { id: '6', material: 'דיקט ליבנה (Birch Plywood)', operation: 'חיתוך', thicknessMm: '3 מ״מ', machine: 'CO2 40W', powerPct: '55–65%', speedMmS: '18–24', passes: 1, safety: 'safe', notes: 'פוקוס מדויק.' },
  { id: '7', material: 'דיקט ליבנה (Birch Plywood)', operation: 'חריטה', thicknessMm: '3–6 מ״מ', machine: 'דיודה 10W', powerPct: '35–50%', speedMmS: '80–120', passes: 1, safety: 'safe', notes: 'מסקינג טייפ מונע סימני עשן.' },
  { id: '8', material: 'אקריליק שחור / כהה', operation: 'חיתוך', thicknessMm: '3 מ״מ', machine: 'דיודה 20W', powerPct: '95–100%', speedMmS: '6–9', passes: 1, safety: 'caution', notes: 'דיודה חותכת רק אקריליק אטום/כהה — לא שקוף!' },
  { id: '9', material: 'אקריליק שקוף (Cast)', operation: 'חיתוך', thicknessMm: '3 מ״מ', machine: 'CO2 40W', powerPct: '50–60%', speedMmS: '12–18', passes: 1, safety: 'safe', notes: 'קצה שקוף מבריק ללא צורך בליטוש.' },
  { id: '10', material: 'אקריליק שקוף (Cast)', operation: 'חריטה', thicknessMm: '3 מ״מ', machine: 'CO2 60W', powerPct: '18–22%', speedMmS: '350–450', passes: 1, safety: 'safe', notes: 'צריבה חלבית מושלמת למנורות LED.' },
  { id: '11', material: 'עץ אגוז / אלון מלא', operation: 'חריטה', thicknessMm: '6–12 מ״מ', machine: 'דיודה 10W', powerPct: '45–60%', speedMmS: '70–100', passes: 1, safety: 'safe', notes: 'ליטוש קל בנייר 320 לאחר החריטה.' },
  { id: '12', material: 'נירוסטה מצופה / אולטרסאב', operation: 'חריטה', thicknessMm: 'כוסות תרמיות', machine: 'Fiber / MOPA', powerPct: '40–60%', speedMmS: '800–1200', passes: 1, safety: 'safe', notes: 'תדירות 30–50kHz לסימון לבן נקי.' },
  { id: '13', material: 'שעם טבעי (תחתיות)', operation: 'חריטה', thicknessMm: '3–4 מ״מ', machine: 'דיודה 10W', powerPct: '22–30%', speedMmS: '120–160', passes: 1, safety: 'safe', notes: 'דליק בקלות — השגיחו בזמן העבודה.' },
  { id: '14', material: 'אלומיניום מאונדז (שחור)', operation: 'חריטה', thicknessMm: 'כרטיסי ביקור', machine: 'דיודה 10W', powerPct: '75–85%', speedMmS: '50–80', passes: 1, safety: 'safe', notes: 'חריטה לבנה חדה במעבר אחד.' },
  { id: '15', material: 'PVC / ויניל / דמוי עור PVC', operation: 'חיתוך', thicknessMm: 'כל עובי', machine: 'CO2 40W', powerPct: 'אסור!', speedMmS: 'אסור!', passes: 0, safety: 'danger', notes: 'מסוכן ביותר! פולט גז כלור רעיל והורס אופטיקה ומסילות.' },
  { id: '16', material: 'פוליקרבונט (Lexan)', operation: 'חיתוך', thicknessMm: 'כל עובי', machine: 'CO2 40W', powerPct: 'לא מומלץ', speedMmS: 'לא מומלץ', passes: 0, safety: 'danger', notes: 'מצהיב, נשרף ופולט עשן סמיך רעיל.' },
];

export interface PricingInputs {
  materialCostIls: number;
  productCostIls: number; // e.g. blank siddur / mug
  packagingCostIls: number;
  machineMinutes: number;
  machineRatePerHourIls: number;
  laborMinutes: number;
  laborRatePerHourIls: number;
  wastePct: number;
  profitMarginPct: number;
  vatPct: number;
  quantity: number;
}

export interface PricingOutput {
  directCostUnit: number;
  priceBeforeVatUnit: number;
  priceWithVatUnit: number;
  profitUnit: number;
  totalOrderWithVat: number;
  totalProfit: number;
  discountPct: number;
  tiers: Array<{ qty: number; discountPct: number; unitPriceVat: number; totalVat: number }>;
}

export function calculateJobPricing(inp: PricingInputs): PricingOutput {
  const wasteMult = 1 + Math.max(0, inp.wastePct) / 100;
  const materialWithWaste = (inp.materialCostIls + inp.productCostIls + inp.packagingCostIls) * wasteMult;
  const machineCost = (inp.machineMinutes / 60) * inp.machineRatePerHourIls;
  const laborCost = (inp.laborMinutes / 60) * inp.laborRatePerHourIls;
  const directCostUnit = materialWithWaste + machineCost + laborCost;

  const listPrice=directCostUnit*(1+Math.max(0,inp.profitMarginPct)/100);
  const vat=1+Math.max(0,inp.vatPct)/100;
  const qty = Math.max(1, Math.round(inp.quantity));
  const tierDefs = [
    { qty: 1, discountPct: 0 },
    { qty: 10, discountPct: 8 },
    { qty: 25, discountPct: 14 },
    { qty: 50, discountPct: 20 },
    { qty: 100, discountPct: 26 },
  ];

  const tiers=tierDefs.map(t=>{
    // Cap the discount at break-even, then round the quoted unit up to agorot.
    const unit=Math.max(directCostUnit,listPrice*(1-t.discountPct/100));
    const unitPriceVat=Math.ceil(unit*vat*100-1e-8)/100;
    const discountPct=listPrice ? Math.round((1-unit/listPrice)*10000)/100 : 0;
    return {qty:t.qty,discountPct,unitPriceVat,totalVat:Math.round(unitPriceVat*t.qty*100)/100};
  });
  const tier=tiers.filter(t=>t.qty<=qty).at(-1)!;
  const priceWithVatUnit=tier.unitPriceVat;
  const priceBeforeVatUnit=Math.max(directCostUnit,priceWithVatUnit/vat);
  const profitUnit=priceBeforeVatUnit-directCostUnit;
  return {directCostUnit,priceBeforeVatUnit,priceWithVatUnit,profitUnit,
    totalOrderWithVat:Math.round(priceWithVatUnit*qty*100)/100,
    totalProfit:profitUnit*qty,discountPct:tier.discountPct,tiers};
}

export interface RotaryCalcOutput {
  objectCircumferenceMm: number;
  mmPerRotation: number;
  stepsPerRotationAdjusted: number;
  note: string;
}

export function calculateRotarySetup(
  mode: 'roller' | 'chuck',
  objectDiameterMm: number,
  rollerDiameterMm: number,
  stepsPerRotation: number
): RotaryCalcOutput {
  const objCirc = Math.PI * Math.max(1, objectDiameterMm);
  if (mode === 'chuck') {
    return {
      objectCircumferenceMm: objCirc,
      mmPerRotation: objCirc,
      stepsPerRotationAdjusted: stepsPerRotation,
      note: 'במצב Chuck מזינים ישירות את קוטר הכוס/מוצר ב-LightBurn; היקף העבודה נקבע אוטומטית.',
    };
  }
  const rollerCirc = Math.PI * Math.max(1, rollerDiameterMm);
  const adjustedSteps = stepsPerRotation * (objCirc / rollerCirc);
  return {
    objectCircumferenceMm: objCirc,
    mmPerRotation: rollerCirc,
    stepsPerRotationAdjusted: Math.round(adjustedSteps * 10) / 10,
    note: 'במצב Roller הזינו את קוטר הגלגלון (Roller Diameter) ואת מספר הצעדים לסיבוב (Steps/Rotation) של הציר.',
  };
}
