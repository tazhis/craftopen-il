import assert from 'node:assert/strict';
import {
  DEFAULT_PRINT_PRICING, calculatePrintPricing, clampPrintField, outcomeAtPrice, restorePrintPricing,
} from '../src/lib/printSellability.ts';

const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${message ?? 'value'}: ${actual} != ${expected}`);

// Worked by hand: 2 units per plate, 200 g at ₪100/kg, 10 h, 20% failures
const base = {
  ...DEFAULT_PRINT_PRICING,
  spoolPricePerKg: 100, plateGrams: 200, plateHours: 9, plateMinutes: 60, unitsPerPlate: 2, failurePct: 20,
  printHourRate: 0, powerWatts: 100, electricityPerKwh: 0.6, printerPrice: 2000, printerLifeHours: 4000, maintenancePerHour: 0.1,
  setupMinutesPerPlate: 10, laborMinutesPerUnit: 5, laborRatePerHour: 60,
  partsPerUnit: 1, packagingPerUnit: 2, shippingPerUnit: 0,
  sellingPrice: 118, vatRegistered: true, feePct: 10, feeFixed: 1, targetMarginPct: 40,
  marketLow: 100, marketHigh: 160, monthlyDemand: 20, printers: 1, printHoursPerDay: 10, printDaysPerMonth: 20,
  fixedMonthlyCosts: 100, minProfitPerPrintHour: 5, hasSaleRights: true,
};
const r = calculatePrintPricing(base);
const cost = Object.fromEntries(r.costs.map(c => [c.id, c.amount]));
near(cost.material, 10);
near(cost.electricity, 0.3);
near(cost.machine, 3);
near(cost.labor, 10);
near(cost.failures, 18.3 / 0.8 - 18.3); // material + power + machine + plate setup
near(cost.extras, 3);
near(r.unitCost, 30.875);
near(r.outcome.netRevenue, 100);
near(r.outcome.fees, 12.8);
near(r.outcome.profit, 56.325);
near(r.outcome.marginPct, 56.325);
near(r.profitPerPrintHour, 56.325 * 0.8 / 5);
assert.equal(r.monthlyCapacity, 32); // 20 plates x 2 units x 80%
near(r.monthlyProfit, 20 * 56.325 - 100);
assert.equal(r.unitsToCoverFixed, 2);
assert.equal(r.verdict, 'good');
assert.equal(calculatePrintPricing({ ...base, fixedMonthlyCosts: 0 }).unitsToCoverFixed, 0); // never -0

// 5 hours per unit at ₪2, including the 20% of prints that fail
const withRate = calculatePrintPricing({ ...base, printHourRate: 2 });
near(withRate.costs.find(c => c.id === 'printTime').amount, 10);
near(withRate.unitCost - r.unitCost, 12.5);
near(r.outcome.profit - withRate.outcome.profit, 12.5);

// Suggested prices give the promised result, with and without VAT
for (const vatRegistered of [true, false]) {
  const input = { ...base, vatRegistered };
  const out = calculatePrintPricing(input);
  near(outcomeAtPrice(input, out.unitCost, out.breakEvenPrice).profit, 0, 'break-even profit');
  near(outcomeAtPrice(input, out.unitCost, out.recommendedPrice).marginPct, 40, 'target margin');
}
assert.equal(calculatePrintPricing({ ...base, feePct: 50, targetMarginPct: 60 }).recommendedPrice, null);

// Verdicts
const verdict = patch => calculatePrintPricing({ ...base, ...patch }).verdict;
const check = (patch, id) => calculatePrintPricing({ ...base, ...patch }).checks.find(c => c.id === id).status;
assert.equal(verdict({ sellingPrice: 30 }), 'loss');
assert.equal(verdict({ sellingPrice: 0 }), 'incomplete');
assert.equal(verdict({ plateGrams: 0 }), 'incomplete');
assert.equal(verdict({ sellingPrice: 170 }), 'change');
assert.equal(verdict({ sellingPrice: 150 }), 'caution');
assert.equal(verdict({ marketLow: 0, marketHigh: 0 }), 'unchecked');
assert.equal(verdict({ hasSaleRights: false }), 'unchecked');
assert.equal(check({ marketLow: 10, marketHigh: 20 }, 'market'), 'bad');
// One market price is only one end of the range
assert.equal(check({ sellingPrice: 118, marketLow: 100, marketHigh: 0 }, 'market'), 'missing');
assert.equal(verdict({ sellingPrice: 118, marketLow: 100, marketHigh: 0 }), 'unchecked');
assert.equal(check({ sellingPrice: 118, marketLow: 130, marketHigh: 0 }, 'market'), 'good');
assert.equal(check({ sellingPrice: 118, marketLow: 0, marketHigh: 160 }, 'market'), 'missing');
assert.equal(check({ sellingPrice: 118, marketLow: 0, marketHigh: 110 }, 'market'), 'bad');
// Both prices, in either order
assert.equal(check({ sellingPrice: 118, marketLow: 160, marketHigh: 100 }, 'market'), 'good');
assert.equal(check({ sellingPrice: 150, marketLow: 100, marketHigh: 160 }, 'market'), 'warn');
assert.equal(check({ monthlyDemand: 500 }, 'volume'), 'warn');
assert.equal(check({ fixedMonthlyCosts: 5000 }, 'volume'), 'bad');
assert.equal(check({ minProfitPerPrintHour: 50 }, 'time'), 'warn');

// Every numeric field at zero must still give finite numbers
const zeros = Object.fromEntries(Object.entries(DEFAULT_PRINT_PRICING)
  .map(([key, value]) => [key, typeof value === 'number' ? clampPrintField(key, 0) : value]));
const z = calculatePrintPricing(zeros);
for (const value of [z.unitCost, z.outcome.profit, z.outcome.marginPct, z.profitPerPrintHour, z.monthlyCapacity]) {
  assert.ok(Number.isFinite(value));
}

// Saved data
assert.deepEqual(restorePrintPricing(null), DEFAULT_PRINT_PRICING);
assert.deepEqual(restorePrintPricing('{broken'), DEFAULT_PRINT_PRICING);
assert.deepEqual(restorePrintPricing('null'), DEFAULT_PRINT_PRICING);
assert.deepEqual(restorePrintPricing(JSON.stringify(base)), base);
const repaired = restorePrintPricing('{"plateGrams":"12","failurePct":100,"unitsPerPlate":0,"other":1}');
assert.deepEqual(repaired, { ...DEFAULT_PRINT_PRICING, failurePct: 90, unitsPerPlate: 1 });

console.log('PASS print calculator: costs, prices, verdicts and saved data');

const order = {...base,quantity:4,orderSetup:20,delivery:12,feeFixed:4};
const merged = calculatePrintPricing(order,[{grams:100,perKg:80}]);
near(merged.unitCost,calculatePrintPricing(base).unitCost+8+5);
near(merged.outcome.fees,calculatePrintPricing(base).outcome.fees);
