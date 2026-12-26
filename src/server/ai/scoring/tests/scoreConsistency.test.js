import test from "node:test";
import assert from "node:assert/strict";

import { resolveSSTScore } from "../scoreResolver.js";

// ==========================================
// SCORE CONSISTENCY TESTS
// Version: 1.1.0
// Target: Score Resolver V1.2.0
// ==========================================

const STUDENT_ANSWER =
  "The lecture discuss climate change and its environmental impacts. Rising global temperatures causes melting glaciers and extreme weather events. Human activities increase greenhouse gas emisions through burning fossil fuels. Governments should invests in renewable energy and sustainable practices, while individuals can reduces energy consumption and waste to protect the environment.";

// ==========================================
// TEST HELPERS
// ==========================================

function model({ status = "completed", success = true, criteria = {} } = {}) {
  return {
    success,
    status,

    criteria: {
      content: 3,
      grammar: 2,
      vocabulary: 1,
      spelling: 1,

      ...criteria,
    },
  };
}

function correction({
  category = "grammar",
  original = "discuss",
  replacement = "discusses",
  confidence = "high",
  decision = "supported",
} = {}) {
  return {
    category,

    original,

    correction: replacement,

    confidence,

    contextualDecision: decision,

    requiresReview: true,

    affectsOriginalScore: false,
  };
}

function resolve({ qwenResult = model(), gptResult = null, errors = [] } = {}) {
  return resolveSSTScore({
    studentAnswer: STUDENT_ANSWER,

    qwenResult,

    gptResult,

    confidenceResult: {
      success: true,

      results: errors,

      confidenceCounts: {
        high: errors.filter((item) => item.confidence === "high").length,

        medium: errors.filter((item) => item.confidence === "medium").length,

        low: errors.filter((item) => item.confidence === "low").length,
      },
    },
  });
}

// ==========================================
// 1. PARTIAL RESPONSE HANDLING
// ==========================================

test("Consistency: partial response preserves valid scores", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",
    }),
  });

  assert.equal(result.version, "1.2.0");

  assert.equal(result.status, "provisional");

  assert.equal(result.scoreResult.finalScore, 9);

  assert.equal(result.usesPartialResponse, true);

  assert.equal(result.partialCriteria.length, 4);
});

test("Consistency: invalid partial criterion remains unresolved", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",

      criteria: {
        grammar: null,
      },
    }),
  });

  assert.equal(result.resolution.grammar.score, null);

  assert.equal(result.resolution.content.score, 3);

  assert.equal(result.scoreResult, null);

  assert.deepEqual(result.unresolvedCriteria, ["grammar"]);
});

test("Consistency: out-of-range partial score is rejected", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",

      criteria: {
        content: 99,
      },
    }),
  });

  assert.equal(result.resolution.content.score, null);

  assert.equal(result.status, "review_required");

  assert.equal(result.scoreResult, null);
});

test("Consistency: failed model scores are ignored", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",
      success: false,
    }),
  });

  assert.equal(result.scoreResult, null);

  assert.equal(result.unresolvedCriteria.length, 4);
});

test("Consistency: unsupported model status is rejected", () => {
  const result = resolve({
    qwenResult: model({
      status: "failed",
    }),
  });

  assert.equal(result.scoreResult, null);

  assert.equal(result.unresolvedCriteria.length, 4);
});

// ==========================================
// 2. SCORING CONSISTENCY WARNINGS
// ==========================================

test("Consistency: full grammar marks with supported errors", () => {
  const result = resolve({
    errors: [correction()],
  });

  const grammar = result.resolution.grammar;

  assert.equal(grammar.score, 2);

  assert.equal(grammar.supportedErrors, 1);

  assert.equal(grammar.consistency.status, "review_required");

  assert.ok(
    grammar.consistency.warnings.some(
      (warning) => warning.code === "FULL_MARKS_WITH_SUPPORTED_ERRORS",
    ),
  );
});

test("Consistency: vocabulary deduction without supporting errors", () => {
  const result = resolve();

  const vocabulary = result.resolution.vocabulary;

  assert.equal(vocabulary.score, 1);

  assert.ok(
    vocabulary.consistency.warnings.some(
      (warning) => warning.code === "DEDUCTION_WITHOUT_SUPPORTED_ERRORS",
    ),
  );
});

test("Consistency: supported spelling error matches deduction", () => {
  const result = resolve({
    errors: [
      correction({
        category: "spelling",

        original: "emisions",

        replacement: "emissions",
      }),
    ],
  });

  assert.equal(result.resolution.spelling.score, 1);

  assert.equal(result.resolution.spelling.consistency.warnings.length, 0);
});

test("Consistency: rejected correction is not supporting evidence", () => {
  const result = resolve({
    errors: [
      correction({
        original: "increase",

        replacement: "increases",

        decision: "rejected",
      }),
    ],
  });

  assert.equal(result.resolution.grammar.supportedErrors, 0);

  assert.equal(result.resolution.grammar.consistency.warnings.length, 0);
});

test("Consistency: uncertain correction is not supporting evidence", () => {
  const result = resolve({
    errors: [
      correction({
        decision: "uncertain",
      }),
    ],
  });

  assert.equal(result.resolution.grammar.supportedErrors, 0);

  assert.equal(result.resolution.grammar.consistency.warnings.length, 0);
});

// ==========================================
// 3. MODEL AGREEMENT
// ==========================================

test("Consistency: partial and completed models can agree", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",
    }),

    gptResult: model({
      status: "completed",
    }),
  });

  assert.equal(result.resolution.grammar.method, "model_consensus");

  assert.equal(result.resolution.grammar.agreement, "full");

  assert.equal(result.scoreResult.finalScore, 9);
});

test("Consistency: partial model disagreement requires review", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",
    }),

    gptResult: model({
      criteria: {
        grammar: 1,
      },
    }),
  });

  assert.equal(result.resolution.grammar.method, "manual_resolution_required");

  assert.equal(result.resolution.grammar.score, null);

  assert.equal(result.scoreResult, null);

  assert.equal(result.status, "review_required");
});

// ==========================================
// 4. STUDENT MARK PROTECTION
// ==========================================

test("Consistency: warnings cannot automatically deduct marks", () => {
  const result = resolve({
    errors: [correction()],
  });

  assert.equal(result.resolution.grammar.score, 2);

  assert.equal(result.consistency.automaticAdjustmentsApplied, false);

  assert.equal(result.scoreResult.finalScore, 9);
});

test("Consistency: original model response remains unchanged", () => {
  const qwenResult = model({
    status: "partial",
  });

  const original = JSON.stringify(qwenResult);

  resolve({
    qwenResult,

    errors: [correction()],
  });

  assert.equal(JSON.stringify(qwenResult), original);
});

test("Consistency: experimental results remain protected", () => {
  const result = resolve();

  assert.equal(result.requiresReview, true);

  assert.equal(result.eligibleForProduction, false);

  assert.equal(result.affectsOriginalScore, false);

  assert.equal(result.consistency.affectsOriginalScore, false);
});


// ==========================================
// V1.2.0 ASSESSMENT SAFETY GATE
// ==========================================

test("Assessment: consistent provisional score available", () => {
  const result = resolve({
    qwenResult: model({
      criteria: {
        grammar: 2,
        vocabulary: 2,
        spelling: 2
      }
    })
  });

  assert.equal(result.assessment.available, true);
  assert.equal(result.assessment.status, "provisional_available");
  assert.deepEqual(result.assessment.score, result.scoreResult);
  assert.equal(result.assessment.eligibleForProduction, false);
});

test("Assessment: inconsistent grammar score withheld", () => {
  const result = resolve({
    errors: [correction()]
  });

  assert.equal(result.assessment.available, false);
  assert.equal(result.assessment.score, null);
  assert.equal(result.scoreResult.finalScore, 9);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "SCORING_CONSISTENCY_WARNINGS"
  ));
});

test("Assessment: partial model score withheld", () => {
  const result = resolve({
    qwenResult: model({
      status: "partial",
      criteria: {
        grammar: 2,
        vocabulary: 2,
        spelling: 2
      }
    })
  });

  assert.equal(result.assessment.available, false);
  assert.equal(result.assessment.score, null);
  assert.notEqual(result.scoreResult, null);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "PARTIAL_MODEL_RESPONSE"
  ));
});

test("Assessment: unresolved criteria withheld", () => {
  const result = resolve({
    qwenResult: model({
      criteria: { grammar: null }
    })
  });

  assert.equal(result.assessment.available, false);
  assert.equal(result.assessment.score, null);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "UNRESOLVED_CRITERIA"
  ));
});

test("Assessment: two distinct spelling errors conflict with one mark", () => {
  const result = resolve({
    errors: [
      correction({
        category: "spelling",
        original: "enviroment",
        replacement: "environment"
      }),
      correction({
        category: "spelling",
        original: "emisions",
        replacement: "emissions"
      })
    ]
  });

  assert.equal(result.assessment.distinctSupportedSpellingErrors, 2);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "SPELLING_RUBRIC_CONFLICT"
  ));

  assert.equal(result.assessment.score, null);
  assert.equal(result.resolution.spelling.score, 1);
});

test("Assessment: repeated spelling mistake counted once", () => {
  const result = resolve({
    errors: [
      correction({
        category: "spelling",
        original: "emisions",
        replacement: "emissions"
      }),
      correction({
        category: "spelling",
        original: "Emisions",
        replacement: "Emissions"
      })
    ]
  });

  assert.equal(result.assessment.distinctSupportedSpellingErrors, 1);

  assert.equal(result.assessment.warnings.some(
    item => item.code === "SPELLING_RUBRIC_CONFLICT"
  ), false);
});

test("Assessment: uncertain spelling does not count", () => {
  const result = resolve({
    errors: [
      correction({
        category: "spelling",
        original: "programmes",
        replacement: "programmed",
        decision: "uncertain"
      })
    ]
  });

  assert.equal(result.assessment.distinctSupportedSpellingErrors, 0);
});

test("Assessment: rejected spelling does not count", () => {
  const result = resolve({
    errors: [
      correction({
        category: "spelling",
        original: "colour",
        replacement: "color",
        decision: "rejected"
      })
    ]
  });

  assert.equal(result.assessment.distinctSupportedSpellingErrors, 0);
});

test("Assessment: no automatic score adjustments", () => {
  const result = resolve({
    errors: [correction()]
  });

  assert.equal(result.assessment.automaticAdjustmentsApplied, false);
  assert.equal(result.assessment.affectsOriginalScore, false);
  assert.equal(result.assessment.requiresReview, true);
  assert.equal(result.assessment.eligibleForProduction, false);
  assert.equal(result.scoreResult.finalScore, 9);
});