import React from 'react';
import {
  Sprout,
  MessageSquarePlus,
  SlidersHorizontal,
  PanelLeftClose,
} from 'lucide-react';
import SavedGroceryList from './SavedGroceryList.jsx';
import { formatCurrency } from '../utils/calculations.js';

export default function Sidebar({
  isDesktopOpen = true,
  isOpenMobile = false,
  onClose,
  onCloseMobile,
  onNewChat,
  onOpenSettings,
  profile,
  savedList,
  onAddSavedItem,
  onToggleSavedItem,
  onUpdateSavedQty,
  onRemoveSavedItem,
  onClearCheckedSaved,
  onClearAllSaved,
}) {
  return (
    <>
      {isOpenMobile && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isOpenMobile ? 'sidebar--open' : ''} ${
          !isDesktopOpen ? 'sidebar--desktop-closed' : ''
        }`}
        aria-label="Sidebar navigation and saved grocery list"
      >
        <div className="sidebar-inner">
          <div className="sidebar-top">
            <div className="brand-row">
              <div className="brand-logo">
                <Sprout size={20} />
              </div>
              <div className="brand-text">
                <div className="brand-name">Smart Grocery</div>
                <div className="brand-sub">Planner Bot</div>
              </div>
              <button
                type="button"
                className="icon-btn sidebar-close-btn"
                onClick={onClose}
                aria-label="Close sidebar"
                title="Close sidebar (Ctrl+B)"
              >
                <PanelLeftClose size={18} />
              </button>
            </div>

            <button
              type="button"
              className="new-chat-btn"
              onClick={() => {
                onNewChat();
                onCloseMobile();
              }}
            >
              <MessageSquarePlus size={17} />
              <span>New Chat</span>
            </button>
          </div>

          {/* Scrollable Saved Grocery List */}
          <div className="sidebar-middle">
            <SavedGroceryList
              items={savedList}
              profile={profile}
              onAddItem={onAddSavedItem}
              onToggleItem={onToggleSavedItem}
              onUpdateQty={onUpdateSavedQty}
              onRemoveItem={onRemoveSavedItem}
              onClearChecked={onClearCheckedSaved}
              onClearAll={onClearAllSaved}
            />
          </div>

          {/* Bottom Settings Card */}
          <div className="sidebar-bottom">
            <button
              type="button"
              className="settings-trigger-btn"
              onClick={() => {
                onOpenSettings();
                onCloseMobile();
              }}
            >
              <div className="settings-trigger-left">
                <SlidersHorizontal size={17} />
                <div>
                  <div className="settings-trigger-title">Profile &amp; Budget</div>
                  <div className="settings-trigger-sub">
                    {profile.people} ppl • {profile.diet === 'none' ? 'All diets' : profile.diet} •{' '}
                    {formatCurrency(profile.budget, profile.currency)}
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
