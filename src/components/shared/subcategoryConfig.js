/* ==========================================
   SHARED SUBCATEGORY CONFIGURATION
   PTE Reading Practice

   - 48 subcategories
   - Filled Font Awesome icons
   - Topic-related colours
   - Reusable across practice pages
   - No JSX in this file
========================================== */

// Create a consistent colour configuration.
const palette = (icon, color, background, border) => ({
  icon,
  color,
  background,
  border,
});

// ==========================================
// SUBCATEGORY ICONS AND COLOURS
// ==========================================

export const SUBCATEGORY_CONFIG = {
  // GENERAL
  All: palette("fa-solid fa-layer-group", "#7653e3", "#f2edff", "#d9ccff"),

  // ========================================
  // SCIENCE
  // ========================================
  Technology: palette("fa-solid fa-microchip", "#2563eb", "#eff6ff", "#bfdbfe"),
  Physics: palette("fa-solid fa-atom", "#7c3aed", "#f4eeff", "#ddd0ff"),
  Biology: palette("fa-solid fa-dna", "#15803d", "#eaf7ed", "#bde3c6"),
  Engineering: palette("fa-solid fa-gears", "#b45309", "#fff4e5", "#f0d2a7"),
  Research: palette("fa-solid fa-flask", "#0f766e", "#e7f7f4", "#b4e4da"),

  // ========================================
  // ENVIRONMENT
  // ========================================
  Wildlife: palette("fa-solid fa-paw", "#a16207", "#fff4e5", "#f0d2a7"),
  Climate: palette("fa-solid fa-cloud-sun", "#e67e22", "#fff3e8", "#f7d5b7"),
  Conservation: palette(
    "fa-solid fa-seedling",
    "#278447",
    "#eaf7ed",
    "#bde3c6",
  ),
  Ecosystems: palette("fa-solid fa-tree", "#176b46", "#e7f4ec", "#b4dcc4"),
  Pollution: palette("fa-solid fa-smog", "#64748b", "#f1f5f9", "#cbd5e1"),
  Water: palette("fa-solid fa-droplet", "#0284c7", "#eaf7ff", "#b6e2f9"),
  Energy: palette("fa-solid fa-bolt", "#c18a00", "#fff9df", "#f3df8a"),

  // ========================================
  // EDUCATION
  // ========================================
  Learning: palette(
    "fa-solid fa-book-open-reader",
    "#2563eb",
    "#eff6ff",
    "#bfdbfe",
  ),
  Teaching: palette(
    "fa-solid fa-chalkboard-user",
    "#7c3aed",
    "#f5f0ff",
    "#ddd0ff",
  ),
  Language: palette("fa-solid fa-language", "#0d9488", "#ecfdf5", "#99f6e4"),
  Universities: palette(
    "fa-solid fa-building-columns",
    "#4338ca",
    "#eef2ff",
    "#c7d2fe",
  ),
  Schools: palette("fa-solid fa-school", "#d97706", "#fff7ed", "#fed7aa"),
  "Academic Skills": palette(
    "fa-solid fa-pen",
    "#be185d",
    "#fdf2f8",
    "#fbcfe8",
  ),

  // ========================================
  // BUSINESS
  // ========================================
  Economics: palette("fa-solid fa-chart-line", "#2563eb", "#eff6ff", "#bfdbfe"),
  Finance: palette("fa-solid fa-coins", "#b45309", "#fffbeb", "#fde68a"),
  Management: palette("fa-solid fa-briefcase", "#475569", "#f1f5f9", "#cbd5e1"),
  Marketing: palette("fa-solid fa-bullhorn", "#db2777", "#fdf2f8", "#fbcfe8"),
  Employment: palette("fa-solid fa-user-tie", "#0f766e", "#f0fdfa", "#99f6e4"),

  // ========================================
  // MEDICAL
  // ========================================
  Diseases: palette("fa-solid fa-virus", "#dc2626", "#fef2f2", "#fecaca"),
  Anatomy: palette("fa-solid fa-heart-pulse", "#e11d48", "#fff1f2", "#fecdd3"),
  Nutrition: palette(
    "fa-solid fa-apple-whole",
    "#16a34a",
    "#f0fdf4",
    "#bbf7d0",
  ),
  Fitness: palette("fa-solid fa-dumbbell", "#ea580c", "#fff7ed", "#fed7aa"),
  Healthcare: palette(
    "fa-solid fa-stethoscope",
    "#0284c7",
    "#f0f9ff",
    "#bae6fd",
  ),

  // ========================================
  // HISTORY
  // ========================================
  "Ancient History": palette(
    "fa-solid fa-landmark",
    "#92400e",
    "#fff7ed",
    "#fed7aa",
  ),
  Archaeology: palette("fa-solid fa-trowel", "#a16207", "#fefce8", "#fde68a"),
  Civilisations: palette("fa-solid fa-city", "#7c3aed", "#f5f3ff", "#ddd6fe"),
  Inventions: palette("fa-solid fa-lightbulb", "#ca8a04", "#fefce8", "#fef08a"),
  Heritage: palette("fa-solid fa-monument", "#b45309", "#fff7ed", "#fed7aa"),

  // ========================================
  // ARTS
  // ========================================
  Literature: palette("fa-solid fa-book", "#7c3aed", "#f5f3ff", "#ddd6fe"),
  "Visual Arts": palette(
    "fa-solid fa-palette",
    "#db2777",
    "#fdf2f8",
    "#fbcfe8",
  ),
  "Performing Arts": palette(
    "fa-solid fa-masks-theater",
    "#be123c",
    "#fff1f2",
    "#fecdd3",
  ),
  Architecture: palette(
    "fa-solid fa-building",
    "#475569",
    "#f1f5f9",
    "#cbd5e1",
  ),

  // ========================================
  // SOCIETY
  // ========================================
  Politics: palette("fa-solid fa-landmark", "#7c3aed", "#f5f3ff", "#ddd6fe"),
  Law: palette("fa-solid fa-scale-balanced", "#475569", "#f1f5f9", "#cbd5e1"),
  Culture: palette("fa-solid fa-earth-asia", "#db2777", "#fdf2f8", "#fbcfe8"),
  Housing: palette("fa-solid fa-house", "#d97706", "#fff7ed", "#fed7aa"),
  Population: palette(
    "fa-solid fa-people-group",
    "#2563eb",
    "#eff6ff",
    "#bfdbfe",
  ),
  Communities: palette("fa-solid fa-users", "#0f766e", "#f0fdfa", "#99f6e4"),

  // ========================================
  // PSYCHOLOGY
  // ========================================
  Behaviour: palette(
    "fa-solid fa-people-arrows",
    "#9333ea",
    "#faf5ff",
    "#e9d5ff",
  ),
  Cognition: palette("fa-solid fa-brain", "#7c3aed", "#f5f3ff", "#ddd6fe"),
  Emotions: palette("fa-solid fa-face-smile", "#db2777", "#fdf2f8", "#fbcfe8"),
  Intelligence: palette(
    "fa-solid fa-lightbulb",
    "#ca8a04",
    "#fefce8",
    "#fef08a",
  ),
  Development: palette("fa-solid fa-seedling", "#16a34a", "#f0fdf4", "#bbf7d0"),
};

// ==========================================
// GET CONFIGURATION BY SUBCATEGORY NAME
// Unknown categories receive default styling.
// ==========================================

export function getSubcategoryConfig(name) {
  return (
    SUBCATEGORY_CONFIG[name] || {
      icon: "fa-solid fa-tag",
      color: "#7653e3",
      background: "#f5f3ff",
      border: "#ddd6fe",
    }
  );
}

export default SUBCATEGORY_CONFIG;
