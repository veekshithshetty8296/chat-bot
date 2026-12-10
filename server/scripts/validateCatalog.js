import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../data/groceries.json');

const ALLOWED_DIET_TAGS = new Set(['vegan', 'vegetarian', 'non-vegetarian']);
const ALLOWED_ALLERGENS = new Set([
  'dairy',
  'gluten',
  'nuts',
  'peanuts',
  'soy',
  'egg',
  'fish',
  'shellfish',
  'sesame',
]);
const ALLOWED_MEAL_TYPES = new Set(['breakfast', 'lunch', 'dinner', 'snack']);

function convertQuantity(qty, fromUnit, toUnit) {
  if (fromUnit === toUnit) return qty;
  if (fromUnit === 'g' && toUnit === 'kg') return qty / 1000;
  if (fromUnit === 'kg' && toUnit === 'g') return qty * 1000;
  if (fromUnit === 'ml' && toUnit === 'L') return qty / 1000;
  if (fromUnit === 'L' && toUnit === 'ml') return qty * 1000;
  if (fromUnit === 'pcs' && toUnit === 'dozen') return qty / 12;
  if (fromUnit === 'dozen' && toUnit === 'pcs') return qty * 12;
  return null;
}

function validateCatalog() {
  const errors = [];

  // 1. Valid JSON check
  let catalog;
  try {
    const raw = fs.readFileSync(CATALOG_PATH, 'utf-8');
    catalog = JSON.parse(raw);
  } catch (err) {
    console.error(`FAIL: Invalid JSON in groceries.json: ${err.message}`);
    process.exit(1);
  }

  if (catalog.pricesAreApproximate !== true) {
    errors.push('Top-level "pricesAreApproximate" must be true.');
  }
  if (!Array.isArray(catalog.ingredients) || catalog.ingredients.length === 0) {
    errors.push('Top-level "ingredients" must be a non-empty array.');
  }
  if (!Array.isArray(catalog.meals) || catalog.meals.length === 0) {
    errors.push('Top-level "meals" must be a non-empty array.');
  }

  // 2. Validate Ingredients
  const ingredientByName = new Map();
  const requiredIngredientFields = [
    'name',
    'aliases',
    'category',
    'unit',
    'baseQuantity',
    'priceMinINR',
    'priceMaxINR',
    'shelfLife',
    'storageTip',
    'dietTags',
    'allergens',
    'substitutes',
  ];

  for (const [idx, item] of (catalog.ingredients || []).entries()) {
    for (const field of requiredIngredientFields) {
      if (item[field] === undefined || item[field] === null || item[field] === '') {
        errors.push(`Ingredient #${idx} ("${item.name || 'unknown'}") missing field "${field}".`);
      }
    }

    const key = String(item.name || '').trim().toLowerCase();
    if (ingredientByName.has(key)) {
      errors.push(`Duplicate ingredient name: "${item.name}".`);
    } else {
      ingredientByName.set(key, item);
    }

    if (!Array.isArray(item.dietTags) || item.dietTags.length === 0) {
      errors.push(`Ingredient "${item.name}" must have at least one dietTag.`);
    } else {
      for (const tag of item.dietTags) {
        if (!ALLOWED_DIET_TAGS.has(tag)) {
          errors.push(`Ingredient "${item.name}" has invalid dietTag "${tag}".`);
        }
      }
      if (
        item.dietTags.includes('non-vegetarian') &&
        (item.dietTags.includes('vegan') || item.dietTags.includes('vegetarian'))
      ) {
        errors.push(
          `Non-vegetarian ingredient "${item.name}" must NOT have vegan or vegetarian tags.`
        );
      }
    }

    if (!Array.isArray(item.allergens)) {
      errors.push(`Ingredient "${item.name}" allergens must be an array.`);
    } else {
      for (const allergen of item.allergens) {
        if (!ALLOWED_ALLERGENS.has(allergen)) {
          errors.push(`Ingredient "${item.name}" has unsupported allergen "${allergen}".`);
        }
      }
    }

    if (
      typeof item.priceMinINR !== 'number' ||
      typeof item.priceMaxINR !== 'number' ||
      item.priceMinINR <= 0 ||
      item.priceMaxINR <= 0 ||
      item.priceMinINR >= item.priceMaxINR
    ) {
      errors.push(
        `Ingredient "${item.name}" has invalid price range: ${item.priceMinINR}-${item.priceMaxINR}.`
      );
    }
  }

  // 3. Validate Meals
  const mealNames = new Set();
  const mealCounts = { vegan: 0, vegetarian: 0, 'non-vegetarian': 0 };
  const requiredMealFields = [
    'name',
    'mealType',
    'dietTag',
    'serves',
    'ingredients',
    'estimatedCostMinINR',
    'estimatedCostMaxINR',
    'allergens',
  ];

  for (const [idx, meal] of (catalog.meals || []).entries()) {
    for (const field of requiredMealFields) {
      if (meal[field] === undefined || meal[field] === null || meal[field] === '') {
        errors.push(`Meal #${idx} ("${meal.name || 'unknown'}") missing field "${field}".`);
      }
    }

    const key = String(meal.name || '').trim().toLowerCase();
    if (mealNames.has(key)) {
      errors.push(`Duplicate meal name: "${meal.name}".`);
    } else {
      mealNames.add(key);
    }

    if (!ALLOWED_MEAL_TYPES.has(meal.mealType)) {
      errors.push(`Meal "${meal.name}" has invalid mealType "${meal.mealType}".`);
    }

    if (
      typeof meal.estimatedCostMinINR !== 'number' ||
      typeof meal.estimatedCostMaxINR !== 'number' ||
      meal.estimatedCostMinINR <= 0 ||
      meal.estimatedCostMaxINR <= 0 ||
      meal.estimatedCostMinINR >= meal.estimatedCostMaxINR
    ) {
      errors.push(
        `Meal "${meal.name}" has invalid cost range: ${meal.estimatedCostMinINR}-${meal.estimatedCostMaxINR}.`
      );
    }

    // Recompute dietTag, allergens, and cost from Part 1 ingredients
    let hasNonVeg = false;
    let hasVegetarianOnly = false;
    const expectedAllergens = new Set();
    let expectedMin = 0;
    let expectedMax = 0;

    for (const reqIng of meal.ingredients || []) {
      const base = ingredientByName.get(String(reqIng.name || '').trim().toLowerCase());
      if (!base) {
        errors.push(
          `Meal "${meal.name}" references missing ingredient "${reqIng.name}".`
        );
        continue;
      }

      const converted = convertQuantity(reqIng.quantity, reqIng.unit, base.unit);
      if (converted === null || converted <= 0) {
        errors.push(
          `Meal "${meal.name}" ingredient "${reqIng.name}" has incompatible quantity/unit (${reqIng.quantity} ${reqIng.unit} vs ${base.unit}).`
        );
      } else {
        const ratio = converted / base.baseQuantity;
        expectedMin += base.priceMinINR * ratio;
        expectedMax += base.priceMaxINR * ratio;
      }

      for (const a of base.allergens) expectedAllergens.add(a);

      if (!base.dietTags.includes('vegan') && !base.dietTags.includes('vegetarian')) {
        hasNonVeg = true;
      } else if (!base.dietTags.includes('vegan')) {
        hasVegetarianOnly = true;
      }
    }

    const expectedDiet = hasNonVeg
      ? 'non-vegetarian'
      : hasVegetarianOnly
        ? 'vegetarian'
        : 'vegan';

    if (meal.dietTag !== expectedDiet) {
      errors.push(
        `Meal "${meal.name}" dietTag="${meal.dietTag}" does not match ingredients (expected "${expectedDiet}").`
      );
    } else {
      mealCounts[meal.dietTag] = (mealCounts[meal.dietTag] || 0) + 1;
    }

    const actualAllergensSorted = [...(meal.allergens || [])].sort();
    const expectedAllergensSorted = Array.from(expectedAllergens).sort();
    if (JSON.stringify(actualAllergensSorted) !== JSON.stringify(expectedAllergensSorted)) {
      errors.push(
        `Meal "${meal.name}" allergens=${JSON.stringify(actualAllergensSorted)} does not match expected ${JSON.stringify(expectedAllergensSorted)}.`
      );
    }

    const roundMin = Math.max(1, Math.round(expectedMin));
    const roundMax = Math.max(roundMin + 1, Math.round(expectedMax));
    if (meal.estimatedCostMinINR !== roundMin || meal.estimatedCostMaxINR !== roundMax) {
      errors.push(
        `Meal "${meal.name}" cost range ${meal.estimatedCostMinINR}-${meal.estimatedCostMaxINR} != computed ${roundMin}-${roundMax}.`
      );
    }
  }

  console.log('=== Catalog Validation Summary ===');
  console.log(`pricesAreApproximate: ${catalog.pricesAreApproximate}`);
  console.log(`Ingredients count:    ${catalog.ingredients?.length || 0}`);
  console.log(`Meals count:          ${catalog.meals?.length || 0}`);
  console.log(
    `Meals breakdown:      vegan=${mealCounts.vegan}, vegetarian=${mealCounts.vegetarian}, non-vegetarian=${mealCounts['non-vegetarian']}`
  );

  if (errors.length > 0) {
    console.error(`\nFAIL: Found ${errors.length} validation error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('\nPASS: All catalog integrity, dietTag, allergen, and price range checks passed!');
}

validateCatalog();
