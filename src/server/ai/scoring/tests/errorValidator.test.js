import assert from "node:assert/strict";
import { test } from "node:test";
import { validateErrors } from "../errorValidator.js";

const studentAnswer = "The lecture discuss climate change.";

const grammarError = {
  original: "discuss",
  correction: "discusses",
  category: "grammar",
  offset: 12,
  endOffset: 19,
};

const nlpError = {
  ...grammarError,
  ruleId: "AGREEMENT_SENT_START_2",
};

const syntaxError = {
  ...grammarError,
  ruleId: "PTE_SVA_001",
  grammarCategory: "subject_verb_agreement",
  verified: true,
  contextualDecision: "supported",
  subject: "lecture",
  verbLemma: "discuss",

  verification: {
    success: true,
    decision: "supported",
    ruleId: "PTE_SVA_001",
    original: "discuss",
    correction: "discusses",
    originalText: studentAnswer,
    originalRule: {
      verbOffset: 12,
    },
  },
};

// ==========================================
// TEST HELPER
// ==========================================

function validate(overrides = {}) {
  const result = validateErrors({
    studentAnswer,
    ...overrides,
  });

  assert.equal(result.success, true);
  assert.equal(result.version, "1.1.0");
  assert.equal(result.requiresValidation, true);
  assert.equal(result.eligibleForAutomaticPenalty, false);
  assert.equal(result.affectsOriginalScore, false);

  for (const correction of result.results) {
    assert.equal(correction.requiresReview, true);
    assert.equal(correction.eligibleForAutomaticPenalty, false);
    assert.equal(correction.affectsOriginalScore, false);
    assert.equal(correction.isCorrect, null);
  }

  return result;
}

// ==========================================
// TEST 1: DUPLICATE CORRECTIONS
// ==========================================

test("Duplicate corrections merge across engines", () => {
  const result = validate({
    nlpResult: {
      results: [nlpError, nlpError],
    },
    qwenResult: {
      errors: [grammarError],
    },
    gptResult: {
      errors: [grammarError],
    },
  });

  assert.equal(result.totalEngineFlags, 4);
  assert.equal(result.totalUniqueCorrections, 1);
  assert.equal(result.duplicatesMerged, 3);
  assert.equal(result.results[0].sourceCount, 3);
  assert.equal(result.results[0].agreement, "strong");
});

// ==========================================
// TEST 2: VERIFIED SPACY
// ==========================================

test("Verified spaCy correction is accepted", () => {
  const result = validate({
    spacyResult: {
      success: true,
      results: [syntaxError],
    },
  });

  assert.equal(result.totalUniqueCorrections, 1);
  assert.equal(result.sourceCounts.spacy, 1);
  assert.equal(result.totalSyntaxSupportedCorrections, 1);

  const correction = result.results[0];

  assert.equal(correction.hasVerifiedSyntaxEvidence, true);
  assert.equal(correction.grammarCategory, "subject_verb_agreement");

  assert.deepEqual(correction.syntaxRules, ["PTE_SVA_001"]);
});

// ==========================================
// TEST 3: INVALID SPACY
// ==========================================

test("Invalid spaCy verification is rejected", () => {
  const invalidErrors = [
    { ...syntaxError, verified: false },
    { ...syntaxError, contextualDecision: "uncertain" },
    { ...syntaxError, ruleId: "UNKNOWN_RULE" },
    { ...syntaxError, grammarCategory: "modal_verb" },
    { ...syntaxError, offset: 0, endOffset: 7 },
    { ...syntaxError, verification: null },
    {
      ...syntaxError,
      verification: {
        ...syntaxError.verification,
        correction: "discussed",
      },
    },
    {
      ...syntaxError,
      verification: {
        ...syntaxError.verification,
        originalText: "Different sentence.",
      },
    },
    {
      ...syntaxError,
      verification: {
        ...syntaxError.verification,
        originalRule: {
          verbOffset: 0,
        },
      },
    },
  ];

  for (const error of invalidErrors) {
    const result = validate({
      spacyResult: {
        success: true,
        results: [error],
      },
    });

    assert.equal(result.totalUniqueCorrections, 0);
    assert.equal(result.sourceCounts.spacy, 0);
  }
});

// ==========================================
// TEST 4: GRAMMAR AND SPELLING
// ==========================================

test("Grammar and spelling are counted separately", () => {
  const answer = "The lecture discuss climate change and emisions.";

  const result = validate({
    studentAnswer: answer,

    nlpResult: {
      results: [
        nlpError,
        {
          original: "emisions",
          correction: "emissions",
          category: "spelling",
          offset: answer.indexOf("emisions"),
          ruleId: "MORFOLOGIK_RULE_EN_AU",
        },
      ],
    },
  });

  assert.equal(result.totalUniqueCorrections, 2);

  assert.deepEqual(result.counts, {
    grammar: 1,
    spelling: 1,
    vocabulary: 0,
    punctuation: 0,
  });
});

// ==========================================
// TEST 5: CATEGORY CONFLICTS
// ==========================================

test("Verified grammar evidence resolves category conflicts", () => {
  const result = validate({
    spacyResult: {
      success: true,
      results: [syntaxError],
    },

    qwenResult: {
      errors: [{ ...grammarError, category: "vocabulary" }],
    },

    gptResult: {
      errors: [{ ...grammarError, category: "vocabulary" }],
    },
  });

  assert.equal(result.totalUniqueCorrections, 1);
  assert.equal(result.categoryConflicts, 1);
  assert.equal(result.results[0].category, "grammar");
  assert.equal(result.results[0].categoryConflict, true);
  assert.equal(result.results[0].correctionConflict, false);
});

// ==========================================
// TEST 6: OVERLAPPING CORRECTIONS
// ==========================================

test("Overlapping alternative corrections are flagged", () => {
  const result = validate({
    qwenResult: {
      errors: [grammarError],
    },

    gptResult: {
      errors: [{ ...grammarError, correction: "discussed" }],
    },
  });

  assert.equal(result.totalUniqueCorrections, 2);
  assert.equal(result.correctionConflicts, 2);

  for (const correction of result.results) {
    assert.equal(correction.correctionConflict, true);
  }
});

// ==========================================
// TEST 7: INVALID WORD LOCATIONS
// ==========================================

test("Missing words rejected and unique locations recovered", () => {
  const result = validate({
    qwenResult: {
      errors: [
        {
          original: "missing",
          correction: "corrected",
          category: "grammar",
          offset: 0,
        },
        {
          ...grammarError,
          offset: 999,
        },
      ],
    },
  });

  assert.equal(result.totalUniqueCorrections, 1);
  assert.equal(result.results[0].offset, 12);
  assert.equal(result.results[0].endOffset, 19);
});

// ==========================================
// TEST 8: REPEATED WORDS
// ==========================================

test("Repeated words require precise locations", () => {
  const answer = "The lecture discuss science. The teacher discuss history.";

  const firstOffset = answer.indexOf("discuss");
  const secondOffset = answer.lastIndexOf("discuss");

  const result = validate({
    studentAnswer: answer,

    qwenResult: {
      errors: [
        { ...grammarError, offset: firstOffset },
        { ...grammarError, offset: secondOffset },
        { ...grammarError, offset: undefined },
      ],
    },
  });

  assert.equal(result.totalUniqueCorrections, 2);

  assert.deepEqual(
    result.results.map((item) => item.offset),
    [firstOffset, secondOffset],
  );

  assert.equal(result.correctionConflicts, 0);
});

// ==========================================
// TEST 9: COMPLEX CORRECTIONS
// ==========================================

test("Complex corrections require review", () => {
  const answer = "The student go school.";

  const result = validate({
    studentAnswer: answer,

    qwenResult: {
      errors: [
        {
          original: "go school",
          correction: "goes to school",
          category: "grammar",
          offset: answer.indexOf("go school"),
        },
      ],
    },
  });

  assert.equal(result.totalUniqueCorrections, 1);
  assert.equal(result.results[0].complex, true);
  assert.equal(result.results[0].requiresReview, true);
});

// ==========================================
// TEST 10: PRODUCTION SAFETY
// ==========================================

test("Error validation cannot change student marks", () => {
  const result = validate({
    nlpResult: {
      results: [nlpError],
    },

    spacyResult: {
      success: true,
      results: [syntaxError],
    },

    qwenResult: {
      errors: [grammarError],
    },

    gptResult: {
      errors: [grammarError],
    },
  });

  assert.equal(result.totalEngineFlags, 4);
  assert.equal(result.totalUniqueCorrections, 1);
  assert.equal(result.duplicatesMerged, 3);

  const correction = result.results[0];

  assert.equal(correction.sourceCount, 4);
  assert.equal(correction.agreement, "strong");
  assert.equal(correction.hasVerifiedSyntaxEvidence, true);
  assert.equal(correction.eligibleForAutomaticPenalty, false);
  assert.equal(correction.affectsOriginalScore, false);
  assert.equal(result.affectsOriginalScore, false);
});
