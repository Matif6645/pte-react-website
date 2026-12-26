/* ==========================================
   PTE AI ENGINE RECOVERY
   Version: 1.0.0
========================================== */

const VALID_DECISIONS = new Set(["supported", "rejected", "uncertain"]);

const TOKEN_FIELDS = ["inputTokens", "outputTokens", "totalTokens"];

// ==========================================
// 1. SAFE TOKEN USAGE
// ==========================================

export function normalizeTokenUsage(result) {
  const usage = {};

  for (const field of TOKEN_FIELDS) {
    const value = result?.usage?.[field];

    usage[field] = Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  return usage;
}

export function isTokenUsageIncomplete(result) {
  const usage = normalizeTokenUsage(result);

  return (
    TOKEN_FIELDS.some((field) => usage[field] === null) ||
    usage.totalTokens !== usage.inputTokens + usage.outputTokens
  );
}

// ==========================================
// 2. VALIDATE ENGINE RESPONSE
// ==========================================

export function isValidEngineResponse(name, result) {
  if (result?.success !== true) {
    return false;
  }

  if (name === "nlp" || name === "spacy") {
    return Array.isArray(result.results);
  }

  if (name === "qwen" || name === "gpt") {
    const criteria = result.criteria;

    if (!criteria || typeof criteria !== "object") {
      return false;
    }

    const limits = {
      content: 4,
      grammar: 2,
      vocabulary: 2,
      spelling: 2,
    };

    // Preserve usable individual criterion scores.
    // The Score Resolver handles invalid criteria.

    return Object.entries(limits).some(([criterion, maximum]) => {
      const value = criteria[criterion];

      return Number.isInteger(value) && value >= 0 && value <= maximum;
    });
  }

  return false;
}

// ==========================================
// 3. CONTEXT RESPONSE VALIDATION
// ==========================================

function isValidContextResponse(result, confidenceResult) {
  if (result?.success !== true || !Array.isArray(result.results)) {
    return false;
  }

  const expected = confidenceResult.results;

  if (result.results.length !== expected.length) {
    return false;
  }

  return result.results.every((item, index) => {
    const original = expected[index];

    return (
      item &&
      VALID_DECISIONS.has(item.contextualDecision) &&
      item.original === original.original &&
      item.correction === original.correction &&
      item.offset === original.offset &&
      item.endOffset === original.endOffset &&
      item.category === original.category
    );
  });
}

// ==========================================
// 4. BUILD CONTEXT REPORT
// ==========================================

function buildContextReport({
  results,
  response = null,
  startedAt,
  recovered = false,
}) {
  const supportedCorrections = results.filter(
    (item) => item.contextualDecision === "supported",
  );

  const rejectedCorrections = results.filter(
    (item) => item.contextualDecision === "rejected",
  );

  const uncertainCorrections = results.filter(
    (item) => item.contextualDecision === "uncertain",
  );

  const localUsage = normalizeTokenUsage({
    usage: response?.localUsage,
  });

  const localAIRequests =
    Number.isSafeInteger(response?.localAIRequests) &&
    response.localAIRequests >= 0
      ? response.localAIRequests
      : null;

  return {
    success: true,

    engine: "PTE Contextual Validation Engine",

    version: "2.0.0",

    status: recovered ? "degraded" : "completed",

    recovered,

    totalCorrections: results.length,

    validationCounts: {
      supported: supportedCorrections.length,
      rejected: rejectedCorrections.length,
      uncertain: uncertainCorrections.length,
    },

    supportedCorrections,
    rejectedCorrections,
    uncertainCorrections,

    results,

    localAIRequests,
    localUsage,

    usageIncomplete:
      recovered ||
      response?.usageIncomplete === true ||
      localAIRequests === null ||
      isTokenUsageIncomplete({
        usage: response?.localUsage,
      }),

    executionTimeMs: Date.now() - startedAt,

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    eligibleForProduction: false,

    affectsOriginalScore: false,
  };
}

// ==========================================
// 5. SAFE CONTEXTUAL VALIDATION
// ==========================================

export async function runSafeContextValidation({
  studentAnswer,
  confidenceResult,
  useLocalAI = false,
  contextValidator,
}) {
  const startedAt = Date.now();

  try {
    const response = await contextValidator({
      studentAnswer,
      confidenceResult,
      useLocalAI,
    });

    if (!isValidContextResponse(response, confidenceResult)) {
      throw new Error("Invalid contextual response.");
    }

    const results = response.results.map((item, index) => ({
      ...item,

      // Preserve original confidence evidence.
      ...confidenceResult.results[index],

      contextualDecision: item.contextualDecision,

      validationMethod: item.validationMethod,

      contextualExplanation: item.contextualExplanation,

      isCorrect: item.contextualDecision === "rejected" ? false : null,

      requiresReview: true,

      eligibleForAutomaticPenalty: false,

      affectsOriginalScore: false,
    }));

    return buildContextReport({
      results,
      response,
      startedAt,
    });
  } catch {
    // Never assume a correction is valid
    // when contextual verification fails.

    const results = confidenceResult.results.map((item) => ({
      ...item,

      contextualDecision: "uncertain",

      validationMethod: "recovery_fallback",

      contextualExplanation:
        "Contextual validation is unavailable. " +
        "This correction requires manual review.",

      contextualEvidence: null,

      aiSuggestedDecision: null,

      localAIUsed: false,

      localUsage: null,

      isCorrect: null,

      requiresReview: true,

      eligibleForAutomaticPenalty: false,

      affectsOriginalScore: false,
    }));

    return buildContextReport({
      results,
      startedAt,
      recovered: true,
    });
  }
}
