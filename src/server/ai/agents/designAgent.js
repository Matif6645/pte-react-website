import { filterIconsByStyle } from "../tools/iconStyleFilter.js";
// src/server/ai/agents/designAgent.js

import { generateWithOllama } from "../models/ollama.js";

import {
  searchMultipleKeywords,
  verifyIcon,
  APPROVED_COLLECTIONS,
} from "../tools/iconify.js";

/* =========================================
   PTE WEBSITE DESIGN CONTEXT
========================================= */

const DESIGN_CONTEXT = {
  website: "PTE Education Platform",
  primaryColor: "#530783",
  secondaryColor: "#7653E3",
  font: "Urbanist",
  style: "Modern, professional, educational",
};

/* =========================================
   GENERATE ICON SEARCH KEYWORDS
========================================= */

export async function generateIconKeywords({
  purpose,
  style = "professional",
}) {
  if (typeof purpose !== "string" || !purpose.trim()) {
    throw new Error("Icon purpose is required.");
  }

  const result = await generateWithOllama({
    system: `
You are a professional UI/UX design assistant
for a PTE education website.

Generate relevant icon search keywords.

Rules:
- Use short English keywords.
- Prefer one or two words.
- Convert abstract concepts into concrete visual objects.
- Reading means book, library, bookmark.
- Writing means pencil, pen, notebook.
- Speaking means microphone, speech, conversation.
- Listening means headphones, ear, audio.
- Environment means leaf, tree, globe.
- Technology means computer, chip, robot.
- Medical means heart, stethoscope, hospital.
- Avoid generic keywords such as practice or education.
- Avoid ambiguous action words such as open or read.
- Prefer searchable physical objects and symbols.
- Generate between 3 and 5 keywords.
- Do not invent icon identifiers.
- Return valid JSON only.

Required format:
{
  "keywords": ["keyword1", "keyword2", "keyword3"]
}
`,

    prompt: JSON.stringify({
      purpose: purpose.trim().slice(0, 500),
      style,
      website: DESIGN_CONTEXT,
    }),

    json: true,
    temperature: 0.2,
  });

  const rawKeywords = result.data?.keywords;

  const keywords = Array.isArray(rawKeywords)
    ? [
        ...new Set(
          rawKeywords
            .filter((word) => typeof word === "string")
            .map((word) => word.trim().slice(0, 100))
            .filter(Boolean),
        ),
      ].slice(0, 5)
    : [];

  if (!keywords.length) {
    keywords.push(purpose.trim().slice(0, 100));
  }

  return {
    keywords,
    usage: result.usage,
  };
}

/* =========================================
   AI ICON RECOMMENDATION
========================================= */

export async function recommendIcons({
  purpose,
  style = "professional",
  count = 4,
  collections = APPROVED_COLLECTIONS,
} = {}) {
  const startedAt = Date.now();

  if (typeof purpose !== "string" || !purpose.trim()) {
    throw new Error("Icon purpose is required.");
  }

  const safePurpose = purpose.trim().slice(0, 500);

  const safeStyle =
    typeof style === "string" ? style.slice(0, 100) : "professional";

  const safeCount = Math.min(Math.max(Math.floor(Number(count) || 4), 1), 10);

  /* STEP 1: Generate search keywords */

  const keywordResult = await generateIconKeywords({
    purpose: safePurpose,
    style: safeStyle,
  });

  /* STEP 2: Search real Iconify icons */

  const searchResult = await searchMultipleKeywords({
    keywords: keywordResult.keywords,
    limitPerKeyword: 12,
    collections,
  });

  const candidates = filterIconsByStyle(
    searchResult.icons,
    safeStyle
  ).slice(0, 40);

  if (!candidates.length) {
    return {
      success: false,
      purpose: safePurpose,
      keywords: keywordResult.keywords,
      recommendations: [],
      message: "No matching icons were found.",
    };
  }

  /* STEP 3: Prepare candidates for Qwen */

  const simplifiedCandidates = candidates.map((icon) => ({
    id: icon.id,
    name: icon.name,
    style: icon.style,
  }));

  /* STEP 4: AI selects suitable icons */

  const selection = await generateWithOllama({
    system: `
You are a professional UI/UX icon designer.

Select the most suitable icons for a
modern PTE education website.

Rules:
- Select ONLY from the supplied candidates.
- Never invent an icon identifier.
- Prioritise relevance and visual consistency.
- Provide a short reason for each selection.
- Return valid JSON only.

Required format:
{
  "recommendations": [
    {
      "id": "collection:icon-name",
      "reason": "Short explanation"
    }
  ]
}
`,

    prompt: JSON.stringify({
      purpose: safePurpose,
      preferredStyle: safeStyle,
      numberOfIcons: safeCount,
      website: DESIGN_CONTEXT,
      candidates: simplifiedCandidates,
    }),

    json: true,
    temperature: 0.1,
  });

  /* STEP 5: Validate AI selections */

  const candidateMap = new Map(candidates.map((icon) => [icon.id, icon]));

  const rawRecommendations = Array.isArray(selection.data?.recommendations)
    ? selection.data.recommendations
    : [];

  const recommendations = [];
  const usedIcons = new Set();

  for (const item of rawRecommendations) {
    if (recommendations.length >= safeCount) {
      break;
    }

    if (!item || typeof item.id !== "string") {
      continue;
    }

    if (!candidateMap.has(item.id) || usedIcons.has(item.id)) {
      continue;
    }

    const verified = await verifyIcon(item.id);

    if (!verified.valid) {
      continue;
    }

    usedIcons.add(item.id);

    recommendations.push({
      ...candidateMap.get(item.id),
      reason:
        typeof item.reason === "string"
          ? item.reason.slice(0, 300)
          : "Selected for its relevance.",
      verified: true,
      selectedBy: "qwen",
    });
  }

  /* STEP 6: Verified fallback icons */

  for (const candidate of candidates) {
    if (recommendations.length >= safeCount) {
      break;
    }

    if (usedIcons.has(candidate.id)) {
      continue;
    }

    const verified = await verifyIcon(candidate.id);

    if (!verified.valid) {
      continue;
    }

    usedIcons.add(candidate.id);

    recommendations.push({
      ...candidate,
      reason: "Alternative matching search result.",
      verified: true,
      selectedBy: "search-fallback",
    });
  }

  /* STEP 7: Return final result */

  return {
    success: recommendations.length > 0,

    agent: "design-agent",

    provider: "ollama",

    model: selection.model,

    purpose: safePurpose,

    style: safeStyle,

    keywords: keywordResult.keywords,

    totalCandidates: candidates.length,

    recommendations,

    searchErrors: searchResult.errors,

    designContext: DESIGN_CONTEXT,

    usage: {
      inputTokens:
        keywordResult.usage.inputTokens + selection.usage.inputTokens,

      outputTokens:
        keywordResult.usage.outputTokens + selection.usage.outputTokens,

      totalTokens:
        keywordResult.usage.totalTokens + selection.usage.totalTokens,
    },

    durationMs: Date.now() - startedAt,
  };
}

