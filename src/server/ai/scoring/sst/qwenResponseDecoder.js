import { validateScore } from "./sstRubric.js";

// ==========================================
// QWEN COMPACT RESPONSE DECODER
// Version: 1.1.0
// Safe score validation
// ==========================================

// ==========================================
// 1. SAFE SCORE VALIDATION
// ==========================================

function safeValidateScore(criterion, value) {
  if (!Number.isInteger(value)) {
    return null;
  }

  try {
    return validateScore(criterion, value);
  } catch {
    return null;
  }
}

const CATEGORIES = Object.freeze({
  G: "grammar",
  S: "spelling",
  V: "vocabulary",
  P: "punctuation",
});

// ==========================================
// 2. EXPLANATION LIBRARY
// ==========================================

const RULES = Object.freeze({
  SVA: {
    category: "grammar",
    grammarCategory: "subject_verb_agreement",
    explanation: "The verb must agree with its subject in person and number.",
  },

  MODAL: {
    category: "grammar",
    grammarCategory: "modal_verb",
    explanation:
      "Use the base form of a verb after a modal verb such as can, should or must.",
  },

  TENSE: {
    category: "grammar",
    grammarCategory: "verb_tense",
    explanation:
      "Check whether the verb tense matches the intended time and context.",
  },

  ARTICLE: {
    category: "grammar",
    grammarCategory: "article",
    explanation: "Check the use of articles such as a, an and the.",
  },

  FORM: {
    category: "grammar",
    grammarCategory: "word_form",
    explanation:
      "Check whether the word has the grammatical form required by the sentence.",
  },

  NUMBER: {
    category: "grammar",
    grammarCategory: "noun_number",
    explanation: "Check whether the noun should be singular or plural.",
  },

  PREP: {
    category: "grammar",
    grammarCategory: "preposition",
    explanation:
      "Check whether the preposition is appropriate in this context.",
  },

  AUX: {
    category: "grammar",
    grammarCategory: "auxiliary_verb",
    explanation: "Check the auxiliary verb and the form of the main verb.",
  },

  ORDER: {
    category: "grammar",
    grammarCategory: "word_order",
    explanation: "Check the grammatical order of the words.",
  },

  SPELL: {
    category: "spelling",
    grammarCategory: null,
    explanation: "Check the spelling of this word.",
  },

  WORD: {
    category: "vocabulary",
    grammarCategory: null,
    explanation: "Check whether this word expresses the intended meaning.",
  },

  COLLOC: {
    category: "vocabulary",
    grammarCategory: null,
    explanation: "Check whether these words naturally occur together.",
  },

  PUNCT: {
    category: "punctuation",
    grammarCategory: null,
    explanation: "Check the punctuation in this part of the sentence.",
  },
});

const DEFAULT_EXPLANATIONS = Object.freeze({
  grammar: "Check the grammar in this context.",

  spelling: "Check the spelling of this word.",

  vocabulary: "Check the suitability of this word.",

  punctuation: "Check the punctuation.",
});

// ==========================================
// 3. FIND EXACT TEXT LOCATION
// ==========================================

function isWordCharacter(character) {
  return Boolean(character && /[\p{L}\p{N}\p{M}_'’-]/u.test(character));
}

function findUniqueLocation(text, original) {
  const locations = [];

  let start = 0;

  while (start < text.length) {
    const offset = text.indexOf(original, start);

    if (offset === -1) {
      break;
    }

    const endOffset = offset + original.length;

    const before = Array.from(text.slice(0, offset)).at(-1);

    const after = Array.from(text.slice(endOffset))[0];

    const first = Array.from(original)[0];

    const last = Array.from(original).at(-1);

    const invalidStart = isWordCharacter(first) && isWordCharacter(before);

    const invalidEnd = isWordCharacter(last) && isWordCharacter(after);

    if (!invalidStart && !invalidEnd) {
      locations.push({
        offset,
        endOffset,
      });
    }

    start = offset + 1;
  }

  return locations.length === 1 ? locations[0] : null;
}

// ==========================================
// 4. DECODE COMPACT ERRORS
// ==========================================

export function decodeCompactErrors(errors, studentAnswer) {
  if (!Array.isArray(errors)) {
    throw new Error("Invalid compact errors array.");
  }

  if (typeof studentAnswer !== "string" || !studentAnswer.trim()) {
    throw new Error("Student answer is required.");
  }

  const results = [];

  const seen = new Set();

  let rejectedCount = 0;

  const rejectionReasons = [];

  let recoveredCount = 0;

  let ruleConflictCount = 0;

  let missingRuleCount = 0;

  function reject(reason) {
    rejectedCount++;
    rejectionReasons.push(reason);
  }

  let categoryAdjustedCount = 0;

  let duplicatesRemoved = 0;

  for (const item of errors) {
    let categoryCode;
    let original;
    let correction;
    let ruleCode;
    let recovered = false;

    if (
      Array.isArray(item) &&
      (item.length === 3 || item.length === 4)
    ) {
      [categoryCode, original, correction, ruleCode] = item;
      recovered = item.length === 3;
    } else if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      Object.hasOwn(item, "category") &&
      Object.hasOwn(item, "original") &&
      Object.hasOwn(item, "correction")
    ) {
      categoryCode = item.category;
      original = item.original;
      correction = item.correction;
      ruleCode = item.rule;
    } else {
      reject("invalid_entry_structure");
      continue;
    }

    if (
      typeof categoryCode !== "string" ||
      !Object.hasOwn(CATEGORIES, categoryCode) ||
      typeof original !== "string" ||
      typeof correction !== "string" ||
      !original.trim() ||
      !correction.trim() ||
      original === correction ||
      original.length > 500 ||
      correction.length > 500
    ) {
      reject("invalid_correction_values");
      continue;
    }

    const location = findUniqueLocation(studentAnswer, original);

    if (!location) {
      reject("invalid_or_ambiguous_location");
      continue;
    }

    const reportedCategory = CATEGORIES[categoryCode];

    const rule =
      typeof ruleCode === "string" && Object.hasOwn(RULES, ruleCode)
        ? RULES[ruleCode]
        : null;

    // Normalise the category using the
    // model's reported rule code.
    // This is not independent verification.

    const ruleConflict = Boolean(
      rule && rule.category !== reportedCategory
    );

    const category = reportedCategory;

    const categoryAdjusted = false;

    const trustedRule = ruleConflict ? null : rule;

    const key = JSON.stringify([
      location.offset,
      location.endOffset,
      original,
      correction,
      category,
    ]);

    if (seen.has(key)) {
      duplicatesRemoved++;
      continue;
    }

    seen.add(key);

    if (recovered) recoveredCount++;

    if (ruleConflict) ruleConflictCount++;

    if (typeof ruleCode !== "string" || !ruleCode.trim()) {
      missingRuleCount++;
    }

    if (categoryAdjusted) {
      categoryAdjustedCount++;
    }

    results.push({
      category,

      reportedCategory,

      categoryAdjusted,

      original,

      correction,

      offset: location.offset,

      endOffset: location.endOffset,

      aiRuleCode: trustedRule ? ruleCode : null,

      reportedRuleCode:
        typeof ruleCode === "string" ? ruleCode : null,

      ruleConflict,

      recoveredFormat: recovered,

      aiGrammarCategory: trustedRule?.grammarCategory ?? null,

      explanation: trustedRule?.explanation || DEFAULT_EXPLANATIONS[category],

      source: "qwen",

      confidence: "unverified",

      verified: false,

      isCorrect: null,

      requiresValidation: true,

      requiresReview: true,

      eligibleForAutomaticPenalty: false,

      affectsOriginalScore: false,
    });
  }

  results.sort((a, b) => a.offset - b.offset);

  return {
    success: true,

    results,

    totalReceived: errors.length,

    totalDecoded: results.length,

    rejectedCount,
    rejectionReasons,
    recoveredCount,
    ruleConflictCount,
    missingRuleCount,
    duplicatesRemoved,

    categoryAdjustedCount,

    requiresReview: true,

    affectsOriginalScore: false,
  };
}

// ==========================================
// 5. DECODE KEY POINT INDEXES
// ==========================================

function decodePointIndexes(indexes, keyPoints) {
  if (!Array.isArray(indexes)) {
    return [];
  }

  const unique = new Set();

  for (const index of indexes) {
    if (Number.isInteger(index) && index >= 1 && index <= keyPoints.length) {
      unique.add(index);
    }
  }

  return [...unique].sort((a, b) => a - b);
}

// ==========================================
// 6. DECODE COMPLETE QWEN RESPONSE
// ==========================================

export function decodeQwenResponse({
  data,

  studentAnswer,

  keyPoints = [],
} = {}) {
  if (
    !data ||
    typeof data !== "object" ||
    !Array.isArray(data.s) ||
    data.s.length !== 4 ||
    !Array.isArray(data.e) ||
    !Array.isArray(data.c) ||
    !Array.isArray(data.m)
  ) {
    throw new Error("Invalid compact Qwen response.");
  }

  const points = Array.isArray(keyPoints) ? keyPoints : [];

  // ========================================
  // SAFE CRITERIA VALIDATION
  // Invalid scores become null instead of
  // causing the entire response to fail.
  // ========================================

  const criteria = {
    content: safeValidateScore("content", data.s[0]),

    grammar: safeValidateScore("grammar", data.s[1]),

    vocabulary: safeValidateScore("vocabulary", data.s[2]),

    spelling: safeValidateScore("spelling", data.s[3]),
  };

  const validCriteria = Object.values(criteria).filter(Number.isInteger);

  if (validCriteria.length === 0) {
    throw new Error("No valid scoring criteria returned.");
  }

  // ========================================
  // DECODE ERROR CORRECTIONS
  // ========================================

  const decodedErrors = decodeCompactErrors(data.e, studentAnswer);

  // ========================================
  // DECODE CONTENT KEY POINTS
  // ========================================

  const coveredIndexes = decodePointIndexes(data.c, points);

  const missingIndexes = decodePointIndexes(data.m, points);

  const conflicts = coveredIndexes.filter((index) =>
    missingIndexes.includes(index),
  );

  const coveredPoints = coveredIndexes
    .filter((index) => !conflicts.includes(index))
    .map((index) => points[index - 1]);

  const missingPoints = missingIndexes
    .filter((index) => !conflicts.includes(index))
    .map((index) => points[index - 1]);

  const classifiedIndexes = new Set([...coveredIndexes, ...missingIndexes]);

  const unclassifiedPoints = points.filter(
    (_, index) => !classifiedIndexes.has(index + 1),
  );

  const invalidPointIndexes = [...data.c, ...data.m].filter(
    (index) => !Number.isInteger(index) || index < 1 || index > points.length,
  ).length;

  // ========================================
  // DETERMINE RESPONSE STATUS
  // ========================================

  const status =
    validCriteria.length === 4 &&
    decodedErrors.rejectedCount === 0 &&
    decodedErrors.ruleConflictCount === 0 &&
    decodedErrors.missingRuleCount === 0 &&
    conflicts.length === 0 &&
    unclassifiedPoints.length === 0 &&
    invalidPointIndexes === 0
      ? "completed"
      : "partial";

  // ========================================
  // FINAL DECODED RESPONSE
  // ========================================

  return {
    success: true,

    engine: "Qwen Compact Response Decoder",

    version: "1.1.0",

    status,

    criteria,

    errors: decodedErrors.results,

    coveredPoints,

    missingPoints,

    unclassifiedPoints,

    feedback: "Review the provisional scores and suggested corrections.",

    diagnostics: {
      totalReceivedErrors: decodedErrors.totalReceived,

      totalDecodedErrors: decodedErrors.totalDecoded,

      rejectedErrors: decodedErrors.rejectedCount,

      rejectionReasons: decodedErrors.rejectionReasons,

      recoveredCount: decodedErrors.recoveredCount,

      ruleConflictCount: decodedErrors.ruleConflictCount,

      missingRuleCount: decodedErrors.missingRuleCount,

      duplicatesRemoved: decodedErrors.duplicatesRemoved,

      categoryAdjustedCount: decodedErrors.categoryAdjustedCount,

      conflictingPointIndexes: conflicts,

      invalidPointIndexes,

      unclassifiedPointCount: unclassifiedPoints.length,
    },

    requiresValidation: true,

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,
  };
}
