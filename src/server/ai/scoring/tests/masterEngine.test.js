import assert from "node:assert/strict";
import { test } from "node:test";

import { evaluateMasterSST } from "../masterEngine.js";

// ==========================================
// MASTER ENGINE TEST SUITE
// Version 1.3.0
// ==========================================

// ==========================================
// 1. TEST DATA
// ==========================================

const validAnswer = Array(54).fill("word").join(" ");

const referenceText = "The lecture discusses climate change and education.";

const model = {
  success: true,
  status: "completed",

  criteria: {
    content: 4,
    grammar: 2,
    vocabulary: 2,
    spelling: 2,
  },

  errors: [],
};

const zeroUsage = {
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
};

const nlpModel = {
  success: true,
  status: "completed",
  results: [],
  usage: zeroUsage,
};

const syntaxModel = {
  success: true,
  status: "completed",
  version: "1.0.0",

  totalPossibleErrors: 0,
  totalCandidates: 0,
  totalVerifiedCorrections: 0,
  totalUnverifiedCandidates: 0,
  verificationFailures: 0,
  validationBudgetReached: false,

  results: [],
  usage: zeroUsage,
  paidAPIUsed: false,
};

const qwenModel = {
  ...model,

  usage: {
    inputTokens: 500,
    outputTokens: 200,
    totalTokens: 700,
  },
};

const gptModel = {
  ...model,

  usage: {
    inputTokens: 1000,
    outputTokens: 300,
    totalTokens: 1300,
  },
};

// ==========================================
// 2. SIMULATED CONTEXT VALIDATOR
// ==========================================

async function mockContextValidator({ confidenceResult }) {
  const results = confidenceResult.results.map((item) => ({
    ...item,
    contextualDecision: "supported",
    validationMethod: "simulated_test",
    requiresReview: true,
    eligibleForAutomaticPenalty: false,
    affectsOriginalScore: false,
    isCorrect: null,
  }));

  return {
    success: true,

    results,

    supportedCorrections: results,
    rejectedCorrections: [],
    uncertainCorrections: [],

    validationCounts: {
      supported: results.length,
      rejected: 0,
      uncertain: 0,
    },

    localUsage: { ...zeroUsage },
    localAIRequests: 0,
    usageIncomplete: false,

    executionTimeMs: 1,

    requiresReview: true,
    eligibleForAutomaticPenalty: false,
    affectsOriginalScore: false,
  };
}

// ==========================================
// 3. TEST HELPER
// ==========================================

async function evaluate({
  mode = "local",
  answer = validAnswer,
  overrides = {},
} = {}) {
  const calls = [];

  const responses = {
    nlp: nlpModel,
    spacy: syntaxModel,
    qwen: qwenModel,
    gpt: gptModel,

    ...overrides,
  };

  const evaluators = {};

  for (const [name, response] of Object.entries(responses)) {
    evaluators[name] = async () => {
      calls.push(name);

      if (response instanceof Error) {
        throw response;
      }

      return structuredClone(response);
    };
  }

  const result = await evaluateMasterSST(
    {
      studentAnswer: answer,
      referenceText,
      keyPoints: ["Climate change", "Education"],
      mode,
    },
    {
      evaluators,
      contextValidator: mockContextValidator,
    },
  );

  assert.equal(result.version, "1.5.0");
  assert.equal(result.mode, mode);
  assert.equal(result.requiresReview, true);
  assert.equal(result.eligibleForProduction, false);
  assert.equal(result.eligibleForAutomaticPenalty, false);
  assert.equal(result.affectsOriginalScore, false);

  return { result, calls };
}

// ==========================================
// TEST 1: LOCAL MODE
// ==========================================

test("Local mode selects NLP, spaCy and Qwen", async () => {
  const { result, calls } = await evaluate({
    mode: "local",
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "provisional");

  assert.deepEqual(new Set(calls), new Set(["nlp", "spacy", "qwen"]));

  assert.equal(calls.length, 3);

  assert.equal(result.score.finalScore, 12);
  assert.equal(result.usage.paidAPIRequested, false);
  assert.equal(result.engines.gpt, null);
});

// ==========================================
// TEST 2: CLOUD MODE
// ==========================================

test("Cloud mode selects NLP, spaCy and GPT", async () => {
  const { result, calls } = await evaluate({
    mode: "cloud",
  });

  assert.equal(result.success, true);

  assert.deepEqual(new Set(calls), new Set(["nlp", "spacy", "gpt"]));

  assert.equal(calls.length, 3);

  assert.equal(result.score.finalScore, 12);
  assert.equal(result.usage.paidAPIRequested, true);
  assert.equal(result.engines.qwen, null);
});

// ==========================================
// TEST 3: FULL MODE
// ==========================================

test("Full mode selects all four engines", async () => {
  const { result, calls } = await evaluate({
    mode: "full",
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "provisional");

  assert.deepEqual(new Set(calls), new Set(["nlp", "spacy", "qwen", "gpt"]));

  assert.equal(calls.length, 4);
  assert.equal(result.score.finalScore, 12);

  assert.equal(result.scoring.unresolvedCriteria.length, 0);
});

// ==========================================
// TEST 4: ERROR MERGING
// ==========================================

test("Master Engine merges duplicate corrections", async () => {
  const answer =
    "The lecture discuss climate change. " + Array(49).fill("word").join(" ");

  const error = {
    original: "discuss",
    correction: "discusses",
    category: "grammar",
    offset: 12,
    endOffset: 19,
  };

  const { result } = await evaluate({
    mode: "full",
    answer,

    overrides: {
      nlp: {
        ...nlpModel,

        results: [
          {
            ...error,
            ruleId: "AGREEMENT_SENT_START_2",
          },
        ],
      },

      qwen: {
        ...qwenModel,
        errors: [error],
      },

      gpt: {
        ...gptModel,
        errors: [error],
      },
    },
  });

  const analysis = result.errorAnalysis;

  assert.equal(analysis.totalEngineFlags, 3);
  assert.equal(analysis.totalUniqueCorrections, 1);
  assert.equal(analysis.duplicatesMerged, 2);
  assert.equal(analysis.totalSupportedCorrections, 1);

  assert.equal(analysis.results[0].sourceCount, 3);
  assert.equal(analysis.results[0].confidence, "high");
});

// ==========================================
// TEST 5: ENGINE HEALTH
// ==========================================

test("Master Engine reports completed engines", async () => {
  const { result } = await evaluate({
    mode: "full",
  });

  const expected = ["nlp", "spacy", "qwen", "gpt"];

  assert.deepEqual(new Set(result.engineHealth.requested), new Set(expected));

  assert.deepEqual(new Set(result.engineHealth.completed), new Set(expected));

  assert.deepEqual(result.engineHealth.failed, []);
  assert.deepEqual(result.engineHealth.degraded, []);

  assert.equal(result.syntaxAnalysis.available, true);
  assert.equal(result.syntaxAnalysis.status, "completed");
});

// ==========================================
// TEST 6: PARTIAL FAILURE
// ==========================================

test("Master Engine continues after one engine fails", async () => {
  const { result } = await evaluate({
    mode: "full",

    overrides: {
      gpt: new Error("Simulated GPT failure"),
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.ok(result.engineHealth.failed.includes("gpt"));

  assert.ok(result.engineHealth.completed.includes("qwen"));

  assert.equal(result.score.finalScore, 12);

  assert.equal(
    result.scoring.resolution.content.method,
    "single_model_provisional",
  );
});

// ==========================================
// TEST 7: COMPLETE FAILURE
// ==========================================

test("Complete engine failure produces no score", async () => {
  const { result } = await evaluate({
    mode: "full",

    overrides: {
      nlp: new Error("NLP unavailable"),
      spacy: new Error("spaCy unavailable"),
      qwen: new Error("Qwen unavailable"),
      gpt: new Error("GPT unavailable"),
    },
  });

  assert.equal(result.success, false);
  assert.equal(result.status, "review_required");
  assert.equal(result.score, null);

  assert.equal(result.engineHealth.failed.length, 4);

  assert.equal(result.engineHealth.completed.length, 0);

  assert.equal(result.scoring.unresolvedCriteria.length, 4);

  assert.equal(result.syntaxAnalysis.available, false);
});

// ==========================================
// TEST 8: TOKEN USAGE
// ==========================================

test("Master Engine reports token usage correctly", async () => {
  const { result } = await evaluate({
    mode: "full",
  });

  assert.equal(result.usage.local.inputTokens, 500);
  assert.equal(result.usage.local.outputTokens, 200);
  assert.equal(result.usage.local.totalTokens, 700);

  assert.equal(result.usage.cloud.inputTokens, 1000);
  assert.equal(result.usage.cloud.outputTokens, 300);
  assert.equal(result.usage.cloud.totalTokens, 1300);

  assert.equal(result.usage.syntax.totalTokens, 0);

  assert.equal(result.usage.contextualLocal.totalTokens, 0);

  assert.equal(result.usage.contextualAIRequests, 0);
  assert.equal(result.usage.paidAPIRequested, true);
});

// ==========================================
// TEST 9: PERFORMANCE REPORTING
// ==========================================

test("Master Engine reports execution times", async () => {
  const { result } = await evaluate({
    mode: "full",
  });

  const fields = [
    "totalExecutionTimeMs",
    "nlpExecutionTimeMs",
    "spacyExecutionTimeMs",
    "qwenExecutionTimeMs",
    "gptExecutionTimeMs",
    "validationTimeMs",
    "confidenceTimeMs",
    "contextualValidationTimeMs",
    "scoringTimeMs",
  ];

  for (const field of fields) {
    assert.ok(
      Number.isFinite(result.performance[field]),
      `${field} must be a valid number`,
    );

    assert.ok(result.performance[field] >= 0, `${field} cannot be negative`);
  }
});

// ==========================================
// TEST 10: PRODUCTION SAFETY
// ==========================================

test("Master Engine protects original student marks", async () => {
  const { result } = await evaluate({
    mode: "full",
  });

  assert.equal(result.score.finalScore, 12);

  assert.equal(result.requiresReview, true);
  assert.equal(result.eligibleForProduction, false);
  assert.equal(result.eligibleForAutomaticPenalty, false);
  assert.equal(result.affectsOriginalScore, false);

  assert.equal(result.scoring.affectsOriginalScore, false);

  assert.equal(result.syntaxAnalysis.affectsOriginalScore, false);
});


test("Assessment: healthy consistent engines allow provisional score", async () => {
  const { result } = await evaluate({ mode: "local" });

  assert.equal(result.assessment.available, true);
  assert.equal(result.assessmentAvailable, true);
  assert.equal(result.assessment.score.finalScore, 12);
  assert.equal(result.assessment.eligibleForProduction, false);
});

test("Assessment: failed requested engine withholds score", async () => {
  const { result } = await evaluate({
    mode: "full",
    overrides: {
      gpt: new Error("Simulated GPT failure"),
    },
  });

  assert.equal(result.diagnosticScore.finalScore, 12);
  assert.equal(result.assessment.available, false);
  assert.equal(result.assessment.score, null);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "REQUESTED_ENGINE_FAILED"
  ));
});

test("Assessment: complete engine failure returns no score", async () => {
  const { result } = await evaluate({
    mode: "full",
    overrides: {
      nlp: new Error("NLP unavailable"),
      spacy: new Error("spaCy unavailable"),
      qwen: new Error("Qwen unavailable"),
      gpt: new Error("GPT unavailable"),
    },
  });

  assert.equal(result.assessment.available, false);
  assert.equal(result.assessment.score, null);
  assert.equal(result.diagnosticScore, null);
});