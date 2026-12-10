import React, { useCallback, useRef, useState } from 'react';
import { Send } from 'lucide-react';

export default function InputBar({ onSend, isLoading }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);

  const resizeTextarea = useCallback((el) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, []);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e) => {
    setText(e.target.value);
    resizeTextarea(e.target);
  };

  return (
    <div className="input-bar-container">
      <form className="input-bar" onSubmit={handleSubmit}>
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          rows={1}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Ask for a meal plan, budget list, egg substitute, or storage tip..."
          aria-label="Message Smart Grocery Planner Bot"
          disabled={isLoading}
        />

        <button
          type="submit"
          className="send-btn"
          disabled={!text.trim() || isLoading}
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </form>

      <p className="disclaimer-note">
        AI can make mistakes, verify prices • Metric (kg, g, L) &amp; INR defaults adjustable in Settings
      </p>
    </div>
  );
}
