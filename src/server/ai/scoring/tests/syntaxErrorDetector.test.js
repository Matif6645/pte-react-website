import assert from "node:assert/strict";
import { test } from "node:test";

import { detectSyntaxErrors } from "../syntaxErrorDetector.js";

// ==========================================
// SYNTAX ERROR DETECTOR TEST SUITE
// Engine version: 1.0.0
// ==========================================

// ==========================================
// 1. TEST DATA
// ==========================================

const studentAnswer = "The lecture discuss climate change.";

const singularRule = {
  ruleId: "PTE_SVA_001",
  decision: "possible_error",
  subject: "lecture",
  verb: "discuss",
  verbLemma: "discuss",
  verbTag: "VBP",
  verbOffset: 12,
  explanation: "Singular subject requires third-person verb.",
};

// ==========================================
// 2. SIMULATED VERIFIER
// ==========================================

async function supportedVerifier({ text, original, correction, offset }) {
  return {
    success: true,
    decision: "supported",
    original,
    correction,
    originalText: text,
    originalRule: {
      verbOffset: Array.from(text.slice(0, offset)).length,
    },
    explanation: "Correction supported.",
  };
}

// ==========================================
// 3. TEST HELPER
// ==========================================

async function detect({
  answer = studentAnswer,
  rules = [singularRule],
  evaluator,
  verifier = supportedVerifier,
} = {}) {
  const result = await detectSyntaxErrors({
    studentAnswer: answer,

    evaluator:
      evaluator ||
      (async () => ({
        success: true,
        results: rules,
      })),

    verifier,
  });

  assert.equal(result.version, "1.0.0");
  assert.equal(result.provider, "spacy");
  assert.equal(result.paidAPIUsed, false);
  assert.equal(result.requiresReview, true);

  assert.equal(result.usage.inputTokens, 0);
  assert.equal(result.usage.outputTokens, 0);
  assert.equal(result.usage.totalTokens, 0);

  assert.equal(result.eligibleForAutomaticPenalty, false);

  assert.equal(result.affectsOriginalScore, false);

  for (const correction of result.results) {
    assert.equal(correction.verified, true);
    assert.equal(correction.requiresReview, true);

    assert.equal(correction.contextualDecision, "supported");

    assert.equal(correction.eligibleForAutomaticPenalty, false);

    assert.equal(correction.affectsOriginalScore, false);
  }

  return result;
}

// ==========================================
// TEST 1: SINGULAR SUBJECT
// ==========================================

test("Singular subject receives third-person verb", async () => {
  const result = await detect();

  assert.equal(result.success, true);
  assert.equal(result.status, "completed");

  assert.equal(result.totalPossibleErrors, 1);
  assert.equal(result.totalCandidates, 1);
  assert.equal(result.totalVerifiedCorrections, 1);

  const correction = result.results[0];

  assert.equal(correction.original, "discuss");
  assert.equal(correction.correction, "discusses");
  assert.equal(correction.offset, 12);
  assert.equal(correction.endOffset, 19);

  assert.equal(correction.category, "grammar");

  assert.equal(correction.grammarCategory, "subject_verb_agreement");

  assert.equal(correction.ruleId, "PTE_SVA_001");
});

// ==========================================
// TEST 2: PLURAL SUBJECT
// ==========================================

test("Plural subject receives base verb form", async () => {
  const answer = "Rising temperatures causes problems.";

  const result = await detect({
    answer,

    rules: [
      {
        ...singularRule,
        subject: "temperatures",
        verb: "causes",
        verbLemma: "cause",
        verbTag: "VBZ",
        verbOffset: answer.indexOf("causes"),
      },
    ],
  });

  assert.equal(result.totalVerifiedCorrections, 1);
  assert.equal(result.results[0].original, "causes");
  assert.equal(result.results[0].correction, "cause");
});

// ==========================================
// TEST 3: MODAL VERB
// ==========================================

test("Modal verb requires base verb form", async () => {
  const answer = "Students should invests in education.";

  const result = await detect({
    answer,

    rules: [
      {
        ruleId: "PTE_MODAL_001",
        decision: "possible_error",
        subject: "Students",
        verb: "invests",
        verbLemma: "invest",
        verbTag: "VBZ",
        verbOffset: answer.indexOf("invests"),
      },
    ],
  });

  assert.equal(result.totalVerifiedCorrections, 1);

  const correction = result.results[0];

  assert.equal(correction.original, "invests");
  assert.equal(correction.correction, "invest");
  assert.equal(correction.grammarCategory, "modal_verb");
  assert.equal(correction.ruleId, "PTE_MODAL_001");
});

// ==========================================
// TEST 4: CORRECT SENTENCE
// ==========================================

test("Correct sentences do not generate corrections", async () => {
  const answer = "The lecture discusses climate change.";

  const result = await detect({
    answer,

    rules: [
      {
        ...singularRule,
        decision: "agreement",
        verb: "discusses",
        verbTag: "VBZ",
      },
    ],

    verifier: async () => {
      assert.fail("Verifier should not be called.");
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.totalPossibleErrors, 0);
  assert.equal(result.totalCandidates, 0);
  assert.equal(result.totalVerifiedCorrections, 0);
  assert.deepEqual(result.results, []);
});

// ==========================================
// TEST 5: UNSUPPORTED GRAMMAR RULES
// ==========================================

test("Unsupported rules and auxiliary verbs are ignored", async () => {
  const answer = "The student have a book.";

  const result = await detect({
    answer,

    rules: [
      {
        ...singularRule,
        ruleId: "UNKNOWN_RULE",
      },
      {
        ...singularRule,
        subject: "student",
        verb: "have",
        verbLemma: "have",
        verbTag: "VBP",
        verbOffset: answer.indexOf("have"),
      },
    ],
  });

  assert.equal(result.totalPossibleErrors, 2);
  assert.equal(result.totalCandidates, 0);
  assert.equal(result.totalVerifiedCorrections, 0);
});

// ==========================================
// TEST 6: INVALID WORD POSITIONS
// ==========================================

test("Invalid offsets and partial words are rejected", async () => {
  const result = await detect({
    rules: [
      {
        ...singularRule,
        verbOffset: -1,
      },
      {
        ...singularRule,
        verbOffset: 999,
      },
      {
        ...singularRule,
        verbOffset: 0,
      },
      {
        ...singularRule,
        verb: "cuss",
        verbLemma: "cuss",
        verbOffset: 15,
      },
    ],
  });

  assert.equal(result.totalPossibleErrors, 4);
  assert.equal(result.totalCandidates, 0);
  assert.equal(result.totalVerifiedCorrections, 0);
});

// ==========================================
// TEST 7: DUPLICATE CORRECTIONS
// ==========================================

test("Duplicate candidates are verified only once", async () => {
  let verificationCalls = 0;

  const result = await detect({
    rules: [singularRule, singularRule, singularRule],

    verifier: async (input) => {
      verificationCalls++;
      return supportedVerifier(input);
    },
  });

  assert.equal(result.totalPossibleErrors, 3);
  assert.equal(result.totalCandidates, 1);
  assert.equal(result.totalVerifiedCorrections, 1);
  assert.equal(verificationCalls, 1);
});

// ==========================================
// TEST 8: UNVERIFIED CORRECTIONS
// ==========================================

test("Uncertain and rejected corrections are excluded", async () => {
  for (const decision of ["uncertain", "rejected"]) {
    const result = await detect({
      verifier: async () => ({
        success: true,
        decision,
      }),
    });

    assert.equal(result.success, true);
    assert.equal(result.totalCandidates, 1);
    assert.equal(result.totalVerifiedCorrections, 0);
    assert.equal(result.totalUnverifiedCandidates, 1);
    assert.equal(result.verificationFailures, 0);
    assert.deepEqual(result.results, []);
  }
});

// ==========================================
// TEST 9: SERVICE FAILURE
// ==========================================

test("Syntax service failure is handled safely", async () => {
  const result = await detect({
    evaluator: async () => ({
      success: false,
      serviceUnavailable: true,
    }),
  });

  assert.equal(result.success, false);
  assert.equal(result.status, "failed");
  assert.equal(result.serviceUnavailable, true);
  assert.equal(result.totalVerifiedCorrections, 0);
  assert.deepEqual(result.results, []);

  // Also verify unexpected service exceptions.

  const exceptionResult = await detect({
    evaluator: async () => {
      throw new Error("Service unavailable");
    },
  });

  assert.equal(exceptionResult.success, false);
  assert.equal(exceptionResult.status, "failed");
  assert.deepEqual(exceptionResult.results, []);

  // A verifier failure must produce a partial result.

  const partialResult = await detect({
    verifier: async () => {
      throw new Error("Verification unavailable");
    },
  });

  assert.equal(partialResult.success, true);
  assert.equal(partialResult.status, "partial");
  assert.equal(partialResult.verificationFailures, 1);
  assert.equal(partialResult.totalVerifiedCorrections, 0);
});

// ==========================================
// TEST 10: PRODUCTION SAFETY
// ==========================================

test("Verified syntax cannot automatically change marks", async () => {
  const result = await detect();

  assert.equal(result.totalVerifiedCorrections, 1);

  const correction = result.results[0];

  assert.equal(correction.verified, true);

  assert.equal(correction.validationMethod, "contrastive_syntax");

  assert.equal(correction.requiresReview, true);

  assert.equal(correction.eligibleForAutomaticPenalty, false);

  assert.equal(correction.affectsOriginalScore, false);

  assert.equal(result.affectsOriginalScore, false);
  assert.equal(result.paidAPIUsed, false);
  assert.equal(result.usage.totalTokens, 0);
});
