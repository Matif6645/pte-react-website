// ==========================================
// UNIVERSAL PUNCTUATION CHECKER
// ==========================================
//
// Detects:
// - Missing punctuation
// - Extra punctuation
// - Incorrect punctuation
// - Capitalization differences
// - Missing sentence-ending punctuation
// - Repeated punctuation
// - Incorrect punctuation spacing
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

import { alignWords } from "./wordAlignment.js";

// ==========================================
// PUNCTUATION KNOWLEDGE BASE
// ==========================================

export const PUNCTUATION_LABELS = {
  ".": "Full stop",
  ",": "Comma",
  "?": "Question mark",
  "!": "Exclamation mark",
  ":": "Colon",
  ";": "Semicolon",
  "'": "Apostrophe",
  '"': "Quotation mark",
  "-": "Hyphen",
  "(": "Opening parenthesis",
  ")": "Closing parenthesis",
};

// ==========================================
// NORMALIZE TYPOGRAPHIC CHARACTERS
// ==========================================

function normalizeText(text) {
  return String(text ?? "")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .trim();
}

// ==========================================
// EXTRACT PUNCTUATION
// ==========================================

function extractPunctuation(word) {
  const text = normalizeText(word);

  return {
    leading: text.match(/^[^\p{L}\p{N}]+/u)?.[0] || "",
    trailing: text.match(/[^\p{L}\p{N}]+$/u)?.[0] || "",
  };
}

// ==========================================
// REMOVE SURROUNDING PUNCTUATION
// Preserve internal apostrophes and hyphens.
// ==========================================

function cleanWord(word) {
  return normalizeText(word).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

// ==========================================
// CREATE STANDARD ANALYSIS RESULT
// ==========================================

function createResult({
  studentAnswer,
  correctAnswer,
  errorType,
  message,
  recommendation,
  category = "punctuation",
  confidence = "high",
  studentIndex = null,
  correctIndex = null,
}) {
  return {
    studentAnswer,
    correctAnswer,
    category,
    errorType,
    message,
    recommendation,
    confidence,
    studentIndex,
    correctIndex,

    // Educational difference only.
    isCorrect: null,
    differences: [],
  };
}

// ==========================================
// CHECK PUNCTUATION DIFFERENCE
// ==========================================

function comparePunctuation(
  studentWord,
  correctWord,
  studentIndex,
  correctIndex,
) {
  const student = extractPunctuation(studentWord);
  const correct = extractPunctuation(correctWord);

  const results = [];

  for (const position of ["leading", "trailing"]) {
    const actual = student[position];
    const expected = correct[position];

    if (actual === expected) continue;

    let errorType;
    let message;

    // Missing punctuation.
    if (!actual && expected) {
      errorType = "missing_punctuation";

      message = `The expected answer contains "${expected}".`;
    }

    // Extra punctuation.
    else if (actual && !expected) {
      errorType = "extra_punctuation";

      message = `The punctuation "${actual}" is not present in the expected answer.`;
    }

    // Incorrect punctuation.
    else {
      errorType = "incorrect_punctuation";

      message = `You used "${actual}" instead of "${expected}".`;
    }

    results.push(
      createResult({
        studentAnswer: studentWord,
        correctAnswer: correctWord,
        errorType,
        message,

        recommendation: `The expected format is "${correctWord}".`,

        studentIndex,
        correctIndex,
      }),
    );
  }

  return results;
}

// ==========================================
// CHECK CAPITALIZATION
// ==========================================

export function checkCapitalization(
  studentAnswer,
  correctAnswer,
  studentIndex = null,
  correctIndex = null,
) {
  const student = cleanWord(studentAnswer);
  const correct = cleanWord(correctAnswer);

  if (!student || !correct) return null;

  if (student !== correct && student.toLowerCase() === correct.toLowerCase()) {
    return createResult({
      studentAnswer,
      correctAnswer,

      category: "capitalization",

      errorType: "capitalization_difference",

      message: "Your answer differs in capitalization.",

      recommendation: `Use the expected capitalization: "${correct}".`,

      studentIndex,
      correctIndex,
    });
  }

  return null;
}

// ==========================================
// REFERENCE-BASED PUNCTUATION ANALYSIS
//
// Useful for:
// - Write From Dictation
// - Listening Fill in the Blanks
// - Other exact-answer questions
// ==========================================

export function checkPunctuation(studentAnswer, correctAnswer) {
  const student = normalizeText(studentAnswer);
  const correct = normalizeText(correctAnswer);

  if (!correct || !student) {
    return {
      isValid: Boolean(correct),
      hasError: false,
      totalErrors: 0,
      punctuationErrors: 0,
      capitalizationErrors: 0,
      results: [],
    };
  }

  const aligned = alignWords(student, correct);

  const results = [];

  aligned.forEach((word) => {
    // Only compare punctuation when the
    // underlying words match.
    if (word.type !== "correct") return;

    // Check punctuation.
    results.push(
      ...comparePunctuation(
        word.studentAnswer,
        word.correctAnswer,
        word.studentIndex,
        word.correctIndex,
      ),
    );

    // Check capitalization.
    const capitalization = checkCapitalization(
      word.studentAnswer,
      word.correctAnswer,
      word.studentIndex,
      word.correctIndex,
    );

    if (capitalization) {
      results.push(capitalization);
    }
  });

  return {
    isValid: true,

    hasError: results.length > 0,

    totalErrors: results.length,

    punctuationErrors: results.filter((item) => item.category === "punctuation")
      .length,

    capitalizationErrors: results.filter(
      (item) => item.category === "capitalization",
    ).length,

    results,
  };
}

// ==========================================
// FREE-TEXT PUNCTUATION ANALYSIS
//
// Useful for:
// - Write Essay
// - Summarize Written Text
// - Summarize Spoken Text
//
// Does not require an exact reference answer.
// ==========================================

export function analyzeTextPunctuation(text) {
  const value = normalizeText(text);

  const results = [];

  if (!value) {
    return {
      hasError: false,
      totalErrors: 0,
      results: [],
    };
  }

  // ==========================================
  // MISSING CAPITAL LETTER AT THE START
  // ==========================================

  if (/^\p{Ll}/u.test(value)) {
    results.push(
      createResult({
        studentAnswer: value.charAt(0),

        correctAnswer: value.charAt(0).toUpperCase(),

        category: "capitalization",

        errorType: "missing_initial_capital",

        message: "Your text begins with a lowercase letter.",

        recommendation: "Begin sentences with a capital letter.",
      }),
    );
  }

  // ==========================================
  // POSSIBLE MISSING ENDING PUNCTUATION
  // ==========================================

  if (!/[.!?]["')\]]*$/.test(value)) {
    results.push(
      createResult({
        studentAnswer: value,

        correctAnswer: `${value}.`,

        errorType: "missing_sentence_ending",

        message: "Your text may be missing sentence-ending punctuation.",

        recommendation:
          "Finish complete sentences with appropriate punctuation.",

        confidence: "medium",
      }),
    );
  }

  // ==========================================
  // REPEATED PUNCTUATION
  // Exclude normal ellipses.
  // ==========================================

  const repeatedPattern = /([,;:!?])\1+/g;

  for (const match of value.matchAll(repeatedPattern)) {
    results.push(
      createResult({
        studentAnswer: match[0],

        correctAnswer: match[1],

        errorType: "repeated_punctuation",

        message: "Repeated punctuation is unusual in formal academic writing.",

        recommendation: "Use a single punctuation mark where appropriate.",

        confidence: "medium",
      }),
    );
  }

  // ==========================================
  // UNNECESSARY SPACE BEFORE PUNCTUATION
  // ==========================================

  const spacingPattern = /\s+([,.;:!?])/g;

  for (const match of value.matchAll(spacingPattern)) {
    results.push(
      createResult({
        studentAnswer: match[0],

        correctAnswer: match[1],

        errorType: "incorrect_punctuation_spacing",

        message: "There is unnecessary spacing before a punctuation mark.",

        recommendation: "Place punctuation directly after the preceding word.",
      }),
    );
  }

  // ==========================================
  // FINAL RESULT
  // ==========================================

  return {
    hasError: results.length > 0,

    totalErrors: results.length,

    punctuationErrors: results.filter((item) => item.category === "punctuation")
      .length,

    capitalizationErrors: results.filter(
      (item) => item.category === "capitalization",
    ).length,

    results,
  };
}
