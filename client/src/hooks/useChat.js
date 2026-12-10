import { useState, useCallback, useRef } from 'react';
import { useLocalStorage } from './useLocalStorage.js';

const MAX_CONTEXT_MESSAGES = 10;

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Manages conversation history (last 10 messages sent as context),
 * API calls to the Render backend, error states, checkbox updates, and regeneration.
 */
export function useChat() {
  const [messages, setMessages] = useLocalStorage('sgpb_chat_history', []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState(null);
  const abortRef = useRef(null);

  const requestBotReply = useCallback(async (conversationForApi, profile) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    // Keep only the last 10 messages as conversation context
    const trimmedContext = conversationForApi
      .slice(-MAX_CONTEXT_MESSAGES)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const res = await fetch('https://chat-bot-f5pz.onrender.com/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: trimmedContext,
        profile,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data.reply;
  }, []);

  const sendMessage = useCallback(
    async (text, profile) => {
      const trimmed = String(text || '').trim();
      if (!trimmed || isLoading) return;

      setError(null);
      setLastFailedPrompt(null);

      const userMessage = {
        id: createId(),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      const nextMessages = [...messages, userMessage];
      setMessages(nextMessages);
      setIsLoading(true);

      try {
        const reply = await requestBotReply(nextMessages, profile);

        const botMessage = {
          id: createId(),
          role: 'assistant',
          content: reply.notes || '',
          structured: {
            ...reply,
            items: (reply.items || []).map((item) => ({
              ...item,
              checked: false,
            })),
          },
          animateTyping: true,
          timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, botMessage]);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Something went wrong while talking to the bot.');
        setLastFailedPrompt(trimmed);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, messages, requestBotReply, setMessages]
  );

  const retryLastFailed = useCallback(
    async (profile) => {
      if (!lastFailedPrompt || isLoading) return;
      setError(null);
      setIsLoading(true);

      try {
        const reply = await requestBotReply(messages, profile);
        const botMessage = {
          id: createId(),
          role: 'assistant',
          content: reply.notes || '',
          structured: {
            ...reply,
            items: (reply.items || []).map((item) => ({
              ...item,
              checked: false,
            })),
          },
          animateTyping: true,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, botMessage]);
        setLastFailedPrompt(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Retry failed. Please check your connection or API key.');
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, lastFailedPrompt, messages, requestBotReply, setMessages]
  );

  const regenerateLastResponse = useCallback(
    async (profile) => {
      if (isLoading || messages.length === 0) return;

      // Find the last user message
      let lastUserIndex = -1;
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === 'user') {
          lastUserIndex = i;
          break;
        }
      }
      if (lastUserIndex === -1) return;

      const baseMessages = messages.slice(0, lastUserIndex + 1);
      setMessages(baseMessages);
      setError(null);
      setIsLoading(true);

      try {
        const reply = await requestBotReply(baseMessages, profile);
        const botMessage = {
          id: createId(),
          role: 'assistant',
          content: reply.notes || '',
          structured: {
            ...reply,
            items: (reply.items || []).map((item) => ({
              ...item,
              checked: false,
            })),
          },
          animateTyping: true,
          timestamp: new Date().toISOString(),
        };
        setMessages([...baseMessages, botMessage]);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Could not regenerate response.');
        setLastFailedPrompt(baseMessages[lastUserIndex].content);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, messages, requestBotReply, setMessages]
  );

  const markTypingDone = useCallback(
    (messageId) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, animateTyping: false } : m))
      );
    },
    [setMessages]
  );

  const toggleMessageItemCheck = useCallback(
    (messageId, itemIndex) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId || !m.structured?.items) return m;
          const updatedItems = m.structured.items.map((item, idx) =>
            idx === itemIndex ? { ...item, checked: !item.checked } : item
          );
          return {
            ...m,
            structured: { ...m.structured, items: updatedItems },
          };
        })
      );
    },
    [setMessages]
  );

  const clearChat = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setMessages([]);
    setError(null);
    setLastFailedPrompt(null);
    setIsLoading(false);
  }, [setMessages]);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    retryLastFailed,
    regenerateLastResponse,
    markTypingDone,
    toggleMessageItemCheck,
    clearChat,
  };
}
