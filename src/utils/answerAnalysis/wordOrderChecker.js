// ==========================================
// UNIVERSAL WORD ORDER CHECKER
// ==========================================
//
// Detects:
// - Incorrect word sequence
// - Swapped adjacent words
// - Misplaced words
//
// Reusable across sentence-based questions.
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

import { tokenize, normalizeWord, alignWords } from "./wordAlignment.js";

// ==========================================
// NORMALIZE SENTENCE WORDS
// ==========================================

function getWords(sentence) {
  return tokenize(sentence).map(normalizeWord).filter(Boolean);
}

// ==========================================
// WORD FREQUENCY
// Handles repeated words correctly.
// ==========================================

function getWordFrequency(words) {
  const frequency = new Map();

  words.forEach((word) => {
    frequency.set(word, (frequency.get(word) || 0) + 1);
  });

  return frequency;
}

// ==========================================
// CHECK WHETHER SENTENCES CONTAIN
// THE SAME WORDS
// ==========================================

function haveSameWords(student, correct) {
  if (student.length !== correct.length) {
    return false;
  }

  const studentFrequency = getWordFrequency(student);
  const correctFrequency = getWordFrequency(correct);

  for (const [word, count] of studentFrequency) {
    if (correctFrequency.get(word) !== count) {
      return false;
    }
  }

  return true;
}

// ==========================================
// DETECT ADJACENT SWAPPED WORDS
// Example: students many -> many students
// ==========================================

function detectSwappedWords(student, correct) {
  if (student.length !== correct.length) {
    return [];
  }

  const differences = [];

  for (let i = 0; i < student.length - 1; i++) {
    if (
      student[i] !== correct[i] &&
      student[i] === correct[i + 1] &&
      student[i + 1] === correct[i]
    ) {
      differences.push({
        category: "wordOrder",
        errorType: "swapped_words",

        studentAnswer: `${student[i]} ${student[i + 1]}`,

        correctAnswer: `${correct[i]} ${correct[i + 1]}`,

        studentIndex: i,
        correctIndex: i,

        message: "Two adjacent words appear in reverse order.",

        recommendation: `Use "${correct[i]} ${correct[i + 1]}".`,

        isCorrect: false,
        confidence: "high",
        differences: [],
      });

      // Avoid counting the same pair twice.
      i++;
    }
  }

  return differences;
}

// ==========================================
// DETECT POSSIBLE MISPLACED WORDS
// Uses unmatched words from word alignment.
// ==========================================

function detectMisplacedWords(studentAnswer, correctAnswer) {
  const aligned = alignWords(studentAnswer, correctAnswer);

  const unmatchedStudent = aligned.filter(
    (item) => item.type === "extra" || item.type === "substitution",
  );

  const unmatchedCorrect = aligned.filter(
    (item) => item.type === "missing" || item.type === "substitution",
  );

  const used = new Set();
  const results = [];

  unmatchedStudent.forEach((student) => {
    const studentWord = normalizeWord(student.studentAnswer);

    if (!studentWord) return;

    const matchIndex = unmatchedCorrect.findIndex(
      (correct, index) =>
        !used.has(index) &&
        student !== correct &&
        normalizeWord(correct.correctAnswer) === studentWord,
    );

    if (matchIndex === -1) return;

    used.add(matchIndex);

    const correct = unmatchedCorrect[matchIndex];

    results.push({
      category: "wordOrder",
      errorType: "misplaced_word",

      studentAnswer: student.studentAnswer,
      correctAnswer: correct.correctAnswer,

      studentIndex: student.studentIndex,
      correctIndex: correct.correctIndex,

      message: `"${student.studentAnswer}" may be in the wrong position.`,

      recommendation: "Pay attention to the original sequence of words.",

      isCorrect: false,
      confidence: "medium",
      differences: [],
    });
  });

  return results;
}

// ==========================================
// MASTER WORD ORDER CHECKER
// ==========================================

export function checkWordOrder(studentAnswer, correctAnswer) {
  const student = getWords(studentAnswer);
  const correct = getWords(correctAnswer);

  // Validate inputs.
  if (!student.length || !correct.length) {
    return {
      hasError: false,
      totalErrors: 0,
      results: [],
    };
  }

  // Correct sequence.
  if (
    student.length === correct.length &&
    student.every((word, index) => word === correct[index])
  ) {
    return {
      hasError: false,
      totalErrors: 0,
      results: [],
    };
  }

  // Check adjacent swapped words.
  const swappedWords = detectSwappedWords(student, correct);

  // Check possible misplaced words.
  const misplacedWords = detectMisplacedWords(studentAnswer, correctAnswer);

  // Avoid reporting swapped words again
  // as individual misplaced words.
  const coveredStudentIndexes = new Set();
  const coveredCorrectIndexes = new Set();

  swappedWords.forEach((item) => {
    coveredStudentIndexes.add(item.studentIndex);
    coveredStudentIndexes.add(item.studentIndex + 1);

    coveredCorrectIndexes.add(item.correctIndex);
    coveredCorrectIndexes.add(item.correctIndex + 1);
  });

  const results = [
    ...swappedWords,

    ...misplacedWords.filter(
      (item) =>
        !coveredStudentIndexes.has(item.studentIndex) &&
        !coveredCorrectIndexes.has(item.correctIndex),
    ),
  ];

  // Fallback for different word sequences
  // containing exactly the same words.
  if (haveSameWords(student, correct) && results.length === 0) {
    results.push({
      category: "wordOrder",
      errorType: "incorrect_word_sequence",

      studentAnswer,
      correctAnswer,

      message:
        "Your sentence contains the expected words, but their sequence is incorrect.",

      recommendation:
        "Practise remembering complete phrases in their original order.",

      isCorrect: false,
      confidence: "high",
      differences: [],
    });
  }

  return {
    hasError: results.length > 0,
    totalErrors: results.length,
    results,
  };
}
