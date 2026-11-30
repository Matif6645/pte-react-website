import { useMemo, useState, useEffect } from "react";
import { getSubcategoryConfig } from "./subcategoryConfig.js";
import "./SubcategoryFilter.css";

// ==========================================
// REUSABLE SUBCATEGORY FILTER
// Counts are derived from the complete question list.
// Sorts by count descending, then name ascending.
// The parent controls which questions are displayed.
// ==========================================
export default function SubcategoryFilter({
  questions = [],
  selectedCategory = "",
  selectedSubcategory,
  onSubcategoryChange,
}) {
  const [localSelection, setLocalSelection] = useState("All");

  useEffect(() => {
    setLocalSelection("All");
  }, [selectedCategory]);

  const { total, subcategories } = useMemo(() => {
    const counts = new Map();
    let totalCount = 0;
    // All Categories includes every question, not a literal database category.
    const isAll = !selectedCategory || selectedCategory === "all";
    for (const question of questions) {
      if (!isAll && question.category !== selectedCategory) continue;
      totalCount += 1;
      const name = String(
        question.subcategory || question.payload?.subcategory || "",
      ).trim();
      if (name && name !== "All") counts.set(name, (counts.get(name) || 0) + 1);
    }
    return {
      total: totalCount,
      subcategories: [...counts.entries()].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      ),
    };
  }, [questions, selectedCategory]);

  const active = selectedSubcategory ?? localSelection;
  if (subcategories.length === 0) return null;

  function select(name) {
    setLocalSelection(name);
    onSubcategoryChange?.(name);
  }

  return (
    <div
      className="subcategory_filter_scroll"
      aria-label="Question subcategories"
    >
      <div className="subcategory_filter_list">
        {[["All", total], ...subcategories].map(([name, count]) => {
          const config = getSubcategoryConfig(name);
          return (
            <button
              key={name}
              type="button"
              className={`subcategory_filter_chip ${active === name ? "is-active" : ""}`}
              data-category={name}
              aria-pressed={active === name}
              onClick={() => select(name)}
              style={{
                "--sub-color": config.color,
                "--sub-bg": config.background,
                "--sub-border": config.border,
              }}
            >
              <i className={config.icon} aria-hidden="true" />
              <span className="subcategory_filter_name">#{name}</span>
              <span className="subcategory_filter_count">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
