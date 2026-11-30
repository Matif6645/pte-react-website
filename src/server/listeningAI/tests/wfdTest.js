import assert from "node:assert/strict";
import { evaluateWFD } from "../evaluators/wfdEvaluator.js";

// ==========================================
// MASTER LISTENING AI
// AUTOMATED WFD TESTING MODULE
// ==========================================

const correctSentence =
  "The university provides excellent research facilities.";

// ==========================================
// TEST CASES
// ==========================================

const testCases = [
  {
    name: "Perfect sentence",
    answer: "The university provides excellent research facilities.",
    expectedScore: 6,
  },
  {
    name: "Incorrect words",
    answer: "The university provide excellent research facility.",
    expectedScore: 4,
    expectedIncorrect: 2,
  },
  {
    name: "Missing word",
    answer: "The university provides research facilities.",
    expectedScore: 5,
    expectedMissing: 1,
  },
  {
    name: "Extra word",
    answer: "The university provides very excellent research facilities.",
    expectedScore: 6,
    expectedExtra: 1,
  },
  {
    name: "Incorrect word order",
    answer: "The university provides research excellent facilities.",
    expectedScore: 4,
  },
  {
    name: "Empty answer",
    answer: "",
    expectedScore: 0,
    expectedMissing: 6,
  },
  {
    name: "Capitalization",
    answer: "THE UNIVERSITY PROVIDES EXCELLENT RESEARCH FACILITIES.",
    expectedScore: 6,
  },
  {
    name: "Missing punctuation",
    answer: "The university provides excellent research facilities",
    expectedScore: 6,
  },
  {
    name: "Spelling mistake",
    answer: "The university provides excelent research facilities.",
    expectedScore: 5,
    expectedIncorrect: 1,
  },
];

// ==========================================
// RUN ALL TESTS
// ==========================================

let passed = 0;
let failed = 0;

const report = [];

console.log("\nMASTER LISTENING AI");
console.log("WFD AUTOMATED TESTS\n");

for (const test of testCases) {
  try {
    const result = evaluateWFD({
      correctSentence,
      studentSentence: test.answer,
    });

    assert.equal(result.score, test.expectedScore, "Incorrect score");

    assert.equal(result.maxScore, 6);

    if (test.expectedMissing !== undefined) {
      assert.equal(result.missing, test.expectedMissing);
    }

    if (test.expectedExtra !== undefined) {
      assert.equal(result.extra, test.expectedExtra);
    }

    if (test.expectedIncorrect !== undefined) {
      assert.equal(result.incorrect, test.expectedIncorrect);
    }

    assert.equal(
      result.correct + result.incorrect + result.missing,
      result.totalWords,
    );

    passed++;

    report.push({
      Test: test.name,
      Expected: test.expectedScore,
      Actual: result.score,
      Status: "PASSED",
    });
  } catch (error) {
    failed++;

    report.push({
      Test: test.name,
      Expected: test.expectedScore,
      Actual: error.actual ?? "Error",
      Status: "FAILED",
    });

    console.error(test.name, error.message);
  }
}

// ==========================================
// FINAL TEST REPORT
// ==========================================

console.table(report);

console.log(`Total tests: ${testCases.length}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

console.log(`Success rate: ${((passed / testCases.length) * 100).toFixed(2)}%`);

if (failed === 0) {
  console.log("\nALL WFD TESTS PASSED");
} else {
  console.log("\nSOME WFD TESTS FAILED");
  process.exitCode = 1;
}
