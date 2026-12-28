/** Cost, price and sellability maths for one 3D printed product. All money is in ILS. */

export const VAT_PCT = 18;

export interface PrintPricingInputs {
  // Print plate, as reported by the slicer
  vatRate:number;
  quantity:number;
  orderSetup:number;
  delivery:number;
  spoolPricePerKg: number;
  plateGrams: number;
  plateHours: number;
  plateMinutes: number;
  unitsPerPlate: number;
  failurePct: number;
  // Printer
  /** Charge for printer time, on top of electricity and wear */
  printHourRate: number;
  powerWatts: number;
  electricityPerKwh: number;
  printerPrice: number;
  printerLifeHours: number;
  maintenancePerHour: number;
  // Labor and extras
  setupMinutesPerPlate: number;
  laborMinutesPerUnit: number;
  laborRatePerHour: number;
  partsPerUnit: number;
  packagingPerUnit: number;
  shippingPerUnit: number;
  // Sale
  sellingPrice: number;
  vatRegistered: boolean;
  feePct: number;
  feeFixed: number;
  targetMarginPct: number;
  // Market and capacity. A market price or demand of 0 means "not filled in".
  marketLow: number;
  marketHigh: number;
  monthlyDemand: number;
  printers: number;
  printHoursPerDay: number;
  printDaysPerMonth: number;
  fixedMonthlyCosts: number;
  minProfitPerPrintHour: number;
  hasSaleRights: boolean;
}

export const DEFAULT_PRINT_PRICING: PrintPricingInputs = {
  vatRate:VAT_PCT, quantity:1, orderSetup:0, delivery:0,
  spoolPricePerKg: 80,
  plateGrams: 240,
  plateHours: 14,
  plateMinutes: 0,
  unitsPerPlate: 4,
  failurePct: 7,
  printHourRate: 3,
  powerWatts: 110,
  electricityPerKwh: 0.64,
  printerPrice: 2500,
  printerLifeHours: 5000,
  maintenancePerHour: 0.3,
  setupMinutesPerPlate: 12,
  laborMinutesPerUnit: 8,
  laborRatePerHour: 60,
  partsPerUnit: 0,
  packagingPerUnit: 3,
  shippingPerUnit: 0,
  sellingPrice: 69,
  vatRegistered: true,
  feePct: 0,
  feeFixed: 0,
  targetMarginPct: 40,
  marketLow: 0,
  marketHigh: 0,
  monthlyDemand: 0,
  printers: 1,
  printHoursPerDay: 14,
  printDaysPerMonth: 25,
  fixedMonthlyCosts: 0,
  minProfitPerPrintHour: 5,
  hasSaleRights: false,
};

/** Hard limits for each numeric field, shared by the form and by data loaded from storage. */
export const PRINT_PRICING_LIMITS: Partial<Record<keyof PrintPricingInputs, [min: number, max: number]>> = {
  quantity:[1,10000], vatRate:[0,100],
  unitsPerPlate: [1, 10_000],
  failurePct: [0, 90],
  printerLifeHours: [1, 1_000_000],
  feePct: [0, 90],
  targetMarginPct: [0, 90],
  printHoursPerDay: [0, 24],
  printDaysPerMonth: [0, 31],
};

const INTEGER_FIELDS: Array<keyof PrintPricingInputs> = ['quantity','unitsPerPlate', 'printers', 'monthlyDemand', 'printDaysPerMonth'];

export function clampPrintField(key: keyof PrintPricingInputs, value: number): number {
  const [min, max] = PRINT_PRICING_LIMITS[key] ?? [0, 1_000_000];
  if (!Number.isFinite(value)) return min;
  const whole = INTEGER_FIELDS.includes(key) ? Math.round(value) : value;
  return Math.min(max, Math.max(min, whole));
}

/** Reads saved values, keeping the default for anything missing or of the wrong type. */
export function restorePrintPricing(json: string | null): PrintPricingInputs {
  const result = { ...DEFAULT_PRINT_PRICING };
  if (!json) return result;
  try {
    const saved = JSON.parse(json) as Record<string, unknown> | null;
    if (!saved || typeof saved !== 'object') return result;
    for (const key of Object.keys(result) as Array<keyof PrintPricingInputs>) {
      const value = saved[key];
      if (typeof value !== typeof result[key]) continue;
      Object.assign(result, { [key]: typeof value === 'number' ? clampPrintField(key, value) : value });
    }
  } catch {
    // Damaged storage: use the defaults
  }
  return result;
}

export interface PriceOutcome {
  price: number;
  /** What remains after VAT, before fees and costs */
  netRevenue: number;
  fees: number;
  profit: number;
  /** Profit as a percentage of net revenue */
  marginPct: number;
}

export type CheckStatus = 'good' | 'warn' | 'bad' | 'missing';
export interface SellabilityCheck {
  id: 'margin' | 'market' | 'time' | 'volume' | 'rights';
  status: CheckStatus;
  title: string;
  detail: string;
}
export type Verdict = 'incomplete' | 'loss' | 'change' | 'caution' | 'unchecked' | 'good';

export interface PrintPricingResult {
  costs: Array<{ id: string; label: string; amount: number }>;
  unitCost: number;
  hoursPerUnit: number;
  outcome: PriceOutcome;
  /** null when VAT, fees and margin leave nothing to cover the cost */
  breakEvenPrice: number | null;
  recommendedPrice: number | null;
  profitPerPrintHour: number;
  monthlyCapacity: number;
  /** null until the expected demand is filled in */
  monthlySales: number | null;
  monthlyProfit: number | null;
  /** Units needed each month to cover the fixed costs; null when every sale loses money */
  unitsToCoverFixed: number | null;
  checks: SellabilityCheck[];
  verdict: Verdict;
}

const EPSILON = 1e-9;

export function outcomeAtPrice(input: PrintPricingInputs, unitCost: number, price: number): PriceOutcome {
  const vat = input.vatRegistered ? input.vatRate / 100 : 0;
  const netRevenue = price / (1 + vat);
  // Marketplaces and card processors charge on the full amount the customer pays
  const fees = price > 0 ? price * (input.feePct / 100) + input.feeFixed / input.quantity : 0;
  const profit = netRevenue - fees - unitCost;
  return { price, netRevenue, fees, profit, marginPct: netRevenue > 0 ? (profit / netRevenue) * 100 : 0 };
}

export function priceForMargin(input: PrintPricingInputs, unitCost: number, marginPct: number): number | null {
  const vat = input.vatRegistered ? input.vatRate / 100 : 0;
  const keptPerShekel = (1 - marginPct / 100) / (1 + vat) - input.feePct / 100;
  return keptPerShekel > EPSILON ? (unitCost + input.feeFixed / input.quantity) / keptPerShekel : null;
}

const ils = (value: number) => `${value.toFixed(value >= 100 ? 0 : 1)} ₪`;

export function calculatePrintPricing(input: PrintPricingInputs, additional: {grams:number;perKg:number}[] = []): PrintPricingResult {
  const units = Math.max(1, input.unitsPerPlate);
  const plateTime = input.plateHours + input.plateMinutes / 60;
  const hoursPerUnit = plateTime / units;
  const successRate = 1 - input.failurePct / 100;

  // Costs that are paid again when a print fails
  const material = additional.reduce((sum,m)=>sum+m.grams*m.perKg,input.plateGrams*input.spoolPricePerKg)/1000/units;
  const electricity = (input.powerWatts / 1000) * hoursPerUnit * input.electricityPerKwh;
  const machine = hoursPerUnit * (input.printerPrice / Math.max(1, input.printerLifeHours) + input.maintenancePerHour);
  const printTime = hoursPerUnit * input.printHourRate;
  const setup = ((input.setupMinutesPerPlate / 60) * input.laborRatePerHour) / units;
  const failures = (material + printTime + electricity + machine + setup) * (1 / successRate - 1);

  const labor = setup + (input.laborMinutesPerUnit / 60) * input.laborRatePerHour;
  const extras = input.partsPerUnit + input.packagingPerUnit + input.shippingPerUnit;

  const costs = [
    { id:'order', label:'הכנה ומשלוח להזמנה', amount:(input.orderSetup*input.laborRatePerHour/60+input.delivery)/input.quantity },
    { id: 'material', label: 'חומר', amount: material },
    { id: 'printTime', label: `שעות הדפסה (${Number(hoursPerUnit.toFixed(2))} שעות ליחידה)`, amount: printTime },
    { id: 'electricity', label: 'חשמל', amount: electricity },
    { id: 'machine', label: 'שחיקת מדפסת ותחזוקה', amount: machine },
    { id: 'labor', label: 'עבודה', amount: labor },
    { id: 'failures', label: 'הדפסות שנכשלו', amount: failures },
    { id: 'extras', label: 'חלקים, אריזה ומשלוח', amount: extras },
  ];
  const unitCost = costs.reduce((sum, cost) => sum + cost.amount, 0);

  const outcome = outcomeAtPrice(input, unitCost, input.sellingPrice);
  const breakEvenPrice = priceForMargin(input, unitCost, 0);
  const recommendedPrice = priceForMargin(input, unitCost, input.targetMarginPct);
  // Failed prints also take up printer time
  const profitPerPrintHour = hoursPerUnit > 0 ? (outcome.profit * successRate) / hoursPerUnit : 0;

  const monthlyHours = input.printers * input.printHoursPerDay * input.printDaysPerMonth;
  const plates = plateTime > 0 ? Math.floor(monthlyHours / plateTime + EPSILON) : 0;
  const monthlyCapacity = Math.floor(plates * units * successRate + EPSILON);
  const monthlySales = input.monthlyDemand > 0 ? Math.min(input.monthlyDemand, monthlyCapacity) : null;
  const monthlyProfit = monthlySales === null ? null : monthlySales * outcome.profit - input.fixedMonthlyCosts;
  const unitsToCoverFixed = outcome.profit > 0 ? Math.max(0, Math.ceil(input.fixedMonthlyCosts / outcome.profit - EPSILON)) : null;

  const checks: SellabilityCheck[] = [
    marginCheck(input, outcome),
    marketCheck(input, breakEvenPrice),
    timeCheck(input, profitPerPrintHour),
    volumeCheck(input, monthlyCapacity, monthlyProfit),
    input.hasSaleRights
      ? { id: 'rights', status: 'good', title: 'זכויות מכירה', detail: 'סימנתם שמותר לכם למכור את הדגם.' }
      : { id: 'rights', status: 'missing', title: 'זכויות מכירה', detail: 'ודאו שהדגם שלכם או שהרישיון שלו מתיר מכירה.' },
  ];

  const has = (status: CheckStatus) => checks.some((check) => check.status === status);
  let verdict: Verdict = 'good';
  if (input.plateGrams <= 0 && !additional.some(m=>m.grams>0) || plateTime <= 0 || input.sellingPrice <= 0) verdict = 'incomplete';
  else if (outcome.profit <= 0) verdict = 'loss';
  else if (has('bad')) verdict = 'change';
  else if (has('warn')) verdict = 'caution';
  else if (has('missing')) verdict = 'unchecked';

  return {
    costs, unitCost, hoursPerUnit, outcome, breakEvenPrice, recommendedPrice, profitPerPrintHour,
    monthlyCapacity, monthlySales, monthlyProfit, unitsToCoverFixed, checks, verdict,
  };
}

function marginCheck(input: PrintPricingInputs, outcome: PriceOutcome): SellabilityCheck {
  const base = { id: 'margin', title: 'רווח ליחידה' } as const;
  if (outcome.profit <= 0) return { ...base, status: 'bad', detail: 'המחיר לא מכסה את כל העלויות.' };
  const margin = outcome.marginPct.toFixed(0);
  return outcome.marginPct + EPSILON >= input.targetMarginPct
    ? { ...base, status: 'good', detail: `שולי הרווח הם ${margin}%, לפי היעד שלכם או יותר.` }
    : { ...base, status: 'warn', detail: `שולי הרווח הם ${margin}%, מתחת ליעד של ${input.targetMarginPct}%.` };
}

function marketCheck(input: PrintPricingInputs, breakEven: number | null): SellabilityCheck {
  const base = { id: 'market', title: 'מחיר מול השוק' } as const;
  const { marketLow, marketHigh, sellingPrice } = input;
  if (marketLow <= 0 && marketHigh <= 0) {
    return { ...base, status: 'missing', detail: 'הזינו מחירים של מוצרים דומים כדי להשוות.' };
  }
  // One price is only one end of the range, so it can't stand in for the other end
  if (marketHigh <= 0) {
    return sellingPrice <= marketLow
      ? { ...base, status: 'good', detail: 'המחיר לא גבוה מהמחיר הנמוך בשוק. אולי אפשר להעלות אותו.' }
      : { ...base, status: 'missing', detail: 'המחיר מעל המחיר הנמוך בשוק. הזינו גם מחיר גבוה כדי להשלים את ההשוואה.' };
  }
  const low = marketLow > 0 ? Math.min(marketLow, marketHigh) : null;
  const high = Math.max(marketLow, marketHigh);
  if (breakEven === null || breakEven > high) {
    return { ...base, status: 'bad', detail: 'גם מכירה ללא רווח תהיה יקרה מהמתחרים. צריך להוזיל את הייצור.' };
  }
  if (sellingPrice > high) return { ...base, status: 'bad', detail: `המחיר גבוה מהמחיר הגבוה בשוק (${ils(high)}).` };
  if (low === null) {
    return { ...base, status: 'missing', detail: 'המחיר לא עובר את המחיר הגבוה בשוק. הזינו גם מחיר נמוך כדי להשלים את ההשוואה.' };
  }
  if (sellingPrice > (low + high) / 2) {
    return { ...base, status: 'warn', detail: 'המחיר בחלק העליון של הטווח. צריך יתרון ברור על המתחרים.' };
  }
  if (sellingPrice < low) return { ...base, status: 'good', detail: 'המחיר נמוך מהמתחרים. אולי אפשר להעלות אותו.' };
  return { ...base, status: 'good', detail: 'המחיר בחלק התחתון של טווח המתחרים.' };
}

function timeCheck(input: PrintPricingInputs, perHour: number): SellabilityCheck {
  const base = { id: 'time', title: 'ניצול זמן המדפסת' } as const;
  if (perHour <= 0) return { ...base, status: 'bad', detail: 'אין רווח על שעות ההדפסה.' };
  const enough = perHour + EPSILON >= input.minProfitPerPrintHour;
  return {
    ...base,
    status: enough ? 'good' : 'warn',
    detail: `${ils(perHour)} רווח לשעת הדפסה, ${enough ? 'לפי המינימום שקבעתם או יותר' : `מתחת למינימום של ${ils(input.minProfitPerPrintHour)}`}.`,
  };
}

function volumeCheck(input: PrintPricingInputs, capacity: number, monthlyProfit: number | null): SellabilityCheck {
  const base = { id: 'volume', title: 'כמות חודשית' } as const;
  if (monthlyProfit === null) return { ...base, status: 'missing', detail: 'הזינו כמה יחידות אתם מעריכים שתמכרו בחודש.' };
  if (monthlyProfit <= 0) return { ...base, status: 'bad', detail: 'הכמות הזו לא מכסה את ההוצאות החודשיות.' };
  if (input.monthlyDemand > capacity) {
    return { ...base, status: 'warn', detail: `אפשר לייצר עד ${capacity} יחידות בחודש, פחות מהביקוש שהזנתם.` };
  }
  return { ...base, status: 'good', detail: 'אפשר לייצר את הכמות, והיא מכסה את ההוצאות החודשיות.' };
}
