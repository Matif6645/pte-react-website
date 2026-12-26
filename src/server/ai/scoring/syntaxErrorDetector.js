// ==========================================
// PTE SYNTAX ERROR DETECTION ENGINE
// Version: 1.0.0
// Provider: Local spaCy
// ==========================================

import { evaluateWithSyntax } from "./syntaxEvaluator.js";

import { compareSyntax } from "./contrastiveSyntax.js";

// ==========================================
// 1. SUPPORTED GRAMMAR RULES
// ==========================================

const SUPPORTED_RULES = Object.freeze({
  PTE_SVA_001: "subject_verb_agreement",
  PTE_MODAL_001: "modal_verb",
});

const MAX_CANDIDATES = 20;

// ==========================================
// 2. GENERATE THIRD-PERSON VERB FORM
// ==========================================

function createThirdPersonForm(lemma) {
  const word = lemma.toLowerCase();

  if (word === "have") return "has";
  if (word === "do") return "does";
  if (word === "be") return "is";

  if (/[^aeiou]y$/.test(word)) {
    return word.slice(0, -1) + "ies";
  }

  if (/(s|sh|ch|x|z|o)$/.test(word)) {
    return word + "es";
  }

  return word + "s";
}

// ==========================================
// 3. PRESERVE CAPITALIZATION
// ==========================================

function preserveCase(original, correction) {
  if (original === original.toUpperCase()) {
    return correction.toUpperCase();
  }

  if (original[0] === original[0].toUpperCase()) {
    return correction[0].toUpperCase() + correction.slice(1);
  }

  return correction;
}

// ==========================================
// 4. CONVERT PYTHON OFFSET TO JS OFFSET
// ==========================================

function convertOffset(text, pythonOffset) {
  const characters = Array.from(text);

  if (
    !Number.isInteger(pythonOffset) ||
    pythonOffset < 0 ||
    pythonOffset >= characters.length
  ) {
    return -1;
  }

  return characters.slice(0, pythonOffset).join("").length;
}

// ==========================================
// 5. GENERATE SAFE CORRECTION
// ==========================================

function generateCorrection(rule) {
  if (
    !rule ||
    rule.decision !== "possible_error" ||
    !Object.hasOwn(SUPPORTED_RULES, rule.ruleId)
  ) {
    return null;
  }

  const original = rule.verb;
  const lemma = rule.verbLemma;
  const tag = rule.verbTag;

  if (
    typeof original !== "string" ||
    typeof lemma !== "string" ||
    !/^[a-z]+$/i.test(original) ||
    !/^[a-z]+$/i.test(lemma)
  ) {
    return null;
  }

  // Leave complex auxiliary constructions
  // for additional validation.

  if (["be", "have", "do"].includes(lemma.toLowerCase())) {
    return null;
  }

  let correction = null;

  // Modal verb requires base form.

  if (rule.ruleId === "PTE_MODAL_001") {
    if (tag === "VBZ") {
      correction = lemma.toLowerCase();
    }
  }

  // Subject-verb agreement.

  if (rule.ruleId === "PTE_SVA_001") {
    if (tag === "VBZ") {
      correction = lemma.toLowerCase();
    }

    if (["VB", "VBP"].includes(tag)) {
      correction = createThirdPersonForm(lemma);
    }
  }

  if (!correction) return null;

  correction = preserveCase(original, correction);

  if (original === correction) {
    return null;
  }

  return correction;
}

// ==========================================
// 6. MAIN SYNTAX ERROR DETECTOR
// ==========================================

export async function detectSyntaxErrors({
  studentAnswer = "",
  evaluator = evaluateWithSyntax,
  verifier = compareSyntax,
} = {}) {
  const startedAt = Date.now();

  const buildResult = (details = {}) => ({
    success: true,

    engine: "PTE Syntax Error Detector",

    version: "1.0.0",

    provider: "spacy",

    status: "completed",

    totalPossibleErrors: 0,

    totalCandidates: 0,

    totalVerifiedCorrections: 0,

    totalUnverifiedCandidates: 0,

    results: [],

    ...details,

    usage: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    },

    executionTimeMs: Date.now() - startedAt,

    paidAPIUsed: false,

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,
  });

  // Validate input.

  if (
    typeof studentAnswer !== "string" ||
    !studentAnswer.trim() ||
    studentAnswer.length > 10000
  ) {
    return buildResult({
      success: false,
      status: "failed",
      message: "Invalid student answer.",
    });
  }

  const text = studentAnswer.trim();

  try {
    // ======================================
    // 7. ANALYZE ORIGINAL ANSWER
    // ======================================

    const syntax = await evaluator({ text });

    if (syntax?.success !== true || !Array.isArray(syntax.results)) {
      return buildResult({
        success: false,
        status: "failed",
        serviceUnavailable: syntax?.serviceUnavailable === true,
        message: "Syntax analysis unavailable.",
      });
    }

    const possibleErrors = syntax.results.filter(
      (rule) => rule?.decision === "possible_error",
    );

    const candidates = [];

    const seen = new Set();

    // ======================================
    // 8. GENERATE CORRECTION CANDIDATES
    // ======================================

    for (const rule of possibleErrors) {
      const correction = generateCorrection(rule);

      if (!correction) continue;

      const original = rule.verb;

      const offset = convertOffset(text, rule.verbOffset);

      if (offset < 0) continue;

      const endOffset = offset + original.length;

      // Verify exact text location.

      if (text.slice(offset, endOffset) !== original) {
        continue;
      }

      // Prevent partial-word replacements.

      const before = Array.from(text.slice(0, offset)).pop() || "";

      const after = Array.from(text.slice(endOffset))[0] || "";

      if (
        /[\p{L}\p{N}\p{M}]/u.test(before) ||
        /[\p{L}\p{N}\p{M}]/u.test(after)
      ) {
        continue;
      }

      const key = JSON.stringify([offset, original, correction]);

      if (seen.has(key)) continue;

      seen.add(key);

      candidates.push({
        original,
        correction,
        offset,
        endOffset,

        category: "grammar",

        grammarCategory: SUPPORTED_RULES[rule.ruleId],

        ruleId: rule.ruleId,

        source: "spacy",

        subject: rule.subject,

        verbLemma: rule.verbLemma,

        verbTag: rule.verbTag,

        explanation: rule.explanation,
      });
    }

    // ======================================
    // 9. VERIFY EACH GENERATED CORRECTION
    // ======================================

    const results = [];

    const selectedCandidates = candidates.slice(0, MAX_CANDIDATES);

    let verificationFailures = 0;

    for (const candidate of selectedCandidates) {
      try {
        const verification = await verifier({
          text,

          original: candidate.original,

          correction: candidate.correction,

          offset: candidate.offset,
        });

        if (verification?.success !== true) {
          verificationFailures++;
          continue;
        }

        if (verification.decision !== "supported") {
          continue;
        }

        results.push({
          ...candidate,

          explanation: verification.explanation || candidate.explanation,

          validationMethod: "contrastive_syntax",

          contextualDecision: "supported",

          verified: true,

          verification,

          requiresReview: true,

          eligibleForAutomaticPenalty: false,

          affectsOriginalScore: false,
        });
      } catch {
        verificationFailures++;
      }
    }

    // ======================================
    // 10. FINAL DETECTION REPORT
    // ======================================

    results.sort((a, b) => a.offset - b.offset);

    return buildResult({
      status:
        verificationFailures > 0 || candidates.length > MAX_CANDIDATES
          ? "partial"
          : "completed",

      totalPossibleErrors: possibleErrors.length,

      totalCandidates: candidates.length,

      totalVerifiedCorrections: results.length,

      totalUnverifiedCandidates: candidates.length - results.length,

      verificationFailures,

      validationBudgetReached: candidates.length > MAX_CANDIDATES,

      results,
    });
  } catch {
    return buildResult({
      success: false,

      status: "failed",

      message: "Independent syntax detection failed.",
    });
  }
}
