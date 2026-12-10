/**
 * Deterministic Grocery & Budget Arithmetic Utilities
 * --------------------------------------------------
 * All numerical scaling, summation, currency conversion, unit conversion,
 * and budget status checks are performed here in JavaScript—never by the LLM.
 */

export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', rateFromINR: 1, decimals: 0, locale: 'en-IN' },
  USD: { symbol: '$', rateFromINR: 0.012, decimals: 2, locale: 'en-US' },
  EUR: { symbol: '€', rateFromINR: 0.011, decimals: 2, locale: 'en-IE' },
  GBP: { symbol: '£', rateFromINR: 0.0095, decimals: 2, locale: 'en-GB' },
};

/**
 * Rounds a scaled quantity cleanly based on its unit.
 */
export function roundQuantity(value, unit = '') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;

  const u = String(unit).toLowerCase().trim();
  if (u === 'g' || u === 'ml') {
    // Round grams/ml to nearest integer (or nearest 5 for larger amounts)
    return num >= 100 ? Math.round(num / 5) * 5 : Math.round(num);
  }
  if (u === 'pcs' || u === 'piece' || u === 'pieces') {
    // Whole pieces (minimum 1)
    return Math.max(1, Math.round(num));
  }
  // kg, L, dozen, etc.: keep up to 2 decimal places
  return Math.round(num * 100) / 100;
}

/**
 * Scales grocery items proportionally from `baseServings` to `targetServings`.
 * Does not mutate the original array.
 */
export function scaleItemsByPeople(items = [], baseServings = 2, targetServings = 2) {
  if (!Array.isArray(items)) return [];
  const base = Number(baseServings) > 0 ? Number(baseServings) : 1;
  const target = Number(targetServings) > 0 ? Number(targetServings) : base;
  const ratio = target / base;

  return items.map((item) => {
    const rawQty = Number(item.quantity) || 0;
    const rawPrice = Number(item.estimatedPrice) || 0;
    const scaledQty = ratio === 1 ? rawQty : roundQuantity(rawQty * ratio, item.unit);
    const scaledPrice = Math.round(rawPrice * ratio);

    const hasRange =
      Number.isFinite(Number(item.priceMinINR)) &&
      Number.isFinite(Number(item.priceMaxINR)) &&
      Number(item.priceMaxINR) > 0;

    return {
      ...item,
      quantity: scaledQty,
      estimatedPrice: scaledPrice,
      ...(hasRange
        ? {
            priceMinINR: Math.max(1, Math.round(Number(item.priceMinINR) * ratio)),
            priceMaxINR: Math.max(1, Math.round(Number(item.priceMaxINR) * ratio)),
          }
        : {}),
    };
  });
}

/**
 * Converts an INR amount to the target currency deterministically.
 */
export function convertFromINR(amountINR, currency = 'INR') {
  const amount = Number(amountINR);
  if (!Number.isFinite(amount)) return 0;
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const converted = amount * cfg.rateFromINR;
  const factor = Math.pow(10, cfg.decimals);
  return Math.round(converted * factor) / factor;
}

/**
 * Formats a numeric amount (already in `currency`) for UI display.
 */
export function formatCurrency(amount, currency = 'INR') {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const formatted = safe.toLocaleString(cfg.locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  });
  return `${cfg.symbol}${formatted}`;
}

/**
 * Converts metric units to imperial if `unitSystem === 'imperial'`.
 * Leaves count units (`pcs`, `dozen`) untouched.
 */
export function formatQuantityAndUnit(quantity, unit = '', unitSystem = 'metric') {
  const q = Number(quantity) || 0;
  const u = String(unit || '').trim();
  const lower = u.toLowerCase();

  if (unitSystem === 'imperial') {
    if (lower === 'kg') {
      const lbs = Math.round(q * 2.20462 * 100) / 100;
      return `${lbs} lb`;
    }
    if (lower === 'g') {
      const oz = Math.round(q * 0.035274 * 10) / 10;
      return `${oz} oz`;
    }
    if (lower === 'l') {
      const flOz = Math.round(q * 33.814);
      return `${flOz} fl oz`;
    }
    if (lower === 'ml') {
      const flOz = Math.round(q * 0.033814 * 10) / 10;
      return `${flOz} fl oz`;
    }
  }

  return `${q} ${u}`.trim();
}

/**
 * Formats a numeric price range (already in `currency`) as e.g. "₹40-60/kg".
 */
export function formatPriceRange(minAmount, maxAmount, currency = 'INR', unitSuffix = '') {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const minVal = Number.isFinite(Number(minAmount)) ? Number(minAmount) : 0;
  const maxVal = Number.isFinite(Number(maxAmount)) ? Number(maxAmount) : minVal;

  const fmt = (val) =>
    val.toLocaleString(cfg.locale, {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    });

  if (minVal === maxVal || maxVal <= 0) {
    return `${cfg.symbol}${fmt(minVal)}${unitSuffix}`;
  }
  return `${cfg.symbol}${fmt(minVal)}-${fmt(maxVal)}${unitSuffix}`;
}

/**
 * Sums the total cost of grocery items in INR and converts to the display currency.
 * Computes exact min/max totals alongside midpoint `totalINR`.
 * Optionally excludes checked-off items (e.g., for remaining spend).
 */
export function calculateTotalCost(items = [], { excludeChecked = false, currency = 'INR' } = {}) {
  if (!Array.isArray(items)) {
    return {
      totalINR: 0,
      totalMinINR: 0,
      totalMaxINR: 0,
      displayTotal: 0,
      displayMin: 0,
      displayMax: 0,
      itemCount: 0,
    };
  }

  let totalINR = 0;
  let totalMinINR = 0;
  let totalMaxINR = 0;
  let itemCount = 0;

  for (const item of items) {
    if (excludeChecked && item.checked) continue;
    const price = Number(item?.estimatedPrice);
    const safeMid = Number.isFinite(price) && price > 0 ? price : 0;
    const rawMin = Number(item?.priceMinINR);
    const rawMax = Number(item?.priceMaxINR);
    const hasRange = Number.isFinite(rawMin) && Number.isFinite(rawMax) && rawMax > 0;

    totalINR += safeMid;
    totalMinINR += hasRange ? rawMin : safeMid;
    totalMaxINR += hasRange ? rawMax : safeMid;
    itemCount += 1;
  }

  totalINR = Math.round(totalINR);
  totalMinINR = Math.round(totalMinINR);
  totalMaxINR = Math.round(totalMaxINR);

  return {
    totalINR,
    totalMinINR,
    totalMaxINR,
    displayTotal: convertFromINR(totalINR, currency),
    displayMin: convertFromINR(totalMinINR, currency),
    displayMax: convertFromINR(totalMaxINR, currency),
    itemCount,
  };
}

/**
 * Evaluates total spend against the user's weekly budget.
 * Returns progress bar percentage and semantic color ('green' | 'amber' | 'red').
 */
export function evaluateBudget(totalDisplayAmount, budgetAmount) {
  const total = Math.max(0, Number(totalDisplayAmount) || 0);
  const budget = Number(budgetAmount);

  if (!Number.isFinite(budget) || budget <= 0) {
    return {
      status: 'no_budget',
      color: 'green',
      percentage: 0,
      clampedPercentage: 0,
      remaining: 0,
      isOverBudget: false,
    };
  }

  const rawPct = (total / budget) * 100;
  const percentage = Math.round(rawPct * 10) / 10;
  const clampedPercentage = Math.min(100, Math.max(0, percentage));
  const remaining = Math.round((budget - total) * 100) / 100;
  const isOverBudget = total > budget;

  let color = 'green';
  let status = 'under_budget';

  if (isOverBudget) {
    color = 'red';
    status = 'over_budget';
  } else if (percentage > 85) {
    color = 'amber';
    status = 'near_budget';
  }

  return {
    status,
    color,
    percentage,
    clampedPercentage,
    remaining,
    isOverBudget,
  };
}

/**
 * Groups items by category while preserving original array indices
 * so checkbox toggles map cleanly back to the item list.
 */
export function groupItemsByCategory(items = []) {
  if (!Array.isArray(items)) return [];

  const groupsMap = new Map();
  items.forEach((item, index) => {
    const category = (item?.category || 'Other').trim();
    if (!groupsMap.has(category)) {
      groupsMap.set(category, []);
    }
    groupsMap.get(category).push({ ...item, _index: index });
  });

  return Array.from(groupsMap.entries()).map(([category, groupItems]) => ({
    category,
    items: groupItems,
  }));
}
