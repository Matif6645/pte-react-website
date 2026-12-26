import assert from "node:assert/strict";
import { test } from "node:test";

import {
  verifyDictionarySpelling
} from "../spellingVerifier.js";

import {
  validateContext
} from "../contextValidator.js";

// ==========================================
// PTE SPELLING VERIFICATION TEST SUITE
// Version: 1.0.0
// ==========================================

function fixture(original, correction, overrides = {}) {
  const studentAnswer = `This is ${original}.`;
  const offset = studentAnswer.indexOf(original);

  const error = {
    category: "spelling",
    original,
    correction,
    offset,
    endOffset: offset + original.length,
    sourceCount: 2,
    sources: ["nlp", "qwen"],
    hasRuleEvidence: true,
    complex: false,
    correctionConflict: false,
    evidence: [{
      source: "nlp",
      original,
      correction,
      category: "spelling",
      ruleId: "MORFOLOGIK_RULE_EN_AU"
    }],
    ...overrides
  };

  return {
    studentAnswer,
    error,
    context: {
      originalText: studentAnswer
    }
  };
}

function dictionaryMatch(error, replacement) {
  return {
    rule: {
      id: "MORFOLOGIK_RULE_EN_AU"
    },
    offset: error.offset,
    length: error.original.length,
    replacements: [{
      value: replacement ?? error.correction
    }]
  };
}

function mockChecker(data, options = {}) {
  return async (text, language) => {
    if (options.failure) {
      throw new Error("Dictionary unavailable");
    }

    if (options.invalidResponse) {
      return null;
    }

    if (text !== data.studentAnswer) {
      return options.after ?? [];
    }

    if (options.acceptedLanguages?.includes(language)) {
      return [];
    }

    return [
      dictionaryMatch(data.error, options.replacement)
    ];
  };
}

async function verify(original, correction, options = {}) {
  const data = fixture(
    original,
    correction,
    options.overrides
  );

  return verifyDictionarySpelling({
    error: data.error,
    context: data.context,
    checker: mockChecker(data, options)
  });
}

function assertSafe(result) {
  assert.equal(result.affectsOriginalScore, false);
  assert.equal(result.eligibleForAutomaticPenalty, false);
  assert.equal(result.requiresReview, true);
}

// ==========================================
// 1. GENUINE SPELLING ERRORS
// ==========================================

const genuineCases = [
  ["enviroment", "environment"],
  ["emisions", "emissions"],
  ["goverment", "government"],
  ["teh", "the"],
  ["Enviroment", "Environment"]
];

for (const [original, correction] of genuineCases) {
  test(`Spelling: ${original} -> ${correction}`, async () => {
    const result = await verify(original, correction);

    assert.equal(result.decision, "supported");
    assert.equal(result.targetResolved, true);
    assert.equal(result.paidAPIUsed, false);

    assertSafe(result);
  });
}

// ==========================================
// 2. ENGLISH DIALECT PROTECTION
// ==========================================

const dialectCases = [
  ["colour", "color", ["en-AU", "en-GB"]],
  ["color", "colour", ["en-US"]],
  ["organise", "organize", ["en-AU", "en-GB"]]
];

for (const [original, correction, languages] of dialectCases) {
  test(`Spelling: protects ${original}`, async () => {
    const result = await verify(original, correction, {
      acceptedLanguages: languages
    });

    assert.equal(result.decision, "uncertain");
    assertSafe(result);
  });
}

// ==========================================
// 3. VALID WORD PROTECTION
// ==========================================

test("Spelling: students is not a spelling error", async () => {
  const result = await verify("students", "student", {
    acceptedLanguages: ["en-AU"]
  });

  assert.equal(result.decision, "uncertain");
});

test("Spelling: affect is not a spelling error", async () => {
  const result = await verify("affect", "effect", {
    acceptedLanguages: ["en-AU"]
  });

  assert.equal(result.decision, "uncertain");
});

// ==========================================
// 4. DICTIONARY VERIFICATION SAFETY
// ==========================================

test("Spelling: missing dictionary evidence", async () => {
  const result = await verify("teh", "the", {
    overrides: {
      hasRuleEvidence: false,
      evidence: []
    }
  });

  assert.equal(result.decision, "uncertain");
});

test("Spelling: incorrect location", async () => {
  const result = await verify("teh", "the", {
    overrides: {
      offset: 0,
      endOffset: 3
    }
  });

  assert.equal(result.decision, "uncertain");
});

test("Spelling: dictionary service unavailable", async () => {
  const result = await verify("teh", "the", {
    failure: true
  });

  assert.equal(result.decision, "uncertain");
  assertSafe(result);
});

test("Spelling: malformed dictionary response", async () => {
  const result = await verify("teh", "the", {
    invalidResponse: true
  });

  assert.equal(result.decision, "uncertain");
});

test("Spelling: corrected text introduces new issue", async () => {
  const data = fixture("teh", "the");

  const result = await verifyDictionarySpelling({
    error: data.error,
    context: data.context,
    checker: mockChecker(data, {
      after: [{
        rule: { id: "NEW_ERROR" },
        offset: data.error.offset,
        length: 3
      }]
    })
  });

  assert.equal(result.decision, "uncertain");
  assertSafe(result);
});

// ==========================================
// 5. CONTEXTUAL VALIDATOR INTEGRATION
// ==========================================

async function contextual(data, spellingVerifier) {
  return validateContext({
    studentAnswer: data.studentAnswer,
    confidenceResult: {
      success: true,
      results: [data.error]
    },
    useLocalAI: false,
    spellingVerifier
  });
}

test("Integration: dictionary verification cannot be bypassed", async () => {
  const data = fixture("color", "colour");

  let calls = 0;

  const result = await contextual(data, async () => {
    calls++;

    return {
      success: true,
      decision: "uncertain"
    };
  });

  assert.equal(calls, 1);
  assert.equal(
    result.results[0].contextualDecision,
    "uncertain"
  );
  assertSafe(result.results[0]);
});

test("Integration: verified spelling correction is supported", async () => {
  const data = fixture("teh", "the");

  const result = await contextual(data, async () => ({
    success: true,
    decision: "supported"
  }));

  assert.equal(
    result.results[0].contextualDecision,
    "supported"
  );

  assert.equal(
    result.results[0].validationMethod,
    "contrastive_dictionary_verification"
  );

  assertSafe(result.results[0]);
});

test("Integration: conflicting spelling correction stays uncertain", async () => {
  const data = fixture("teh", "the", {
    correctionConflict: true
  });

  let calls = 0;

  const result = await contextual(data, async () => {
    calls++;

    return {
      success: true,
      decision: "supported"
    };
  });

  assert.equal(calls, 0);
  assert.equal(
    result.results[0].contextualDecision,
    "uncertain"
  );
});

test("Integration: spelling verifier failure is handled safely", async () => {
  const data = fixture("teh", "the");

  const result = await contextual(data, async () => {
    throw new Error("Service unavailable");
  });

  assert.equal(
    result.results[0].contextualDecision,
    "uncertain"
  );

  assertSafe(result.results[0]);
});

test("Integration: unsupported verifier response cannot approve spelling", async () => {
  const data = fixture("teh", "the");

  const result = await contextual(data, async () => ({
    success: false,
    decision: "supported"
  }));

  assert.equal(
    result.results[0].contextualDecision,
    "uncertain"
  );

  assertSafe(result.results[0]);
});
