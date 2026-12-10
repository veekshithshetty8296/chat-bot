import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ChatWindow from './components/ChatWindow.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useChat } from './hooks/useChat.js';
import { roundQuantity } from './utils/calculations.js';

const DEFAULT_PROFILE = {
  people: 2,
  diet: 'none',
  allergies: [],
  budget: 3000,
  currency: 'INR',
  units: 'metric',
};

const MOBILE_BREAKPOINT_PX = 768;

export default function App() {
  const [theme, setTheme] = useLocalStorage('sgpb_theme', 'light');
  const [profile, setProfile] = useLocalStorage('sgpb_profile', DEFAULT_PROFILE);
  const [savedList, setSavedList] = useLocalStorage('sgpb_saved_list', []);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useLocalStorage(
    'sgpb_sidebar_open',
    true
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    retryLastFailed,
    regenerateLastResponse,
    markTypingDone,
    toggleMessageItemCheck,
    clearChat,
  } = useChat();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleSidebar = useCallback(() => {
    if (window.innerWidth < MOBILE_BREAKPOINT_PX) {
      setIsMobileSidebarOpen((prev) => !prev);
    } else {
      setIsDesktopSidebarOpen((prev) => !prev);
    }
  }, [setIsDesktopSidebarOpen]);

  const openSidebar = useCallback(() => {
    if (window.innerWidth < MOBILE_BREAKPOINT_PX) {
      setIsMobileSidebarOpen(true);
    } else {
      setIsDesktopSidebarOpen(true);
    }
  }, [setIsDesktopSidebarOpen]);

  const closeSidebar = useCallback(() => {
    if (window.innerWidth < MOBILE_BREAKPOINT_PX) {
      setIsMobileSidebarOpen(false);
    } else {
      setIsDesktopSidebarOpen(false);
    }
  }, [setIsDesktopSidebarOpen]);

  // Keyboard shortcut: Ctrl+B (or Cmd+B) toggles sidebar; Escape closes mobile drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key === 'Escape' && isMobileSidebarOpen) {
        setIsMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar, isMobileSidebarOpen]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Merge one or more items into persistent "My Grocery List"
  const mergeItemsIntoSavedList = (incomingItems) => {
    setSavedList((prev) => {
      const updated = [...prev];
      for (const incoming of incomingItems) {
        const existingIndex = updated.findIndex(
          (item) =>
            item.name.toLowerCase() === incoming.name.toLowerCase() &&
            item.unit.toLowerCase() === (incoming.unit || '').toLowerCase()
        );

        if (existingIndex >= 0) {
          const existing = updated[existingIndex];
          updated[existingIndex] = {
            ...existing,
            quantity: roundQuantity(
              (Number(existing.quantity) || 0) + (Number(incoming.quantity) || 0),
              existing.unit
            ),
            estimatedPrice:
              (Number(existing.estimatedPrice) || 0) +
              (Number(incoming.estimatedPrice) || 0),
          };
        } else {
          updated.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: incoming.name,
            quantity: Number(incoming.quantity) || 1,
            unit: incoming.unit || 'pcs',
            category: incoming.category || 'Pantry & Condiments',
            estimatedPrice: Number(incoming.estimatedPrice) || 0,
            checked: false,
          });
        }
      }
      return updated;
    });
  };

  const handleToggleSavedItem = (index) => {
    setSavedList((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleUpdateSavedQty = (index, delta) => {
    setSavedList((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const currentQty = Number(item.quantity) || 1;
        const step =
          item.unit === 'g' || item.unit === 'ml'
            ? 100
            : item.unit === 'kg' || item.unit === 'L'
              ? 0.5
              : 1;
        const nextQty = Math.max(step, roundQuantity(currentQty + delta * step, item.unit));
        const ratio = currentQty > 0 ? nextQty / currentQty : 1;
        return {
          ...item,
          quantity: nextQty,
          estimatedPrice: Math.round((Number(item.estimatedPrice) || 0) * ratio),
        };
      })
    );
  };

  const handleRemoveSavedItem = (index) => {
    setSavedList((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClearCheckedSaved = () => {
    setSavedList((prev) => prev.filter((item) => !item.checked));
  };

  const handleClearAllSaved = () => {
    setSavedList([]);
  };

  return (
    <div className="app-shell">
      <Sidebar
        isDesktopOpen={isDesktopSidebarOpen}
        isOpenMobile={isMobileSidebarOpen}
        onClose={closeSidebar}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onNewChat={clearChat}
        onOpenSettings={() => setIsSettingsOpen(true)}
        profile={profile}
        savedList={savedList}
        onAddSavedItem={(item) => mergeItemsIntoSavedList([item])}
        onToggleSavedItem={handleToggleSavedItem}
        onUpdateSavedQty={handleUpdateSavedQty}
        onRemoveSavedItem={handleRemoveSavedItem}
        onClearCheckedSaved={handleClearCheckedSaved}
        onClearAllSaved={handleClearAllSaved}
      />

      <ChatWindow
        messages={messages}
        isLoading={isLoading}
        error={error}
        profile={profile}
        theme={theme}
        isDesktopSidebarOpen={isDesktopSidebarOpen}
        onToggleTheme={toggleTheme}
        onOpenSidebar={openSidebar}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSendMessage={(text) => sendMessage(text, profile)}
        onRetry={() => retryLastFailed(profile)}
        onRegenerate={() => regenerateLastResponse(profile)}
        onClearChat={clearChat}
        onTypingDone={markTypingDone}
        onToggleItem={toggleMessageItemCheck}
        onSaveToMyList={mergeItemsIntoSavedList}
        onSaveSingleItem={(item) => mergeItemsIntoSavedList([item])}
      />

      <SettingsPanel
        isOpen={isSettingsOpen}
        profile={profile}
        onSave={setProfile}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
