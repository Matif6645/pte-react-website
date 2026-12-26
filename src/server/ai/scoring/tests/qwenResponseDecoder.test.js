import test from "node:test";
import assert from "node:assert/strict";

import {
  decodeCompactErrors,
  decodeQwenResponse,
} from "../sst/qwenResponseDecoder.js";

// ==========================================
// QWEN RESPONSE DECODER TESTS
// Version: 1.1.0
// ==========================================

const studentAnswer =
  "The lecture discuss climate change. Governments should invests in renewable energy. Individuals can reduces emisions.";

const keyPoints = ["Climate change", "Renewable energy", "Reducing emissions"];

function decode(overrides = {}) {
  return decodeQwenResponse({
    studentAnswer,
    keyPoints,

    data: {
      s: [3, 1, 2, 1],
      c: [1, 2, 3],
      m: [],
      e: [],
      ...overrides,
    },
  });
}

// ==========================================
// 1. VALID SCORING CRITERIA
// ==========================================

test("Decoder: valid scoring criteria", () => {
  const result = decode();

  assert.equal(result.success, true);
  assert.equal(result.status, "completed");

  assert.deepEqual(result.criteria, {
    content: 3,
    grammar: 1,
    vocabulary: 2,
    spelling: 1,
  });
});

// ==========================================
// 2. GRAMMAR CORRECTION
// ==========================================

test("Decoder: grammar correction", () => {
  const result = decode({
    e: [["G", "discuss", "discusses", "SVA"]],
  });

  assert.equal(result.errors.length, 1);

  const error = result.errors[0];

  assert.equal(error.category, "grammar");
  assert.equal(error.original, "discuss");
  assert.equal(error.correction, "discusses");

  assert.equal(error.aiGrammarCategory, "subject_verb_agreement");

  assert.equal(error.offset, 12);
  assert.equal(error.endOffset, 19);
});

// ==========================================
// 3. MODAL VERB CLASSIFICATION
// ==========================================

test("Decoder: conflicting rule cannot override category", () => {
  const result = decode({
    e: [["V", "reduces", "reduce", "MODAL"]],
  });

  const error = result.errors[0];

  assert.equal(error.category, "vocabulary");
  assert.equal(error.reportedCategory, "vocabulary");
  assert.equal(error.categoryAdjusted, false);
  assert.equal(error.ruleConflict, true);
  assert.equal(error.aiRuleCode, null);
  assert.equal(error.reportedRuleCode, "MODAL");
  assert.equal(result.diagnostics.ruleConflictCount, 1);
  assert.equal(result.status, "partial");
  assert.equal(error.verified, false);
});

// ==========================================
// 4. SPELLING CORRECTION
// ==========================================

test("Decoder: spelling correction", () => {
  const result = decode({
    e: [["S", "emisions", "emissions", "SPELL"]],
  });

  assert.equal(result.errors.length, 1);

  assert.equal(result.errors[0].category, "spelling");

  assert.equal(result.errors[0].correction, "emissions");
});

// ==========================================
// 5. DUPLICATE CORRECTIONS
// ==========================================

test("Decoder: duplicate corrections removed", () => {
  const result = decode({
    e: [
      ["G", "invests", "invest", "MODAL"],
      ["G", "invests", "invest", "MODAL"],
    ],
  });

  assert.equal(result.errors.length, 1);

  assert.equal(result.diagnostics.duplicatesRemoved, 1);
});

// ==========================================
// 6. INVENTED WORDS
// ==========================================

test("Decoder: invented original text rejected", () => {
  const result = decode({
    e: [["S", "enviroment", "environment", "SPELL"]],
  });

  assert.equal(result.errors.length, 0);
  assert.equal(result.status, "partial");

  assert.equal(result.diagnostics.rejectedErrors, 1);
});

// ==========================================
// 7. PARTIAL WORD MATCH
// ==========================================

test("Decoder: partial word matches rejected", () => {
  const result = decodeCompactErrors(
    [["G", "cuss", "cusses", "SVA"]],
    studentAnswer,
  );

  assert.equal(result.totalDecoded, 0);
  assert.equal(result.rejectedCount, 1);
});

// ==========================================
// 8. AMBIGUOUS LOCATIONS
// ==========================================

test("Decoder: repeated word locations rejected", () => {
  const result = decodeCompactErrors(
    [["G", "discuss", "discusses", "SVA"]],
    "The teacher discuss and students discuss.",
  );

  assert.equal(result.totalDecoded, 0);
  assert.equal(result.rejectedCount, 1);
});

// ==========================================
// 9. MALFORMED ERROR DATA
// ==========================================

test("Decoder: malformed error entries rejected", () => {
  const result = decode({
    e: [
      null,
      {},
      ["G", "discuss"],
      ["X", "discuss", "discusses", "SVA"],
      ["G", "discuss", "", "SVA"],
      ["G", "discuss", "discuss", "SVA"],
    ],
  });

  assert.equal(result.errors.length, 0);
  assert.equal(result.status, "partial");

  assert.equal(result.diagnostics.rejectedErrors, 6);
});

// ==========================================
// 10. UNKNOWN RULE CODE
// ==========================================

test("Decoder: unknown rule uses generic explanation", () => {
  const result = decode({
    e: [["G", "discuss", "discusses", "UNKNOWN"]],
  });

  const error = result.errors[0];

  assert.equal(error.category, "grammar");
  assert.equal(error.aiRuleCode, null);

  assert.equal(error.explanation, "Check the grammar in this context.");

  assert.equal(error.verified, false);
});

// ==========================================
// 11. KEY POINT DECODING
// ==========================================

test("Decoder: covered and missing key points", () => {
  const result = decode({
    c: [1, 3],
    m: [2],
  });

  assert.deepEqual(result.coveredPoints, [
    "Climate change",
    "Reducing emissions",
  ]);

  assert.deepEqual(result.missingPoints, ["Renewable energy"]);

  assert.equal(result.status, "completed");
});

// ==========================================
// 12. CONFLICTING KEY POINTS
// ==========================================

test("Decoder: conflicting key points require review", () => {
  const result = decode({
    c: [1, 2],
    m: [2, 3],
  });

  assert.equal(result.status, "partial");

  assert.deepEqual(result.diagnostics.conflictingPointIndexes, [2]);

  assert.deepEqual(result.coveredPoints, ["Climate change"]);

  assert.deepEqual(result.missingPoints, ["Reducing emissions"]);
});

// ==========================================
// 13. INVALID AND MISSING KEY POINTS
// ==========================================

test("Decoder: invalid and unclassified key points", () => {
  const result = decode({
    c: [1, 99],
    m: [],
  });

  assert.equal(result.status, "partial");

  assert.equal(result.diagnostics.invalidPointIndexes, 1);

  assert.equal(result.diagnostics.unclassifiedPointCount, 2);
});

// ==========================================
// 14. INVALID SCORING CRITERIA
// ==========================================

test("Decoder: invalid scores handled safely", () => {
  const result = decode({
    s: [99, 1, 2, 1],
  });

  assert.equal(result.status, "partial");
  assert.equal(result.criteria.content, null);

  assert.throws(
    () =>
      decode({
        s: [99, 99, 99, 99],
      }),
    /No valid scoring criteria/,
  );

  assert.throws(
    () =>
      decode({
        s: [3, 1],
      }),
    /Invalid compact Qwen response/,
  );
});

// ==========================================
// 15. STUDENT MARK PROTECTION
// ==========================================

test("Decoder: cannot automatically change marks", () => {
  const result = decode({
    e: [["G", "invests", "invest", "MODAL"]],
  });

  assert.equal(result.requiresReview, true);

  assert.equal(result.eligibleForAutomaticPenalty, false);

  assert.equal(result.affectsOriginalScore, false);

  for (const error of result.errors) {
    assert.equal(error.verified, false);
    assert.equal(error.isCorrect, null);
    assert.equal(error.requiresValidation, true);
    assert.equal(error.requiresReview, true);

    assert.equal(error.eligibleForAutomaticPenalty, false);

    assert.equal(error.affectsOriginalScore, false);
  }
});


// ==========================================
// V1.1.0 RESPONSE FORMAT AND SAFETY TESTS
// ==========================================

test("Decoder: named object supported", () => {
  const result = decode({
    e: [{
      category: "S",
      original: "emisions",
      correction: "emissions",
      rule: "SPELL"
    }]
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].category, "spelling");
  assert.equal(result.errors[0].aiRuleCode, "SPELL");
  assert.equal(result.status, "completed");
});

test("Decoder: three-field array recovered", () => {
  const result = decode({
    e: [["G", "invests", "invest"]]
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].aiRuleCode, null);
  assert.equal(result.errors[0].recoveredFormat, true);
  assert.equal(result.diagnostics.recoveredCount, 1);
  assert.equal(result.diagnostics.missingRuleCount, 1);
  assert.equal(result.status, "partial");
});

test("Decoder: incorrect AUX rule cannot override spelling", () => {
  const result = decode({
    e: [{
      category: "S",
      original: "emisions",
      correction: "emissions",
      rule: "AUX"
    }]
  });

  const error = result.errors[0];

  assert.equal(error.category, "spelling");
  assert.equal(error.ruleConflict, true);
  assert.equal(error.aiRuleCode, null);
  assert.equal(error.aiGrammarCategory, null);
  assert.equal(error.reportedRuleCode, "AUX");
});

test("Decoder: named object without rule remains unverified", () => {
  const result = decode({
    e: [{
      category: "G",
      original: "invests",
      correction: "invest"
    }]
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].aiRuleCode, null);
  assert.equal(result.errors[0].verified, false);
  assert.equal(result.status, "partial");
});

test("Decoder: named object cannot invent original text", () => {
  const result = decode({
    e: [{
      category: "S",
      original: "enviroment",
      correction: "environment",
      rule: "SPELL"
    }]
  });

  assert.equal(result.errors.length, 0);

  assert.ok(
    result.diagnostics.rejectionReasons.includes(
      "invalid_or_ambiguous_location"
    )
  );
});

test("Decoder: unchanged named object rejected", () => {
  const result = decode({
    e: [{
      category: "G",
      original: "invests",
      correction: "invests",
      rule: "MODAL"
    }]
  });

  assert.equal(result.errors.length, 0);

  assert.ok(
    result.diagnostics.rejectionReasons.includes(
      "invalid_correction_values"
    )
  );
});

test("Decoder: mixed formats deduplicated", () => {
  const result = decode({
    e: [
      ["G", "invests", "invest", "MODAL"],
      {
        category: "G",
        original: "invests",
        correction: "invest",
        rule: "MODAL"
      }
    ]
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.diagnostics.duplicatesRemoved, 1);
});

test("Decoder: malformed structure has rejection reason", () => {
  const result = decode({
    e: [null, {}, ["G", "invests"]]
  });

  assert.equal(result.diagnostics.rejectedErrors, 3);

  assert.deepEqual(
    result.diagnostics.rejectionReasons,
    [
      "invalid_entry_structure",
      "invalid_entry_structure",
      "invalid_entry_structure"
    ]
  );
});

test("Decoder: recovered corrections cannot change marks", () => {
  const result = decode({
    e: [["G", "invests", "invest"]]
  });

  const error = result.errors[0];

  assert.equal(error.verified, false);
  assert.equal(error.requiresValidation, true);
  assert.equal(error.requiresReview, true);
  assert.equal(error.eligibleForAutomaticPenalty, false);
  assert.equal(error.affectsOriginalScore, false);
});