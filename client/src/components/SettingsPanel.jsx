import React, { useEffect, useState } from 'react';
import { X, Plus, SlidersHorizontal } from 'lucide-react';

const DIET_OPTIONS = [
  { value: 'none', label: 'No restriction (Omnivore)' },
  { value: 'Vegetarian', label: 'Vegetarian' },
  { value: 'Vegan', label: 'Vegan (Plant-based)' },
  { value: 'Eggetarian', label: 'Eggetarian' },
  { value: 'Pescatarian', label: 'Pescatarian' },
  { value: 'Gluten-Free', label: 'Gluten-Free' },
  { value: 'Diabetic-Friendly', label: 'Diabetic-Friendly' },
  { value: 'Keto / Low-Carb', label: 'Keto / Low-Carb' },
];

const COMMON_ALLERGIES = [
  'Peanuts',
  'Tree Nuts',
  'Dairy',
  'Gluten',
  'Soy',
  'Eggs',
  'Fish',
];

export default function SettingsPanel({ isOpen, profile, onSave, onClose }) {
  const [draft, setDraft] = useState(profile);
  const [customAllergy, setCustomAllergy] = useState('');

  useEffect(() => {
    setDraft(profile);
  }, [profile, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleAllergy = (allergy) => {
    const exists = draft.allergies.some(
      (a) => a.toLowerCase() === allergy.toLowerCase()
    );
    const updated = exists
      ? draft.allergies.filter((a) => a.toLowerCase() !== allergy.toLowerCase())
      : [...draft.allergies, allergy];
    setDraft({ ...draft, allergies: updated });
  };

  const addCustomAllergy = () => {
    const trimmed = customAllergy.trim();
    if (!trimmed) return;
    if (!draft.allergies.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setDraft({ ...draft, allergies: [...draft.allergies, trimmed] });
    }
    setCustomAllergy('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...draft,
      people: Math.max(1, Math.min(20, Number(draft.people) || 2)),
      budget: Math.max(50, Number(draft.budget) || 3000),
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="settings-modal">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <SlidersHorizontal size={18} className="brand-leaf" aria-hidden="true" />
            <h2 id="settings-modal-title">Household Profile &amp; Preferences</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <form className="settings-form" onSubmit={handleSubmit}>
          <p className="settings-intro">
            These preferences are sent with every message so the bot respects your household size,
            dietary rules, allergies, and budget.
          </p>

          <div className="settings-grid">
            <label className="form-field">
              <span>Number of People</span>
              <input
                type="number"
                min="1"
                max="20"
                value={draft.people}
                onChange={(e) => setDraft({ ...draft, people: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Diet Type</span>
              <select
                value={draft.diet}
                onChange={(e) => setDraft({ ...draft, diet: e.target.value })}
              >
                {DIET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Weekly Budget</span>
              <input
                type="number"
                min="50"
                step="50"
                value={draft.budget}
                onChange={(e) => setDraft({ ...draft, budget: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Currency</span>
              <select
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
              >
                <option value="INR">INR (₹) — Default</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </label>

            <label className="form-field form-field--full">
              <span>Measurement Units</span>
              <div className="radio-row">
                <label className="radio-pill">
                  <input
                    type="radio"
                    name="units"
                    value="metric"
                    checked={draft.units === 'metric'}
                    onChange={() => setDraft({ ...draft, units: 'metric' })}
                  />
                  <span>Metric (kg, g, L) — Default</span>
                </label>
                <label className="radio-pill">
                  <input
                    type="radio"
                    name="units"
                    value="imperial"
                    checked={draft.units === 'imperial'}
                    onChange={() => setDraft({ ...draft, units: 'imperial' })}
                  />
                  <span>Imperial (lb, oz, fl oz)</span>
                </label>
              </div>
            </label>
          </div>

          <div className="form-field">
            <span>Allergies &amp; Strict Exclusions</span>
            <div className="allergy-chips">
              {COMMON_ALLERGIES.map((allergy) => {
                const active = draft.allergies.some(
                  (a) => a.toLowerCase() === allergy.toLowerCase()
                );
                return (
                  <button
                    key={allergy}
                    type="button"
                    className={`allergy-chip ${active ? 'allergy-chip--active' : ''}`}
                    onClick={() => toggleAllergy(allergy)}
                    aria-pressed={active}
                  >
                    {allergy}
                  </button>
                );
              })}

              {draft.allergies
                .filter(
                  (a) =>
                    !COMMON_ALLERGIES.some(
                      (common) => common.toLowerCase() === a.toLowerCase()
                    )
                )
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    className="allergy-chip allergy-chip--active"
                    onClick={() => toggleAllergy(custom)}
                    title="Click to remove"
                  >
                    {custom} ×
                  </button>
                ))}
            </div>

            <div className="custom-allergy-row">
              <input
                type="text"
                placeholder="Add another allergy (e.g. Sesame, Mustard)"
                value={customAllergy}
                onChange={(e) => setCustomAllergy(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomAllergy();
                  }
                }}
              />
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={addCustomAllergy}
              >
                <Plus size={14} />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
