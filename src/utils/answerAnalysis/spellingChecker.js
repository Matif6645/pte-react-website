import { compareLetters } from "./letterComparison.js";

// ==========================================
// SPELLING ERROR DETECTION ENGINE
// Detects missing, extra, incorrect and
// swapped letters.
// ==========================================

export function checkSpelling(studentAnswer, correctAnswer) {
  const student = String(studentAnswer ?? "")
    .trim()
    .toLowerCase();
  const correct = String(correctAnswer ?? "")
    .trim()
    .toLowerCase();

  // Correct spelling
  if (student === correct) {
    return {
      isCorrect: true,
      errorType: "correct",
      message: "Correct spelling.",
      differences: [],
    };
  }

  // Missing answer
  if (!student) {
    return {
      isCorrect: false,
      errorType: "missing_answer",
      message: "You did not enter an answer.",
      differences: [],
    };
  }

  // Compare individual letters
  const differences = compareLetters(student, correct);

  const missing = differences
    .filter((part) => part.type === "missing")
    .map((part) => part.text)
    .join("");

  const extra = differences
    .filter((part) => part.type === "extra")
    .map((part) => part.text)
    .join("");

  let errorType = "word_difference";
  let message = "Your answer differs from the correct word.";

  // Detect two adjacent swapped letters
  const mismatchIndexes = [];

  if (student.length === correct.length) {
    for (let i = 0; i < student.length; i++) {
      if (student[i] !== correct[i]) {
        mismatchIndexes.push(i);
      }
    }
  }

  const [first, second] = mismatchIndexes;

  const isSwapped =
    mismatchIndexes.length === 2 &&
    second === first + 1 &&
    student[first] === correct[second] &&
    student[second] === correct[first];

  if (isSwapped) {
    errorType = "swapped_letters";
    message = "Two adjacent letters are in the wrong order.";
  }

  // Missing letters
  else if (missing && !extra) {
    errorType = "missing_letters";
    message = `Missing letter(s): ${missing}`;
  }

  // Extra letters
  else if (extra && !missing) {
    errorType = "extra_letters";
    message = `Extra letter(s): ${extra}`;
  }

  // Single incorrect letter
  else if (
    missing.length === 1 &&
    extra.length === 1 &&
    mismatchIndexes.length === 1
  ) {
    errorType = "incorrect_letter";
    message = `Replace "${extra}" with "${missing}".`;
  }

  // Return complete analysis
  return {
    isCorrect: false,
    errorType,
    message,
    missingLetters: missing,
    extraLetters: extra,
    differences,
  };
}
