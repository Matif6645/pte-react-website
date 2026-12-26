import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search, Layers3 } from "lucide-react";
import { CATEGORY_OPTIONS, enrichCategories } from "./categoryOptions";
import "./CategorySelect.css";

// =========================================
// SHARED CATEGORY & QUESTION SET SELECTOR
// =========================================

// =========================================
// CATEGORY COLOUR MAPPING
// =========================================

const CATEGORY_COLORS = {
  ALL: "#7653e3",
  "ALL CATEGORIES": "#7653e3",
  SCIENCE: "#2563eb",
  "SCIENCE & TECHNOLOGY": "#2563eb",
  EDUCATION: "#9333ea",
  BUSINESS: "#b45309",
  MEDICAL: "#dc2626",
  "MEDICAL SCIENCE": "#dc2626",
  MEDICINE: "#dc2626",
  HEALTH: "#dc2626",
  SOCIETY: "#0891b2",
  SOCIOLOGY: "#0891b2",
  ENVIRONMENT: "#16a34a",
  ARTS: "#db2777",
  ART: "#db2777",
  TECHNOLOGY: "#0284c7",
  HISTORY: "#92400e",
  BIOLOGY: "#059669",
  PSYCHOLOGY: "#7c3aed",
  ECONOMICS: "#15803d",
  ECONOMY: "#15803d",
  CULTURE: "#ea580c",
  LANGUAGE: "#4f46e5",
  LANGUAGES: "#4f46e5",
  ANIMALS: "#65a30d",
  GEOGRAPHY: "#0d9488",
  LITERATURE: "#be185d",
  PHYSICS: "#2563eb",
  CHEMISTRY: "#7c3aed",
  AGRICULTURE: "#4d7c0f",
  POLITICS: "#475569",
  LAW: "#334155",
  MUSIC: "#c026d3",
  NATURE: "#16a34a",
};

function getCategoryColor(value) {
  const normalized = String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();

  return CATEGORY_COLORS[normalized] || "#7653e3";
}

// =========================================
// CATEGORY ICON COMPONENT
// Supports Font Awesome and Lucide React.
// =========================================

function CategoryIcon({ icon, size = 19, className = "" }) {
  if (typeof icon === "string") {
    return (
      <i
        className={`${icon} ${className}`.trim()}
        style={{
          fontSize: size,
          width: size,
          height: size,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
    );
  }

  const Icon = icon || Layers3;

  return <Icon size={size} className={className} aria-hidden="true" />;
}

// =========================================
// COLOURED CATEGORY ICON
// =========================================

function ColoredCategoryIcon({ category }) {
  const color = getCategoryColor(category?.value);

  return (
    <span
      className="pte-category-icon"
      style={{
        "--category-color": color,
        "--category-background": `${color}15`,
      }}
    >
      <CategoryIcon icon={category?.icon || Layers3} size={18} />
    </span>
  );
}

// =========================================
// MAIN CATEGORY SELECT COMPONENT
// =========================================

export default function CategorySelect({
  value = "",
  onChange,
  categories = CATEGORY_OPTIONS,
  categoryCounts = {},
  placeholder = "Select Category & Question Set",
  showSearch = false,
  disabled = false,
  ariaLabel = "Select Category & Question Set",
  className = "",
}) {
  // =========================================
  // DROPDOWN STATE
  // =========================================

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  // =========================================
  // ELEMENT REFERENCES
  // =========================================

  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const triggerRef = useRef(null);

  const listId = useId();

  // =========================================
  // PREPARE CATEGORY OPTIONS
  //
  // Shared category icons have priority.
  // Preserve database values and counts.
  // =========================================

  const options = enrichCategories(
    categories.map((category) => {
      const item =
        typeof category === "string" ? { value: category } : category;

      return {
        ...item,
        count: categoryCounts[item.value] ?? item.count ?? null,
      };
    }),
  );

  // =========================================
  // CURRENT SELECTED CATEGORY
  // =========================================

  const selected = options.find((item) => item.value === value);

  // =========================================
  // FILTER CATEGORIES BY SEARCH
  // =========================================

  const visibleOptions = options.filter((item) =>
    String(item.label || item.value || "")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  // =========================================
  // CLOSE DROPDOWN
  // =========================================

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);

      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // =========================================
  // FOCUS SEARCH WHEN DROPDOWN OPENS
  // =========================================

  useEffect(() => {
    if (open && showSearch) {
      searchRef.current?.focus();
    }
  }, [open, showSearch]);

  // =========================================
  // SELECT CATEGORY
  // =========================================

  function choose(category) {
    onChange?.(category.value);

    setOpen(false);
    setSearch("");

    triggerRef.current?.focus();
  }

  // =========================================
  // DISPLAY CATEGORY AND QUESTION SET
  // =========================================

  function getDisplayLabel(category) {
    if (!category) {
      return placeholder;
    }

    const count = category.count;

    if (count == null) {
      return category.label;
    }

    return `${category.label} · Question Set (${count})`;
  }

  // =========================================
  // RENDER CATEGORY DROPDOWN
  // =========================================

  return (
    <div className={`pte-category-select ${className}`} ref={rootRef}>
      {/* CATEGORY SELECT BUTTON */}

      <button
        ref={triggerRef}
        type="button"
        className={`pte-category-trigger ${open ? "is-open" : ""}`}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => {
          setOpen((previous) => !previous);
          setSearch("");
        }}
      >
        <span className="pte-category-trigger-label">
          <ColoredCategoryIcon category={selected} />

          <span>{getDisplayLabel(selected)}</span>
        </span>

        <ChevronDown
          className={open ? "is-rotated" : ""}
          size={18}
          aria-hidden="true"
        />
      </button>

      {/* DROPDOWN MENU */}

      {open && (
        <div className="pte-category-menu" id={listId}>
          {/* CATEGORY SEARCH */}

          {showSearch && (
            <label className="pte-category-search">
              <Search size={17} aria-hidden="true" />

              <input
                ref={searchRef}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
              />
            </label>
          )}

          {/* CATEGORY OPTIONS LIST */}

          <div className="pte-category-options">
            {visibleOptions.length ? (
              visibleOptions.map((category) => {
                const isSelected = value === category.value;

                return (
                  <button
                    key={category.value}
                    type="button"
                    className={`pte-category-option ${
                      isSelected ? "is-selected" : ""
                    }`}
                    onClick={() => choose(category)}
                    aria-pressed={isSelected}
                  >
                    <span className="pte-category-option-name">
                      <ColoredCategoryIcon category={category} />

                      <span>{getDisplayLabel(category)}</span>
                    </span>

                    <span className="pte-category-option-end">
                      {isSelected && <Check size={16} aria-hidden="true" />}
                    </span>
                  </button>
                );
              })
            ) : (
              <p className="pte-category-empty">No categories found</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
