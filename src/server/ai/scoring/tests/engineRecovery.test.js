import assert from "node:assert/strict";
import { test } from "node:test";

import { evaluateMasterSST } from "../masterEngine.js";

// ==========================================
// ADVANCED ENGINE RECOVERY TESTS
// Master Engine V1.4.0
// ==========================================

const studentAnswer =
  "The lecture discuss climate change. " + Array(49).fill("word").join(" ");

const referenceText = "The lecture discusses climate change.";

const zeroUsage = {
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
};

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

  usage: {
    inputTokens: 500,
    outputTokens: 200,
    totalTokens: 700,
  },
};

const grammarError = {
  original: "discuss",
  correction: "discusses",
  category: "grammar",
  offset: 12,
  endOffset: 19,
  ruleId: "AGREEMENT_SENT_START_2",
};

const nlpModel = {
  success: true,
  status: "completed",
  results: [grammarError],
  usage: zeroUsage,
};

const syntaxModel = {
  success: true,
  status: "completed",
  version: "1.0.0",
  results: [],
  usage: zeroUsage,

  totalPossibleErrors: 0,
  totalCandidates: 0,
  totalVerifiedCorrections: 0,
  totalUnverifiedCandidates: 0,
  verificationFailures: 0,
  validationBudgetReached: false,
};

const unavailable = {
  success: false,
  status: "failed",
};

// ==========================================
// SIMULATED CONTEXT VALIDATOR
// ==========================================

async function mockContextValidator({ confidenceResult }) {
  return {
    success: true,

    results: confidenceResult.results.map((item) => ({
      ...item,

      contextualDecision: "supported",

      validationMethod: "simulated_test",

      contextualExplanation: "Simulated contextual verification.",
    })),

    localAIRequests: 0,

    localUsage: { ...zeroUsage },

    usageIncomplete: false,
  };
}

// ==========================================
// TEST HELPER
// ==========================================

async function evaluate({
  mode = "full",
  overrides = {},
  contextValidator = mockContextValidator,
} = {}) {
  const responses = {
    nlp: nlpModel,
    spacy: syntaxModel,
    qwen: model,
    gpt: model,
    ...overrides,
  };

  const calls = [];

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
      studentAnswer,
      referenceText,
      keyPoints: ["Climate change"],
      mode,
    },
    {
      evaluators,
      contextValidator,
    },
  );

  // Mandatory safety checks for every test.

  assert.equal(result.version, "1.5.0");

  assert.equal(result.requiresReview, true);

  assert.equal(result.eligibleForProduction, false);

  assert.equal(result.eligibleForAutomaticPenalty, false);

  assert.equal(result.affectsOriginalScore, false);

  for (const correction of result.errorAnalysis.results) {
    assert.equal(correction.requiresReview, true);

    assert.equal(correction.eligibleForAutomaticPenalty, false);

    assert.equal(correction.affectsOriginalScore, false);
  }

  return { result, calls };
}

// ==========================================
// TEST 1: NLP UNAVAILABLE
// ==========================================

test("Recovery: NLP unavailable", async () => {
  const { result } = await evaluate({
    overrides: {
      nlp: unavailable,
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.equal(result.scoringAvailable, true);
  assert.equal(result.score.finalScore, 12);

  assert.ok(result.engineHealth.failed.includes("nlp"));

  assert.equal(result.recovery.hasDegradedService, true);
});

// ==========================================
// TEST 2: SPACY UNAVAILABLE
// ==========================================

test("Recovery: spaCy unavailable", async () => {
  const { result } = await evaluate({
    overrides: {
      spacy: unavailable,
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.equal(result.syntaxAnalysis.available, false);

  assert.equal(result.scoringAvailable, true);
  assert.equal(result.score.finalScore, 12);

  assert.ok(result.engineHealth.failed.includes("spacy"));
});

// ==========================================
// TEST 3: QWEN UNAVAILABLE
// ==========================================

test("Recovery: Qwen unavailable", async () => {
  const { result } = await evaluate({
    overrides: {
      qwen: unavailable,
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.equal(result.score.finalScore, 12);

  assert.ok(result.engineHealth.failed.includes("qwen"));

  assert.equal(
    result.scoring.resolution.content.method,
    "single_model_provisional",
  );

  assert.equal(result.usage.localUsageIncomplete, true);
});

// ==========================================
// TEST 4: GPT UNAVAILABLE
// ==========================================

test("Recovery: GPT unavailable", async () => {
  const { result } = await evaluate({
    overrides: {
      gpt: new Error("Simulated GPT failure"),
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.equal(result.score.finalScore, 12);

  assert.ok(result.engineHealth.failed.includes("gpt"));

  assert.equal(
    result.scoring.resolution.content.method,
    "single_model_provisional",
  );

  assert.equal(result.usage.cloudUsageIncomplete, true);
});

// ==========================================
// TEST 5: BOTH SCORING MODELS UNAVAILABLE
// ==========================================

test("Recovery: analysis survives scoring failure", async () => {
  const { result, calls } = await evaluate({
    mode: "full",

    overrides: {
      qwen: unavailable,
      gpt: unavailable,
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "review_required");

  assert.equal(result.scoringAvailable, false);
  assert.equal(result.analysisAvailable, true);

  assert.equal(result.score, null);

  assert.equal(result.scoring.unresolvedCriteria.length, 4);

  assert.equal(result.errorAnalysis.totalUniqueCorrections, 1);

  assert.equal(calls.length, 4);

  // Local mode must not automatically call GPT.

  const local = await evaluate({
    mode: "local",

    overrides: {
      qwen: unavailable,
    },
  });

  assert.equal(local.result.scoringAvailable, false);

  assert.equal(local.calls.includes("gpt"), false);

  assert.equal(local.result.usage.paidAPIRequested, false);
});

// ==========================================
// TEST 6: PARTIAL SYNTAX ANALYSIS
// ==========================================

test("Recovery: partial syntax analysis", async () => {
  const { result } = await evaluate({
    overrides: {
      spacy: {
        ...syntaxModel,

        status: "partial",

        verificationFailures: 1,

        totalPossibleErrors: 1,

        totalCandidates: 1,

        totalUnverifiedCandidates: 1,
      },
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.equal(result.syntaxAnalysis.available, true);
  assert.equal(result.syntaxAnalysis.status, "partial");

  assert.equal(result.syntaxAnalysis.verificationFailures, 1);

  assert.ok(result.engineHealth.degraded.includes("spacy"));

  assert.equal(result.score.finalScore, 12);
});

// ==========================================
// TEST 7: INVALID AI RESPONSE
// ==========================================

test("Recovery: invalid model response", async () => {
  const { result } = await evaluate({
    overrides: {
      qwen: {
        success: true,
        status: "completed",

        criteria: {
          content: 99,
          grammar: -1,
          vocabulary: "invalid",
          spelling: null,
        },
      },
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "degraded");

  assert.equal(result.engines.qwen.success, false);

  assert.equal(result.engines.qwen.error.code, "INVALID_ENGINE_RESPONSE");

  assert.equal(result.score.finalScore, 12);
});

// ==========================================
// TEST 8: CONFLICTING MODEL SCORES
// ==========================================

test("Recovery: conflicting scores require review", async () => {
  const { result } = await evaluate({
    overrides: {
      gpt: {
        ...model,

        criteria: {
          ...model.criteria,

          content: 2,
        },
      },
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.status, "review_required");

  assert.equal(result.scoringAvailable, false);
  assert.equal(result.score, null);

  assert.ok(result.scoring.unresolvedCriteria.includes("content"));

  assert.equal(result.recovery.hasDegradedService, false);
});

// ==========================================
// TEST 9: CONTEXT VALIDATOR FAILURE
// ==========================================

test("Recovery: contextual failure preserves evidence", async () => {
  const validators = [
    async () => {
      throw new Error("Context service crashed");
    },

    async () => ({
      success: true,
      results: [],
    }),

    async ({ confidenceResult }) => ({
      success: true,

      results: confidenceResult.results.map((item) => ({
        ...item,

        correction: "invalid replacement",

        contextualDecision: "supported",
      })),
    }),
  ];

  for (const contextValidator of validators) {
    const { result } = await evaluate({
      contextValidator,
    });

    assert.equal(result.success, true);
    assert.equal(result.status, "degraded");

    assert.equal(result.recovery.contextualRecovered, true);

    assert.equal(result.recovery.contextualStatus, "degraded");

    assert.equal(result.errorAnalysis.totalSupportedCorrections, 0);

    assert.equal(result.errorAnalysis.totalUncertainCorrections, 1);

    assert.equal(result.errorAnalysis.results[0].correction, "discusses");

    assert.equal(
      result.errorAnalysis.results[0].validationMethod,
      "recovery_fallback",
    );

    assert.equal(result.usage.contextualUsageIncomplete, true);

    assert.equal(result.score.finalScore, 12);
  }
});

// ==========================================
// TEST 10: MISSING TOKEN INFORMATION
// ==========================================

test("Recovery: incomplete token usage", async () => {
  const { result } = await evaluate({
    overrides: {
      qwen: {
        ...model,

        usage: {
          inputTokens: 500,
          outputTokens: null,
          totalTokens: null,
        },
      },

      gpt: {
        ...model,

        usage: {
          inputTokens: -1,
          outputTokens: 200,
          totalTokens: 700,
        },
      },
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.scoringAvailable, true);

  assert.equal(result.usage.local.inputTokens, 500);
  assert.equal(result.usage.local.outputTokens, null);
  assert.equal(result.usage.local.totalTokens, null);

  assert.equal(result.usage.cloud.inputTokens, null);

  assert.equal(result.usage.localUsageIncomplete, true);
  assert.equal(result.usage.cloudUsageIncomplete, true);

  assert.equal(result.score.finalScore, 12);
});


test("Assessment: supported grammar error withholds inconsistent marks", async () => {
  const { result } = await evaluate();

  assert.equal(result.diagnosticScore.finalScore, 12);
  assert.equal(result.assessment.available, false);
  assert.equal(result.assessment.score, null);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "SCORING_CONSISTENCY_WARNINGS"
  ));
});

test("Assessment: partial syntax engine withholds marks", async () => {
  const { result } = await evaluate({
    overrides: {
      nlp: { ...nlpModel, results: [] },
      spacy: {
        ...syntaxModel,
        status: "partial",
        verificationFailures: 1,
      },
    },
  });

  assert.equal(result.diagnosticScore.finalScore, 12);
  assert.equal(result.assessment.score, null);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "REQUESTED_ENGINE_DEGRADED"
  ));
});

test("Assessment: contextual recovery withholds marks", async () => {
  const { result } = await evaluate({
    contextValidator: async () => {
      throw new Error("Context service unavailable");
    },
  });

  assert.equal(result.diagnosticScore.finalScore, 12);
  assert.equal(result.assessment.score, null);

  assert.ok(result.assessment.warnings.some(
    item => item.code === "CONTEXTUAL_VALIDATION_RECOVERED"
  ));
});