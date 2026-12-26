// ==========================================
// MASTER AI SCORE RESOLVER
// Version: 1.2.0
// Partial response and consistency checks
// ==========================================

import { validateScore, calculateSSTScore } from "./sst/sstRubric.js";

const CRITERIA = ["content", "grammar", "vocabulary", "spelling"];

const ACCEPTED_STATUSES = new Set(["completed", "partial"]);

const MAX_SCORES = Object.freeze({
  content: 4,
  grammar: 2,
  vocabulary: 2,
  spelling: 2,
});

// ==========================================
// 1. READ VALID MODEL SCORES
// ==========================================

function readScore(result, criterion) {
  if (result?.success !== true || !ACCEPTED_STATUSES.has(result.status)) {
    return null;
  }

  const value = result.criteria?.[criterion];

  if (!Number.isInteger(value)) {
    return null;
  }

  try {
    return validateScore(criterion, value);
  } catch {
    return null;
  }
}

// ==========================================
// 2. CHECK SCORING CONSISTENCY
// ==========================================

function checkCriterionConsistency({ criterion, score, relatedErrors }) {
  const warnings = [];

  const supportedErrors = relatedErrors.filter(
    (item) => item.contextualDecision === "supported",
  );

  const maximumScore = MAX_SCORES[criterion];

  if (score === null) {
    return {
      status: "unavailable",
      warnings,
      supportedErrors: supportedErrors.length,
      requiresReview: true,
      affectsOriginalScore: false,
    };
  }

  // Full language marks despite
  // supported linguistic corrections.

  if (
    criterion !== "content" &&
    score === maximumScore &&
    supportedErrors.length > 0
  ) {
    warnings.push({
      code: "FULL_MARKS_WITH_SUPPORTED_ERRORS",

      criterion,

      awardedScore: score,

      supportedErrors: supportedErrors.length,

      severity: "warning",

      message:
        "Full marks were awarded despite supported corrections. Review the criterion score.",
    });
  }

  // Deducted language marks without
  // supporting correction evidence.
  // This does not prove the deduction is wrong.

  if (
    criterion !== "content" &&
    score < maximumScore &&
    supportedErrors.length === 0
  ) {
    warnings.push({
      code: "DEDUCTION_WITHOUT_SUPPORTED_ERRORS",

      criterion,

      awardedScore: score,

      supportedErrors: 0,

      severity: "warning",

      message:
        "Marks were deducted without supported correction evidence. Review the model's assessment.",
    });
  }

  return {
    status: warnings.length > 0 ? "review_required" : "no_warning",

    warnings,

    supportedErrors: supportedErrors.length,

    requiresReview: true,

    affectsOriginalScore: false,
  };
}

// ==========================================
// 3. RESOLVE INDIVIDUAL CRITERION
// ==========================================

function resolveCriterion({
  criterion,
  qwenResult,
  gptResult,
  confidenceResult,
}) {
  const qwenScore = readScore(qwenResult, criterion);

  const gptScore = readScore(gptResult, criterion);

  const reasons = [];

  const relatedErrors = (confidenceResult.results || []).filter(
    (item) => item.category === criterion,
  );

  const highConfidenceErrors = relatedErrors.filter(
    (item) => item.confidence === "high",
  );

  const categoryConflicts = relatedErrors.filter(
    (item) => item.categoryConflict,
  );

  let score = null;

  let method = "unavailable";

  let agreement = "unavailable";

  // ========================================
  // BOTH MODELS AVAILABLE
  // ========================================

  if (qwenScore !== null && gptScore !== null) {
    if (qwenScore === gptScore) {
      score = qwenScore;

      method = "model_consensus";

      agreement = "full";

      reasons.push("Both models awarded the same mark.");
    } else {
      method = "manual_resolution_required";

      agreement = "disagreement";

      reasons.push("Models awarded different marks.");

      reasons.push("No automatic averaging applied.");
    }
  }

  // ========================================
  // ONLY ONE MODEL AVAILABLE
  // ========================================
  else if (qwenScore !== null || gptScore !== null) {
    score = qwenScore ?? gptScore;

    method = "single_model_provisional";

    agreement = "single_model";

    reasons.push("Only one valid model score is available.");
  }

  // ========================================
  // NEITHER MODEL AVAILABLE
  // ========================================
  else {
    reasons.push("No valid model scores are available.");
  }

  // ========================================
  // PARTIAL RESPONSE TRACKING
  // ========================================

  const partialSources = [];

  if (qwenScore !== null && qwenResult?.status === "partial") {
    partialSources.push("qwen");

    reasons.push("Valid Qwen criterion retained from a partial response.");
  }

  if (gptScore !== null && gptResult?.status === "partial") {
    partialSources.push("gpt");

    reasons.push("Valid GPT criterion retained from a partial response.");
  }

  // ========================================
  // RECORD SUPPORTING EVIDENCE
  // ========================================

  if (highConfidenceErrors.length > 0) {
    reasons.push(
      `${highConfidenceErrors.length} correction(s) have high evidence confidence.`,
    );
  }

  if (categoryConflicts.length > 0) {
    reasons.push("Error classification requires review.");
  }

  // ========================================
  // SCORING CONSISTENCY
  // ========================================

  const consistency = checkCriterionConsistency({
    criterion,
    score,
    relatedErrors,
  });

  for (const warning of consistency.warnings) {
    reasons.push(warning.message);
  }

  // ========================================
  // CRITERION RESPONSE
  // ========================================

  return {
    criterion,

    score,

    qwenScore,

    gptScore,

    method,

    agreement,

    partialSources,

    usesPartialResponse: partialSources.length > 0,

    totalErrorFlags: relatedErrors.length,

    highConfidenceErrors: highConfidenceErrors.length,

    categoryConflicts: categoryConflicts.length,

    supportedErrors: consistency.supportedErrors,

    consistency,

    reasons,

    requiresReview: true,
  };
}

// ==========================================
// 4. MASTER SCORE RESOLVER
// ==========================================

export function resolveSSTScore({
  studentAnswer = "",

  qwenResult = null,

  gptResult = null,

  confidenceResult = null,
} = {}) {
  const startedAt = Date.now();

  const text = String(studentAnswer ?? "").trim();

  if (!text) {
    throw new Error("Student answer is required.");
  }

  if (!confidenceResult?.success || !Array.isArray(confidenceResult.results)) {
    throw new Error("Valid confidence results are required.");
  }

  const resolution = {};

  for (const criterion of CRITERIA) {
    resolution[criterion] = resolveCriterion({
      criterion,

      qwenResult,

      gptResult,

      confidenceResult,
    });
  }

  // ========================================
  // FIND UNRESOLVED CRITERIA
  // ========================================

  const unresolvedCriteria = CRITERIA.filter(
    (criterion) => resolution[criterion].score === null,
  );

  // ========================================
  // PARTIAL RESPONSE SUMMARY
  // ========================================

  const partialCriteria = CRITERIA.filter(
    (criterion) => resolution[criterion].usesPartialResponse,
  );

  // ========================================
  // COLLECT CONSISTENCY WARNINGS
  // ========================================

  const consistencyWarnings = CRITERIA.flatMap(
    (criterion) => resolution[criterion].consistency.warnings,
  );

  const inconsistentCriteria = CRITERIA.filter(
    (criterion) => resolution[criterion].consistency.warnings.length > 0,
  );

  // ========================================
  // CALCULATE PROVISIONAL SCORE
  // ========================================

  let scoreResult = null;

  if (unresolvedCriteria.length === 0) {
    scoreResult = calculateSSTScore({
      studentAnswer: text,

      content: resolution.content.score,

      grammar: resolution.grammar.score,

      vocabulary: resolution.vocabulary.score,

      spelling: resolution.spelling.score,
    });
  }

  // ========================================
  // ASSESSMENT SAFETY GATE
  // ========================================

  const distinctSupportedSpellingErrors = new Set(
    confidenceResult.results
      .filter(
        (error) =>
          error.category === "spelling" &&
          error.contextualDecision === "supported" &&
          typeof error.original === "string" &&
          error.original.trim()
      )
      .map(
        (error) =>
          error.original.trim().normalize("NFC").toLowerCase()
      )
  ).size;

  const assessmentWarnings = [];

  if (unresolvedCriteria.length > 0) {
    assessmentWarnings.push({
      code: "UNRESOLVED_CRITERIA",
      criteria: unresolvedCriteria,
    });
  }

  if (partialCriteria.length > 0) {
    assessmentWarnings.push({
      code: "PARTIAL_MODEL_RESPONSE",
      criteria: partialCriteria,
    });
  }

  if (consistencyWarnings.length > 0) {
    assessmentWarnings.push({
      code: "SCORING_CONSISTENCY_WARNINGS",
      criteria: inconsistentCriteria,
    });
  }

  if (
    distinctSupportedSpellingErrors >= 2 &&
    Number.isInteger(resolution.spelling.score) &&
    resolution.spelling.score > 0
  ) {
    assessmentWarnings.push({
      code: "SPELLING_RUBRIC_CONFLICT",
      criterion: "spelling",
      proposedScore: resolution.spelling.score,
      distinctSupportedErrors: distinctSupportedSpellingErrors,
      explanation:
        "Two or more distinct supported spelling errors conflict with the proposed spelling score.",
    });
  }

  const assessmentAvailable =
    scoreResult !== null &&
    assessmentWarnings.length === 0;

  const assessment = {
    status: assessmentAvailable
      ? "provisional_available"
      : "review_required",

    available: assessmentAvailable,

    score: assessmentAvailable ? scoreResult : null,

    warnings: assessmentWarnings,

    distinctSupportedSpellingErrors,

    requiresReview: true,

    eligibleForProduction: false,

    automaticAdjustmentsApplied: false,

    affectsOriginalScore: false,
  };

  // ========================================
  // FINAL RESPONSE
  // ========================================

  return {
    success: true,

    engine: "Master Score Resolver",

    version: "1.2.0",

    questionType: "listening-sst",

    status: unresolvedCriteria.length === 0 ? "provisional" : "review_required",

    resolution,

    unresolvedCriteria,

    partialCriteria,

    usesPartialResponse: partialCriteria.length > 0,

    scoreResult,

    assessment,

    consistency: {
      status:
        consistencyWarnings.length > 0
          ? "review_required"
          : unresolvedCriteria.length > 0
            ? "unavailable"
            : "no_warning",

      totalWarnings: consistencyWarnings.length,

      inconsistentCriteria,

      warnings: consistencyWarnings,

      requiresReview: true,

      automaticAdjustmentsApplied: false,

      affectsOriginalScore: false,
    },

    confidenceCounts: confidenceResult.confidenceCounts,

    executionTimeMs: Date.now() - startedAt,

    requiresReview: true,

    eligibleForProduction: false,

    affectsOriginalScore: false,
  };
}
