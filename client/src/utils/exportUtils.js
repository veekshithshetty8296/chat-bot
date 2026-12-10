import {
  calculateTotalCost,
  convertFromINR,
  formatCurrency,
  formatPriceRange,
  formatQuantityAndUnit,
  groupItemsByCategory,
  scaleItemsByPeople,
} from './calculations.js';

/**
 * Formats a shopping list (optionally scaled to `targetServings`) as clean plain text.
 */
export function formatShoppingListAsText({
  title = 'Smart Grocery Shopping List',
  items = [],
  baseServings = 2,
  targetServings = baseServings,
  currency = 'INR',
  units = 'metric',
}) {
  const scaled = scaleItemsByPeople(items, baseServings, targetServings);
  const groups = groupItemsByCategory(scaled);
  const { displayTotal, displayMin, displayMax } = calculateTotalCost(scaled, { currency });

  const lines = [
    title.toUpperCase(),
    `Servings: ${targetServings} ${targetServings === 1 ? 'person' : 'people'} | Currency: ${currency}`,
    '========================================',
    '',
  ];

  for (const group of groups) {
    lines.push(`[${group.category}]`);
    for (const item of group.items) {
      const box = item.checked ? '[x]' : '[ ]';
      const qtyStr = formatQuantityAndUnit(item.quantity, item.unit, units);
      const minDisplay = convertFromINR(item.priceMinINR ?? item.estimatedPrice, currency);
      const maxDisplay = convertFromINR(item.priceMaxINR ?? item.estimatedPrice, currency);
      const priceStr = formatPriceRange(minDisplay, maxDisplay, currency);
      const tag = item.isEstimate ? ' (estimate)' : ' (approximate)';
      lines.push(`  ${box} ${item.name} — ${qtyStr} (${priceStr}${tag})`);
    }
    lines.push('');
  }

  lines.push('----------------------------------------');
  const totalStr =
    displayMin !== displayMax
      ? formatPriceRange(displayMin, displayMax, currency)
      : formatCurrency(displayTotal, currency);
  lines.push(`Estimated Total: ${totalStr} (approximate)`);
  lines.push('Note: AI can make mistakes, verify prices.');
  return lines.join('\n');
}

/**
 * Formats a 7-day meal plan as readable text.
 */
export function formatMealPlanAsText({ title = 'Weekly Meal Plan', mealPlan = [], notes = '' }) {
  const lines = [
    title.toUpperCase(),
    '========================================',
    '',
  ];

  for (const day of mealPlan) {
    lines.push(`${day.day}:`);
    lines.push(`  Breakfast: ${day.breakfast}`);
    lines.push(`  Lunch:     ${day.lunch}`);
    lines.push(`  Dinner:    ${day.dinner}`);
    lines.push('');
  }

  if (notes) {
    lines.push('Notes:');
    lines.push(notes);
  }

  return lines.join('\n');
}

/**
 * Copies text to the clipboard with a fallback for restricted contexts.
 */
export async function copyToClipboard(text) {
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

/**
 * Downloads a plain-text file (.txt).
 */
export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports clean formatted content as a printable PDF via browser Print-to-PDF.
 */
export function exportAsPDF({ title = 'Smart Grocery Planner', textContent }) {
  const escaped = String(textContent || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const printWindow = window.open('', '_blank', 'width=820,height=720');
  if (!printWindow) {
    // Fallback if popup blocker prevents new window
    window.print();
    return;
  }

  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body {
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            padding: 32px;
            color: #1f2937;
            line-height: 1.6;
          }
          header {
            border-bottom: 2px solid #16a34a;
            padding-bottom: 12px;
            margin-bottom: 20px;
          }
          h1 {
            margin: 0;
            color: #15803d;
            font-size: 22px;
          }
          .meta {
            color: #6b7280;
            font-size: 12px;
            margin-top: 4px;
          }
          pre {
            white-space: pre-wrap;
            font-family: inherit;
            font-size: 14px;
            background: #f9fafb;
            padding: 16px;
            border-radius: 10px;
            border: 1px solid #e5e7eb;
          }
          footer {
            margin-top: 20px;
            font-size: 12px;
            color: #6b7280;
          }
        </style>
      </head>
      <body>
        <header>
          <h1>Smart Grocery Planner Bot — ${title}</h1>
          <div class="meta">Generated on ${new Date().toLocaleString()}</div>
        </header>
        <pre>${escaped}</pre>
        <footer>AI can make mistakes, verify prices.</footer>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 200);
}
