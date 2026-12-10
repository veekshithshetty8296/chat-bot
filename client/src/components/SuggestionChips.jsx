import React from 'react';
import { Sparkles } from 'lucide-react';

export const QUICK_SUGGESTIONS = [
  'Plan a weekly vegetarian menu',
  'Budget list for 4 people under ₹3000',
  'Healthy breakfast ideas',
  'Substitute for eggs',
  'How to store vegetables longer',
  'Reduce food waste',
];

export default function SuggestionChips({ onSelect, disabled = false, compact = false }) {
  return (
    <div
      className={`suggestion-chips ${compact ? 'suggestion-chips--compact' : ''}`}
      role="group"
      aria-label="Quick action suggestions"
    >
      {QUICK_SUGGESTIONS.map((prompt) => (
        <button
          key={prompt}
          type="button"
          className="chip-btn"
          onClick={() => onSelect(prompt)}
          disabled={disabled}
        >
          <Sparkles size={14} className="chip-icon" aria-hidden="true" />
          <span>{prompt}</span>
        </button>
      ))}
    </div>
  );
}
