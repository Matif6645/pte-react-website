// ==========================================
// IMPORT EXISTING ANSWER ANALYSIS ENGINES
// ==========================================

import { alignWords, tokenize } from "./wordAlignment.js";
import { analyzeAnswer } from "./answerAnalyzer.js";

// ==========================================
// SENTENCE NORMALIZATION
// Remove surrounding punctuation while
// preserving capitalization for analysis.
// ==========================================

function cleanWord(word) {
  return String(word ?? "")
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

// ==========================================
// MISSING WORD ANALYSIS
// ==========================================

function analyzeMissingWord(word) {
  return {
    isCorrect: false,
    category: "missing",
    errorType: "missing_word",

    message: `You missed the word "${word.correctAnswer}".`,

    recommendation:
      "Listen carefully to complete phrases, including short grammatical words.",

    confidence: "high",
    differences: [],
  };
}

// ==========================================
// EXTRA WORD ANALYSIS
// ==========================================

function analyzeExtraWord(word) {
  return {
    isCorrect: false,
    category: "extra",
    errorType: "extra_word",

    message: `"${word.studentAnswer}" is an extra word.`,

    recommendation: "Write only the words you hear in the recording.",

    confidence: "high",
    differences: [],
  };
}

// ==========================================
// PUNCTUATION ANALYSIS
// ==========================================

function analyzePunctuation(student, correct) {
  const studentPunctuation = student.match(/[.,!?;:]+$/)?.[0] || "";

  const correctPunctuation = correct.match(/[.,!?;:]+$/)?.[0] || "";

  if (studentPunctuation === correctPunctuation) {
    return null;
  }

  return {
    isCorrect: null,
    category: "punctuation",
    errorType: "punctuation_difference",

    message: "Your punctuation differs from the expected answer.",

    recommendation: `The expected format is "${correct}".`,

    confidence: "high",
    differences: [],
  };
}

// ==========================================
// ANALYZE INDIVIDUAL ALIGNED WORD
// ==========================================

function analyzeAlignedWord(word, index) {
  const baseResult = {
    ...word,
    wordNumber: index + 1,
  };

  // Missing word.
  if (word.type === "missing") {
    return {
      ...baseResult,
      ...analyzeMissingWord(word),
    };
  }

  // Extra word.
  if (word.type === "extra") {
    return {
      ...baseResult,
      ...analyzeExtraWord(word),
    };
  }

  // Remove punctuation before lexical analysis.
  const student = cleanWord(word.studentAnswer);
  const correct = cleanWord(word.correctAnswer);

  // ==========================================
  // EXISTING MASTER ANSWER ANALYZER
  // Reuse spelling, grammar, vocabulary,
  // word formation and homophone engines.
  // ==========================================

  const analysis = analyzeAnswer(student, correct);

  // Check punctuation if the lexical answer
  // is otherwise completely correct.
  if (analysis.category === "correct") {
    const punctuationResult = analyzePunctuation(
      word.studentAnswer,
      word.correctAnswer,
    );

    if (punctuationResult) {
      return {
        ...baseResult,
        ...punctuationResult,
        scoreCorrect: true,
      };
    }
  }

  return {
    ...analysis,
    ...baseResult,

    // Diagnostic word match only.
    // Does not replace the existing PTE score.
    scoreCorrect: word.type === "correct",
  };
}

// ==========================================
// BUILD MISTAKE CATEGORY COUNTS
// ==========================================

function buildMistakeCounts(results) {
  const counts = {
    spelling: 0,
    grammar: 0,
    vocabulary: 0,
    wordForm: 0,
    homophone: 0,
    missing: 0,
    extra: 0,
    wordOrder: 0,
    capitalization: 0,
    punctuation: 0,
    other: 0,
  };

  results.forEach((result) => {
    if (result.category === "correct" || result.category === "system") {
      return;
    }

    // Support different naming conventions
    // used by existing checker modules.
    const aliases = {
      word_form: "wordForm",
      word_formation: "wordForm",
      homophones: "homophone",
      missing_word: "missing",
      extra_word: "extra",
      word_order: "wordOrder",
      capitalisation: "capitalization",
    };

    const category = aliases[result.category] || result.category || "other";

    if (Object.prototype.hasOwnProperty.call(counts, category)) {
      counts[category] += 1;
    } else {
      counts.other += 1;
    }
  });

  return counts;
}

// ==========================================
// PERSONALIZED LEARNING RECOMMENDATIONS
// ==========================================

function buildRecommendations(counts) {
  const recommendations = [];

  if (counts.spelling > 0) {
    recommendations.push({
      category: "spelling",
      title: "Improve your spelling",
      message:
        "Practise writing difficult words and pay attention to missing, extra or swapped letters.",
    });
  }

  if (counts.grammar > 0) {
    recommendations.push({
      category: "grammar",
      title: "Improve grammatical accuracy",
      message:
        "Pay attention to verb tense, articles, prepositions and singular or plural forms.",
    });
  }

  if (counts.vocabulary > 0) {
    recommendations.push({
      category: "vocabulary",
      title: "Improve vocabulary recognition",
      message:
        "Focus on identifying the exact word rather than replacing it with a familiar alternative.",
    });
  }

  if (counts.wordForm > 0) {
    recommendations.push({
      category: "wordForm",
      title: "Practise word families",
      message:
        "Learn the noun, verb, adjective and adverb forms of common academic words.",
    });
  }

  if (counts.homophone > 0) {
    recommendations.push({
      category: "homophone",
      title: "Practise similar-sounding words",
      message:
        "Use sentence context to distinguish words that have the same or similar pronunciation.",
    });
  }

  if (counts.missing > 0) {
    recommendations.push({
      category: "missing",
      title: "Improve listening retention",
      message:
        "Remember sentences in meaningful chunks instead of trying to memorize individual words.",
    });
  }

  if (counts.extra > 0) {
    recommendations.push({
      category: "extra",
      title: "Avoid unnecessary words",
      message:
        "Focus on reproducing the original sentence without adding words.",
    });
  }

  if (counts.wordOrder > 0) {
    recommendations.push({
      category: "wordOrder",
      title: "Improve sentence structure",
      message:
        "Practise remembering the original sequence of words and phrases.",
    });
  }

  if (counts.capitalization > 0) {
    recommendations.push({
      category: "capitalization",
      title: "Review capitalization",
      message: "Check sentence beginnings, names and proper nouns.",
    });
  }

  if (counts.punctuation > 0) {
    recommendations.push({
      category: "punctuation",
      title: "Review punctuation",
      message:
        "Check sentence endings and punctuation marks before submitting.",
    });
  }

  if (counts.other > 0) {
    recommendations.push({
      category: "other",
      title: "Review remaining differences",
      message:
        "Compare your answer with the expected sentence to identify other differences.",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      category: "correct",
      title: "Excellent work!",
      message: "No differences were detected by the current analysis engines.",
    });
  }

  return recommendations;
}

// ==========================================
// MASTER SENTENCE ANALYZER
// ==========================================
//
// Reusable for:
// - Write From Dictation
// - Repeat Sentence transcripts
// - Read Aloud transcripts
// - Other reference-based sentence tasks
//
// ==========================================

export function analyzeSentence(studentAnswer, correctAnswer) {
  const student = String(studentAnswer ?? "").trim();
  const correct = String(correctAnswer ?? "").trim();

  // Validate the expected answer.
  if (!correct) {
    return {
      studentAnswer: student,
      correctAnswer: correct,
      isValid: false,
      message: "No correct sentence is configured.",
      totalWords: 0,
      studentWordCount: tokenize(student).length,
      correctWords: 0,
      incorrectWords: 0,
      missingWords: 0,
      extraWords: 0,
      accuracy: null,
      mistakeCounts: buildMistakeCounts([]),
      recommendations: [],
      results: [],
    };
  }

  // ==========================================
  // ALIGN STUDENT AND CORRECT SENTENCES
  // ==========================================

  const alignedWords = alignWords(student, correct);

  // ==========================================
  // ANALYZE EVERY WORD
  // ==========================================

  const results = alignedWords.map((word, index) =>
    analyzeAlignedWord(word, index),
  );

  // ==========================================
  // WORD PERFORMANCE STATISTICS
  // ==========================================

  const totalWords = tokenize(correct).length;

  const studentWordCount = tokenize(student).length;

  const correctWords = alignedWords.filter(
    (word) => word.type === "correct",
  ).length;

  const incorrectWords = alignedWords.filter(
    (word) => word.type === "substitution",
  ).length;

  const missingWords = alignedWords.filter(
    (word) => word.type === "missing",
  ).length;

  const extraWords = alignedWords.filter(
    (word) => word.type === "extra",
  ).length;

  // Diagnostic accuracy, not official PTE score.
  const accuracy =
    totalWords > 0 ? Math.round((correctWords / totalWords) * 100) : 0;

  // ==========================================
  // MISTAKE SUMMARY
  // ==========================================

  const mistakeCounts = buildMistakeCounts(results);

  const totalMistakes = Object.values(mistakeCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  // ==========================================
  // PERSONALIZED RECOMMENDATIONS
  // ==========================================

  const recommendations = buildRecommendations(mistakeCounts);

  // ==========================================
  // FINAL ANALYSIS RESULT
  // ==========================================

  return {
    studentAnswer: student,
    correctAnswer: correct,

    isValid: true,

    totalWords,
    studentWordCount,

    correctWords,
    incorrectWords,
    missingWords,
    extraWords,

    accuracy,
    totalMistakes,
    mistakeCounts,

    recommendations,
    results,
  };
}
