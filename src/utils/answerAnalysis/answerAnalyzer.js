// ==========================================
// IMPORT ALL ANSWER ANALYSIS ENGINES
// ==========================================

import { compareLetters } from "./letterComparison.js";
import { checkSpelling } from "./spellingChecker.js";
import { checkGrammar } from "./grammarChecker.js";
import { checkWordForm } from "./wordFormChecker.js";
import { checkVocabulary } from "./vocabularyChecker.js";
import { checkHomophone } from "./homophoneChecker.js";

// ==========================================
// MASTER ANSWER ANALYZER
// Provides educational feedback independently
// of the original PTE scoring system.
// ==========================================

export function analyzeAnswer(studentAnswer, correctAnswer) {
  const originalStudent = String(studentAnswer ?? "").trim();
  const originalCorrect = String(correctAnswer ?? "").trim();

  const student = originalStudent.toLowerCase();
  const correct = originalCorrect.toLowerCase();

  // ==========================================
  // COMMON RESULT STRUCTURE
  // ==========================================

  const baseResult = {
    studentAnswer: originalStudent,
    correctAnswer: originalCorrect,
  };

  // ==========================================
  // VALIDATE CORRECT ANSWER
  // ==========================================

  if (!correct) {
    return {
      ...baseResult,
      isCorrect: null,
      category: "system",
      errorType: "invalid_correct_answer",
      message: "No correct answer has been configured.",
      differences: [],
    };
  }

  // ==========================================
  // EXACT CORRECT ANSWER
  // ==========================================

  if (originalStudent === originalCorrect) {
    return {
      ...baseResult,
      isCorrect: true,
      category: "correct",
      errorType: "correct",
      message: "Well done! Your answer is correct.",
      recommendation: null,
      differences: [],
    };
  }

  // ==========================================
  // MISSING ANSWER
  // ==========================================

  if (!student) {
    return {
      ...baseResult,
      isCorrect: false,
      category: "missing",
      errorType: "missing_answer",
      message: "You did not enter an answer.",
      recommendation: `The correct answer is "${correct}".`,
      differences: compareLetters("", correct),
    };
  }

  // ==========================================
  // CAPITALIZATION DIFFERENCE
  // ==========================================

  if (student === correct) {
    return {
      ...baseResult,
      isCorrect: null,
      category: "capitalization",
      errorType: "capitalization_difference",
      message: "Your answer differs only in capitalization.",
      recommendation: `The expected format is "${originalCorrect}".`,
      differences: compareLetters(originalStudent, originalCorrect),
    };
  }

  // ==========================================
  // HOMOPHONE DETECTION
  // Example: peace -> piece
  // ==========================================

  const homophoneResult = checkHomophone(student, correct);

  if (homophoneResult) {
    return {
      ...homophoneResult,
      ...baseResult,
      differences: compareLetters(student, correct),
    };
  }

  // ==========================================
  // GRAMMAR DETECTION
  // Example: ecosystem -> ecosystems
  // ==========================================

  const grammarResult = checkGrammar(student, correct);

  if (grammarResult) {
    return {
      ...grammarResult,
      ...baseResult,
      differences: compareLetters(student, correct),
    };
  }

  // ==========================================
  // WORD FORMATION DETECTION
  // Example: conserve -> conservation
  // ==========================================

  const wordFormResult = checkWordForm(student, correct);

  // Prefer explicitly recognised word families
  if (wordFormResult?.confidence === "high") {
    return {
      ...wordFormResult,
      ...baseResult,
      differences: compareLetters(student, correct),
    };
  }

  // ==========================================
  // VOCABULARY DETECTION
  // Example: diversity -> biodiversity
  // ==========================================

  const vocabularyResult = checkVocabulary(student, correct);

  // Prefer known vocabulary relationships
  if (
    vocabularyResult &&
    vocabularyResult.errorType !== "different_vocabulary"
  ) {
    return {
      ...vocabularyResult,
      ...baseResult,
      differences: compareLetters(student, correct),
    };
  }

  // ==========================================
  // SPELLING DETECTION
  // Example: recieve -> receive
  // ==========================================

  const spellingResult = checkSpelling(student, correct);

  // Swapped letters are a strong spelling signal
  if (spellingResult.errorType === "swapped_letters") {
    return {
      ...spellingResult,
      ...baseResult,
      category: "spelling",
      confidence: "medium",
      recommendation: `The correct spelling is "${correct}".`,
    };
  }

  // ==========================================
  // POSSIBLE WORD FORMATION
  // Lower-confidence stemming result
  // ==========================================

  if (wordFormResult) {
    return {
      ...wordFormResult,
      ...baseResult,
      differences: compareLetters(student, correct),
    };
  }

  // ==========================================
  // DIFFERENT VOCABULARY
  // ==========================================

  if (vocabularyResult) {
    return {
      ...vocabularyResult,
      ...baseResult,
      differences: compareLetters(student, correct),
    };
  }

  // ==========================================
  // LIKELY SPELLING ERROR
  // ==========================================

  return {
    ...spellingResult,
    ...baseResult,
    category: "spelling",
    confidence: "medium",
    recommendation: `The correct spelling is "${correct}".`,
  };
}

// ==========================================
// ANALYZE MULTIPLE ANSWERS
// Useful for Listening Fill in the Blanks.
// ==========================================

export function analyzeAnswers(answers = []) {
  return answers.map((answer, index) => ({
    blankNumber: index + 1,
    ...analyzeAnswer(answer.studentAnswer, answer.correctAnswer),
  }));
}
