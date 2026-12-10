import React, { useState } from 'react';
import {
  ShoppingBag,
  Plus,
  Trash2,
  Check,
  Copy,
  Download,
  FileText,
  Minus,
} from 'lucide-react';
import {
  CURRENCY_CONFIG,
  calculateTotalCost,
  convertFromINR,
  evaluateBudget,
  formatCurrency,
  formatQuantityAndUnit,
} from '../utils/calculations.js';
import {
  copyToClipboard,
  downloadTextFile,
  exportAsPDF,
  formatShoppingListAsText,
} from '../utils/exportUtils.js';

const CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Dairy & Alternatives',
  'Grains & Pulses',
  'Proteins',
  'Spices & Oils',
  'Pantry & Condiments',
  'Beverages',
];

export default function SavedGroceryList({
  items,
  profile,
  onAddItem,
  onToggleItem,
  onUpdateQty,
  onRemoveItem,
  onClearChecked,
  onClearAll,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [category, setCategory] = useState('Vegetables');
  const [price, setPrice] = useState('50');
  const [copied, setCopied] = useState(false);

  const currency = profile?.currency || 'INR';
  const units = profile?.units || 'metric';
  const budget = Number(profile?.budget) || 3000;
  const currencyCfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;

  const { displayTotal } = calculateTotalCost(items, { currency });
  const budgetStatus = evaluateBudget(displayTotal, budget);
  const checkedCount = items.filter((i) => i.checked).length;

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const numericQty = Math.max(0.1, Number(quantity) || 1);
    const enteredPrice = Math.max(0, Number(price) || 0);
    // Convert entered display currency back to INR base storage
    const priceInINR = Math.round(enteredPrice / currencyCfg.rateFromINR);

    onAddItem({
      name: trimmedName,
      quantity: numericQty,
      unit: unit.trim() || 'pcs',
      category,
      estimatedPrice: priceInINR,
      checked: false,
    });

    setName('');
    setQuantity('1');
    setPrice('50');
    setShowAddForm(false);
  };

  const buildText = () =>
    formatShoppingListAsText({
      title: 'My Grocery List',
      items,
      baseServings: profile?.people || 2,
      targetServings: profile?.people || 2,
      currency,
      units,
    });

  const handleCopy = async () => {
    if (items.length === 0) return;
    await copyToClipboard(buildText());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="saved-list-section" aria-label="My Grocery List">
      <div className="saved-list-header">
        <div className="saved-list-title-wrap">
          <ShoppingBag size={16} aria-hidden="true" />
          <h2>My Grocery List</h2>
          <span className="count-badge">{items.length}</span>
        </div>

        <button
          type="button"
          className="icon-mini-btn icon-mini-btn--green"
          onClick={() => setShowAddForm((prev) => !prev)}
          aria-label="Add custom item to grocery list"
          title="Add custom item"
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Inline Add Item Form */}
      {showAddForm && (
        <form className="add-item-form" onSubmit={handleAddSubmit}>
          <input
            type="text"
            placeholder="Item name (e.g. Tomatoes)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            aria-label="New item name"
          />
          <div className="add-item-row">
            <input
              type="number"
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              aria-label="Quantity"
              placeholder="Qty"
            />
            <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Unit">
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="L">L</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
              <option value="dozen">dozen</option>
            </select>
            <input
              type="number"
              min="0"
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              aria-label={`Price in ${currency}`}
              placeholder={`Price (${currencyCfg.symbol})`}
            />
          </div>
          <div className="add-item-row">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Category"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-primary btn-xs">
              Add
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="saved-list-empty">
          No saved items yet. Click <strong>Save to My List</strong> on any bot shopping list or{' '}
          <strong>+</strong> above to add items.
        </p>
      ) : (
        <>
          {/* Mini Budget Bar */}
          <div className="saved-budget-summary">
            <div className="saved-budget-row">
              <span>Est. Total</span>
              <strong>{formatCurrency(displayTotal, currency)}</strong>
            </div>
            <div className="progress-track progress-track--thin">
              <div
                className={`progress-fill progress-fill--${budgetStatus.color}`}
                style={{ width: `${budgetStatus.clampedPercentage}%` }}
              />
            </div>
          </div>

          <ul className="saved-items-ul">
            {items.map((item, idx) => {
              const displayPrice = convertFromINR(item.estimatedPrice, currency);
              return (
                <li
                  key={item.id || `${item.name}-${idx}`}
                  className={`saved-item-li ${item.checked ? 'saved-item-li--checked' : ''}`}
                >
                  <label className="saved-item-check">
                    <input
                      type="checkbox"
                      checked={Boolean(item.checked)}
                      onChange={() => onToggleItem(idx)}
                      aria-label={`Mark ${item.name} as ${item.checked ? 'unchecked' : 'checked'}`}
                    />
                    <div className="saved-item-info">
                      <span className="saved-item-name">{item.name}</span>
                      <span className="saved-item-sub">
                        {formatQuantityAndUnit(item.quantity, item.unit, units)} •{' '}
                        {formatCurrency(displayPrice, currency)}
                      </span>
                    </div>
                  </label>

                  <div className="saved-item-controls">
                    <button
                      type="button"
                      className="qty-step-btn"
                      onClick={() => onUpdateQty(idx, -1)}
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      <Minus size={11} />
                    </button>
                    <button
                      type="button"
                      className="qty-step-btn"
                      onClick={() => onUpdateQty(idx, 1)}
                      aria-label={`Increase ${item.name} quantity`}
                    >
                      <Plus size={11} />
                    </button>
                    <button
                      type="button"
                      className="qty-step-btn qty-step-btn--danger"
                      onClick={() => onRemoveItem(idx)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="saved-list-footer">
            <div className="saved-export-row">
              <button
                type="button"
                className="btn-secondary btn-xs"
                onClick={handleCopy}
                title="Copy My Grocery List"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                className="btn-secondary btn-xs"
                onClick={() => downloadTextFile('my-grocery-list.txt', buildText())}
                title="Download as TXT"
              >
                <Download size={12} />
                <span>TXT</span>
              </button>
              <button
                type="button"
                className="btn-secondary btn-xs"
                onClick={() => exportAsPDF({ title: 'My Grocery List', textContent: buildText() })}
                title="Export as PDF"
              >
                <FileText size={12} />
                <span>PDF</span>
              </button>
            </div>

            <div className="saved-clear-row">
              {checkedCount > 0 && (
                <button type="button" className="text-link-btn" onClick={onClearChecked}>
                  Clear checked ({checkedCount})
                </button>
              )}
              <button type="button" className="text-link-btn text-link-btn--danger" onClick={onClearAll}>
                Clear all
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
