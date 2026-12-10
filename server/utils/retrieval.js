import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GROCERIES_PATH = path.resolve(__dirname, '../data/groceries.json');

let catalogCache = null;

/**
 * Loads the curated groceries.json catalog ({ pricesAreApproximate, ingredients, meals }).
 */
export function loadGroceryCatalog() {
  if (!catalogCache) {
    const raw = fs.readFileSync(GROCERIES_PATH, 'utf-8');
    catalogCache = JSON.parse(raw);
  }
  return catalogCache;
}

/**
 * Normalizes UI allergy labels (e.g., "Eggs" -> "egg", "Tree Nuts" -> "nuts")
 * so they match the canonical catalog allergen list cleanly.
 */
function normalizeAllergy(allergy) {
  const a = String(allergy || '').toLowerCase().trim();
  if (a === 'eggs') return 'egg';
  if (a === 'tree nuts' || a === 'tree nut') return 'nuts';
  if (a === 'peanut') return 'peanuts';
  if (a === 'soya') return 'soy';
  return a;
}

/**
 * Finds an ingredient in the catalog by exact name or alias (case-insensitive).
 */
export function findIngredientByNameOrAlias(name) {
  const query = String(name || '').toLowerCase().trim();
  if (!query) return null;

  const { ingredients = [] } = loadGroceryCatalog();
  for (const item of ingredients) {
    if (item.name.toLowerCase() === query) return item;
    if ((item.aliases || []).some((alias) => alias.toLowerCase() === query)) {
      return item;
    }
  }
  return null;
}

/**
 * Checks if an ingredient or meal complies with the user's diet and allergy profile.
 * Works uniformly for both ingredients (dietTags[]) and meals (dietTag).
 */
export function checkDietaryCompatibility(entry, profile = {}) {
  const allergies = (profile.allergies || [])
    .map(normalizeAllergy)
    .filter(Boolean);
  const diet = String(profile.diet || 'none').toLowerCase().trim();

  const entryAllergens = (entry.allergens || []).map((a) => a.toLowerCase());
  const entryTags = Array.isArray(entry.dietTags)
    ? entry.dietTags.map((t) => t.toLowerCase())
    : entry.dietTag
      ? entry.dietTag === 'vegan'
        ? ['vegan', 'vegetarian']
        : [entry.dietTag.toLowerCase()]
      : [];

  // 1. Strict allergy check
  for (const allergy of allergies) {
    const matchesTag = entryAllergens.some(
      (a) => a === allergy || a.includes(allergy) || allergy.includes(a)
    );
    const matchesName = String(entry.name || '').toLowerCase().includes(allergy);
    if (matchesTag || matchesName) {
      return { allowed: false, reason: `Contains allergen: ${allergy}` };
    }
  }

  // 2. Diet enforcement
  if (diet === 'vegan') {
    if (!entryTags.includes('vegan')) {
      return { allowed: false, reason: 'Not vegan' };
    }
  } else if (diet === 'vegetarian') {
    if (!entryTags.includes('vegetarian') && !entryTags.includes('vegan')) {
      return { allowed: false, reason: 'Not vegetarian' };
    }
  } else if (diet === 'eggetarian') {
    if (!entryTags.includes('vegetarian') && !entryTags.includes('vegan')) {
      return { allowed: false, reason: 'Contains meat or seafood' };
    }
  } else if (diet === 'pescatarian') {
    // Allow vegan, vegetarian, and fish/seafood; exclude chicken & mutton
    const isPoultryOrMeat =
      entry.category === 'Chicken & Mutton' ||
      /\b(chicken|mutton|keema|goat)\b/i.test(entry.name || '') ||
      (Array.isArray(entry.ingredients) &&
        entry.ingredients.some((i) => /\b(chicken|mutton|keema)\b/i.test(i.name)));
    if (isPoultryOrMeat) {
      return { allowed: false, reason: 'Contains meat/poultry' };
    }
  } else if (diet === 'gluten-free') {
    if (entryAllergens.includes('gluten')) {
      return { allowed: false, reason: 'Contains gluten' };
    }
  }

  return { allowed: true, reason: null };
}

/**
 * Retrieves both relevant ingredients AND relevant meals from groceries.json,
 * filtered by the user's diet and allergies BEFORE injecting into Gemini.
 */
export function retrieveRelevantGroceries(
  queryText,
  profile = {},
  { ingredientLimit = 22, mealLimit = 10 } = {}
) {
  const { ingredients = [], meals = [] } = loadGroceryCatalog();
  const normalizedQuery = String(queryText || '').toLowerCase();
  const tokens = normalizedQuery.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

  const isBroadPlanningQuery =
    /menu|meal|weekly|budget|shopping|grocery|breakfast|lunch|dinner|snack|healthy|plan|under/.test(
      normalizedQuery
    );

  // --- Score & filter Ingredients ---
  const scoredIngredients = [];
  for (const item of ingredients) {
    if (!checkDietaryCompatibility(item, profile).allowed) continue;

    let score = 0;
    const nameLower = item.name.toLowerCase();
    const catLower = item.category.toLowerCase();
    const aliasText = (item.aliases || []).join(' ').toLowerCase();
    const tipLower = (item.storageTip || '').toLowerCase();

    if (normalizedQuery.includes(nameLower)) score += 10;
    for (const alias of item.aliases || []) {
      if (normalizedQuery.includes(alias.toLowerCase())) score += 9;
    }

    for (const token of tokens) {
      if (nameLower.includes(token)) score += 4;
      if (aliasText.includes(token)) score += 4;
      if (catLower.includes(token)) score += 3;
      if (tipLower.includes(token)) score += 1;
    }

    if (isBroadPlanningQuery) {
      if (
        ['Vegetables', 'Pulses & Legumes', 'Grains & Flours', 'Dairy', 'Oils & Fats'].includes(
          item.category
        )
      ) {
        score += 1.5;
      }
    }

    if (score > 0) scoredIngredients.push({ item, score });
  }

  scoredIngredients.sort((a, b) => b.score - a.score);
  const selectedIngredients = scoredIngredients.slice(0, ingredientLimit).map((s) => s.item);

  if (selectedIngredients.length < 12 && isBroadPlanningQuery) {
    const seen = new Set(selectedIngredients.map((i) => i.name));
    for (const item of ingredients) {
      if (selectedIngredients.length >= ingredientLimit) break;
      if (seen.has(item.name)) continue;
      if (!checkDietaryCompatibility(item, profile).allowed) continue;
      selectedIngredients.push(item);
      seen.add(item.name);
    }
  }

  // --- Score & filter Meals ---
  const scoredMeals = [];
  for (const meal of meals) {
    if (!checkDietaryCompatibility(meal, profile).allowed) continue;

    let score = 0;
    const mealName = meal.name.toLowerCase();
    const mealType = meal.mealType.toLowerCase();
    const ingNames = (meal.ingredients || []).map((i) => i.name.toLowerCase()).join(' ');

    if (normalizedQuery.includes(mealName)) score += 12;
    if (normalizedQuery.includes(mealType)) score += 5;

    for (const token of tokens) {
      if (mealName.includes(token)) score += 5;
      if (mealType.includes(token)) score += 3;
      if (ingNames.includes(token)) score += 2;
    }

    if (isBroadPlanningQuery) score += 1;

    if (score > 0) scoredMeals.push({ meal, score });
  }

  scoredMeals.sort((a, b) => b.score - a.score);
  const selectedMeals = scoredMeals.slice(0, mealLimit).map((s) => s.meal);

  if (selectedMeals.length < mealLimit && isBroadPlanningQuery) {
    const seenMeals = new Set(selectedMeals.map((m) => m.name));
    for (const meal of meals) {
      if (selectedMeals.length >= mealLimit) break;
      if (seenMeals.has(meal.name)) continue;
      if (!checkDietaryCompatibility(meal, profile).allowed) continue;
      selectedMeals.push(meal);
      seenMeals.add(meal.name);
    }
  }

  return {
    ingredients: selectedIngredients,
    meals: selectedMeals,
  };
}

function formatUnitLabel(item) {
  return item.baseQuantity === 1 ? item.unit : `${item.baseQuantity} ${item.unit}`;
}

/**
 * Formats retrieved ingredients and meals into a grounded prompt block.
 */
export function formatCatalogForPrompt({ ingredients = [], meals = [] } = {}) {
  const ingText =
    ingredients.length > 0
      ? ingredients
          .map((item) => {
            const subs =
              item.substitutes?.length > 0 ? ` | Substitutes: ${item.substitutes.join(', ')}` : '';
            return `- ${item.name} [${item.category}]: ₹${item.priceMinINR}-${item.priceMaxINR}/${formatUnitLabel(
              item
            )} (approximate) | Shelf life: ${item.shelfLife} | Storage: ${item.storageTip}${subs}`;
          })
          .join('\n')
      : 'No direct ingredient catalog matches found.';

  const mealText =
    meals.length > 0
      ? meals
          .map((meal) => {
            const ingList = (meal.ingredients || [])
              .map((i) => `${i.name} ${i.quantity} ${i.unit}`)
              .join(', ');
            return `- ${meal.name} [${meal.mealType}, ${meal.dietTag}, serves ${meal.serves}]: est. ₹${meal.estimatedCostMinINR}-${meal.estimatedCostMaxINR} (approximate) | Ingredients: ${ingList}`;
          })
          .join('\n')
      : 'No matching catalog meals found.';

  return `#### Catalog Ingredients (Approximate Indian Retail Ranges)
${ingText}

#### Catalog Meals (Dietary-Filtered)
${mealText}`;
}
