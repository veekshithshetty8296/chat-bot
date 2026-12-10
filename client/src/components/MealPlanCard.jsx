import React, { useState } from 'react';
import { CalendarDays, Check, Copy, Download, FileText } from 'lucide-react';
import {
  copyToClipboard,
  downloadTextFile,
  exportAsPDF,
  formatMealPlanAsText,
} from '../utils/exportUtils.js';

export default function MealPlanCard({ title = '7-Day Meal Plan', mealPlan = [] }) {
  const [copied, setCopied] = useState(false);

  if (!mealPlan || mealPlan.length === 0) return null;

  const textPayload = formatMealPlanAsText({ title, mealPlan });

  const handleCopy = async () => {
    await copyToClipboard(textPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'meal-plan';
    downloadTextFile(`${slug}.txt`, textPayload);
  };

  const handleExportPdf = () => {
    exportAsPDF({ title, textContent: textPayload });
  };

  return (
    <section className="structured-card meal-plan-card" aria-label={title}>
      <div className="card-header">
        <div className="card-title-wrap">
          <CalendarDays size={18} className="card-icon card-icon--orange" aria-hidden="true" />
          <div>
            <h3 className="card-title">{title || 'Weekly Meal Plan'}</h3>
            <p className="card-subtitle">{mealPlan.length}-day Breakfast / Lunch / Dinner schedule</p>
          </div>
        </div>
      </div>

      <div className="meal-table-wrapper">
        <table className="meal-table">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Breakfast</th>
              <th scope="col">Lunch</th>
              <th scope="col">Dinner</th>
            </tr>
          </thead>
          <tbody>
            {mealPlan.map((row, idx) => (
              <tr key={`${row.day}-${idx}`}>
                <td className="meal-day-cell" data-label="Day">
                  {row.day}
                </td>
                <td data-label="Breakfast">{row.breakfast}</td>
                <td data-label="Lunch">{row.lunch}</td>
                <td data-label="Dinner">{row.dinner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card-actions">
        <button type="button" className="btn-secondary btn-sm" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy Menu'}</span>
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={handleDownloadTxt}>
          <Download size={14} />
          <span>TXT</span>
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={handleExportPdf}>
          <FileText size={14} />
          <span>PDF</span>
        </button>
      </div>
    </section>
  );
}
