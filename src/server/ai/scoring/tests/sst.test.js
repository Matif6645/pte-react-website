import assert from "node:assert/strict";
import { test } from "node:test";

import { resolveSSTScore } from "../scoreResolver.js";

import { scoreForm } from "../sst/sstRubric.js";

// ==========================================
// TEST DATA
// ==========================================

const validAnswer = Array(54).fill("word").join(" ");

const model = {
  success: true,
  status: "completed",
  criteria: {
    content: 4,
    grammar: 2,
    vocabulary: 2,
    spelling: 2,
  },
};

const confidenceResult = {
  success: true,
  results: [],
  confidenceCounts: {
    high: 0,
    medium: 0,
    low: 0,
  },
};

function resolve(overrides = {}) {
  return resolveSSTScore({
    studentAnswer: validAnswer,
    qwenResult: model,
    gptResult: model,
    confidenceResult,
    ...overrides,
  });
}

// ==========================================
// 1. MODEL AGREEMENT
// ==========================================

test("Both models agree", () => {
  const result = resolve();

  assert.equal(result.status, "provisional");
  assert.equal(result.scoreResult.finalScore, 12);
  assert.equal(result.unresolvedCriteria.length, 0);
});

// ==========================================
// 2. MODEL DISAGREEMENT
// ==========================================

test("Models disagree on content", () => {
  const result = resolve({
    gptResult: {
      ...model,
      criteria: {
        ...model.criteria,
        content: 2,
      },
    },
  });

  assert.equal(result.status, "review_required");
  assert.equal(result.scoreResult, null);

  assert.ok(result.unresolvedCriteria.includes("content"));
});

// ==========================================
// 3. GPT UNAVAILABLE
// ==========================================

test("GPT unavailable", () => {
  const result = resolve({
    gptResult: null,
  });

  assert.equal(result.scoreResult.finalScore, 12);

  assert.equal(result.resolution.content.method, "single_model_provisional");
});

// ==========================================
// 4. QWEN UNAVAILABLE
// ==========================================

test("Qwen unavailable", () => {
  const result = resolve({
    qwenResult: null,
  });

  assert.equal(result.scoreResult.finalScore, 12);

  assert.equal(result.resolution.content.method, "single_model_provisional");
});

// ==========================================
// 5. BOTH MODELS UNAVAILABLE
// ==========================================

test("Both models unavailable", () => {
  const result = resolve({
    qwenResult: null,
    gptResult: null,
  });

  assert.equal(result.status, "review_required");
  assert.equal(result.scoreResult, null);
  assert.equal(result.unresolvedCriteria.length, 4);
});

// ==========================================
// 6. INVALID MODEL MARKS
// ==========================================

test("Invalid model score is ignored", () => {
  const result = resolve({
    gptResult: {
      ...model,
      criteria: {
        ...model.criteria,
        grammar: 99,
      },
    },
  });

  assert.equal(result.resolution.grammar.gptScore, null);

  assert.equal(result.resolution.grammar.score, 2);
});

// ==========================================
// 7. INVALID WORD COUNT
// ==========================================

test("Invalid word count produces zero", () => {
  const result = resolve({
    studentAnswer: "Climate change affects weather.",
  });

  assert.equal(result.scoreResult.finalScore, 0);

  assert.ok(result.scoreResult.zeroScoreReasons.includes("invalid_form"));
});

// ==========================================
// 8. ZERO CONTENT
// ==========================================

test("Zero content produces zero", () => {
  const zeroContentModel = {
    ...model,
    criteria: {
      ...model.criteria,
      content: 0,
    },
  };

  const result = resolve({
    qwenResult: zeroContentModel,
    gptResult: zeroContentModel,
  });

  assert.equal(result.scoreResult.finalScore, 0);

  assert.ok(result.scoreResult.zeroScoreReasons.includes("invalid_content"));
});

// ==========================================
// 9. FORM BOUNDARY TESTS
// ==========================================

const boundaries = [
  [39, 0],
  [40, 1],
  [49, 1],
  [50, 2],
  [70, 2],
  [71, 1],
  [100, 1],
  [101, 0],
];

for (const [wordCount, expected] of boundaries) {
  test(`Form boundary: ${wordCount} words`, () => {
    const answer = Array(wordCount).fill("word").join(" ");

    assert.equal(scoreForm(answer).score, expected);
  });
}

// ==========================================
// 10. PRODUCTION SAFETY
// ==========================================

test("Experimental scoring cannot change student marks", () => {
  const result = resolve();

  assert.equal(result.eligibleForProduction, false);
  assert.equal(result.affectsOriginalScore, false);
  assert.equal(result.requiresReview, true);
});
