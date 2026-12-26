// ==========================================
// MASTER AI ERROR VALIDATOR
// Version: 1.1.0
// ==========================================

const VALID_CATEGORIES = ["grammar", "spelling", "vocabulary", "punctuation"];

const CATEGORY_PRIORITY = ["spelling", "grammar", "vocabulary", "punctuation"];

const SPACY_RULES = Object.freeze({
  PTE_SVA_001: "subject_verb_agreement",
  PTE_MODAL_001: "modal_verb",
});

// ==========================================
// 1. TOKENIZE TEXT
// ==========================================

function tokenize(text) {
  return Array.from(
    text.matchAll(/[\p{L}\p{N}]+(?:['\u2019\-][\p{L}\p{N}]+)*|[^\s]/gu),
    (match) => ({
      value: match[0],
      offset: match.index,
    }),
  );
}

// ==========================================
// 2. EXTRACT INDIVIDUAL CORRECTIONS
// ==========================================

function extractChanges(original, correction) {
  const before = tokenize(original);
  const after = tokenize(correction);

  if (before.length !== after.length) {
    return [
      {
        original,
        correction,
        relativeOffset: 0,
        complex: true,
      },
    ];
  }

  const changes = [];

  for (let i = 0; i < before.length; i++) {
    if (before[i].value !== after[i].value) {
      changes.push({
        original: before[i].value,
        correction: after[i].value,
        relativeOffset: before[i].offset,
        complex: false,
      });
    }
  }

  return changes;
}

// ==========================================
// 3. VERIFY SPACY EVIDENCE
// ==========================================

function isVerifiedSyntaxError(error, text) {
  if (
    !error ||
    error.verified !== true ||
    error.contextualDecision !== "supported" ||
    error.category !== "grammar" ||
    !Object.hasOwn(SPACY_RULES, error.ruleId)
  ) {
    return false;
  }

  if (error.grammarCategory !== SPACY_RULES[error.ruleId]) {
    return false;
  }

  if (
    typeof error.original !== "string" ||
    typeof error.correction !== "string" ||
    !error.original.trim() ||
    !error.correction.trim() ||
    error.original === error.correction
  ) {
    return false;
  }

  const wordPattern = /^\p{L}+$/u;

  if (
    !wordPattern.test(error.original) ||
    !wordPattern.test(error.correction)
  ) {
    return false;
  }

  if (
    !Number.isInteger(error.offset) ||
    !Number.isInteger(error.endOffset) ||
    error.offset < 0 ||
    error.endOffset !== error.offset + error.original.length ||
    text.slice(error.offset, error.endOffset) !== error.original
  ) {
    return false;
  }

  const before = Array.from(text.slice(0, error.offset)).at(-1) || "";

  const after = Array.from(text.slice(error.endOffset))[0] || "";

  const wordCharacter = /[\p{L}\p{N}\p{M}_'\u2019\-]/u;

  if (wordCharacter.test(before) || wordCharacter.test(after)) {
    return false;
  }

  const verification = error.verification;

  if (
    verification?.success !== true ||
    verification.decision !== "supported" ||
    verification.ruleId !== error.ruleId ||
    verification.original !== error.original ||
    verification.correction !== error.correction ||
    verification.originalText !== text ||
    verification.originalRule?.verbOffset !==
      Array.from(text.slice(0, error.offset)).length
  ) {
    return false;
  }

  return true;
}

// ==========================================
// 4. NORMALIZE ENGINE ERRORS
// ==========================================

function normalizeErrors(errors, source, text) {
  if (!Array.isArray(errors)) return [];

  const normalized = [];

  for (const error of errors) {
    if (!error) continue;

    // Only accept independently verified
    // spaCy corrections.

    if (source === "spacy" && !isVerifiedSyntaxError(error, text)) {
      continue;
    }

    const original = error.original ?? error.studentAnswer;

    const correction = error.correction ?? error.correctAnswer;

    const category = error.category;

    if (
      typeof original !== "string" ||
      typeof correction !== "string" ||
      !original.trim() ||
      !correction.trim() ||
      original === correction ||
      !VALID_CATEGORIES.includes(category)
    ) {
      continue;
    }

    // ======================================
    // VERIFY ERROR LOCATION
    // ======================================

    let offset = -1;

    if (
      Number.isInteger(error.offset) &&
      error.offset >= 0 &&
      text.slice(error.offset, error.offset + original.length) === original
    ) {
      offset = error.offset;
    } else {
      // Never guess a spaCy error location.

      if (source === "spacy") continue;

      offset = text.indexOf(original);

      // Do not guess repeated occurrences.

      if (offset >= 0 && text.indexOf(original, offset + 1) >= 0) {
        continue;
      }
    }

    if (offset < 0) continue;

    const changes = extractChanges(original, correction);

    for (const change of changes) {
      const start = offset + change.relativeOffset;

      normalized.push({
        original: change.original,

        correction: change.correction,

        category,

        source,

        offset: start,

        endOffset: start + change.original.length,

        complex: change.complex,

        explanation: error.explanation || error.message || "",

        ruleId: error.ruleId || null,

        // Preserve verified spaCy metadata.

        grammarCategory: source === "spacy" ? error.grammarCategory : null,

        verified: source === "spacy" && error.verified === true,

        subject: source === "spacy" ? (error.subject ?? null) : null,

        verbLemma: source === "spacy" ? (error.verbLemma ?? null) : null,

        validationMethod: source === "spacy" ? "contrastive_syntax" : null,
      });
    }
  }

  return normalized;
}

// ==========================================
// 5. RESOLVE ERROR CATEGORY
// ==========================================

function resolveCategory(evidence) {
  const votes = {};

  for (const item of evidence) {
    if (!votes[item.category]) {
      votes[item.category] = new Set();
    }

    votes[item.category].add(item.source);
  }

  const categories = Object.keys(votes);

  // Preserve existing LanguageTool priority.

  const languageToolRule = evidence.find(
    (item) =>
      item.source === "nlp" &&
      item.ruleId &&
      ["grammar", "spelling"].includes(item.category),
  );

  if (languageToolRule) {
    return languageToolRule.category;
  }

  // Prefer verified spaCy grammar evidence
  // over unsupported model classifications.

  const syntaxRule = evidence.find(
    (item) =>
      item.source === "spacy" &&
      item.verified === true &&
      Object.hasOwn(SPACY_RULES, item.ruleId),
  );

  if (syntaxRule) {
    return syntaxRule.category;
  }

  return categories.sort((a, b) => {
    const difference = votes[b].size - votes[a].size;

    if (difference !== 0) {
      return difference;
    }

    return CATEGORY_PRIORITY.indexOf(a) - CATEGORY_PRIORITY.indexOf(b);
  })[0];
}

// ==========================================
// 6. MEASURE ENGINE AGREEMENT
// ==========================================

function getAgreement(sourceCount) {
  if (sourceCount >= 3) return "strong";

  if (sourceCount === 2) return "moderate";

  return "weak";
}

// ==========================================
// 7. MASTER VALIDATION FUNCTION
// ==========================================

export function validateErrors({
  studentAnswer = "",

  nlpResult = null,

  spacyResult = null,

  qwenResult = null,

  gptResult = null,
} = {}) {
  const startedAt = Date.now();

  const text = String(studentAnswer ?? "").trim();

  if (!text) {
    throw new Error("Student answer is required.");
  }

  // ========================================
  // 8. NORMALIZE ALL FOUR SOURCES
  // ========================================

  const nlpErrors = normalizeErrors(nlpResult?.results, "nlp", text);

  const spacyErrors = normalizeErrors(
    spacyResult?.success === true ? spacyResult.results : [],
    "spacy",
    text,
  );

  const qwenErrors = normalizeErrors(qwenResult?.errors, "qwen", text);

  const gptErrors = normalizeErrors(gptResult?.errors, "gpt", text);

  const allErrors = [...nlpErrors, ...spacyErrors, ...qwenErrors, ...gptErrors];

  const grouped = new Map();

  // ========================================
  // 9. MERGE DUPLICATE CORRECTIONS
  // ========================================

  for (const error of allErrors) {
    const key = JSON.stringify([
      error.offset,
      error.endOffset,
      error.original,
      error.correction,
    ]);

    if (!grouped.has(key)) {
      grouped.set(key, []);
    }

    grouped.get(key).push(error);
  }

  const results = [];

  for (const evidence of grouped.values()) {
    const first = evidence[0];

    const sources = [...new Set(evidence.map((item) => item.source))];

    const categories = [...new Set(evidence.map((item) => item.category))];

    const category = resolveCategory(evidence);

    const syntaxEvidence = evidence.filter(
      (item) => item.source === "spacy" && item.verified === true,
    );

    const syntaxCategories = [
      ...new Set(syntaxEvidence.map((item) => item.grammarCategory)),
    ];

    results.push({
      original: first.original,

      correction: first.correction,

      category,

      offset: first.offset,

      endOffset: first.endOffset,

      sources,

      sourceCount: sources.length,

      agreement: getAgreement(sources.length),

      categoryConflict: categories.length > 1,

      reportedCategories: categories,

      complex: evidence.some((item) => item.complex),

      hasVerifiedSyntaxEvidence: syntaxEvidence.length > 0,

      grammarCategory:
        category === "grammar" && syntaxCategories.length === 1
          ? syntaxCategories[0]
          : null,

      syntaxRules: [...new Set(syntaxEvidence.map((item) => item.ruleId))],

      evidence,

      requiresReview: true,

      eligibleForAutomaticPenalty: false,

      affectsOriginalScore: false,

      isCorrect: null,
    });
  }

  // ========================================
  // 10. IDENTIFY CONFLICTING CORRECTIONS
  // ========================================

  for (const result of results) {
    result.correctionConflict = results.some(
      (other) =>
        other !== result &&
        result.offset < other.endOffset &&
        other.offset < result.endOffset,
    );
  }

  results.sort((a, b) => a.offset - b.offset);

  // ========================================
  // 11. COUNT ERROR CATEGORIES
  // ========================================

  const counts = {
    grammar: 0,
    spelling: 0,
    vocabulary: 0,
    punctuation: 0,
  };

  for (const result of results) {
    counts[result.category]++;
  }

  // ========================================
  // 12. FINAL VALIDATION REPORT
  // ========================================

  return {
    success: true,

    engine: "Master Error Validator",

    version: "1.1.0",

    totalEngineFlags: allErrors.length,

    totalUniqueCorrections: results.length,

    duplicatesMerged: allErrors.length - results.length,

    categoryConflicts: results.filter((item) => item.categoryConflict).length,

    correctionConflicts: results.filter((item) => item.correctionConflict)
      .length,

    sourceCounts: {
      nlp: nlpErrors.length,
      spacy: spacyErrors.length,
      qwen: qwenErrors.length,
      gpt: gptErrors.length,
    },

    totalSyntaxSupportedCorrections: results.filter(
      (item) => item.hasVerifiedSyntaxEvidence,
    ).length,

    counts,

    results,

    executionTimeMs: Date.now() - startedAt,

    requiresValidation: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,
  };
}
