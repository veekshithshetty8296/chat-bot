import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Minus,
  Plus,
  BookmarkPlus,
  Clock,
  ShoppingCart,
} from 'lucide-react';
import {
  calculateTotalCost,
  convertFromINR,
  evaluateBudget,
  formatCurrency,
  formatPriceRange,
  formatQuantityAndUnit,
  groupItemsByCategory,
  scaleItemsByPeople,
} from '../utils/calculations.js';
import {
  copyToClipboard,
  downloadTextFile,
  exportAsPDF,
  formatShoppingListAsText,
} from '../utils/exportUtils.js';

export default function ShoppingListCard({
  title = 'Shopping List',
  items = [],
  baseServings = 2,
  profile,
  onToggleItem,
  onSaveToMyList,
  onSaveSingleItem,
}) {
  const [servings, setServings] = useState(
    Number(profile?.people) > 0 ? Number(profile.people) : baseServings || 2
  );
  const [copied, setCopied] = useState(false);
  const [savedAll, setSavedAll] = useState(false);

  const currency = profile?.currency || 'INR';
  const units = profile?.units || 'metric';
  const budget = Number(profile?.budget) || 3000;

  // All arithmetic performed deterministically in code via calculations.js
  const scaledItems = scaleItemsByPeople(items, baseServings || 2, servings);
  const groups = groupItemsByCategory(scaledItems);
  const { displayTotal, displayMin, displayMax } = calculateTotalCost(scaledItems, { currency });
  const budgetStatus = evaluateBudget(displayTotal, budget);

  const buildTextPayload = () =>
    formatShoppingListAsText({
      title,
      items,
      baseServings: baseServings || 2,
      targetServings: servings,
      currency,
      units,
    });

  const handleCopy = async () => {
    await copyToClipboard(buildTextPayload());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'shopping-list';
    downloadTextFile(`${slug}.txt`, buildTextPayload());
  };

  const handleExportPdf = () => {
    exportAsPDF({ title, textContent: buildTextPayload() });
  };

  const handleSaveAll = () => {
    onSaveToMyList?.(scaledItems);
    setSavedAll(true);
    setTimeout(() => setSavedAll(false), 2000);
  };

  if (!items || items.length === 0) return null;

  return (
    <section className="structured-card shopping-card" aria-label={title}>
      <div className="card-header">
        <div className="card-title-wrap">
          <ShoppingCart size={18} className="card-icon" aria-hidden="true" />
          <div>
            <h3 className="card-title">{title || 'Recommended Shopping List'}</h3>
            <p className="card-subtitle">
              {items.length} items • Scaled in code for {servings}{' '}
              {servings === 1 ? 'person' : 'people'}
            </p>
          </div>
        </div>

        {/* Interactive serving scaler powered by calculations.js */}
        <div className="scaler-control" aria-label="Scale quantities by number of people">
          <span className="scaler-label">People:</span>
          <button
            type="button"
            className="scaler-btn"
            onClick={() => setServings((s) => Math.max(1, s - 1))}
            aria-label="Decrease people count"
          >
            <Minus size={13} />
          </button>
          <span className="scaler-value" aria-live="polite">
            {servings}
          </span>
          <button
            type="button"
            className="scaler-btn"
            onClick={() => setServings((s) => Math.min(20, s + 1))}
            aria-label="Increase people count"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* Budget Progress Bar */}
      <div className="budget-meter" aria-label="Budget summary">
        <div className="budget-meter-row">
          <span className="budget-total">
            Total:{' '}
            <strong>
              {displayMin !== displayMax
                ? formatPriceRange(displayMin, displayMax, currency)
                : formatCurrency(displayTotal, currency)}
            </strong>{' '}
            <span className="approx-label">(approximate)</span>
          </span>
          <span className={`budget-badge budget-badge--${budgetStatus.color}`}>
            {budgetStatus.isOverBudget
              ? `Over by ${formatCurrency(Math.abs(budgetStatus.remaining), currency)}`
              : `${formatCurrency(budgetStatus.remaining, currency)} left of ${formatCurrency(
                  budget,
                  currency
                )}`}
          </span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={Math.round(budgetStatus.percentage)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`progress-fill progress-fill--${budgetStatus.color}`}
            style={{ width: `${budgetStatus.clampedPercentage}%` }}
          />
        </div>
      </div>

      {/* Categorized Checklists */}
      <div className="category-groups">
        {groups.map((group) => (
          <div key={group.category} className="category-block">
            <h4 className="category-heading">{group.category}</h4>
            <ul className="shopping-items-list">
              {group.items.map((item) => {
                const displayMinPrice = convertFromINR(
                  item.priceMinINR ?? item.estimatedPrice,
                  currency
                );
                const displayMaxPrice = convertFromINR(
                  item.priceMaxINR ?? item.estimatedPrice,
                  currency
                );
                const hasUnitRate =
                  item.unitPriceMinINR && item.unitPriceMaxINR && item.catalogUnit;
                const unitLabel =
                  item.catalogBaseQuantity && item.catalogBaseQuantity !== 1
                    ? `/${item.catalogBaseQuantity}${item.catalogUnit}`
                    : `/${item.catalogUnit}`;
                const unitRateText = hasUnitRate
                  ? formatPriceRange(
                      convertFromINR(item.unitPriceMinINR, currency),
                      convertFromINR(item.unitPriceMaxINR, currency),
                      currency,
                      unitLabel
                    )
                  : null;
                const qtyText = formatQuantityAndUnit(item.quantity, item.unit, units);
                const checkboxId = `item-${title}-${item._index}-${item.name}`.replace(/\s+/g, '-');

                return (
                  <li
                    key={`${item.name}-${item._index}`}
                    className={`shopping-item ${item.checked ? 'shopping-item--checked' : ''}`}
                  >
                    <label className="item-checkbox-label" htmlFor={checkboxId}>
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={Boolean(item.checked)}
                        onChange={() => onToggleItem?.(item._index)}
                      />
                      <span className="item-main">
                        <span className="item-name">
                          {item.name}
                          {item.isEstimate ? (
                            <span className="estimate-tag" title="Estimated price outside local catalog">
                              (estimate)
                            </span>
                          ) : (
                            <span className="approx-label" title="Approximate Indian retail price range">
                              approximate
                            </span>
                          )}
                        </span>
                        <span className="item-meta">
                          <span>{qtyText}</span>
                          {unitRateText && (
                            <span className="unit-rate-badge">{unitRateText}</span>
                          )}
                          {item.shelfLife && (
                            <span className="shelf-life" title={`Shelf life: ${item.shelfLife}`}>
                              <Clock size={11} aria-hidden="true" />
                              {item.shelfLife}
                            </span>
                          )}
                        </span>
                      </span>
                    </label>

                    <div className="item-right">
                      <span className="item-price">
                        {formatPriceRange(displayMinPrice, displayMaxPrice, currency)}
                      </span>
                      {onSaveSingleItem && (
                        <button
                          type="button"
                          className="icon-mini-btn"
                          onClick={() => onSaveSingleItem(item)}
                          title={`Add ${item.name} to My Grocery List`}
                          aria-label={`Add ${item.name} to My Grocery List`}
                        >
                          <Plus size={14} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Card Actions */}
      <div className="card-actions">
        <button type="button" className="btn-secondary btn-sm" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy List'}</span>
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={handleDownloadTxt}>
          <Download size={14} />
          <span>TXT</span>
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={handleExportPdf}>
          <FileText size={14} />
          <span>PDF</span>
        </button>
        {onSaveToMyList && (
          <button
            type="button"
            className="btn-primary btn-sm push-right"
            onClick={handleSaveAll}
          >
            {savedAll ? <Check size={14} /> : <BookmarkPlus size={14} />}
            <span>{savedAll ? 'Saved to List!' : 'Save to My List'}</span>
          </button>
        )}
      </div>
    </section>
  );
}
