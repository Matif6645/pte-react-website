import { diffChars } from "diff";

// ==========================================
// LETTER-BY-LETTER COMPARISON ENGINE
// Detects matching, missing and extra letters.
// ==========================================

export function compareLetters(studentAnswer, correctAnswer) {
  const student = String(studentAnswer ?? "");
  const correct = String(correctAnswer ?? "");

  const differences = diffChars(student, correct);

  return differences.map((part) => ({
    text: part.value,

    type: part.added ? "missing" : part.removed ? "extra" : "matching",

    length: part.value.length,
  }));
}
