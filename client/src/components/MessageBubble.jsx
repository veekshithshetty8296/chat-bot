import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Sprout,
  User,
  Copy,
  Check,
  RefreshCw,
  Download,
  FileText,
} from 'lucide-react';
import ShoppingListCard from './ShoppingListCard.jsx';
import MealPlanCard from './MealPlanCard.jsx';
import {
  copyToClipboard,
  downloadTextFile,
  exportAsPDF,
  formatMealPlanAsText,
  formatShoppingListAsText,
} from '../utils/exportUtils.js';

export default function MessageBubble({
  message,
  isLastBotMessage,
  isLoading,
  profile,
  onTypingDone,
  onRegenerate,
  onToggleItem,
  onSaveToMyList,
  onSaveSingleItem,
}) {
  const isUser = message.role === 'user';
  const fullText = message.content || '';
  const shouldAnimate = !isUser && Boolean(message.animateTyping);

  const [visibleLength, setVisibleLength] = useState(
    shouldAnimate ? 0 : fullText.length
  );
  const [copied, setCopied] = useState(false);

  // Streaming-style typing animation for newly arrived bot messages
  useEffect(() => {
    if (!shouldAnimate) {
      setVisibleLength(fullText.length);
      return;
    }

    if (fullText.length === 0) {
      onTypingDone?.(message.id);
      return;
    }

    let index = 0;
    // Adaptive chunk size so long responses finish smoothly within ~1.2s
    const chunkSize = Math.max(2, Math.ceil(fullText.length / 55));
    const timer = setInterval(() => {
      index = Math.min(fullText.length, index + chunkSize);
      setVisibleLength(index);
      if (index >= fullText.length) {
        clearInterval(timer);
        onTypingDone?.(message.id);
      }
    }, 18);

    return () => clearInterval(timer);
  }, [shouldAnimate, fullText, message.id, onTypingDone]);

  const displayedText = shouldAnimate ? fullText.slice(0, visibleLength) : fullText;
  const isTypingInProgress = shouldAnimate && visibleLength < fullText.length;

  const structured = message.structured;
  const hasItems = Array.isArray(structured?.items) && structured.items.length > 0;
  const hasMealPlan = Array.isArray(structured?.mealPlan) && structured.mealPlan.length > 0;

  const buildFullExportText = () => {
    const parts = [];
    if (fullText) parts.push(fullText);
    if (hasMealPlan) {
      parts.push(
        formatMealPlanAsText({
          title: structured.title || 'Weekly Meal Plan',
          mealPlan: structured.mealPlan,
        })
      );
    }
    if (hasItems) {
      parts.push(
        formatShoppingListAsText({
          title: structured.title || 'Shopping List',
          items: structured.items,
          baseServings: structured.baseServings || profile?.people || 2,
          targetServings: profile?.people || structured.baseServings || 2,
          currency: profile?.currency || 'INR',
          units: profile?.units || 'metric',
        })
      );
    }
    return parts.join('\n\n');
  };

  const handleCopy = async () => {
    await copyToClipboard(buildFullExportText());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    downloadTextFile('grocery-planner-reply.txt', buildFullExportText());
  };

  const handleExportPdf = () => {
    exportAsPDF({
      title: structured?.title || 'Grocery Plan',
      textContent: buildFullExportText(),
    });
  };

  return (
    <article
      className={`message-row ${isUser ? 'message-row--user' : 'message-row--bot'}`}
      aria-label={isUser ? 'Your message' : 'Smart Grocery Planner Bot reply'}
    >
      {!isUser && (
        <div className="avatar avatar--bot" aria-hidden="true">
          <Sprout size={18} />
        </div>
      )}

      <div className={`bubble-column ${isUser ? 'bubble-column--user' : ''}`}>
        <div className={`message-bubble ${isUser ? 'message-bubble--user' : 'message-bubble--bot'}`}>
          {isUser ? (
            <p className="user-text">{fullText}</p>
          ) : (
            <div className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {displayedText}
              </ReactMarkdown>
              {isTypingInProgress && <span className="typing-cursor" aria-hidden="true" />}
            </div>
          )}
        </div>

        {/* Structured cards appear cleanly after typing animation completes */}
        {!isUser && !isTypingInProgress && hasMealPlan && (
          <MealPlanCard
            title={structured.title || '7-Day Meal Plan'}
            mealPlan={structured.mealPlan}
          />
        )}

        {!isUser && !isTypingInProgress && hasItems && (
          <ShoppingListCard
            title={structured.title || 'Shopping List'}
            items={structured.items}
            baseServings={structured.baseServings || profile?.people || 2}
            profile={profile}
            onToggleItem={(itemIndex) => onToggleItem?.(message.id, itemIndex)}
            onSaveToMyList={onSaveToMyList}
            onSaveSingleItem={onSaveSingleItem}
          />
        )}

        {/* Action toolbar on bot messages */}
        {!isUser && !isTypingInProgress && (
          <div className="message-actions">
            <button
              type="button"
              className="msg-action-btn"
              onClick={handleCopy}
              aria-label="Copy response"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              className="msg-action-btn"
              onClick={handleDownloadTxt}
              aria-label="Download as TXT"
            >
              <Download size={13} />
              <span>TXT</span>
            </button>

            <button
              type="button"
              className="msg-action-btn"
              onClick={handleExportPdf}
              aria-label="Export as PDF"
            >
              <FileText size={13} />
              <span>PDF</span>
            </button>

            {isLastBotMessage && (
              <button
                type="button"
                className="msg-action-btn"
                onClick={onRegenerate}
                disabled={isLoading}
                aria-label="Regenerate answer"
              >
                <RefreshCw size={13} />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="avatar avatar--user" aria-hidden="true">
          <User size={18} />
        </div>
      )}
    </article>
  );
}
