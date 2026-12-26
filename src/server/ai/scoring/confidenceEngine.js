// ==========================================
// MASTER AI CONFIDENCE ENGINE
// Version: 1.1.0
// ==========================================

const ENGINE_WEIGHTS = Object.freeze({
  nlp: 30,
  spacy: 30,
  qwen: 20,
  gpt: 20,
});

const SPACY_RULES = new Set(["PTE_SVA_001", "PTE_MODAL_001"]);

// ==========================================
// 1. VERIFY RULE EVIDENCE
// ==========================================

function getRuleEvidence(error, evidence) {
  return evidence.filter((item) => {
    if (
      !item ||
      !item.ruleId ||
      item.category !== error.category ||
      item.original !== error.original ||
      item.correction !== error.correction
    ) {
      return false;
    }

    // LanguageTool evidence.

    if (item.source === "nlp") {
      return true;
    }

    // Verified spaCy evidence.

    if (item.source === "spacy") {
      return SPACY_RULES.has(item.ruleId) && item.verified === true;
    }

    return false;
  });
}

// ==========================================
// 2. ANALYZE INDIVIDUAL CORRECTION
// ==========================================

function analyzeCorrection(error) {
  let evidenceScore = 0;

  const reasons = [];

  const evidence = Array.isArray(error.evidence) ? error.evidence : [];

  const ruleEvidence = getRuleEvidence(error, evidence);

  const hasRuleEvidence = ruleEvidence.length > 0;

  const hasLanguageToolEvidence = ruleEvidence.some(
    (item) => item.source === "nlp",
  );

  const hasSyntaxEvidence = ruleEvidence.some(
    (item) => item.source === "spacy",
  );

  // ========================================
  // 3. COUNT UNIQUE EVIDENCE SOURCES
  // ========================================

  const sources = [
    ...new Set(Array.isArray(error.sources) ? error.sources : []),
  ].filter((source) => {
    if (!Object.hasOwn(ENGINE_WEIGHTS, source)) {
      return false;
    }

    // spaCy must provide verified evidence.

    if (source === "spacy") {
      return hasSyntaxEvidence;
    }

    return true;
  });

  for (const source of sources) {
    evidenceScore += ENGINE_WEIGHTS[source];
  }

  reasons.push(`${sources.length} engine(s) support this correction.`);

  // ========================================
  // 4. RULE-BASED EVIDENCE BONUS
  // ========================================

  // Award the bonus only once, even when
  // multiple grammatical rules support it.

  if (hasRuleEvidence) {
    evidenceScore += 25;
  }

  if (hasLanguageToolEvidence) {
    reasons.push("Supported by a matching LanguageTool rule.");
  }

  if (hasSyntaxEvidence) {
    reasons.push("Supported by verified spaCy grammatical evidence.");
  }

  // ========================================
  // 5. CATEGORY CONFLICT
  // ========================================

  if (error.categoryConflict) {
    if (hasRuleEvidence) {
      evidenceScore -= 5;

      reasons.push("Category disagreement has rule-based support.");
    } else {
      evidenceScore -= 15;

      reasons.push("Engines disagree on the error category.");
    }
  }

  // ========================================
  // 6. CONFLICTING CORRECTIONS
  // ========================================

  if (error.correctionConflict) {
    evidenceScore -= 30;

    reasons.push("An overlapping alternative correction exists.");
  }

  // ========================================
  // 7. COMPLEX EDITS
  // ========================================

  if (error.complex) {
    evidenceScore -= 20;

    reasons.push("Complex correction requires contextual review.");
  }

  // Keep evidence score within 0-100.

  evidenceScore = Math.max(0, Math.min(100, evidenceScore));

  // ========================================
  // 8. CLASSIFY EVIDENCE LEVEL
  // ========================================

  let confidence = "low";

  if (
    evidenceScore >= 80 &&
    hasRuleEvidence &&
    !error.correctionConflict &&
    !error.complex
  ) {
    confidence = "high";
  } else if (evidenceScore >= 40) {
    confidence = "medium";
  }

  // ========================================
  // 9. RECOMMEND REVIEW ACTION
  // ========================================

  let recommendation = "contextual_review";

  if (confidence === "high") {
    recommendation = "prioritize_for_validation";
  } else if (confidence === "medium") {
    recommendation = "verify_correction";
  }

  return {
    ...error,

    evidenceScore,

    confidence,

    confidenceReasons: reasons,

    hasRuleEvidence,

    hasLanguageToolEvidence,

    hasSyntaxEvidence,

    supportingRules: [...new Set(ruleEvidence.map((item) => item.ruleId))],

    countedSources: sources,

    totalCountedSources: sources.length,

    recommendation,

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,

    isCorrect: null,
  };
}

// ==========================================
// 10. MASTER CONFIDENCE FUNCTION
// ==========================================

export function evaluateConfidence(validationResult) {
  const startedAt = Date.now();

  if (!validationResult?.success || !Array.isArray(validationResult.results)) {
    throw new Error("A valid error validation result is required.");
  }

  const results = validationResult.results.map(analyzeCorrection);

  const high = results.filter((item) => item.confidence === "high");

  const medium = results.filter((item) => item.confidence === "medium");

  const low = results.filter((item) => item.confidence === "low");

  return {
    success: true,

    engine: "Master Confidence Engine",

    version: "1.1.0",

    totalCorrections: results.length,

    confidenceCounts: {
      high: high.length,
      medium: medium.length,
      low: low.length,
    },

    highConfidenceCorrections: high,

    mediumConfidenceCorrections: medium,

    lowConfidenceCorrections: low,

    results,

    executionTimeMs: Date.now() - startedAt,

    requiresValidation: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,
  };
}
