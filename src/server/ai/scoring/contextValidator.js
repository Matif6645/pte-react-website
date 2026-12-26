// ==========================================
// PTE MASTER CONTEXT VALIDATOR
// Version: 2.2.0
// ==========================================

import { validateCombinedContext } from "./combinedContext.js";

import {
  hasSpellingDictionaryEvidence,
  verifyDictionarySpelling
} from "./spellingVerifier.js";

// ==========================================
// 1. VALIDATE CORRECTION LOCATION
// ==========================================

function hasValidLocation(error, text) {
  return Boolean(
    error &&
    typeof error.original === "string" &&
    typeof error.correction === "string" &&
    error.original.trim() &&
    error.correction.trim() &&
    error.original !== error.correction &&
    Number.isInteger(error.offset) &&
    Number.isInteger(error.endOffset) &&
    error.offset >= 0 &&
    error.endOffset === error.offset + error.original.length &&
    text.slice(error.offset, error.endOffset) === error.original,
  );
}

// ==========================================
// 2. EXTRACT CONTEXT
// ==========================================

function extractContext(text, error) {
  return {
    before: text.slice(0, error.offset),

    original: error.original,

    after: text.slice(error.endOffset),

    originalText: text,

    correctedText:
      text.slice(0, error.offset) +
      error.correction +
      text.slice(error.endOffset),
  };
}

// ==========================================
// 3. BUILD SAFE DECISION
// ==========================================

function buildDecision(
  error,
  context,
  decision,
  method,
  explanation,
  details = {},
) {
  return {
    ...error,

    context,

    contextualDecision: decision,

    validationMethod: method,

    contextualExplanation: explanation,

    ...details,

    isCorrect: decision === "rejected" ? false : null,

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,
  };
}

// ==========================================
// 4. SPELLING EVIDENCE
// ==========================================

function checkSpelling(error, context) {
  if (
    error.category !== "spelling" ||
    !error.hasRuleEvidence ||
    error.sourceCount < 2
  ) {
    return null;
  }

  const evidence = Array.isArray(error.evidence) ? error.evidence : [];

  const dictionaryMatch = evidence.some(
    (item) =>
      item.source === "nlp" &&
      item.original === error.original &&
      item.correction === error.correction &&
      /^MORFOLOGIK_RULE(?:_|$)/.test(item.ruleId || ""),
  );

  if (!dictionaryMatch) {
    return null;
  }

  return buildDecision(
    error,
    context,

    "supported",

    "dictionary_rule_evidence",

    "A dictionary-based spelling rule and multiple evaluators support this correction.",
  );
}

// ==========================================
// 5. VALIDATE INDIVIDUAL CORRECTION
// ==========================================

async function validateCorrection(error, text, options) {
  if (!hasValidLocation(error, text)) {
    return buildDecision(
      error,
      null,
      "uncertain",
      "invalid_location",
      "The correction location is invalid.",
    );
  }

  const context = extractContext(text, error);

  if (error.complex || error.correctionConflict) {
    return buildDecision(
      error,
      context,

      "uncertain",

      "complex_or_conflicting_correction",

      "Complex or conflicting correction requires review.",
    );
  }

  // Spelling corrections must pass local dictionary verification.


  // LOCAL SPELLING VERIFICATION

  if (
    error.category === "spelling" &&
    hasSpellingDictionaryEvidence(error) &&
    options.remainingChecks > 0
  ) {

    options.remainingChecks--;

    try {

      const verification =
        await options.spellingVerifier({
          error,
          context
        });

      const supported =
        verification?.success === true &&
        verification.decision === "supported";

      return buildDecision(

        error,

        context,

        supported ? "supported" : "uncertain",

        supported
          ? "contrastive_dictionary_verification"
          : "dictionary_verification_inconclusive",

        verification?.explanation ||
          "Additional spelling evidence is required.",

        {
          contextualEvidence: {
            spelling: verification ?? null
          },

          localAIUsed: false,

          contextualExecutionTimeMs:
            verification?.executionTimeMs ?? null
        }

      );

    } catch {

      return buildDecision(

        error,

        context,

        "uncertain",

        "dictionary_verification_unavailable",

        "Local dictionary verification could not be completed."

      );

    }

  }

  if (!["grammar", "vocabulary"].includes(error.category)) {
    return buildDecision(
      error,
      context,

      "uncertain",

      "additional_validation_required",

      "This correction category requires additional evidence.",
    );
  }

  if (options.remainingChecks <= 0) {
    return buildDecision(
      error,
      context,

      "uncertain",

      "validation_budget_reached",

      "The contextual validation limit was reached.",
    );
  }

  options.remainingChecks--;

  const useLocalAI = options.useLocalAI && options.remainingAIRequests > 0;

  // Reserve an AI request conservatively.
  if (useLocalAI) {
    options.remainingAIRequests--;
  }

  try {
    const result = await options.evaluator({
      text,

      original: error.original,

      correction: error.correction,

      offset: error.offset,

      useLocalAI,
    });

    if (useLocalAI && result?.localAIUsed === false) {
      options.remainingAIRequests++;
    }

    const validDecision =
      result?.success === true &&
      ["supported", "rejected", "uncertain"].includes(result.decision);

    return buildDecision(
      error,

      context,

      validDecision ? result.decision : "uncertain",

      validDecision
        ? result.validationMethod || "combined_context"
        : "validation_unavailable",

      result?.explanation || "Additional validation is required.",

      {
        contextualEvidence: result?.evidence ?? null,

        grammarCategory: result?.grammarCategory ?? null,

        aiSuggestedDecision: result?.aiSuggestedDecision ?? null,

        localAIUsed: result?.localAIUsed === true,

        localUsage: result?.localUsage ?? null,

        contextualExecutionTimeMs: result?.executionTimeMs ?? null,
      },
    );
  } catch {
    return buildDecision(
      error,
      context,

      "uncertain",

      "validation_unavailable",

      "Contextual validation could not be completed.",
    );
  }
}

// ==========================================
// 6. MASTER CONTEXT VALIDATOR
// ==========================================

export async function validateContext({
  studentAnswer = "",

  confidenceResult = null,

  useLocalAI = false,

  evaluator = validateCombinedContext,

  spellingVerifier = verifyDictionarySpelling,
} = {}) {
  const startedAt = Date.now();

  const text = String(studentAnswer ?? "").trim();

  if (!text) {
    throw new Error("Student answer is required.");
  }

  if (!confidenceResult?.success || !Array.isArray(confidenceResult.results)) {
    throw new Error("Valid confidence results are required.");
  }

  const options = {
    evaluator,

    spellingVerifier,

    useLocalAI: useLocalAI === true,

    remainingChecks: 20,

    remainingAIRequests: 3,
  };

  const results = [];

  // Sequential validation limits GPU load.

  for (const error of confidenceResult.results) {
    const result = await validateCorrection(error, text, options);

    results.push(result);
  }

  const supportedCorrections = results.filter(
    (item) => item.contextualDecision === "supported",
  );

  const rejectedCorrections = results.filter(
    (item) => item.contextualDecision === "rejected",
  );

  const uncertainCorrections = results.filter(
    (item) => item.contextualDecision === "uncertain",
  );

  const localAIRequests = results.filter((item) => item.localAIUsed).length;

  const localUsage = {
    inputTokens: 0,

    outputTokens: 0,

    totalTokens: 0,
  };

  let usageIncomplete = false;

  for (const item of results) {
    if (!item.localAIUsed) continue;

    for (const key of Object.keys(localUsage)) {
      const value = item.localUsage?.[key];

      if (Number.isFinite(value) && value >= 0) {
        localUsage[key] += value;
      } else {
        usageIncomplete = true;
      }
    }
  }

  return {
    success: true,

    engine: "PTE Contextual Validation Engine",

    version: "2.2.0",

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

    usageIncomplete,

    executionTimeMs: Date.now() - startedAt,

    requiresReview: true,

    eligibleForProduction: false,

    affectsOriginalScore: false,
  };
}
