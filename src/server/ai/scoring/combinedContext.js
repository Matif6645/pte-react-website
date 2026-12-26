// ==========================================
// PTE COMBINED CONTEXT VALIDATION ENGINE
// Version: 1.0.0
// ==========================================

import { compareGrammar } from "./contrastiveGrammar.js";

import { compareSyntax } from "./contrastiveSyntax.js";

import { validateWithContextualAI } from "./contextualAI.js";

// ==========================================
// COMBINED VALIDATION
// ==========================================

export async function validateCombinedContext({
  text = "",
  original = "",
  correction = "",
  offset,
  useLocalAI = false,
} = {}) {
  const startedAt = Date.now();

  const buildResult = (decision, explanation, details = {}) => ({
    success: true,

    engine: "PTE Combined Context Engine",
    version: "1.0.0",

    original,
    correction,
    offset,

    decision,
    explanation,

    ...details,

    executionTimeMs: Date.now() - startedAt,

    paidAPIUsed: false,
    requiresReview: true,
    eligibleForAutomaticPenalty: false,
    affectsOriginalScore: false,
  });

  // ========================================
  // INPUT VALIDATION
  // ========================================

  if (
    typeof text !== "string" ||
    typeof original !== "string" ||
    typeof correction !== "string" ||
    !text.trim() ||
    !original.trim() ||
    !correction.trim() ||
    original === correction ||
    text.length > 2000 ||
    original.length > 100 ||
    correction.length > 100 ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    text.slice(offset, offset + original.length) !== original
  ) {
    return buildResult("uncertain", "Invalid correction input.");
  }

  const input = {
    text,
    original,
    correction,
    offset,
  };

  // ========================================
  // SAFE ENGINE EXECUTION
  // ========================================

  const runEngine = async (name, evaluator) => {
    try {
      const result = await evaluator(input);

      if (
        !result ||
        result.success !== true ||
        !["supported", "rejected", "uncertain"].includes(result.decision)
      ) {
        return {
          engine: name,
          success: false,
          decision: "uncertain",
        };
      }

      return result;
    } catch {
      return {
        engine: name,
        success: false,
        decision: "uncertain",
      };
    }
  };

  // ========================================
  // RULE-BASED EVIDENCE
  // ========================================

  const [grammar, syntax] = await Promise.all([
    runEngine("LanguageTool", compareGrammar),

    runEngine("spaCy", compareSyntax),
  ]);

  const evidence = {
    grammar,
    syntax,
    contextualAI: null,
  };

  const supported = [grammar, syntax].filter(
    (item) => item.success === true && item.decision === "supported",
  );

  const rejected = [grammar, syntax].filter(
    (item) => item.success === true && item.decision === "rejected",
  );

  // ========================================
  // CONFLICTING RULE EVIDENCE
  // ========================================

  if (supported.length > 0 && rejected.length > 0) {
    return buildResult(
      "uncertain",

      "Grammar and syntax evidence conflict.",

      {
        evidence,
        validationMethod: "rule_conflict",
        evidenceConflict: true,
        localAIUsed: false,
      },
    );
  }

  // ========================================
  // REJECT INCORRECT CORRECTIONS
  // ========================================

  if (rejected.length > 0) {
    return buildResult(
      "rejected",

      rejected[0].explanation,

      {
        evidence,
        validationMethod: "rule_based",
        grammarCategory: rejected[0].grammarCategory ?? null,

        localAIUsed: false,
      },
    );
  }

  // ========================================
  // SUPPORT RULE-BASED CORRECTIONS
  // ========================================

  if (supported.length > 0) {
    return buildResult(
      "supported",

      supported[0].explanation,

      {
        evidence,
        validationMethod: "rule_based",
        grammarCategory: supported[0].grammarCategory ?? null,

        localAIUsed: false,
      },
    );
  }

  // ========================================
  // OPTIONAL LOCAL AI REVIEW
  // ========================================

  if (useLocalAI === true) {
    const contextualAI = await runEngine("Qwen", validateWithContextualAI);

    evidence.contextualAI = contextualAI;

    return buildResult(
      "uncertain",

      "AI reasoning is available, but independent grammatical verification is insufficient.",

      {
        evidence,

        validationMethod: "ai_review_only",

        aiSuggestedDecision: contextualAI.decision,

        grammarCategory: contextualAI.grammarCategory ?? null,

        localAIUsed: true,

        localUsage: contextualAI.usage ?? null,
      },
    );
  }

  // ========================================
  // INSUFFICIENT EVIDENCE
  // ========================================

  return buildResult(
    "uncertain",

    "Insufficient grammatical evidence to verify this correction.",

    {
      evidence,
      validationMethod: "insufficient_evidence",
      localAIUsed: false,
    },
  );
}
