// ==========================================
// PTE MASTER AI SCORING ENGINE
// Version: 1.5.0
// ==========================================

import { evaluateSSTWithNLP } from "./sst/nlpEvaluator.js";

import { evaluateSSTWithQwen } from "./sst/qwenEvaluator.js";

import { evaluateSSTWithGPT } from "./sst/gptEvaluator.js";

import { detectSyntaxErrors } from "./syntaxErrorDetector.js";

import { validateErrors } from "./errorValidator.js";

import { evaluateConfidence } from "./confidenceEngine.js";

import { validateContext } from "./contextValidator.js";

import { resolveSSTScore } from "./scoreResolver.js";

import {
  normalizeTokenUsage,
  isTokenUsageIncomplete,
  isValidEngineResponse,
  runSafeContextValidation,
} from "./engineRecovery.js";

// ==========================================
// 1. OPERATING MODES
// ==========================================

export const SCORING_MODES = Object.freeze({
  local: Object.freeze(["nlp", "spacy", "qwen"]),

  cloud: Object.freeze(["nlp", "spacy", "gpt"]),

  full: Object.freeze(["nlp", "spacy", "qwen", "gpt"]),
});

const EVALUATORS = Object.freeze({
  nlp: evaluateSSTWithNLP,

  spacy: detectSyntaxErrors,

  qwen: evaluateSSTWithQwen,

  gpt: evaluateSSTWithGPT,
});

// ==========================================
// 2. SAFE ENGINE EXECUTION
// ==========================================

async function runEvaluator(name, input, evaluators = EVALUATORS) {
  const startedAt = Date.now();

  try {
    const evaluator = evaluators[name];

    const result = await evaluator(input);

    const success = isValidEngineResponse(name, result);

    return {
      engine: name,

      success,

      status: success ? result.status || "unknown" : "failed",

      result,

      error: success
        ? null
        : {
            code: result?.success === true
              ? "INVALID_ENGINE_RESPONSE"
              : "EVALUATOR_UNAVAILABLE",

            message: `${name} evaluation unavailable.`,
          },

      executionTimeMs: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      engine: name,

      success: false,

      status: "failed",

      result: null,

      error: {
        code: "EVALUATOR_FAILED",

        message: `${name} evaluation failed.`,

        providerStatus: error?.status || null,
      },

      executionTimeMs: Date.now() - startedAt,
    };
  }
}

// ==========================================
// 3. TOKEN USAGE
// ==========================================

function getTokenUsage(result) {
  return normalizeTokenUsage(result);
}

// ==========================================
// 4. PREPARE CONTEXTUAL SCORING EVIDENCE
// ==========================================

function prepareScoringEvidence(contextual) {
  // Exclude rejected suggestions.
  // Retain uncertain suggestions for review.

  const results = contextual.results.filter(
    (item) => item.contextualDecision !== "rejected",
  );

  return {
    success: true,

    results,

    confidenceCounts: {
      high: results.filter((item) => item.confidence === "high").length,

      medium: results.filter((item) => item.confidence === "medium").length,

      low: results.filter((item) => item.confidence === "low").length,
    },

    requiresReview: true,

    affectsOriginalScore: false,
  };
}

// ==========================================
// 5. MASTER SST EVALUATION
// ==========================================

export async function evaluateMasterSST({
  studentAnswer = "",

  referenceText = "",

  keyPoints = [],

  mode = "local",
} = {}, { evaluators = EVALUATORS, contextValidator = validateContext } = {}) {
  const startedAt = Date.now();

  const answer = String(studentAnswer ?? "").trim();

  const reference = String(referenceText ?? "").trim();

  if (!answer) {
    throw new Error("Student answer is required.");
  }

  if (!reference) {
    throw new Error("Reference transcript is required.");
  }

  if (!Object.hasOwn(SCORING_MODES, mode)) {
    throw new Error(`Invalid scoring mode: ${mode}`);
  }

  const input = {
    studentAnswer: answer,

    referenceText: reference,

    keyPoints: Array.isArray(keyPoints) ? keyPoints : [],
  };

  const selectedEngines = SCORING_MODES[mode];

  // ========================================
  // 6. RUN ALL SELECTED ENGINES IN PARALLEL
  // ========================================

  const evaluations = await Promise.all(
    selectedEngines.map((name) => runEvaluator(name, input, evaluators)),
  );

  const engines = {
    nlp: null,

    spacy: null,

    qwen: null,

    gpt: null,
  };

  for (const evaluation of evaluations) {
    engines[evaluation.engine] = evaluation;
  }

  const nlpResult = engines.nlp?.success ? engines.nlp.result : null;

  const spacyResult = engines.spacy?.success ? engines.spacy.result : null;

  const qwenResult = engines.qwen?.success ? engines.qwen.result : null;

  const gptResult = engines.gpt?.success ? engines.gpt.result : null;

  // ========================================
  // 7. ERROR VALIDATION V1.1
  // Merge all four evidence sources
  // ========================================

  const validation = validateErrors({
    studentAnswer: answer,

    nlpResult,

    spacyResult,

    qwenResult,

    gptResult,
  });

  // ========================================
  // 8. CONFIDENCE EVALUATION V1.1
  // ========================================

  const confidence = evaluateConfidence(validation);

  // ========================================
  // 9. CONTEXTUAL VALIDATION V2
  // LanguageTool + spaCy + optional Qwen
  // ========================================

  const contextual = await runSafeContextValidation({
    contextValidator,
    studentAnswer: answer,

    confidenceResult: confidence,

    // Qwen contextual review is available
    // only in local and full modes.

    useLocalAI: selectedEngines.includes("qwen"),
  });

  const scoringEvidence = prepareScoringEvidence(contextual);

  // ========================================
  // 10. SCORE RESOLUTION
  // ========================================

  // Preserve the existing SST scoring logic.
  // spaCy provides evidence, not marks.

  const scoring = resolveSSTScore({
    studentAnswer: answer,

    qwenResult,

    gptResult,

    confidenceResult: scoringEvidence,
  });

  // ========================================
  // 11. ENGINE HEALTH
  // ========================================

  const completedEngines = evaluations.filter(
    (item) => item.success && item.status === "completed",
  );

  const failedEngines = evaluations.filter((item) => !item.success);

  const degradedEngines = evaluations.filter(
    (item) => item.success && item.status !== "completed",
  );

  const hasDegradedService =
    failedEngines.length > 0 ||
    degradedEngines.length > 0 ||
    contextual.recovered === true;

  // MASTER ASSESSMENT SAFETY GATE

  const resolverAssessment = scoring.assessment;

  const assessmentWarnings = Array.isArray(
    resolverAssessment?.warnings
  )
    ? [...resolverAssessment.warnings]
    : [{ code: "ASSESSMENT_GATE_UNAVAILABLE" }];

  if (failedEngines.length > 0) {
    assessmentWarnings.push({
      code: "REQUESTED_ENGINE_FAILED",
      engines: failedEngines.map(item => item.engine),
    });
  }

  if (degradedEngines.length > 0) {
    assessmentWarnings.push({
      code: "REQUESTED_ENGINE_DEGRADED",
      engines: degradedEngines.map(item => item.engine),
    });
  }

  if (contextual.recovered === true) {
    assessmentWarnings.push({
      code: "CONTEXTUAL_VALIDATION_RECOVERED",
    });
  }

  const assessmentAvailable =
    resolverAssessment?.available === true &&
    resolverAssessment?.score != null &&
    !hasDegradedService &&
    assessmentWarnings.length === 0;

  const assessment = {
    status: assessmentAvailable
      ? "provisional_available"
      : "review_required",

    available: assessmentAvailable,

    score: assessmentAvailable
      ? resolverAssessment.score
      : null,

    warnings: assessmentWarnings,

    requiresReview: true,
    eligibleForProduction: false,
    automaticAdjustmentsApplied: false,
    affectsOriginalScore: false,
  };

  let status = "provisional";

  if (!scoring.scoreResult) {
    status = "review_required";
  } else if (hasDegradedService) {
    status = "degraded";
  }

  // ========================================
  // 12. FINAL MASTER REPORT
  // ========================================

  return {
    success: evaluations.some((item) => item.success),

    scoringAvailable: scoring.scoreResult !== null,

    analysisAvailable:
      engines.nlp?.success === true ||
      engines.spacy?.success === true ||
      engines.qwen?.success === true ||
      engines.gpt?.success === true,

    recovery: {
      contextualRecovered: contextual.recovered === true,

      contextualStatus: contextual.status,

      hasDegradedService,

      requiresReview: true,
    },

    engine: "PTE Master AI Engine",

    version: "1.5.0",

    questionType: "listening-sst",

    mode,

    status,

    engineHealth: {
      requested: selectedEngines,

      completed: completedEngines.map((item) => item.engine),

      failed: failedEngines.map((item) => item.engine),

      degraded: degradedEngines.map((item) => item.engine),
    },

    // ======================================
    // SCORING REPORT
    // ======================================

    // Legacy diagnostic score retained for benchmarks.
    score: scoring.scoreResult,

    diagnosticScore: scoring.scoreResult,

    assessmentAvailable: assessment.available,

    assessment,

    scoring,

    // ======================================
    // INDEPENDENT SYNTAX ANALYSIS
    // New in Version 1.3.0
    // ======================================

    syntaxAnalysis: {
      available: engines.spacy?.success === true,

      status: engines.spacy?.status || "unavailable",

      version: spacyResult?.version ?? null,

      totalPossibleErrors: spacyResult?.totalPossibleErrors ?? null,

      totalCandidates: spacyResult?.totalCandidates ?? null,

      totalVerifiedCorrections: spacyResult?.totalVerifiedCorrections ?? null,

      totalUnverifiedCandidates: spacyResult?.totalUnverifiedCandidates ?? null,

      verificationFailures: spacyResult?.verificationFailures ?? null,

      validationBudgetReached: spacyResult?.validationBudgetReached ?? null,

      results: spacyResult?.results || [],

      paidAPIUsed: false,

      affectsOriginalScore: false,
    },

    // ======================================
    // ERROR ANALYSIS
    // ======================================

    errorAnalysis: {
      totalEngineFlags: validation.totalEngineFlags,

      totalUniqueCorrections: validation.totalUniqueCorrections,

      duplicatesMerged: validation.duplicatesMerged,

      categoryConflicts: validation.categoryConflicts,

      correctionConflicts: validation.correctionConflicts,

      // New source-level diagnostics.

      sourceCounts: validation.sourceCounts,

      categoryCounts: validation.counts,

      totalSyntaxSupportedCorrections:
        validation.totalSyntaxSupportedCorrections,

      confidenceCounts: confidence.confidenceCounts,

      validationCounts: contextual.validationCounts,

      totalSupportedCorrections: contextual.supportedCorrections.length,

      totalRejectedCorrections: contextual.rejectedCorrections.length,

      totalUncertainCorrections: contextual.uncertainCorrections.length,

      supportedCorrections: contextual.supportedCorrections,

      rejectedCorrections: contextual.rejectedCorrections,

      uncertainCorrections: contextual.uncertainCorrections,

      retainedCorrections: scoringEvidence.results,

      retainedConfidenceCounts: scoringEvidence.confidenceCounts,

      results: contextual.results,
    },

    // ======================================
    // TOKEN USAGE
    // ======================================

    usage: {
      cloud: getTokenUsage(gptResult),

      local: getTokenUsage(qwenResult),

      syntax: getTokenUsage(spacyResult),

      contextualLocal: contextual.localUsage,

      contextualAIRequests: contextual.localAIRequests,

      contextualUsageIncomplete: contextual.usageIncomplete,

      paidAPIRequested: selectedEngines.includes("gpt"),

      localUsageIncomplete:
        selectedEngines.includes("qwen") &&
        isTokenUsageIncomplete(qwenResult),

      cloudUsageIncomplete:
        selectedEngines.includes("gpt") &&
        isTokenUsageIncomplete(gptResult),
    },

    // ======================================
    // PERFORMANCE
    // ======================================

    performance: {
      totalExecutionTimeMs: Date.now() - startedAt,

      nlpExecutionTimeMs: engines.nlp?.executionTimeMs ?? null,

      spacyExecutionTimeMs: engines.spacy?.executionTimeMs ?? null,

      qwenExecutionTimeMs: engines.qwen?.executionTimeMs ?? null,

      gptExecutionTimeMs: engines.gpt?.executionTimeMs ?? null,

      validationTimeMs: validation.executionTimeMs,

      confidenceTimeMs: confidence.executionTimeMs,

      contextualValidationTimeMs: contextual.executionTimeMs,

      scoringTimeMs: scoring.executionTimeMs,
    },

    engines,

    // ======================================
    // PRODUCTION SAFETY
    // ======================================

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    eligibleForProduction: false,

    affectsOriginalScore: false,
  };
}
