// src/server/ai/tools/iconify.js

/* =========================================
   ICONIFY API CONNECTION
   Free icon search and retrieval engine
========================================= */

const ICONIFY_API = "https://api.iconify.design";

/* =========================================
   APPROVED ICON COLLECTIONS
========================================= */

export const ICON_COLLECTIONS = {
  ph: {
    name: "Phosphor Icons",
    style: "Professional / Duotone",
    license: "MIT",
  },

  lucide: {
    name: "Lucide Icons",
    style: "Outline",
    license: "ISC",
  },

  "fluent-emoji": {
    name: "Microsoft Fluent Emoji",
    style: "Colourful 3D",
    license: "MIT",
  },

  "fluent-emoji-flat": {
    name: "Microsoft Fluent Emoji Flat",
    style: "Colourful Flat",
    license: "MIT",
  },

  fluent: {
    name: "Microsoft Fluent UI",
    style: "Modern Interface",
    license: "MIT",
  },

  mdi: {
    name: "Material Design Icons",
    style: "Material Design",
    license: "Apache-2.0",
  },

  tabler: {
    name: "Tabler Icons",
    style: "Outline",
    license: "MIT",
  },

  solar: {
    name: "Solar Icons",
    style: "Bold / Duotone",
    license: "CC-BY-4.0",
  },
};

/* =========================================
   APPROVED COLLECTION PREFIXES
========================================= */

export const APPROVED_COLLECTIONS = Object.keys(ICON_COLLECTIONS);

/* =========================================
   INTERNAL API REQUEST
========================================= */

async function iconifyRequest(endpoint) {
  const response = await fetch(`${ICONIFY_API}${endpoint}`, {
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Iconify API request failed: ${response.status}`);
  }

  return response;
}

/* =========================================
   VALIDATE ICON IDENTIFIER
   Example: ph:book-open-duotone
========================================= */

export function validateIconName(iconName) {
  if (typeof iconName !== "string") {
    return false;
  }

  const parts = iconName.split(":");

  if (parts.length !== 2) {
    return false;
  }

  const [prefix, name] = parts;

  return APPROVED_COLLECTIONS.includes(prefix) && /^[a-z0-9-]+$/.test(name);
}

/* =========================================
   FORMAT ICON INFORMATION
========================================= */

function formatIcon(iconName) {
  const [prefix, name] = iconName.split(":");

  const collection = ICON_COLLECTIONS[prefix];

  return {
    id: iconName,

    name: name.replace(/-/g, " "),

    prefix,

    collection: collection.name,

    style: collection.style,

    license: collection.license,

    svgUrl: `${ICONIFY_API}/${prefix}/${name}.svg`,
  };
}

/* =========================================
   SEARCH REAL ICONS
========================================= */

export async function searchIcons({
  query,
  limit = 32,
  collections = APPROVED_COLLECTIONS,
} = {}) {
  if (typeof query !== "string" || !query.trim()) {
    throw new Error("An icon search query is required.");
  }

  const cleanQuery = query.trim().slice(0, 100);

  const safeLimit = Math.min(Math.max(Number(limit) || 32, 1), 100);

  if (!Array.isArray(collections)) {
    throw new Error("Collections must be an array.");
  }

  const allowedCollections = collections.filter((prefix) =>
    APPROVED_COLLECTIONS.includes(prefix),
  );

  if (!allowedCollections.length) {
    throw new Error("No approved icon collections selected.");
  }

  const params = new URLSearchParams({
    query: cleanQuery,
    limit: String(Math.max(32, safeLimit)),
    prefixes: allowedCollections.join(","),
  });

  const response = await iconifyRequest(`/search?${params.toString()}`);

  const data = await response.json();

  const icons = (data.icons || [])
    .filter(validateIconName)
    .filter((icon) => allowedCollections.includes(icon.split(":")[0]))
    .slice(0, safeLimit)
    .map(formatIcon);

  return {
    provider: "iconify",
    query: cleanQuery,
    total: icons.length,
    icons,
  };
}

/* =========================================
   RETRIEVE ACTUAL SVG ICON
========================================= */

export async function getIconSvg(iconName) {
  if (!validateIconName(iconName)) {
    throw new Error("Invalid or unapproved icon identifier.");
  }

  const [prefix, name] = iconName.split(":");

  const response = await iconifyRequest(`/${prefix}/${name}.svg`);

  const svg = await response.text();

  if (!svg.includes("<svg")) {
    throw new Error("Invalid SVG response.");
  }

  return {
    ...formatIcon(iconName),
    svg,
  };
}

/* =========================================
   CHECK IF AN ICON ACTUALLY EXISTS
   Prevents AI hallucinated icon names
========================================= */

export async function verifyIcon(iconName) {
  if (!validateIconName(iconName)) {
    return {
      valid: false,
      icon: iconName,
      reason: "Invalid or unapproved identifier",
    };
  }

  try {
    const result = await getIconSvg(iconName);

    return {
      valid: true,
      icon: result.id,
      collection: result.collection,
      style: result.style,
      license: result.license,
      svgUrl: result.svgUrl,
    };
  } catch (error) {
    return {
      valid: false,
      icon: iconName,
      reason: error.message,
    };
  }
}

/* =========================================
   SEARCH USING MULTIPLE AI KEYWORDS
========================================= */

export async function searchMultipleKeywords({
  keywords = [],
  limitPerKeyword = 16,
  collections = APPROVED_COLLECTIONS,
} = {}) {
  if (!Array.isArray(keywords)) {
    throw new Error("Keywords must be an array.");
  }

  const cleanKeywords = [
    ...new Set(
      keywords
        .filter((word) => typeof word === "string")
        .map((word) => word.trim())
        .filter(Boolean),
    ),
  ].slice(0, 5);

  if (!cleanKeywords.length) {
    throw new Error("At least one keyword is required.");
  }

  const results = await Promise.allSettled(
    cleanKeywords.map((query) =>
      searchIcons({
        query,
        limit: limitPerKeyword,
        collections,
      }),
    ),
  );

  const uniqueIcons = new Map();
  const errors = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      result.value.icons.forEach((icon) => {
        uniqueIcons.set(icon.id, icon);
      });
    } else {
      errors.push({
        keyword: cleanKeywords[index],
        error: result.reason?.message || "Search failed",
      });
    }
  });

  if (errors.length === cleanKeywords.length) {
    throw new Error("All Iconify searches failed.");
  }

  return {
    provider: "iconify",
    keywords: cleanKeywords,
    total: uniqueIcons.size,
    icons: [...uniqueIcons.values()],
    errors,
  };
}

/* =========================================
   GET AVAILABLE ICON COLLECTIONS
========================================= */

export function getIconCollections() {
  return Object.entries(ICON_COLLECTIONS).map(([prefix, details]) => ({
    prefix,
    ...details,
  }));
}

/* =========================================
   CHECK ICONIFY API STATUS
========================================= */

export async function checkIconifyStatus() {
  try {
    const response = await iconifyRequest("/search?query=book&limit=32");

    const data = await response.json();

    return {
      online: true,
      provider: "iconify",
      searchAvailable: Array.isArray(data.icons),
      approvedCollections: APPROVED_COLLECTIONS.length,
    };
  } catch (error) {
    return {
      online: false,
      provider: "iconify",
      error: error.message,
    };
  }
}
