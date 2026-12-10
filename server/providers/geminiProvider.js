import { GoogleGenAI, Type } from '@google/genai';
import { llmConfig } from '../config/llmConfig.js';

/**
 * Structured JSON response schema enforced on Gemini.
 * Guarantees reliable rendering of shopping lists, 7-day meal plans, and text replies.
 */
export const GROCERY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    type: {
      type: Type.STRING,
      enum: ['shopping_list', 'meal_plan', 'text'],
      description:
        'Use "shopping_list" for grocery lists, "meal_plan" for weekly/multi-day menus, and "text" for advice, substitutions, clarifying questions, or off-topic refusals.',
    },
    title: {
      type: Type.STRING,
      description: 'Short descriptive title for a shopping list or meal plan.',
    },
    baseServings: {
      type: Type.INTEGER,
      description: 'Number of people the item quantities are calculated for.',
    },
    items: {
      type: Type.ARRAY,
      description: 'Structured grocery items. Empty array when type is "text".',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          unit: { type: Type.STRING },
          category: { type: Type.STRING },
          estimatedPrice: {
            type: Type.NUMBER,
            description: 'Midpoint estimated price in INR (numeric) for the listed quantity.',
          },
          priceMinINR: {
            type: Type.NUMBER,
            description: 'Minimum estimated price in INR (numeric) for the listed quantity.',
          },
          priceMaxINR: {
            type: Type.NUMBER,
            description: 'Maximum estimated price in INR (numeric) for the listed quantity.',
          },
          shelfLife: { type: Type.STRING },
          isEstimate: { type: Type.BOOLEAN },
        },
        required: ['name', 'quantity', 'unit', 'category', 'estimatedPrice'],
      },
    },
    mealPlan: {
      type: Type.ARRAY,
      description: '7-day meal table when type is "meal_plan". Empty array otherwise.',
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.STRING },
          breakfast: { type: Type.STRING },
          lunch: { type: Type.STRING },
          dinner: { type: Type.STRING },
        },
        required: ['day', 'breakfast', 'lunch', 'dinner'],
      },
    },
    notes: {
      type: Type.STRING,
      description: 'Helpful Markdown response text, assumptions, tips, or friendly 1-sentence off-topic refusal.',
    },
  },
  required: ['type', 'items', 'notes'],
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extracts a clean, human-readable error message from @google/genai SDK errors.
 */
function extractGeminiErrorDetails(err) {
  const status = Number(err?.status || err?.code) || null;
  let message = err?.message || String(err || 'Unknown Gemini API error');

  // @google/genai sometimes embeds JSON inside err.message
  try {
    if (message.trim().startsWith('{')) {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
    }
  } catch {
    // Keep original message
  }

  return { status, message };
}

function isRetryableError(err) {
  const { status, message } = extractGeminiErrorDetails(err);
  const msg = message.toLowerCase();
  return (
    status === 429 ||
    status === 500 ||
    status === 503 ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('rate limit') ||
    msg.includes('overloaded') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

/**
 * Maps any Gemini SDK error into a clear, user-facing Error with an explicit code & HTTP status.
 */
function classifyGeminiError(err) {
  const { status, message } = extractGeminiErrorDetails(err);
  const msgLower = message.toLowerCase();

  if (
    msgLower.includes('api key') ||
    msgLower.includes('api_key_invalid') ||
    status === 401 ||
    status === 403
  ) {
    const authErr = new Error(
      `API key invalid or unauthorized (${message}). Please verify GEMINI_API_KEY in server/.env.`
    );
    authErr.code = 'INVALID_API_KEY';
    authErr.status = 401;
    return authErr;
  }

  if (
    status === 404 ||
    msgLower.includes('not found') ||
    msgLower.includes('no longer available') ||
    msgLower.includes('not supported') ||
    msgLower.includes('models/')
  ) {
    const modelErr = new Error(
      `Model not available ("${llmConfig.model}"): ${message}`
    );
    modelErr.code = 'MODEL_NOT_AVAILABLE';
    modelErr.status = 404;
    return modelErr;
  }

  if (status === 429 || msgLower.includes('quota') || msgLower.includes('rate limit')) {
    const rateErr = new Error(
      `Gemini rate limit or quota reached: ${message}`
    );
    rateErr.code = 'RATE_LIMIT';
    rateErr.status = 429;
    return rateErr;
  }

  if (status === 400) {
    const badReqErr = new Error(`Gemini request rejected: ${message}`);
    badReqErr.code = 'BAD_REQUEST';
    badReqErr.status = 400;
    return badReqErr;
  }

  const wrapped = new Error(`Gemini API error: ${message}`);
  wrapped.code = err?.code || 'GEMINI_API_ERROR';
  wrapped.status = status && status >= 400 && status < 600 ? status : 502;
  return wrapped;
}

/**
 * Maps internal message history ({ role: 'user' | 'assistant', content: string })
 * into the Gemini SDK's `contents` format ({ role: 'user' | 'model', parts: [{ text }] }).
 */
function formatConversationHistory(messages) {
  return messages.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(msg.content || '') }],
  }));
}

/**
 * Generates a structured grocery planning response using Google Gemini.
 */
export async function generateGeminiResponse({ systemInstruction, messages }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error(
      'Server GEMINI_API_KEY is missing. Add your key to server/.env and restart the server.'
    );
    err.code = 'MISSING_API_KEY';
    err.status = 500;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  const contents = formatConversationHistory(messages);

  let lastError;
  for (let attempt = 1; attempt <= llmConfig.maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: llmConfig.model,
        contents,
        config: {
          systemInstruction,
          temperature: llmConfig.temperature,
          responseMimeType: 'application/json',
          responseSchema: GROCERY_RESPONSE_SCHEMA,
        },
      });

      const rawText = response?.text;
      if (!rawText) {
        throw new Error('Empty response received from Gemini API.');
      }

      // Parse structured JSON output
      const cleaned = rawText
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (err) {
      lastError = err;
      const details = extractGeminiErrorDetails(err);

      // Log the real Gemini error clearly in the server terminal
      console.error(
        `[Gemini Provider Error] (attempt ${attempt}/${llmConfig.maxRetries}, model=${llmConfig.model}, status=${details.status ?? 'unknown'}): ${details.message}`
      );

      // Don't retry permanent client/auth/model errors
      const classified = classifyGeminiError(err);
      if (
        classified.code === 'INVALID_API_KEY' ||
        classified.code === 'MODEL_NOT_AVAILABLE' ||
        classified.code === 'BAD_REQUEST'
      ) {
        throw classified;
      }

      if (attempt < llmConfig.maxRetries && isRetryableError(err)) {
        const delay = llmConfig.retryBaseDelayMs * Math.pow(2, attempt - 1);
        await sleep(delay);
        continue;
      }

      throw classified;
    }
  }

  throw classifyGeminiError(lastError);
}
