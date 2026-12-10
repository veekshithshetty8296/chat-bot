import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  roundQuantity,
  scaleItemsByPeople,
  convertFromINR,
  formatCurrency,
  formatPriceRange,
  formatQuantityAndUnit,
  calculateTotalCost,
  evaluateBudget,
  groupItemsByCategory,
} from './calculations.js';

describe('Grocery Calculations Utilities', () => {
  it('rounds quantities cleanly by unit', () => {
    assert.equal(roundQuantity(253, 'g'), 255);
    assert.equal(roundQuantity(42.7, 'g'), 43);
    assert.equal(roundQuantity(1.3333, 'kg'), 1.33);
    assert.equal(roundQuantity(1.4, 'pcs'), 1);
    assert.equal(roundQuantity(2.6, 'pcs'), 3);
  });

  it('scales quantities and prices proportionally by number of people', () => {
    const baseItems = [
      { name: 'Tomatoes', quantity: 1, unit: 'kg', category: 'Vegetables', estimatedPrice: 40 },
      { name: 'Spinach', quantity: 500, unit: 'g', category: 'Vegetables', estimatedPrice: 30 },
      { name: 'Cauliflower', quantity: 1, unit: 'pcs', category: 'Vegetables', estimatedPrice: 45 },
    ];

    const scaled = scaleItemsByPeople(baseItems, 2, 4);
    assert.equal(scaled[0].quantity, 2);
    assert.equal(scaled[0].estimatedPrice, 80);
    assert.equal(scaled[1].quantity, 1000);
    assert.equal(scaled[1].estimatedPrice, 60);
    assert.equal(scaled[2].quantity, 2);
    assert.equal(scaled[2].estimatedPrice, 90);

    // Original array remains untouched
    assert.equal(baseItems[0].quantity, 1);
  });

  it('scales down cleanly from 4 people to 1 person', () => {
    const items = [
      { name: 'Rice', quantity: 2, unit: 'kg', estimatedPrice: 190 },
      { name: 'Cauliflower', quantity: 1, unit: 'pcs', estimatedPrice: 45 },
    ];

    const scaled = scaleItemsByPeople(items, 4, 1);
    assert.equal(scaled[0].quantity, 0.5);
    assert.equal(scaled[0].estimatedPrice, 48);
    // Pieces clamp at minimum 1
    assert.equal(scaled[1].quantity, 1);
  });

  it('calculates total cost deterministically in INR and converts currency', () => {
    const items = [
      { name: 'Milk', quantity: 2, unit: 'L', estimatedPrice: 124, checked: false },
      { name: 'Eggs', quantity: 1, unit: 'dozen', estimatedPrice: 90, checked: true },
      { name: 'Toor Dal', quantity: 1, unit: 'kg', estimatedPrice: 165, checked: false },
    ];

    const allINR = calculateTotalCost(items, { currency: 'INR' });
    assert.equal(allINR.totalINR, 379);
    assert.equal(allINR.displayTotal, 379);
    assert.equal(allINR.itemCount, 3);

    const uncheckedOnly = calculateTotalCost(items, { excludeChecked: true, currency: 'INR' });
    assert.equal(uncheckedOnly.totalINR, 289);
    assert.equal(uncheckedOnly.itemCount, 2);

    const inUSD = calculateTotalCost(items, { currency: 'USD' });
    assert.equal(inUSD.totalINR, 379);
    assert.equal(inUSD.displayTotal, convertFromINR(379, 'USD'));
  });

  it('evaluates budget thresholds into green, amber, and red states', () => {
    const under = evaluateBudget(2000, 3000);
    assert.equal(under.color, 'green');
    assert.equal(under.status, 'under_budget');
    assert.equal(under.isOverBudget, false);
    assert.equal(under.remaining, 1000);

    const near = evaluateBudget(2700, 3000);
    assert.equal(near.color, 'amber');
    assert.equal(near.status, 'near_budget');
    assert.equal(near.percentage, 90);

    const over = evaluateBudget(3450, 3000);
    assert.equal(over.color, 'red');
    assert.equal(over.status, 'over_budget');
    assert.equal(over.isOverBudget, true);
    assert.equal(over.clampedPercentage, 100);
    assert.equal(over.remaining, -450);
  });

  it('formats currencies and metric/imperial units accurately', () => {
    assert.equal(formatCurrency(1500, 'INR'), '₹1,500');
    assert.equal(formatCurrency(18.5, 'USD'), '$18.50');
    assert.equal(formatQuantityAndUnit(1, 'kg', 'metric'), '1 kg');
    assert.equal(formatQuantityAndUnit(1, 'kg', 'imperial'), '2.2 lb');
    assert.equal(formatQuantityAndUnit(500, 'g', 'imperial'), '17.6 oz');
  });

  it('groups items by category while preserving original index', () => {
    const items = [
      { name: 'Tomatoes', category: 'Vegetables' },
      { name: 'Milk', category: 'Dairy & Alternatives' },
      { name: 'Onions', category: 'Vegetables' },
    ];
    const grouped = groupItemsByCategory(items);
    assert.equal(grouped.length, 2);
    assert.equal(grouped[0].category, 'Vegetables');
    assert.deepEqual(
      grouped[0].items.map((i) => i._index),
      [0, 2]
    );
    assert.equal(grouped[1].category, 'Dairy & Alternatives');
    assert.equal(grouped[1].items[0]._index, 1);
  });

  it('scales and sums min/max price ranges and formats ₹40-60/kg cleanly', () => {
    const items = [
      {
        name: 'Tomatoes',
        quantity: 1,
        unit: 'kg',
        estimatedPrice: 45,
        priceMinINR: 30,
        priceMaxINR: 60,
      },
      {
        name: 'Onions',
        quantity: 1,
        unit: 'kg',
        estimatedPrice: 43,
        priceMinINR: 30,
        priceMaxINR: 55,
      },
    ];

    const scaled = scaleItemsByPeople(items, 2, 4);
    assert.equal(scaled[0].priceMinINR, 60);
    assert.equal(scaled[0].priceMaxINR, 120);

    const totals = calculateTotalCost(scaled, { currency: 'INR' });
    assert.equal(totals.totalMinINR, 120);
    assert.equal(totals.totalMaxINR, 230);
    assert.equal(formatPriceRange(40, 60, 'INR', '/kg'), '₹40-60/kg');
    assert.equal(formatPriceRange(totals.displayMin, totals.displayMax, 'INR'), '₹120-230');
  });
});
