import { llmConfig } from '../config/llmConfig.js';
import { generateGeminiResponse } from './geminiProvider.js';

/**
 * Provider Factory
 * ----------------
 * Returns the active LLM provider based on `server/config/llmConfig.js`.
 * Adding a new provider (e.g. OpenAI, Anthropic, or local Ollama) only requires
 * implementing `generateResponse({ systemInstruction, messages })` and registering it here.
 */
export function getLLMProvider() {
  const providerName = (llmConfig.provider || 'gemini').toLowerCase();

  switch (providerName) {
    case 'gemini':
      return {
        name: 'gemini',
        model: llmConfig.model,
        generateResponse: generateGeminiResponse,
      };
    default:
      throw new Error(
        `Unsupported LLM_PROVIDER "${llmConfig.provider}" in llmConfig.js. Supported: "gemini".`
      );
  }
}
