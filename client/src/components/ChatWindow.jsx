import React, { useEffect, useRef } from 'react';
import {
  PanelLeftOpen,
  Moon,
  Sun,
  Trash2,
  Sprout,
  AlertTriangle,
  RefreshCw,
  SlidersHorizontal,
  ShieldCheck,
  Calculator,
  Leaf,
} from 'lucide-react';
import SuggestionChips from './SuggestionChips.jsx';
import MessageBubble from './MessageBubble.jsx';
import InputBar from './InputBar.jsx';
import { formatCurrency } from '../utils/calculations.js';

export default function ChatWindow({
  messages,
  isLoading,
  error,
  profile,
  theme,
  isDesktopSidebarOpen = true,
  onToggleTheme,
  onOpenSidebar,
  onOpenSettings,
  onSendMessage,
  onRetry,
  onRegenerate,
  onClearChat,
  onTypingDone,
  onToggleItem,
  onSaveToMyList,
  onSaveSingleItem,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, error]);

  // Identify latest assistant message for Regenerate button
  let lastBotId = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'assistant') {
      lastBotId = messages[i].id;
      break;
    }
  }

  const dietLabel = profile.diet && profile.diet !== 'none' ? profile.diet : 'All Diets';
  const allergyText =
    profile.allergies?.length > 0 ? `${profile.allergies.length} allergy filter(s)` : 'No allergies';

  return (
    <main className="chat-main">
      {/* Top Header */}
      <header className="chat-header">
        <div className="chat-header-left">
          <button
            type="button"
            className={`icon-btn sidebar-open-btn ${
              isDesktopSidebarOpen ? 'sidebar-open-btn--desktop-hidden' : ''
            }`}
            onClick={onOpenSidebar}
            aria-label="Open sidebar"
            title="Open sidebar (Ctrl+B)"
          >
            <PanelLeftOpen size={18} />
          </button>

          <div className="header-brand-mobile">
            <Sprout size={18} className="brand-leaf" aria-hidden="true" />
            <span>Smart Grocery Planner</span>
          </div>

          <button
            type="button"
            className="profile-pills"
            onClick={onOpenSettings}
            title="Click to edit household profile & budget"
            aria-label="Edit household profile settings"
          >
            <span className="pill">{profile.people} {profile.people === 1 ? 'person' : 'people'}</span>
            <span className="pill">{dietLabel}</span>
            <span className="pill pill--accent">
              {formatCurrency(profile.budget, profile.currency)}/wk
            </span>
            {profile.allergies?.length > 0 && (
              <span className="pill pill--warn">{allergyText}</span>
            )}
            <SlidersHorizontal size={13} className="pill-edit-icon" aria-hidden="true" />
          </button>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={onClearChat}
              aria-label="Clear chat history"
            >
              <Trash2 size={14} />
              <span className="hide-xs">Clear Chat</span>
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Chat Area */}
      <div className="chat-scroll-area" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <div className="welcome-screen">
            <div className="welcome-badge">
              <Sprout size={32} />
            </div>
            <h1 className="welcome-title">Smart Grocery Planner Bot</h1>
            <p className="welcome-tagline">
              Your AI kitchen &amp; grocery assistant for weekly menus, budget-checked shopping lists,
              smart substitutions, and zero food waste.
            </p>

            <div className="welcome-highlights">
              <div className="highlight-item">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Allergy &amp; diet-safe</span>
              </div>
              <div className="highlight-item">
                <Calculator size={16} aria-hidden="true" />
                <span>Code-verified budgets</span>
              </div>
              <div className="highlight-item">
                <Leaf size={16} aria-hidden="true" />
                <span>Storage &amp; waste tips</span>
              </div>
            </div>

            <div className="welcome-chips-box">
              <p className="welcome-prompt-label">Try a quick prompt:</p>
              <SuggestionChips onSelect={onSendMessage} disabled={isLoading} />
            </div>
          </div>
        ) : (
          <div className="messages-container">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isLastBotMessage={msg.id === lastBotId}
                isLoading={isLoading}
                profile={profile}
                onTypingDone={onTypingDone}
                onRegenerate={onRegenerate}
                onToggleItem={onToggleItem}
                onSaveToMyList={onSaveToMyList}
                onSaveSingleItem={onSaveSingleItem}
              />
            ))}

            {/* Typing Indicator + Skeleton Loader while waiting for API */}
            {isLoading && (
              <div className="message-row message-row--bot" aria-label="Bot is thinking">
                <div className="avatar avatar--bot" aria-hidden="true">
                  <Sprout size={18} />
                </div>
                <div className="bubble-column">
                  <div className="message-bubble message-bubble--bot skeleton-bubble">
                    <div className="typing-dots">
                      <span />
                      <span />
                      <span />
                      <span className="typing-label">Planning your groceries...</span>
                    </div>
                    <div className="skeleton-line skeleton-line--lg" />
                    <div className="skeleton-line skeleton-line--md" />
                    <div className="skeleton-line skeleton-line--sm" />
                  </div>
                </div>
              </div>
            )}

            {/* Friendly Error Banner */}
            {error && (
              <div className="error-banner" role="alert">
                <AlertTriangle size={18} className="error-icon" aria-hidden="true" />
                <div className="error-body">
                  <strong>Could not complete your request</strong>
                  <p>{error}</p>
                </div>
                <button type="button" className="btn-primary btn-sm" onClick={onRetry}>
                  <RefreshCw size={14} />
                  <span>Retry</span>
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Compact Quick Suggestions Strip when conversation is active */}
      {messages.length > 0 && (
        <div className="compact-chips-strip">
          <SuggestionChips onSelect={onSendMessage} disabled={isLoading} compact />
        </div>
      )}

      {/* Sticky Bottom Input */}
      <InputBar onSend={onSendMessage} isLoading={isLoading} />
    </main>
  );
}
