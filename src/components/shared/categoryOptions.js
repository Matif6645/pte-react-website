import {
  Layers3,
  FlaskConical,
  Landmark,
  Dna,
  HeartPulse,
  Palette,
  Leaf,
  Cpu,
  GraduationCap,
  Briefcase,
  Brain,
  Users,
  ChartNoAxesCombined,
  Globe,
  PawPrint,
  Languages,
  BookOpen,
  Music,
  Building2,
  Scale,
  Atom,
  Microscope,
  Sprout,
  CloudSun,
  Rocket,
  Calculator,
  Newspaper,
  Lightbulb,
  Factory,
  Map,
  Laptop,
  Utensils,
  Plane,
  Trophy,
  Wallet,
  Mountain,
  Droplets,
} from "lucide-react";

// =========================================
// PTE ACADEMY - SHARED CATEGORY OPTIONS
// Reusable across all practice pages.
// =========================================

export const CATEGORY_OPTIONS = [
  {
    value: "SCIENCE & TECHNOLOGY",
    label: "Science & Technology",
    icon: FlaskConical,
  },
  { value: "HISTORY", label: "History", icon: Landmark },
  { value: "BIOLOGY", label: "Biology", icon: Dna },
  { value: "MEDICAL SCIENCE", label: "Medical Science", icon: HeartPulse },
];

// =========================================
// CATEGORY ICON MAPPING
// Supports existing and future categories.
// =========================================

const CATEGORY_ICONS = {
  ALL: Layers3,
  "ALL CATEGORIES": Layers3,

  ARTS: Palette,
  ART: Palette,
  ENVIRONMENT: Leaf,
  SCIENCE: FlaskConical,
  TECHNOLOGY: Cpu,
  "SCIENCE & TECHNOLOGY": FlaskConical,
  EDUCATION: GraduationCap,
  HEALTH: HeartPulse,
  MEDICAL: HeartPulse,
  MEDICINE: HeartPulse,
  "MEDICAL SCIENCE": HeartPulse,

  BUSINESS: Briefcase,
  HISTORY: Landmark,
  PSYCHOLOGY: Brain,
  SOCIETY: Users,
  SOCIOLOGY: Users,
  SOCIAL: Users,
  "SOCIAL SCIENCE": Users,
  "SOCIAL SCIENCES": Users,

  ECONOMICS: ChartNoAxesCombined,
  ECONOMY: ChartNoAxesCombined,
  CULTURE: Globe,
  ANIMALS: PawPrint,
  LANGUAGE: Languages,
  LANGUAGES: Languages,
  LINGUISTICS: Languages,

  BIOLOGY: Dna,
  LITERATURE: BookOpen,
  MUSIC: Music,
  ARCHITECTURE: Building2,
  POLITICS: Landmark,
  LAW: Scale,
  PHYSICS: Atom,
  CHEMISTRY: FlaskConical,
  RESEARCH: Microscope,

  AGRICULTURE: Sprout,
  CLIMATE: CloudSun,
  WEATHER: CloudSun,
  SPACE: Rocket,
  ASTRONOMY: Rocket,
  MATHEMATICS: Calculator,
  MEDIA: Newspaper,
  COMMUNICATION: Newspaper,
  INNOVATION: Lightbulb,

  INDUSTRY: Factory,
  ENGINEERING: Factory,
  GEOGRAPHY: Map,
  COMPUTING: Laptop,
  FOOD: Utensils,
  TRAVEL: Plane,
  TRANSPORT: Plane,
  SPORTS: Trophy,
  FINANCE: Wallet,
  GEOLOGY: Mountain,
  WATER: Droplets,
  NATURE: Leaf,
  GENERAL: Layers3,
};

// =========================================
// NORMALIZE CATEGORY FOR ICON LOOKUP ONLY
// Never modify the actual database value.
// =========================================

function normalizeCategory(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

// =========================================
// GET CATEGORY ICON
// =========================================

export function getCategoryIcon(value) {
  const normalized = normalizeCategory(value);

  return CATEGORY_ICONS[normalized] || Layers3;
}

// =========================================
// ENRICH CATEGORY OPTIONS
// Preserve database values, labels,
// question counts and custom icons.
// =========================================

export function enrichCategories(categories = []) {
  return categories.map((category) => {
    const item = typeof category === "string" ? { value: category } : category;

    const normalized = normalizeCategory(item.value);

    const known = CATEGORY_OPTIONS.find(
      (option) => normalizeCategory(option.value) === normalized,
    );

    return {
      ...item,

      label: item.label || known?.label || item.value,

      icon: CATEGORY_ICONS[normalized] || known?.icon || item.icon || Layers3,
    };
  });
}



