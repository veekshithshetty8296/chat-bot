/**
 * Central LLM Provider Configuration
 * ----------------------------------
 * Single place to swap the AI provider, model, temperature, or retry policy.
 * To switch providers or update the model name across the entire app,
 * edit `DEFAULT_GEMINI_MODEL` / `provider` here (or set optional `GEMINI_MODEL` in server/.env).
 */

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const llmConfig = {
  // Active provider identifier: 'gemini' (default)
  provider: process.env.LLM_PROVIDER || 'gemini',

  // Single source of truth for the Gemini model name (optional GEMINI_MODEL override in .env)
  model: process.env.GEMINI_MODEL || process.env.LLM_MODEL || DEFAULT_GEMINI_MODEL,

  // Low temperature (0.3) keeps grocery lists, prices, and dietary rules factual & consistent
  temperature: Number(process.env.LLM_TEMPERATURE ?? 0.3),

  // Maximum number of recent messages retained for conversation context
  maxContextMessages: 10,

  // Retry settings for transient API / rate-limit errors
  maxRetries: 3,
  retryBaseDelayMs: 800,
};

/**
 * Exchange rates relative to 1 INR for deterministic currency display.
 * All grounded catalog prices are stored in INR and converted in code.
 */
export const CURRENCY_RATES_FROM_INR = {
  INR: { symbol: '₹', rate: 1, label: 'INR (₹)' },
  USD: { symbol: '$', rate: 0.012, label: 'USD ($)' },
  EUR: { symbol: '€', rate: 0.011, label: 'EUR (€)' },
  GBP: { symbol: '£', rate: 0.0095, label: 'GBP (£)' },
};
