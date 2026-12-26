import assert from "node:assert/strict";
import { test } from "node:test";

import { validateContext } from "../contextValidator.js";

// ==========================================
// CONTEXT VALIDATOR TEST SUITE
// Version: 2.0.0
// ==========================================

// ==========================================
// TEST HELPER
// ==========================================

async function validate(
  studentAnswer,
  original,
  correction,
  category = "grammar",
  options = {},
) {
  const offset = studentAnswer.indexOf(original);

  const ruleId = options.ruleId || null;

  const error = {
    original,
    correction,
    category,
    offset,
    endOffset: offset + original.length,

    sources: ruleId ? ["nlp", "qwen"] : ["qwen", "gpt"],

    sourceCount: 2,

    hasRuleEvidence: Boolean(ruleId),

    complex: false,

    correctionConflict: false,

    evidence: ruleId
      ? [
          {
            source: "nlp",
            original,
            correction,
            category,
            ruleId,
          },
        ]
      : [],

    ...options,
  };

  const result = await validateContext({
    studentAnswer,

    confidenceResult: {
      success: true,
      results: [error],
    },

    // Disable contextual AI requests during tests.
    useLocalAI: false,
  });

  assert.equal(result.success, true);

  assert.equal(result.results.length, 1);

  return result.results[0];
}

// ==========================================
// 1. SUBJECT-VERB AGREEMENT
// ==========================================

test("Singular subject correction", async () => {
  const result = await validate(
    "Climate change affect the environment.",
    "affect",
    "affects",
  );

  assert.equal(result.contextualDecision, "supported");
});

// ==========================================
// 2. ACCEPTABLE VARIANT
// ==========================================

test("Acceptable temperature variant is not penalised", async () => {
  const result = await validate(
    "Climate change affects global temperature.",
    "temperature",
    "temperatures",
  );

  assert.ok(["uncertain", "rejected"].includes(result.contextualDecision));

  assert.equal(result.eligibleForAutomaticPenalty, false);

  assert.equal(result.affectsOriginalScore, false);
});

// ==========================================
// 3. DIFFERENT MODAL VERB
// ==========================================

test("Modal verb with different sentence", async () => {
  const result = await validate(
    "Students should studies every day.",
    "studies",
    "study",
    "grammar",
    {
      ruleId: "MD_BASEFORM",
    },
  );

  assert.equal(result.contextualDecision, "supported");
});

// ==========================================
// 4. DIFFERENT SPELLING ERROR
// ==========================================

test("Dictionary-supported spelling error", async () => {
  const result = await validate(
    "Education is very importent.",
    "importent",
    "important",
    "spelling",
    {
      ruleId: "MORFOLOGIK_RULE_EN_AU",
    },
  );

  assert.equal(result.contextualDecision, "supported");
});

// ==========================================
// 5. SINGULAR SUBJECT AND VERB AGREEMENT
// ==========================================

test("Singular student requires third-person verb", async () => {
  const result = await validate("The student go to school.", "go", "goes");

  assert.equal(result.contextualDecision, "supported");

  assert.equal(result.eligibleForAutomaticPenalty, false);
});

// ==========================================
// 6. OPTIONAL VOCABULARY CHANGE
// ==========================================

test("Synonym replacement stays uncertain", async () => {
  const result = await validate(
    "Education is important.",
    "important",
    "essential",
    "vocabulary",
  );

  assert.equal(result.contextualDecision, "uncertain");
});

// ==========================================
// 7. INVALID LOCATION
// ==========================================

test("Invalid correction location", async () => {
  const result = await validate(
    "Education is important.",
    "missing",
    "corrected",
  );

  assert.equal(result.contextualDecision, "uncertain");

  assert.equal(result.validationMethod, "invalid_location");
});

// ==========================================
// 8. CONFLICTING CORRECTIONS
// ==========================================

test("Conflicting correction requires review", async () => {
  const result = await validate(
    "Climate change affect the environment.",
    "affect",
    "affects",
    "grammar",
    {
      correctionConflict: true,
    },
  );

  assert.equal(result.contextualDecision, "uncertain");
});

// ==========================================
// 9. COMPLEX CORRECTIONS
// ==========================================

test("Complex correction requires review", async () => {
  const result = await validate(
    "The student go school.",
    "go school",
    "goes to school",
    "grammar",
    {
      complex: true,
    },
  );

  assert.equal(result.contextualDecision, "uncertain");
});

// ==========================================
// 10. PRODUCTION SAFETY
// ==========================================

test("No automatic scoring penalty", async () => {
  const result = await validate(
    "Climate change affect the environment.",
    "affect",
    "affects",
  );

  assert.equal(result.contextualDecision, "supported");

  assert.equal(result.eligibleForAutomaticPenalty, false);

  assert.equal(result.affectsOriginalScore, false);

  assert.equal(result.requiresReview, true);
});
