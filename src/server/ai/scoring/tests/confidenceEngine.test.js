import assert from "node:assert/strict";
import { test } from "node:test";

import { evaluateConfidence } from "../confidenceEngine.js";

// ==========================================
// CONFIDENCE ENGINE TEST SUITE
// Engine version: 1.1.0
// ==========================================

// ==========================================
// 1. TEST DATA
// ==========================================

const syntaxEvidence = {
  source: "spacy",
  original: "discuss",
  correction: "discusses",
  category: "grammar",
  ruleId: "PTE_SVA_001",
  verified: true,
};

const nlpEvidence = {
  source: "nlp",
  original: "discuss",
  correction: "discusses",
  category: "grammar",
  ruleId: "AGREEMENT_SENT_START_2",
};

// ==========================================
// 2. TEST HELPER
// ==========================================

function evaluate(overrides = {}) {
  const error = {
    original: "discuss",
    correction: "discusses",
    category: "grammar",

    offset: 12,
    endOffset: 19,

    sources: [],
    evidence: [],

    categoryConflict: false,
    correctionConflict: false,
    complex: false,

    ...overrides,
  };

  const result = evaluateConfidence({
    success: true,
    results: [error],
  });

  assert.equal(result.success, true);
  assert.equal(result.version, "1.1.0");
  assert.equal(result.totalCorrections, 1);

  assert.equal(result.results.length, 1);

  assert.equal(result.eligibleForAutomaticPenalty, false);

  assert.equal(result.affectsOriginalScore, false);

  const correction = result.results[0];

  assert.equal(correction.requiresReview, true);

  assert.equal(correction.eligibleForAutomaticPenalty, false);

  assert.equal(correction.affectsOriginalScore, false);

  assert.equal(correction.isCorrect, null);

  return correction;
}

// ==========================================
// TEST 1: QWEN ONLY
// ==========================================

test("Qwen-only evidence receives low confidence", () => {
  const result = evaluate({
    sources: ["qwen"],
  });

  assert.equal(result.evidenceScore, 20);
  assert.equal(result.confidence, "low");
  assert.equal(result.hasRuleEvidence, false);

  assert.equal(result.recommendation, "contextual_review");
});

// ==========================================
// TEST 2: VERIFIED SPACY
// ==========================================

test("Verified spaCy receives rule evidence bonus", () => {
  const result = evaluate({
    sources: ["spacy"],
    evidence: [syntaxEvidence],
  });

  assert.equal(result.evidenceScore, 55);
  assert.equal(result.confidence, "medium");
  assert.equal(result.hasSyntaxEvidence, true);

  assert.deepEqual(result.supportingRules, ["PTE_SVA_001"]);
});

// ==========================================
// TEST 3: SPACY AND QWEN
// ==========================================

test("spaCy and Qwen produce medium confidence", () => {
  const result = evaluate({
    sources: ["spacy", "qwen"],
    evidence: [syntaxEvidence],
  });

  assert.equal(result.evidenceScore, 75);
  assert.equal(result.confidence, "medium");
  assert.equal(result.totalCountedSources, 2);
});

// ==========================================
// TEST 4: SPACY AND LANGUAGETOOL
// ==========================================

test("spaCy and LanguageTool produce high confidence", () => {
  const result = evaluate({
    sources: ["spacy", "nlp"],
    evidence: [syntaxEvidence, nlpEvidence],
  });

  assert.equal(result.evidenceScore, 85);
  assert.equal(result.confidence, "high");

  assert.equal(result.hasSyntaxEvidence, true);

  assert.equal(result.hasLanguageToolEvidence, true);

  assert.equal(result.recommendation, "prioritize_for_validation");
});

// ==========================================
// TEST 5: DUPLICATE EVIDENCE
// ==========================================

test("Duplicate spaCy evidence is counted only once", () => {
  const result = evaluate({
    sources: ["spacy", "spacy", "spacy"],

    evidence: [syntaxEvidence, syntaxEvidence, syntaxEvidence],
  });

  assert.equal(result.evidenceScore, 55);
  assert.equal(result.confidence, "medium");
  assert.equal(result.totalCountedSources, 1);

  assert.deepEqual(result.supportingRules, ["PTE_SVA_001"]);
});

// ==========================================
// TEST 6: UNVERIFIED SPACY
// ==========================================

test("Unverified spaCy evidence is ignored", () => {
  const result = evaluate({
    sources: ["spacy"],

    evidence: [
      {
        ...syntaxEvidence,
        verified: false,
      },
    ],
  });

  assert.equal(result.evidenceScore, 0);
  assert.equal(result.confidence, "low");
  assert.equal(result.hasSyntaxEvidence, false);
  assert.equal(result.hasRuleEvidence, false);
  assert.equal(result.totalCountedSources, 0);
});

// ==========================================
// TEST 7: CONFLICTING CORRECTIONS
// ==========================================

test("Conflicting corrections reduce confidence", () => {
  const result = evaluate({
    sources: ["spacy", "nlp"],
    evidence: [syntaxEvidence, nlpEvidence],

    correctionConflict: true,
  });

  assert.equal(result.evidenceScore, 55);
  assert.equal(result.confidence, "medium");

  assert.equal(result.recommendation, "verify_correction");
});

// ==========================================
// TEST 8: ALL FOUR ENGINES
// ==========================================

test("All four engines cannot exceed 100 points", () => {
  const result = evaluate({
    sources: ["nlp", "spacy", "qwen", "gpt"],

    evidence: [nlpEvidence, syntaxEvidence],
  });

  assert.equal(result.evidenceScore, 100);
  assert.equal(result.confidence, "high");
  assert.equal(result.totalCountedSources, 4);

  assert.equal(result.eligibleForAutomaticPenalty, false);
});

// ==========================================
// TEST 9: MISMATCHED CORRECTION
// ==========================================

test("Mismatched rule evidence is ignored", () => {
  const result = evaluate({
    sources: ["spacy"],

    evidence: [
      {
        ...syntaxEvidence,
        correction: "discussed",
      },
    ],
  });

  assert.equal(result.evidenceScore, 0);
  assert.equal(result.confidence, "low");
  assert.equal(result.hasSyntaxEvidence, false);
  assert.equal(result.hasRuleEvidence, false);
});

// ==========================================
// TEST 10: COMPLEX CORRECTION
// ==========================================

test("Complex correction reduces confidence", () => {
  const result = evaluate({
    sources: ["spacy", "nlp"],
    evidence: [syntaxEvidence, nlpEvidence],

    complex: true,
  });

  assert.equal(result.evidenceScore, 65);
  assert.equal(result.confidence, "medium");

  assert.equal(result.requiresReview, true);
});
