import { FlaskConical, Landmark, Dna, HeartPulse, Layers3 } from "lucide-react";

// =========================================
// PTE ACADEMY - SHARED CATEGORY OPTIONS
// Reusable across Reading, Listening,
// Speaking, Writing and Admin pages.
// =========================================

// IMPORTANT:
// Keep category values identical to the
// categories stored in your Supabase database.

export const CATEGORY_OPTIONS = [
  {
    value: "SCIENCE & TECHNOLOGY",
    label: "Science & Technology",
    icon: FlaskConical,
  },
  {
    value: "HISTORY",
    label: "History",
    icon: Landmark,
  },
  {
    value: "BIOLOGY",
    label: "Biology",
    icon: Dna,
  },
  {
    value: "MEDICAL SCIENCE",
    label: "Medical Science",
    icon: HeartPulse,
  },
];

// =========================================
// ENRICH CATEGORY OPTIONS
// Add shared labels and icons to categories
// supplied by individual practice cards.
// Preserve question counts and other data.
// =========================================

export function enrichCategories(categories = []) {
  return categories.map((category) => {
    const known = CATEGORY_OPTIONS.find(
      (item) => item.value === category.value,
    );

    return {
      ...category,
      label: category.label || known?.label || category.value,

      icon: category.icon || known?.icon || Layers3,
    };
  });
}
