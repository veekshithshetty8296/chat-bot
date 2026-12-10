import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../data/groceries.json');

// Helper to keep ingredient definitions concise & uniform
function ing(
  name,
  aliases,
  category,
  unit,
  baseQuantity,
  priceMinINR,
  priceMaxINR,
  shelfLife,
  storageTip,
  dietTags,
  allergens = [],
  substitutes = []
) {
  return {
    name,
    aliases,
    category,
    unit,
    baseQuantity,
    priceMinINR,
    priceMaxINR,
    shelfLife,
    storageTip,
    dietTags,
    allergens,
    substitutes,
  };
}

const VEGAN = ['vegan', 'vegetarian'];
const VEGETARIAN = ['vegetarian'];
const NON_VEG = ['non-vegetarian'];

// ============================================================================
// PART 1: 120 CURATED INGREDIENTS
// ============================================================================
const ingredients = [
  // --- Vegetables (26) ---
  ing('Tomatoes', ['tomato', 'tamatar'], 'Vegetables', 'kg', 1, 30, 60, '5-7 days (refrigerated)', 'Keep ripe tomatoes stem-side down; refrigerate once fully ripe.', VEGAN, [], ['Tomato Puree']),
  ing('Onions', ['onion', 'pyaz', 'red onion'], 'Vegetables', 'kg', 1, 30, 55, '3-4 weeks (cool dark pantry)', 'Store in a ventilated mesh bag away from potatoes.', VEGAN, [], ['Spring Onions']),
  ing('Potatoes', ['potato', 'aloo'], 'Vegetables', 'kg', 1, 25, 45, '2-4 weeks (cool dark pantry)', 'Keep in a dark cupboard in a paper bag; never refrigerate raw.', VEGAN, [], ['Sweet Potato']),
  ing('Spinach (Palak)', ['spinach', 'palak'], 'Vegetables', 'g', 500, 20, 40, '3-5 days (refrigerated)', 'Wrap unwashed leaves in a dry paper towel inside an airtight box.', VEGAN, [], ['Fresh Coriander']),
  ing('Carrots', ['carrot', 'gajar'], 'Vegetables', 'g', 500, 25, 45, '2-3 weeks (refrigerated)', 'Store in the crisper drawer with a dry paper towel.', VEGAN, [], ['Beetroot']),
  ing('Bell Peppers (Capsicum)', ['capsicum', 'bell pepper', 'shimla mirch'], 'Vegetables', 'g', 500, 35, 65, '7-10 days (refrigerated)', 'Keep whole and dry in the vegetable crisper.', VEGAN, [], []),
  ing('Cauliflower (Gobi)', ['cauliflower', 'gobi'], 'Vegetables', 'pcs', 1, 35, 65, '5-7 days (refrigerated)', 'Wrap loosely in perforated paper or cloth stem-side up.', VEGAN, [], ['Broccoli']),
  ing('Broccoli', ['broccoli'], 'Vegetables', 'g', 500, 60, 100, '4-6 days (refrigerated)', 'Keep dry in an open bag in the crisper drawer.', VEGAN, [], ['Cauliflower (Gobi)']),
  ing('Cucumber', ['cucumber', 'kheera'], 'Vegetables', 'g', 500, 20, 40, '5-7 days (refrigerated)', 'Wrap individually in paper towels in the crisper.', VEGAN, [], []),
  ing('Okra (Bhindi)', ['okra', 'bhindi', 'ladyfinger'], 'Vegetables', 'g', 500, 30, 55, '3-4 days (refrigerated)', 'Keep completely dry in a paper bag; wash right before cooking.', VEGAN, [], ['French Beans']),
  ing('Eggplant (Brinjal)', ['brinjal', 'eggplant', 'baingan'], 'Vegetables', 'g', 500, 25, 45, '4-5 days (refrigerated)', 'Store unwrapped in the crisper away from apples and bananas.', VEGAN, [], []),
  ing('Green Peas', ['peas', 'matar'], 'Vegetables', 'g', 500, 40, 80, '4-5 days (refrigerated) / 6 months (frozen)', 'Shell fresh peas and freeze in portions if unused within 3 days.', VEGAN, [], ['French Beans']),
  ing('French Beans', ['french beans', 'green beans'], 'Vegetables', 'g', 500, 35, 60, '5-7 days (refrigerated)', 'Store unwashed in a breathable bag with a paper towel.', VEGAN, [], ['Green Peas']),
  ing('Cabbage', ['cabbage', 'patta gobi'], 'Vegetables', 'pcs', 1, 25, 50, '2-3 weeks (refrigerated)', 'Keep whole head tightly wrapped in the fridge crisper.', VEGAN, [], []),
  ing('Garlic', ['garlic', 'lahsun'], 'Vegetables', 'g', 250, 45, 85, '1-2 months (cool dry pantry)', 'Store whole bulbs in an open bowl at room temperature.', VEGAN, [], []),
  ing('Ginger', ['ginger', 'adrak'], 'Vegetables', 'g', 250, 35, 65, '2-3 weeks (refrigerated)', 'Wrap unpeeled ginger in a dry paper towel inside the fridge.', VEGAN, [], []),
  ing('Fresh Coriander', ['coriander', 'cilantro', 'dhania'], 'Vegetables', 'g', 100, 15, 30, '7-10 days (refrigerated)', 'Place trimmed stems in a jar with water covered loosely.', VEGAN, [], ['Mint Leaves']),
  ing('Mint Leaves', ['mint', 'pudina'], 'Vegetables', 'g', 100, 15, 30, '5-7 days (refrigerated)', 'Wrap damp stems in a paper towel inside a sealed container.', VEGAN, [], ['Fresh Coriander']),
  ing('Lemons', ['lemon', 'nimbu', 'lime'], 'Vegetables', 'g', 250, 25, 50, '2-3 weeks (refrigerated)', 'Store in a sealed zip bag in the fridge to stay juicy.', VEGAN, [], ['Tamarind']),
  ing('Green Chilies', ['green chili', 'hari mirch'], 'Vegetables', 'g', 100, 15, 25, '1-2 weeks (refrigerated)', 'Remove stems and store in a paper-lined container in the fridge.', VEGAN, [], ['Red Chili Powder']),
  ing('Beetroot', ['beetroot', 'chukandar'], 'Vegetables', 'g', 500, 25, 45, '2-3 weeks (refrigerated)', 'Trim leafy tops 2 cm above root and refrigerate.', VEGAN, [], ['Carrots']),
  ing('Bottle Gourd (Lauki)', ['lauki', 'bottle gourd', 'doodhi'], 'Vegetables', 'pcs', 1, 25, 45, '5-7 days (refrigerated)', 'Store uncut in the vegetable drawer.', VEGAN, [], []),
  ing('Bitter Gourd (Karela)', ['karela', 'bitter gourd'], 'Vegetables', 'g', 500, 30, 50, '4-6 days (refrigerated)', 'Keep dry in a perforated bag in the fridge.', VEGAN, [], []),
  ing('Sweet Potato', ['sweet potato', 'shakarkandi'], 'Vegetables', 'g', 500, 30, 50, '2-3 weeks (cool dark pantry)', 'Keep in a dry, dark pantry; do not refrigerate raw.', VEGAN, [], ['Potatoes']),
  ing('Spring Onions', ['spring onion', 'scallions'], 'Vegetables', 'g', 200, 20, 40, '5-7 days (refrigerated)', 'Wrap in a slightly damp paper towel in the crisper.', VEGAN, [], ['Onions']),
  ing('Button Mushrooms', ['mushroom', 'mushrooms'], 'Vegetables', 'g', 200, 45, 70, '3-4 days (refrigerated)', 'Store unwashed in a brown paper bag to avoid sliminess.', VEGAN, [], ['Firm Tofu']),

  // --- Fruits (12) ---
  ing('Bananas', ['banana', 'kela'], 'Fruits', 'dozen', 1, 45, 75, '4-6 days (room temperature)', 'Wrap stems in foil to slow ripening; freeze ripe slices.', VEGAN, [], ['Papaya']),
  ing('Apples', ['apple', 'seb'], 'Fruits', 'kg', 1, 130, 200, '2-4 weeks (refrigerated)', 'Store in the crisper away from leafy greens.', VEGAN, [], ['Guava']),
  ing('Papaya', ['papaya', 'papita'], 'Fruits', 'pcs', 1, 45, 80, '3-5 days (refrigerated once ripe)', 'Ripen on counter, then refrigerate cut cubes airtight.', VEGAN, [], ['Mango']),
  ing('Oranges', ['orange', 'santra', 'mosambi'], 'Fruits', 'kg', 1, 70, 120, '2 weeks (refrigerated)', 'Keep loose in the fridge crisper for juiciness.', VEGAN, [], ['Lemons']),
  ing('Pomegranate', ['pomegranate', 'anar'], 'Fruits', 'kg', 1, 140, 220, '2-3 weeks (refrigerated)', 'Whole fruits keep weeks in the fridge; arils last 4-5 days.', VEGAN, [], []),
  ing('Guava', ['guava', 'amrood'], 'Fruits', 'g', 500, 35, 65, '4-5 days (refrigerated)', 'Move to fridge once slightly soft.', VEGAN, [], ['Apples']),
  ing('Mango', ['mango', 'aam'], 'Fruits', 'kg', 1, 90, 180, '4-6 days (refrigerated once ripe)', 'Ripen at room temp, then chill or freeze pulp.', VEGAN, [], ['Papaya']),
  ing('Watermelon', ['watermelon', 'tarbooz'], 'Fruits', 'pcs', 1, 60, 110, '5-7 days (cut refrigerated)', 'Refrigerate cut pieces in an airtight container.', VEGAN, [], []),
  ing('Grapes', ['grapes', 'angoor'], 'Fruits', 'g', 500, 50, 90, '7-10 days (refrigerated)', 'Store unwashed in a ventilated container in the fridge.', VEGAN, [], []),
  ing('Pineapple', ['pineapple', 'ananas'], 'Fruits', 'pcs', 1, 60, 100, '3-5 days (cut refrigerated)', 'Keep whole on counter 1-2 days, refrigerate once cut.', VEGAN, [], []),
  ing('Fresh Coconut', ['coconut', 'nariyal'], 'Fruits', 'pcs', 1, 30, 55, '4-5 days (fridge) / 2 months (frozen grated)', 'Freeze freshly grated coconut in portion bags.', VEGAN, [], []),
  ing('Dates (Khajoor)', ['dates', 'khajoor'], 'Dry Fruits & Nuts', 'g', 250, 90, 180, '6-9 months (airtight jar)', 'Keep in an airtight jar in a cool cupboard or fridge.', VEGAN, [], ['Jaggery (Gud)']),

  // --- Grains & Flours (14) ---
  ing('Basmati Rice', ['basmati', 'rice', 'chawal'], 'Grains & Flours', 'kg', 1, 90, 150, '12 months (airtight pantry)', 'Store in an airtight container with 1-2 dried bay leaves.', VEGAN, [], ['Sona Masoori Rice']),
  ing('Sona Masoori Rice', ['sona masoori', 'white rice', 'rice'], 'Grains & Flours', 'kg', 1, 55, 85, '12 months (airtight pantry)', 'Keep dry in a sealed steel or glass bin.', VEGAN, [], ['Basmati Rice']),
  ing('Brown Rice', ['brown rice'], 'Grains & Flours', 'kg', 1, 90, 140, '6 months (airtight cool pantry)', 'Store in a cool cupboard or fridge due to bran oils.', VEGAN, [], ['Basmati Rice']),
  ing('Whole Wheat Flour (Atta)', ['atta', 'wheat flour', 'chapati flour'], 'Grains & Flours', 'kg', 1, 45, 70, '3-4 months (airtight pantry)', 'Keep in an airtight container; refrigerate in humid weather.', VEGAN, ['gluten'], ['Ragi Flour (Finger Millet)']),
  ing('Refined Flour (Maida)', ['maida', 'all purpose flour'], 'Grains & Flours', 'kg', 1, 40, 65, '6 months (airtight pantry)', 'Seal tightly away from kitchen moisture.', VEGAN, ['gluten'], ['Whole Wheat Flour (Atta)']),
  ing('Chickpea Flour (Besan)', ['besan', 'gram flour'], 'Grains & Flours', 'g', 500, 50, 80, '4-6 months (airtight pantry)', 'Store in a moisture-proof jar.', VEGAN, [], []),
  ing('Semolina (Suji / Rava)', ['suji', 'rava', 'semolina'], 'Grains & Flours', 'g', 500, 35, 55, '4-6 months (airtight pantry)', 'Lightly dry-roast before storing to prevent pantry insects.', VEGAN, ['gluten'], ['Broken Wheat (Daliya)']),
  ing('Flattened Rice (Poha)', ['poha', 'flattened rice', 'aval'], 'Grains & Flours', 'g', 500, 35, 60, '6 months (airtight pantry)', 'Keep sealed so flakes stay crisp.', VEGAN, [], ['Rolled Oats']),
  ing('Rolled Oats', ['oats', 'oatmeal'], 'Grains & Flours', 'g', 500, 90, 145, '6-12 months (airtight pantry)', 'Store away from humidity in a sealed jar.', VEGAN, [], ['Broken Wheat (Daliya)']),
  ing('Quinoa', ['quinoa'], 'Grains & Flours', 'g', 500, 120, 200, '12 months (airtight pantry)', 'Keep dry in a cool dark cupboard.', VEGAN, [], ['Brown Rice']),
  ing('Ragi Flour (Finger Millet)', ['ragi', 'nachni', 'finger millet'], 'Grains & Flours', 'g', 500, 45, 75, '3-4 months (airtight pantry)', 'Store in a cool, dry sealed jar.', VEGAN, [], ['Jowar Flour (Sorghum)']),
  ing('Jowar Flour (Sorghum)', ['jowar', 'sorghum flour'], 'Grains & Flours', 'g', 500, 45, 75, '3-4 months (airtight pantry)', 'Refrigerate opened millet flours in warm climates.', VEGAN, [], ['Ragi Flour (Finger Millet)']),
  ing('Broken Wheat (Daliya)', ['daliya', 'broken wheat', 'bulgur'], 'Grains & Flours', 'g', 500, 40, 65, '6 months (airtight pantry)', 'Store in an airtight container away from sunlight.', VEGAN, ['gluten'], ['Rolled Oats']),
  ing('Whole Wheat Bread', ['bread', 'brown bread'], 'Grains & Flours', 'g', 400, 45, 65, '4-5 days (room temp) / 2 months (freezer)', 'Freeze half the loaf and toast directly from frozen.', VEGAN, ['gluten'], []),

  // --- Pulses & Legumes (10) ---
  ing('Toor Dal (Pigeon Peas)', ['toor dal', 'arhar dal'], 'Pulses & Legumes', 'kg', 1, 145, 195, '9-12 months (airtight pantry)', 'Keep completely dry in a tightly sealed jar.', VEGAN, [], ['Moong Dal']),
  ing('Moong Dal', ['moong dal', 'split yellow mung'], 'Pulses & Legumes', 'kg', 1, 125, 165, '9-12 months (airtight pantry)', 'Store in a cool, dark cabinet.', VEGAN, [], ['Masoor Dal']),
  ing('Whole Green Moong', ['green moong', 'mung beans'], 'Pulses & Legumes', 'kg', 1, 120, 160, '12 months (airtight pantry)', 'Keep dry; sprout small batches in a damp cloth.', VEGAN, [], ['Kala Chana']),
  ing('Masoor Dal', ['masoor dal', 'red lentils'], 'Pulses & Legumes', 'kg', 1, 110, 145, '12 months (airtight pantry)', 'Store in an airtight glass or steel jar.', VEGAN, [], ['Moong Dal']),
  ing('Chana Dal', ['chana dal', 'split bengal gram'], 'Pulses & Legumes', 'kg', 1, 95, 130, '12 months (airtight pantry)', 'Keep moisture-free in a sealed container.', VEGAN, [], ['Toor Dal (Pigeon Peas)']),
  ing('Urad Dal', ['urad dal', 'black gram'], 'Pulses & Legumes', 'kg', 1, 130, 175, '12 months (airtight pantry)', 'Store in a dry jar away from stove steam.', VEGAN, [], []),
  ing('Kabuli Chana (Chickpeas)', ['chickpeas', 'kabuli chana', 'chole'], 'Pulses & Legumes', 'kg', 1, 130, 180, '12 months (dry pantry)', 'Batch-boil and freeze in 2-cup portions for quick meals.', VEGAN, [], ['Kala Chana']),
  ing('Kala Chana', ['kala chana', 'black chickpeas'], 'Pulses & Legumes', 'kg', 1, 95, 130, '12 months (dry pantry)', 'Keep sealed away from humidity.', VEGAN, [], ['Kabuli Chana (Chickpeas)']),
  ing('Rajma (Kidney Beans)', ['rajma', 'kidney beans'], 'Pulses & Legumes', 'kg', 1, 140, 190, '12 months (dry pantry)', 'Store away from sunlight so beans do not harden.', VEGAN, [], ['Lobia (Black-Eyed Peas)']),
  ing('Lobia (Black-Eyed Peas)', ['lobia', 'black eyed peas', 'chawli'], 'Pulses & Legumes', 'kg', 1, 110, 150, '12 months (dry pantry)', 'Store in an airtight jar.', VEGAN, [], ['Rajma (Kidney Beans)']),

  // --- Dairy (8) ---
  ing('Milk', ['milk', 'doodh', 'toned milk', 'full cream milk'], 'Dairy', 'L', 1, 56, 72, '2-3 days after opening (refrigerated)', 'Store on a cold middle fridge shelf, not the door.', VEGETARIAN, ['dairy'], ['Unsweetened Soy Milk']),
  ing('Plain Curd (Dahi)', ['curd', 'yogurt', 'dahi'], 'Dairy', 'g', 500, 40, 60, '5-7 days (refrigerated)', 'Always scoop with a clean, dry spoon.', VEGETARIAN, ['dairy'], ['Unsweetened Soy Milk']),
  ing('Paneer (Cottage Cheese)', ['paneer', 'cottage cheese'], 'Dairy', 'g', 200, 85, 115, '4-5 days (refrigerated)', 'Submerge unused paneer in fresh cold water in a sealed box.', VEGETARIAN, ['dairy'], ['Firm Tofu']),
  ing('Butter', ['butter', 'makhan'], 'Dairy', 'g', 100, 54, 65, '1-2 months (refrigerated)', 'Keep tightly wrapped in foil or a covered butter dish.', VEGETARIAN, ['dairy'], ['Olive Oil']),
  ing('Desi Ghee', ['ghee', 'clarified butter'], 'Dairy', 'ml', 500, 290, 380, '6-9 months (cool pantry)', 'Use a clean dry spoon and seal tightly.', VEGETARIAN, ['dairy'], ['Mustard Oil']),
  ing('Cheddar / Mozzarella Cheese', ['cheese', 'cheddar', 'mozzarella'], 'Dairy', 'g', 200, 120, 170, '2-3 weeks (refrigerated)', 'Wrap in parchment paper inside a zip bag.', VEGETARIAN, ['dairy'], ['Firm Tofu']),
  ing('Fresh Cream', ['cream', 'malai'], 'Dairy', 'ml', 200, 65, 90, '4-5 days after opening (refrigerated)', 'Keep chilled at the back of the fridge.', VEGETARIAN, ['dairy'], ['Cashews']),
  ing('Buttermilk (Chaas)', ['buttermilk', 'chaas'], 'Dairy', 'ml', 500, 25, 40, '3-4 days (refrigerated)', 'Keep refrigerated and shake before pouring.', VEGETARIAN, ['dairy'], []),

  // --- Eggs (1) ---
  ing('Chicken Eggs', ['egg', 'eggs', 'anda'], 'Eggs', 'dozen', 1, 75, 105, '3-5 weeks (refrigerated)', 'Keep eggs in their carton on a middle fridge shelf.', VEGETARIAN, ['egg'], ['Firm Tofu', 'Chickpea Flour (Besan)']),

  // --- Chicken & Mutton (5) ---
  ing('Chicken Breast (Boneless)', ['chicken breast', 'boneless chicken'], 'Chicken & Mutton', 'g', 500, 160, 220, '1-2 days (refrigerated) / 3 months (frozen)', 'Freeze in single-meal packs if not cooking within 24 hours.', NON_VEG, [], ['Firm Tofu', 'Soya Chunks']),
  ing('Chicken Curry Cut', ['chicken', 'curry cut chicken'], 'Chicken & Mutton', 'g', 500, 130, 180, '1-2 days (refrigerated) / 3 months (frozen)', 'Keep on the lowest fridge shelf in a leak-proof container.', NON_VEG, [], ['Soya Chunks']),
  ing('Chicken Mince (Keema)', ['chicken keema', 'minced chicken'], 'Chicken & Mutton', 'g', 500, 170, 230, '1-2 days (refrigerated) / 2 months (frozen)', 'Cook or freeze on the day of purchase.', NON_VEG, [], ['Soya Chunks']),
  ing('Mutton Curry Cut', ['mutton', 'goat meat'], 'Chicken & Mutton', 'g', 500, 360, 460, '1-2 days (refrigerated) / 3 months (frozen)', 'Keep chilled at 0-4°C or freeze promptly.', NON_VEG, [], []),
  ing('Mutton Mince (Keema)', ['mutton keema', 'minced mutton'], 'Chicken & Mutton', 'g', 500, 380, 480, '1-2 days (refrigerated) / 2 months (frozen)', 'Use within 24 hours or freeze flat in zip bags.', NON_VEG, [], []),

  // --- Fish & Seafood (5) ---
  ing('Rohu Fish', ['rohu', 'freshwater fish'], 'Fish & Seafood', 'g', 500, 140, 220, '1-2 days (refrigerated) / 2 months (frozen)', 'Store on ice in the coldest lower shelf; cook within 24-48 hours.', NON_VEG, ['fish'], ['Firm Tofu']),
  ing('Pomfret', ['pomfret', 'paplet'], 'Fish & Seafood', 'g', 500, 320, 480, '1-2 days (refrigerated) / 2 months (frozen)', 'Clean, pat dry, and refrigerate airtight immediately.', NON_VEG, ['fish'], []),
  ing('Indian Mackerel (Bangda)', ['bangda', 'mackerel'], 'Fish & Seafood', 'g', 500, 140, 210, '1-2 days (refrigerated)', 'Cook within 24 hours for best freshness.', NON_VEG, ['fish'], []),
  ing('Salmon Fillets', ['salmon'], 'Fish & Seafood', 'g', 500, 650, 950, '1-2 days (refrigerated) / 2-3 months (frozen)', 'Keep vacuum-sealed or wrapped tightly on ice.', NON_VEG, ['fish'], ['Firm Tofu']),
  ing('Prawns (Cleaned)', ['prawns', 'shrimp', 'jhinga'], 'Fish & Seafood', 'g', 500, 260, 400, '1-2 days (refrigerated) / 3 months (frozen)', 'Keep deveined prawns chilled at 0-2°C or freeze promptly.', NON_VEG, ['shellfish'], ['Button Mushrooms']),

  // --- Spices & Seasonings (15) ---
  ing('Turmeric Powder', ['turmeric', 'haldi'], 'Spices & Seasonings', 'g', 100, 25, 45, '12 months (airtight dark jar)', 'Keep away from stove steam and direct light.', VEGAN, [], []),
  ing('Cumin Seeds', ['cumin', 'jeera'], 'Spices & Seasonings', 'g', 100, 45, 75, '12-18 months (airtight pantry)', 'Whole seeds keep aroma twice as long as powder.', VEGAN, [], []),
  ing('Coriander Powder', ['coriander powder', 'dhania powder'], 'Spices & Seasonings', 'g', 100, 25, 45, '9-12 months (airtight pantry)', 'Seal tightly to keep citrusy aroma.', VEGAN, [], []),
  ing('Red Chili Powder', ['chili powder', 'lal mirch'], 'Spices & Seasonings', 'g', 100, 35, 60, '9-12 months (airtight pantry)', 'Refrigerate in humid weather to prevent clumping.', VEGAN, [], ['Black Peppercorns']),
  ing('Garam Masala', ['garam masala'], 'Spices & Seasonings', 'g', 100, 55, 95, '6-9 months (airtight jar)', 'Store in small batches in an opaque jar.', VEGAN, [], []),
  ing('Mustard Seeds', ['mustard seeds', 'rai', 'sarson'], 'Spices & Seasonings', 'g', 100, 20, 35, '12-18 months (airtight pantry)', 'Keep dry in a tightly capped spice tin.', VEGAN, [], ['Cumin Seeds']),
  ing('Black Peppercorns', ['black pepper', 'kali mirch'], 'Spices & Seasonings', 'g', 100, 75, 120, '18-24 months (airtight jar)', 'Grind fresh as needed for peak flavor.', VEGAN, [], ['Red Chili Powder']),
  ing('Green Cardamom', ['cardamom', 'elaichi'], 'Spices & Seasonings', 'g', 50, 110, 175, '12 months (airtight jar)', 'Keep pods whole until ready to crush.', VEGAN, [], []),
  ing('Cinnamon Sticks', ['cinnamon', 'dalchini'], 'Spices & Seasonings', 'g', 50, 40, 70, '18-24 months (airtight pantry)', 'Store whole bark in a dry spice jar.', VEGAN, [], []),
  ing('Cloves', ['cloves', 'laung'], 'Spices & Seasonings', 'g', 50, 60, 95, '18-24 months (airtight pantry)', 'Store whole buds away from heat.', VEGAN, [], []),
  ing('Bay Leaves', ['bay leaf', 'tej patta'], 'Spices & Seasonings', 'g', 50, 25, 45, '12-18 months (airtight jar)', 'Keep dried leaves whole in an airtight tin.', VEGAN, [], []),
  ing('Asafoetida (Hing)', ['hing', 'asafoetida'], 'Spices & Seasonings', 'g', 50, 65, 110, '18-24 months (sealed jar)', 'Store in a tightly sealed jar so its aroma does not transfer.', VEGAN, [], []),
  ing('Fenugreek Seeds', ['methi seeds', 'fenugreek'], 'Spices & Seasonings', 'g', 100, 20, 35, '12-18 months (airtight pantry)', 'Keep dry in a spice jar.', VEGAN, [], []),
  ing('Kasuri Methi', ['kasuri methi', 'dried fenugreek leaves'], 'Spices & Seasonings', 'g', 50, 30, 55, '9-12 months (airtight jar)', 'Store away from moisture so leaves stay crisp.', VEGAN, [], ['Fresh Coriander']),
  ing('Tamarind', ['tamarind', 'imli'], 'Spices & Seasonings', 'g', 250, 45, 80, '6-9 months (airtight jar or fridge)', 'Refrigerate seedless blocks to keep soft and dark.', VEGAN, [], ['Lemons']),

  // --- Oils & Fats (6) ---
  ing('Sunflower Oil', ['sunflower oil', 'cooking oil'], 'Oils & Fats', 'L', 1, 130, 175, '9-12 months (cool dark cabinet)', 'Store away from stove heat and sunlight.', VEGAN, [], ['Groundnut Oil']),
  ing('Mustard Oil', ['mustard oil', 'sarson tel'], 'Oils & Fats', 'L', 1, 145, 195, '9-12 months (cool dark cabinet)', 'Keep tightly capped in an opaque bottle.', VEGAN, [], ['Sunflower Oil']),
  ing('Groundnut Oil', ['groundnut oil', 'peanut oil'], 'Oils & Fats', 'L', 1, 165, 220, '9-12 months (cool dark cabinet)', 'Keep cool and tightly sealed.', VEGAN, ['peanuts'], ['Sunflower Oil']),
  ing('Olive Oil', ['olive oil', 'extra virgin olive oil'], 'Oils & Fats', 'ml', 500, 380, 620, '12-18 months (dark glass bottle)', 'Store in a dark cupboard, never beside the stove.', VEGAN, [], ['Sunflower Oil']),
  ing('Coconut Oil', ['coconut oil'], 'Oils & Fats', 'ml', 500, 140, 220, '12-18 months (cool pantry)', 'Solidifies naturally below 24°C; keep tightly sealed.', VEGAN, [], ['Sunflower Oil']),
  ing('Sesame Oil', ['sesame oil', 'til oil'], 'Oils & Fats', 'ml', 500, 180, 260, '9-12 months (cool dark pantry)', 'Keep in a dark cabinet or refrigerate toasted sesame oil.', VEGAN, ['sesame'], ['Sunflower Oil']),

  // --- Dry Fruits & Nuts (6) ---
  ing('Almonds (Badam)', ['almonds', 'badam'], 'Dry Fruits & Nuts', 'g', 250, 190, 260, '6-9 months (refrigerated airtight)', 'Store in an airtight glass jar in the fridge.', VEGAN, ['nuts'], ['Raw Peanuts']),
  ing('Cashews (Kaju)', ['cashews', 'kaju'], 'Dry Fruits & Nuts', 'g', 250, 210, 290, '6 months (refrigerated airtight)', 'Refrigerate to keep natural oils fresh.', VEGAN, ['nuts'], ['Almonds (Badam)']),
  ing('Walnuts (Akhrot)', ['walnuts', 'akhrot'], 'Dry Fruits & Nuts', 'g', 250, 240, 340, '6 months (refrigerated) / 12 months (frozen)', 'Keep chilled or frozen to prevent bitterness.', VEGAN, ['nuts'], ['Almonds (Badam)']),
  ing('Pistachios (Pista)', ['pistachios', 'pista'], 'Dry Fruits & Nuts', 'g', 250, 260, 360, '6 months (refrigerated airtight)', 'Store shelled kernels in a sealed jar in the fridge.', VEGAN, ['nuts'], ['Almonds (Badam)']),
  ing('Raisins (Kishmish)', ['raisins', 'kishmish'], 'Dry Fruits & Nuts', 'g', 250, 80, 130, '6-12 months (airtight jar)', 'Keep sealed so raisins stay plump.', VEGAN, [], ['Dates (Khajoor)']),
  ing('Raw Peanuts', ['peanuts', 'moongfali', 'groundnuts'], 'Dry Fruits & Nuts', 'g', 500, 75, 110, '3-6 months (airtight pantry or fridge)', 'Refrigerate during warm months.', VEGAN, ['peanuts'], ['Roasted Chana Dal']),

  // --- Basic Staples & Plant Alternatives (14) ---
  ing('Iodized Salt', ['salt', 'namak'], 'Pantry & Staples', 'kg', 1, 22, 32, 'Indefinite (dry jar)', 'Keep in a dry ceramic or glass jar.', VEGAN, [], []),
  ing('Sugar', ['sugar', 'cheeni'], 'Pantry & Staples', 'kg', 1, 44, 56, '18-24 months (airtight jar)', 'Keep sealed away from ants and moisture.', VEGAN, [], ['Jaggery (Gud)']),
  ing('Jaggery (Gud)', ['jaggery', 'gud'], 'Pantry & Staples', 'kg', 1, 60, 95, '6-12 months (airtight jar)', 'Refrigerate in humid monsoon months.', VEGAN, [], ['Sugar']),
  ing('Honey', ['honey', 'shahad'], 'Pantry & Staples', 'g', 250, 110, 185, '24 months+ (sealed jar at room temp)', 'Keep tightly capped at room temperature; never refrigerate.', VEGETARIAN, [], ['Jaggery (Gud)']),
  ing('Tea Leaves', ['tea', 'chai patti'], 'Pantry & Staples', 'g', 250, 110, 165, '12 months (airtight opaque tin)', 'Store away from strong-smelling spices.', VEGAN, [], []),
  ing('Coffee Powder', ['coffee', 'instant coffee'], 'Pantry & Staples', 'g', 100, 120, 210, '6-9 months (airtight jar)', 'Keep sealed in a cool cupboard, not the fridge.', VEGAN, [], []),
  ing('Firm Tofu', ['tofu', 'bean curd'], 'Pantry & Staples', 'g', 200, 70, 100, '5-7 days (refrigerated)', 'Submerge leftover tofu in fresh water in a sealed container.', VEGAN, ['soy'], ['Paneer (Cottage Cheese)']),
  ing('Unsweetened Soy Milk', ['soy milk', 'plant milk'], 'Pantry & Staples', 'L', 1, 160, 230, '7 days after opening (refrigerated)', 'Refrigerate immediately after opening.', VEGAN, ['soy'], ['Milk']),
  ing('Soya Chunks', ['soya chunks', 'nutrela', 'tvp'], 'Pantry & Staples', 'g', 200, 45, 65, '9 months (airtight pantry)', 'Keep dry in a zip-lock or sealed jar.', VEGAN, ['soy'], ['Firm Tofu']),
  ing('Tomato Puree', ['tomato puree', 'tomato paste'], 'Pantry & Staples', 'g', 200, 30, 50, '5 days after opening (fridge) / 3 months (frozen)', 'Freeze leftover puree in ice cube trays.', VEGAN, [], ['Tomatoes']),
  ing('Soy Sauce', ['soy sauce'], 'Pantry & Staples', 'ml', 200, 55, 85, '12 months (refrigerate after opening)', 'Refrigerate after opening to preserve flavor.', VEGAN, ['soy', 'gluten'], []),
  ing('Sesame Seeds (Til)', ['sesame seeds', 'til'], 'Pantry & Staples', 'g', 100, 35, 60, '6-9 months (airtight jar)', 'Refrigerate for longer freshness.', VEGAN, ['sesame'], []),
  ing('Flaxseeds', ['flaxseed', 'alsi'], 'Pantry & Staples', 'g', 200, 55, 90, '12 months (whole) / 3 months (ground refrigerated)', '1 tbsp ground flax + 3 tbsp water works as a vegan egg binder.', VEGAN, [], ['Chia Seeds']),
  ing('Chia Seeds', ['chia seeds'], 'Pantry & Staples', 'g', 200, 95, 160, '12-18 months (airtight cool pantry)', 'Keep dry in a sealed glass jar.', VEGAN, [], ['Flaxseeds']),
];

// ============================================================================
// PART 2: 40 MEALS (15 Vegan, 12 Vegetarian, 13 Non-Vegetarian)
// dietTag, allergens, estimatedCostMinINR, estimatedCostMaxINR computed in code!
// ============================================================================
const rawMeals = [
  // --- 15 Vegan Meals ---
  {
    name: 'Dal Tadka',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Toor Dal (Pigeon Peas)', quantity: 250, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Garlic', quantity: 20, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
      { name: 'Turmeric Powder', quantity: 5, unit: 'g' },
      { name: 'Cumin Seeds', quantity: 5, unit: 'g' },
      { name: 'Fresh Coriander', quantity: 20, unit: 'g' },
    ],
  },
  {
    name: 'Chana Masala',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Kabuli Chana (Chickpeas)', quantity: 300, unit: 'g' },
      { name: 'Tomatoes', quantity: 300, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Ginger', quantity: 20, unit: 'g' },
      { name: 'Garlic', quantity: 20, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
      { name: 'Garam Masala', quantity: 10, unit: 'g' },
      { name: 'Coriander Powder', quantity: 10, unit: 'g' },
    ],
  },
  {
    name: 'Rajma Chawal',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Rajma (Kidney Beans)', quantity: 300, unit: 'g' },
      { name: 'Basmati Rice', quantity: 400, unit: 'g' },
      { name: 'Tomatoes', quantity: 250, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
      { name: 'Ginger', quantity: 15, unit: 'g' },
      { name: 'Cumin Seeds', quantity: 5, unit: 'g' },
    ],
  },
  {
    name: 'Kanda Poha',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Flattened Rice (Poha)', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 100, unit: 'g' },
      { name: 'Raw Peanuts', quantity: 40, unit: 'g' },
      { name: 'Mustard Seeds', quantity: 5, unit: 'g' },
      { name: 'Turmeric Powder', quantity: 5, unit: 'g' },
      { name: 'Lemons', quantity: 50, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 20, unit: 'ml' },
    ],
  },
  {
    name: 'Vegetable Upma',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Semolina (Suji / Rava)', quantity: 200, unit: 'g' },
      { name: 'Carrots', quantity: 100, unit: 'g' },
      { name: 'Green Peas', quantity: 80, unit: 'g' },
      { name: 'Onions', quantity: 80, unit: 'g' },
      { name: 'Mustard Seeds', quantity: 5, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 20, unit: 'ml' },
    ],
  },
  {
    name: 'Idli Sambar',
    mealType: 'breakfast',
    serves: 4,
    ingredients: [
      { name: 'Sona Masoori Rice', quantity: 300, unit: 'g' },
      { name: 'Urad Dal', quantity: 100, unit: 'g' },
      { name: 'Toor Dal (Pigeon Peas)', quantity: 150, unit: 'g' },
      { name: 'Tomatoes', quantity: 150, unit: 'g' },
      { name: 'Tamarind', quantity: 25, unit: 'g' },
      { name: 'Mustard Seeds', quantity: 5, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 20, unit: 'ml' },
    ],
  },
  {
    name: 'Vegetable Pulao',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Basmati Rice', quantity: 400, unit: 'g' },
      { name: 'Carrots', quantity: 150, unit: 'g' },
      { name: 'Green Peas', quantity: 150, unit: 'g' },
      { name: 'French Beans', quantity: 100, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
      { name: 'Garam Masala', quantity: 10, unit: 'g' },
    ],
  },
  {
    name: 'Aloo Gobi',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Cauliflower (Gobi)', quantity: 1, unit: 'pcs' },
      { name: 'Potatoes', quantity: 400, unit: 'g' },
      { name: 'Tomatoes', quantity: 150, unit: 'g' },
      { name: 'Onions', quantity: 100, unit: 'g' },
      { name: 'Turmeric Powder', quantity: 5, unit: 'g' },
      { name: 'Mustard Oil', quantity: 30, unit: 'ml' },
    ],
  },
  {
    name: 'Bhindi Masala',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Okra (Bhindi)', quantity: 500, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Tomatoes', quantity: 150, unit: 'g' },
      { name: 'Coriander Powder', quantity: 10, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
    ],
  },
  {
    name: 'Palak Tofu',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Spinach (Palak)', quantity: 500, unit: 'g' },
      { name: 'Firm Tofu', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 120, unit: 'g' },
      { name: 'Tomatoes', quantity: 120, unit: 'g' },
      { name: 'Garlic', quantity: 15, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 25, unit: 'ml' },
    ],
  },
  {
    name: 'Besan Chilla',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Chickpea Flour (Besan)', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 80, unit: 'g' },
      { name: 'Tomatoes', quantity: 80, unit: 'g' },
      { name: 'Fresh Coriander', quantity: 20, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 20, unit: 'ml' },
    ],
  },
  {
    name: 'Masoor Dal Khichdi',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Sona Masoori Rice', quantity: 250, unit: 'g' },
      { name: 'Masoor Dal', quantity: 150, unit: 'g' },
      { name: 'Carrots', quantity: 100, unit: 'g' },
      { name: 'Cumin Seeds', quantity: 5, unit: 'g' },
      { name: 'Turmeric Powder', quantity: 5, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 20, unit: 'ml' },
    ],
  },
  {
    name: 'Baingan Bharta',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Eggplant (Brinjal)', quantity: 500, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Green Peas', quantity: 100, unit: 'g' },
      { name: 'Mustard Oil', quantity: 25, unit: 'ml' },
    ],
  },
  {
    name: 'Sprouted Moong Salad',
    mealType: 'snack',
    serves: 2,
    ingredients: [
      { name: 'Whole Green Moong', quantity: 150, unit: 'g' },
      { name: 'Cucumber', quantity: 150, unit: 'g' },
      { name: 'Tomatoes', quantity: 100, unit: 'g' },
      { name: 'Lemons', quantity: 50, unit: 'g' },
      { name: 'Fresh Coriander', quantity: 20, unit: 'g' },
    ],
  },
  {
    name: 'Soya Chunks Curry',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Soya Chunks', quantity: 200, unit: 'g' },
      { name: 'Tomatoes', quantity: 250, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Potatoes', quantity: 200, unit: 'g' },
      { name: 'Garam Masala', quantity: 10, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
    ],
  },

  // --- 12 Vegetarian Meals (contain dairy, honey, or egg; NO meat/fish) ---
  {
    name: 'Paneer Butter Masala',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Paneer (Cottage Cheese)', quantity: 400, unit: 'g' },
      { name: 'Tomatoes', quantity: 400, unit: 'g' },
      { name: 'Butter', quantity: 50, unit: 'g' },
      { name: 'Fresh Cream', quantity: 100, unit: 'ml' },
      { name: 'Cashews (Kaju)', quantity: 40, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Kasuri Methi', quantity: 5, unit: 'g' },
    ],
  },
  {
    name: 'Palak Paneer',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Spinach (Palak)', quantity: 500, unit: 'g' },
      { name: 'Paneer (Cottage Cheese)', quantity: 300, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Tomatoes', quantity: 150, unit: 'g' },
      { name: 'Desi Ghee', quantity: 30, unit: 'ml' },
      { name: 'Garlic', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Veg Biryani',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Basmati Rice', quantity: 500, unit: 'g' },
      { name: 'Plain Curd (Dahi)', quantity: 200, unit: 'g' },
      { name: 'Carrots', quantity: 150, unit: 'g' },
      { name: 'Green Peas', quantity: 150, unit: 'g' },
      { name: 'Potatoes', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Desi Ghee', quantity: 40, unit: 'ml' },
      { name: 'Garam Masala', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Curd Rice',
    mealType: 'lunch',
    serves: 2,
    ingredients: [
      { name: 'Sona Masoori Rice', quantity: 200, unit: 'g' },
      { name: 'Plain Curd (Dahi)', quantity: 300, unit: 'g' },
      { name: 'Milk', quantity: 100, unit: 'ml' },
      { name: 'Mustard Seeds', quantity: 5, unit: 'g' },
      { name: 'Pomegranate', quantity: 80, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 15, unit: 'ml' },
    ],
  },
  {
    name: 'Aloo Paratha with Curd',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Whole Wheat Flour (Atta)', quantity: 250, unit: 'g' },
      { name: 'Potatoes', quantity: 300, unit: 'g' },
      { name: 'Plain Curd (Dahi)', quantity: 200, unit: 'g' },
      { name: 'Desi Ghee', quantity: 30, unit: 'ml' },
      { name: 'Fresh Coriander', quantity: 20, unit: 'g' },
    ],
  },
  {
    name: 'Paneer Bhurji',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Paneer (Cottage Cheese)', quantity: 250, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Tomatoes', quantity: 150, unit: 'g' },
      { name: 'Bell Peppers (Capsicum)', quantity: 100, unit: 'g' },
      { name: 'Butter', quantity: 25, unit: 'g' },
    ],
  },
  {
    name: 'Ghee Dal Khichdi with Raita',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Sona Masoori Rice', quantity: 200, unit: 'g' },
      { name: 'Moong Dal', quantity: 150, unit: 'g' },
      { name: 'Desi Ghee', quantity: 30, unit: 'ml' },
      { name: 'Plain Curd (Dahi)', quantity: 250, unit: 'g' },
      { name: 'Cucumber', quantity: 100, unit: 'g' },
    ],
  },
  {
    name: 'Oats Milk Porridge with Honey',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Rolled Oats', quantity: 120, unit: 'g' },
      { name: 'Milk', quantity: 400, unit: 'ml' },
      { name: 'Bananas', quantity: 2, unit: 'pcs' },
      { name: 'Honey', quantity: 30, unit: 'g' },
      { name: 'Almonds (Badam)', quantity: 25, unit: 'g' },
    ],
  },
  {
    name: 'Egg Curry',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Chicken Eggs', quantity: 6, unit: 'pcs' },
      { name: 'Tomatoes', quantity: 250, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Potatoes', quantity: 200, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 30, unit: 'ml' },
      { name: 'Garam Masala', quantity: 10, unit: 'g' },
    ],
  },
  {
    name: 'Egg Bhurji',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Chicken Eggs', quantity: 4, unit: 'pcs' },
      { name: 'Onions', quantity: 100, unit: 'g' },
      { name: 'Tomatoes', quantity: 100, unit: 'g' },
      { name: 'Butter', quantity: 20, unit: 'g' },
      { name: 'Whole Wheat Bread', quantity: 150, unit: 'g' },
    ],
  },
  {
    name: 'Masala Omelette & Toast',
    mealType: 'breakfast',
    serves: 2,
    ingredients: [
      { name: 'Chicken Eggs', quantity: 4, unit: 'pcs' },
      { name: 'Whole Wheat Bread', quantity: 160, unit: 'g' },
      { name: 'Onions', quantity: 60, unit: 'g' },
      { name: 'Butter', quantity: 15, unit: 'g' },
      { name: 'Fresh Coriander', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Mango Lassi',
    mealType: 'snack',
    serves: 2,
    ingredients: [
      { name: 'Mango', quantity: 350, unit: 'g' },
      { name: 'Plain Curd (Dahi)', quantity: 300, unit: 'g' },
      { name: 'Sugar', quantity: 30, unit: 'g' },
      { name: 'Green Cardamom', quantity: 3, unit: 'g' },
    ],
  },

  // --- 13 Non-Vegetarian Meals ---
  {
    name: 'Chicken Curry',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Chicken Curry Cut', quantity: 750, unit: 'g' },
      { name: 'Onions', quantity: 250, unit: 'g' },
      { name: 'Tomatoes', quantity: 250, unit: 'g' },
      { name: 'Ginger', quantity: 25, unit: 'g' },
      { name: 'Garlic', quantity: 25, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 40, unit: 'ml' },
      { name: 'Garam Masala', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Chicken Biryani',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Chicken Curry Cut', quantity: 750, unit: 'g' },
      { name: 'Basmati Rice', quantity: 500, unit: 'g' },
      { name: 'Plain Curd (Dahi)', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 250, unit: 'g' },
      { name: 'Desi Ghee', quantity: 40, unit: 'ml' },
      { name: 'Mint Leaves', quantity: 30, unit: 'g' },
      { name: 'Garam Masala', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Grilled Chicken with Veggies',
    mealType: 'dinner',
    serves: 2,
    ingredients: [
      { name: 'Chicken Breast (Boneless)', quantity: 400, unit: 'g' },
      { name: 'Broccoli', quantity: 200, unit: 'g' },
      { name: 'Bell Peppers (Capsicum)', quantity: 150, unit: 'g' },
      { name: 'Olive Oil', quantity: 25, unit: 'ml' },
      { name: 'Garlic', quantity: 15, unit: 'g' },
      { name: 'Black Peppercorns', quantity: 5, unit: 'g' },
    ],
  },
  {
    name: 'Butter Chicken',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Chicken Breast (Boneless)', quantity: 600, unit: 'g' },
      { name: 'Tomatoes', quantity: 400, unit: 'g' },
      { name: 'Butter', quantity: 60, unit: 'g' },
      { name: 'Fresh Cream', quantity: 100, unit: 'ml' },
      { name: 'Plain Curd (Dahi)', quantity: 100, unit: 'g' },
      { name: 'Kasuri Methi', quantity: 5, unit: 'g' },
    ],
  },
  {
    name: 'Chicken Keema Masala',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Chicken Mince (Keema)', quantity: 500, unit: 'g' },
      { name: 'Green Peas', quantity: 150, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 35, unit: 'ml' },
      { name: 'Garam Masala', quantity: 10, unit: 'g' },
    ],
  },
  {
    name: 'Pepper Chicken Stir-Fry',
    mealType: 'snack',
    serves: 3,
    ingredients: [
      { name: 'Chicken Breast (Boneless)', quantity: 450, unit: 'g' },
      { name: 'Onions', quantity: 150, unit: 'g' },
      { name: 'Bell Peppers (Capsicum)', quantity: 150, unit: 'g' },
      { name: 'Black Peppercorns', quantity: 10, unit: 'g' },
      { name: 'Soy Sauce', quantity: 20, unit: 'ml' },
      { name: 'Sunflower Oil', quantity: 25, unit: 'ml' },
    ],
  },
  {
    name: 'Fish Curry',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Rohu Fish', quantity: 600, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Mustard Oil', quantity: 40, unit: 'ml' },
      { name: 'Turmeric Powder', quantity: 8, unit: 'g' },
      { name: 'Mustard Seeds', quantity: 10, unit: 'g' },
    ],
  },
  {
    name: 'Fish Fry',
    mealType: 'snack',
    serves: 3,
    ingredients: [
      { name: 'Pomfret', quantity: 500, unit: 'g' },
      { name: 'Semolina (Suji / Rava)', quantity: 60, unit: 'g' },
      { name: 'Lemons', quantity: 50, unit: 'g' },
      { name: 'Red Chili Powder', quantity: 10, unit: 'g' },
      { name: 'Turmeric Powder', quantity: 5, unit: 'g' },
      { name: 'Sunflower Oil', quantity: 40, unit: 'ml' },
    ],
  },
  {
    name: 'Grilled Salmon with Broccoli',
    mealType: 'dinner',
    serves: 2,
    ingredients: [
      { name: 'Salmon Fillets', quantity: 350, unit: 'g' },
      { name: 'Broccoli', quantity: 250, unit: 'g' },
      { name: 'Olive Oil', quantity: 25, unit: 'ml' },
      { name: 'Lemons', quantity: 50, unit: 'g' },
      { name: 'Garlic', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Mackerel (Bangda) Curry',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Indian Mackerel (Bangda)', quantity: 600, unit: 'g' },
      { name: 'Fresh Coconut', quantity: 1, unit: 'pcs' },
      { name: 'Tamarind', quantity: 25, unit: 'g' },
      { name: 'Red Chili Powder', quantity: 10, unit: 'g' },
      { name: 'Coconut Oil', quantity: 30, unit: 'ml' },
    ],
  },
  {
    name: 'Prawn Masala',
    mealType: 'dinner',
    serves: 3,
    ingredients: [
      { name: 'Prawns (Cleaned)', quantity: 500, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Coconut Oil', quantity: 30, unit: 'ml' },
      { name: 'Turmeric Powder', quantity: 5, unit: 'g' },
      { name: 'Ginger', quantity: 20, unit: 'g' },
    ],
  },
  {
    name: 'Mutton Curry',
    mealType: 'dinner',
    serves: 4,
    ingredients: [
      { name: 'Mutton Curry Cut', quantity: 750, unit: 'g' },
      { name: 'Onions', quantity: 300, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Plain Curd (Dahi)', quantity: 100, unit: 'g' },
      { name: 'Mustard Oil', quantity: 45, unit: 'ml' },
      { name: 'Garam Masala', quantity: 15, unit: 'g' },
    ],
  },
  {
    name: 'Mutton Keema Matar',
    mealType: 'lunch',
    serves: 4,
    ingredients: [
      { name: 'Mutton Mince (Keema)', quantity: 500, unit: 'g' },
      { name: 'Green Peas', quantity: 150, unit: 'g' },
      { name: 'Onions', quantity: 200, unit: 'g' },
      { name: 'Tomatoes', quantity: 200, unit: 'g' },
      { name: 'Desi Ghee', quantity: 30, unit: 'ml' },
      { name: 'Garam Masala', quantity: 10, unit: 'g' },
    ],
  },
];

function convertQuantity(qty, fromUnit, toUnit) {
  if (fromUnit === toUnit) return qty;
  if (fromUnit === 'g' && toUnit === 'kg') return qty / 1000;
  if (fromUnit === 'kg' && toUnit === 'g') return qty * 1000;
  if (fromUnit === 'ml' && toUnit === 'L') return qty / 1000;
  if (fromUnit === 'L' && toUnit === 'ml') return qty * 1000;
  if (fromUnit === 'pcs' && toUnit === 'dozen') return qty / 12;
  if (fromUnit === 'dozen' && toUnit === 'pcs') return qty * 12;
  throw new Error(`Incompatible units: ${fromUnit} -> ${toUnit}`);
}

const ingredientMap = new Map(ingredients.map((i) => [i.name, i]));

const meals = rawMeals.map((meal) => {
  let minTotal = 0;
  let maxTotal = 0;
  const allergenSet = new Set();
  let hasNonVeg = false;
  let hasVegetarianOnly = false;

  for (const req of meal.ingredients) {
    const item = ingredientMap.get(req.name);
    if (!item) {
      throw new Error(`Meal "${meal.name}" references unknown ingredient "${req.name}"`);
    }

    const convertedQty = convertQuantity(req.quantity, req.unit, item.unit);
    const ratio = convertedQty / item.baseQuantity;
    minTotal += item.priceMinINR * ratio;
    maxTotal += item.priceMaxINR * ratio;

    for (const allergen of item.allergens) {
      allergenSet.add(allergen);
    }

    if (!item.dietTags.includes('vegan') && !item.dietTags.includes('vegetarian')) {
      hasNonVeg = true;
    } else if (!item.dietTags.includes('vegan')) {
      hasVegetarianOnly = true;
    }
  }

  const dietTag = hasNonVeg ? 'non-vegetarian' : hasVegetarianOnly ? 'vegetarian' : 'vegan';
  const estimatedCostMinINR = Math.max(1, Math.round(minTotal));
  const estimatedCostMaxINR = Math.max(estimatedCostMinINR + 1, Math.round(maxTotal));

  return {
    name: meal.name,
    mealType: meal.mealType,
    dietTag,
    serves: meal.serves,
    ingredients: meal.ingredients,
    estimatedCostMinINR,
    estimatedCostMaxINR,
    allergens: Array.from(allergenSet).sort(),
  };
});

const catalog = {
  pricesAreApproximate: true,
  ingredients,
  meals,
};

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(catalog, null, 2) + '\n', 'utf-8');
console.log(
  `Generated groceries.json: ${ingredients.length} ingredients, ${meals.length} meals.`
);
