import express from 'express';
import { llmConfig } from '../config/llmConfig.js';
import { getLLMProvider } from '../providers/providerFactory.js';
import { buildSystemPrompt } from '../systemPrompt.js';
import {
  findIngredientByNameOrAlias,
  retrieveRelevantGroceries,
} from '../utils/retrieval.js';

const router = express.Router();

function convertQuantity(qty, fromUnit, toUnit) {
  const f = String(fromUnit || '').toLowerCase().trim();
  const t = String(toUnit || '').toLowerCase().trim();
  if (f === t) return qty;
  if (f === 'g' && t === 'kg') return qty / 1000;
  if (f === 'kg' && t === 'g') return qty * 1000;
  if (f === 'ml' && t === 'l') return qty / 1000;
  if (f === 'l' && t === 'ml') return qty * 1000;
  if ((f === 'pcs' || f === 'piece' || f === 'pieces') && t === 'dozen') return qty / 12;
  if (f === 'dozen' && (t === 'pcs' || t === 'piece' || t === 'pieces')) return qty * 12;
  return null;
}

/**
 * Normalizes and validates the structured payload returned by the LLM.
 * Enriches catalog-matched items with verified INR min/max price ranges and shelf life.
 */
function normalizeStructuredReply(raw, defaultPeople) {
  const validTypes = new Set(['shopping_list', 'meal_plan', 'text']);
  const type = validTypes.has(raw?.type) ? raw.type : 'text';

  const items = Array.isArray(raw?.items)
    ? raw.items
        .filter((item) => item && typeof item.name === 'string' && item.name.trim())
        .map((item) => {
          const cleanName = item.name.trim();
          const matched = findIngredientByNameOrAlias(cleanName);
          const qty = Number(item.quantity);
          const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 1;
          const unit = String(item.unit || matched?.unit || 'pcs').trim();

          let priceMinINR = Number(item.priceMinINR);
          let priceMaxINR = Number(item.priceMaxINR);
          let estimatedPrice = Number(item.estimatedPrice);

          if (matched) {
            const converted = convertQuantity(safeQty, unit, matched.unit);
            if (converted !== null && converted > 0) {
              const factor = converted / matched.baseQuantity;
              priceMinINR = Math.max(1, Math.round(matched.priceMinINR * factor));
              priceMaxINR = Math.max(priceMinINR + 1, Math.round(matched.priceMaxINR * factor));
              estimatedPrice = Math.round((priceMinINR + priceMaxINR) / 2);
            }
          }

          // Fallback normalization if item is outside catalog or unit was non-convertible
          if (!Number.isFinite(estimatedPrice) || estimatedPrice < 0) {
            estimatedPrice = 0;
          }
          if (!Number.isFinite(priceMinINR) || priceMinINR <= 0) {
            priceMinINR = estimatedPrice > 0 ? Math.max(1, Math.round(estimatedPrice * 0.85)) : 0;
          }
          if (!Number.isFinite(priceMaxINR) || priceMaxINR <= priceMinINR) {
            priceMaxINR =
              estimatedPrice > 0
                ? Math.max(priceMinINR + 1, Math.round(estimatedPrice * 1.15))
                : priceMinINR;
          }
          if (estimatedPrice === 0 && priceMaxINR > 0) {
            estimatedPrice = Math.round((priceMinINR + priceMaxINR) / 2);
          }

          return {
            name: matched ? matched.name : cleanName,
            quantity: safeQty,
            unit,
            category: String(item.category || matched?.category || 'Pantry & Staples').trim(),
            estimatedPrice: Math.round(estimatedPrice),
            priceMinINR: Math.round(priceMinINR),
            priceMaxINR: Math.round(priceMaxINR),
            catalogUnit: matched ? matched.unit : null,
            catalogBaseQuantity: matched ? matched.baseQuantity : null,
            unitPriceMinINR: matched ? matched.priceMinINR : null,
            unitPriceMaxINR: matched ? matched.priceMaxINR : null,
            shelfLife: item.shelfLife || matched?.shelfLife || '',
            isEstimate: matched ? false : true,
          };
        })
    : [];

  const mealPlan = Array.isArray(raw?.mealPlan)
    ? raw.mealPlan
        .filter((row) => row && row.day)
        .map((row) => ({
          day: String(row.day),
          breakfast: String(row.breakfast || '—'),
          lunch: String(row.lunch || '—'),
          dinner: String(row.dinner || '—'),
        }))
    : [];

  const parsedServings = Number(raw?.baseServings);
  const baseServings =
    Number.isInteger(parsedServings) && parsedServings > 0
      ? parsedServings
      : defaultPeople;

  return {
    type,
    title: typeof raw?.title === 'string' ? raw.title.trim() : '',
    baseServings,
    items,
    mealPlan,
    notes:
      typeof raw?.notes === 'string' && raw.notes.trim()
        ? raw.notes.trim()
        : 'Here is your grocery plan!',
  };
}

/**
 * POST /api/chat
 * Body: { messages: [{ role: 'user'|'assistant', content: string }], profile: { ... } }
 */
router.post('/chat', async (req, res) => {
  try {
    const { messages, profile = {} } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: 'Please provide a non-empty messages array.',
      });
    }

    // Keep only the last 10 messages as conversation context
    const recentMessages = messages
      .slice(-llmConfig.maxContextMessages)
      .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0);

    if (recentMessages.length === 0) {
      return res.status(400).json({
        error: 'Message content cannot be empty.',
      });
    }

    // Build retrieval query from the last 2 user messages so follow-ups keep context
    const recentUserText = recentMessages
      .filter((m) => m.role === 'user')
      .slice(-2)
      .map((m) => m.content)
      .join(' ');

    const retrievedCatalog = retrieveRelevantGroceries(recentUserText, profile, {
      ingredientLimit: 24,
      mealLimit: 10,
    });
    const systemInstruction = buildSystemPrompt({ profile, retrievedCatalog });

    const provider = getLLMProvider();
    const rawStructured = await provider.generateResponse({
      systemInstruction,
      messages: recentMessages,
    });

    const defaultPeople = Number(profile.people) > 0 ? Number(profile.people) : 2;
    const reply = normalizeStructuredReply(rawStructured, defaultPeople);

    return res.json({
      reply,
      meta: {
        provider: provider.name,
        model: provider.model,
        groundedIngredientsCount: retrievedCatalog.ingredients.length,
        groundedMealsCount: retrievedCatalog.meals.length,
        contextMessagesUsed: recentMessages.length,
      },
    });
  } catch (err) {
    console.error(`[Chat API Error] (${err?.code || 'ERROR'}): ${err?.message || err}`);

    const status = err?.status && Number.isInteger(err.status) ? err.status : 500;
    const message =
      err?.message || 'Unable to reach the AI grocery planner right now. Please try again.';

    return res.status(status).json({
      error: message,
      code: err?.code || 'LLM_ERROR',
    });
  }
});

export default router;
