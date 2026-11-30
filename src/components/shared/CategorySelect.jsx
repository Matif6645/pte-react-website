import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search, Layers3 } from "lucide-react";
import { CATEGORY_OPTIONS, enrichCategories } from "./categoryOptions";
import "./CategorySelect.css";

// =========================================
// SHARED CATEGORY & QUESTION SET SELECTOR
// Reusable across all PTE practice pages.
// The parent controls the selected category.
//
// Supports:
// 1. Font Awesome class strings
// 2. Lucide React icon components
// 3. Default category icon
// =========================================

// =========================================
// CATEGORY ICON COMPONENT
//
// Font Awesome icons are CSS class strings.
// Lucide icons are React components.
//
// This helper supports both without causing
// React InvalidCharacterError.
// =========================================

function CategoryIcon({ icon, size = 19, className = "" }) {
  // Font Awesome icon passed as a string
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

  // Lucide React icon component
  const Icon = icon || Layers3;

  return <Icon size={size} className={className} aria-hidden="true" />;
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
  // Supports category strings or objects.
  // Preserves custom icons supplied by
  // PracticeShared.jsx.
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
  ).map((item) => {
    // Preserve the icon supplied by the parent.
    const original = categories.find((category) => {
      const categoryValue =
        typeof category === "string" ? category : category.value;

      return categoryValue === item.value;
    });

    const customIcon =
      typeof original === "object" && original !== null ? original.icon : null;

    return {
      ...item,
      icon: customIcon || item.icon || Layers3,
    };
  });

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
  //
  // Close when:
  // - User clicks outside
  // - User presses Escape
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
  //
  // Preserve existing filtering.
  // Close dropdown after selection.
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
      {/* =========================================
          CATEGORY SELECT BUTTON
      ========================================= */}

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
        {/* SELECTED CATEGORY ICON AND LABEL */}

        <span className="pte-category-trigger-label">
          <span className="pte-category-icon">
            <CategoryIcon icon={selected?.icon || Layers3} size={17} />
          </span>

          <span>{getDisplayLabel(selected)}</span>
        </span>

        {/* DROPDOWN ARROW */}

        <ChevronDown
          className={open ? "is-rotated" : ""}
          size={18}
          aria-hidden="true"
        />
      </button>

      {/* =========================================
          DROPDOWN MENU
      ========================================= */}

      {open && (
        <div className="pte-category-menu" id={listId}>
          {/* =========================================
              CATEGORY SEARCH
          ========================================= */}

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

          {/* =========================================
              CATEGORY OPTIONS LIST
          ========================================= */}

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
                    {/* CATEGORY ICON AND NAME */}

                    <span className="pte-category-option-name">
                      <span className="pte-category-icon">
                        <CategoryIcon icon={category.icon} size={17} />
                      </span>

                      <span>{getDisplayLabel(category)}</span>
                    </span>

                    {/* SELECTED CATEGORY CHECK */}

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
