// ==========================================
// UNIVERSAL SELECTION ANALYZER
// ==========================================
//
// Reusable for:
// - Multiple Choice Single Answer
// - Multiple Choice Multiple Answers
// - Highlight Incorrect Words
// - Highlight Correct Summary
// - Select Missing Word
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

// ==========================================
// NORMALIZE SELECTED ANSWERS
// Supports single values and arrays.
// Removes duplicate selections.
// ==========================================

function normalizeSelections(value) {
  if (value === null || value === undefined) {
    return [];
  }

  const values = Array.isArray(value) ? value : [value];

  return [
    ...new Set(
      values
        .filter((item) => item !== null && item !== undefined)
        .map((item) => String(item).trim())
        .filter(Boolean),
    ),
  ];
}

// ==========================================
// QUESTION TYPE LABELS
// ==========================================

const QUESTION_LABELS = {
  "mcq-single": "Multiple Choice Single Answer",
  "mcq-multiple": "Multiple Choice Multiple Answers",
  "listening-mcq-single": "Listening Multiple Choice Single Answer",
  "listening-mcq-multiple": "Listening Multiple Choice Multiple Answers",
  "listening-hiw": "Highlight Incorrect Words",
  "listening-hcs": "Highlight Correct Summary",
  "listening-smw": "Select Missing Word",
};

// ==========================================
// GET ANSWER LABEL
// Converts an option ID into readable text.
// ==========================================

function getAnswerLabel(id, options) {
  const option = options.find((item) => String(item.id) === String(id));

  return option?.text ?? String(id);
}

// ==========================================
// QUESTION-SPECIFIC LEARNING RECOMMENDATIONS
// ==========================================

function getRecommendation(questionType, status) {
  switch (questionType) {
    // Highlight Incorrect Words
    case "listening-hiw":
      return status === "missing"
        ? "Listen carefully for differences between the recording and the displayed passage."
        : "Select only words that differ from the recording.";

    // Highlight Correct Summary
    case "listening-hcs":
      return "Focus on the main idea and supporting information rather than individual keywords.";

    // Select Missing Word
    case "listening-smw":
      return "Use the meaning, grammar and context of the recording to predict its ending.";

    // Multiple Choice
    case "mcq-single":
    case "mcq-multiple":
    case "listening-mcq-single":
    case "listening-mcq-multiple":
      return "Review the passage or recording and identify evidence supporting the correct answer.";

    default:
      return "Review the expected answer and compare it with your selection.";
  }
}

// ==========================================
// CORRECT SELECTION RESULT
// ==========================================

function createCorrectResult(id, options) {
  const label = getAnswerLabel(id, options);

  return {
    id,

    studentAnswer: label,
    correctAnswer: label,

    isCorrect: true,
    scoreCorrect: true,

    category: "correct",
    errorType: "correct_selection",

    message: "You selected the correct answer.",

    recommendation: null,
    confidence: "high",
    differences: [],
  };
}

// ==========================================
// INCORRECT SELECTION RESULT
// ==========================================

function createIncorrectResult(id, options, questionType) {
  const label = getAnswerLabel(id, options);

  return {
    id,

    studentAnswer: label,
    correctAnswer: "",

    isCorrect: false,
    scoreCorrect: false,

    category: "selection",
    errorType: "incorrect_selection",

    message:
      questionType === "listening-hiw"
        ? `"${label}" matches the recording and should not have been selected.`
        : `"${label}" is not a correct option.`,

    recommendation: getRecommendation(questionType, "incorrect"),

    confidence: "high",
    differences: [],
  };
}

// ==========================================
// MISSED CORRECT SELECTION
// ==========================================

function createMissingResult(id, options, questionType) {
  const label = getAnswerLabel(id, options);

  return {
    id,

    studentAnswer: "",
    correctAnswer: label,

    isCorrect: false,
    scoreCorrect: false,

    category: "missing",
    errorType: "missed_selection",

    message:
      questionType === "listening-hiw"
        ? `You missed the incorrect word "${label}".`
        : `You did not select the correct option "${label}".`,

    recommendation: getRecommendation(questionType, "missing"),

    confidence: "high",
    differences: [],
  };
}

// ==========================================
// BUILD LEARNING RECOMMENDATIONS
// ==========================================

function buildRecommendations(questionType, incorrectCount, missingCount) {
  const recommendations = [];

  if (incorrectCount > 0) {
    recommendations.push({
      category: "selection",

      title: "Improve answer selection",

      message: getRecommendation(questionType, "incorrect"),
    });
  }

  if (missingCount > 0) {
    recommendations.push({
      category: "missing",

      title: "Identify missed answers",

      message: getRecommendation(questionType, "missing"),
    });
  }

  if (incorrectCount === 0 && missingCount === 0) {
    recommendations.push({
      category: "correct",

      title: "Excellent work!",

      message:
        "You identified all the expected answers without making any incorrect selections.",
    });
  }

  return recommendations;
}

// ==========================================
// MASTER SELECTION ANALYZER
// ==========================================

export function analyzeSelection({
  questionType = "",
  studentAnswer = [],
  correctAnswer = [],
  options = [],
} = {}) {
  const student = normalizeSelections(studentAnswer);

  const correct = normalizeSelections(correctAnswer);

  // ==========================================
  // VALIDATE CORRECT ANSWERS
  // ==========================================

  if (!correct.length) {
    return {
      isValid: false,

      questionType,

      message: "No correct answer has been configured.",

      totalCorrectAnswers: 0,
      totalSelectedAnswers: student.length,

      correctSelections: 0,
      incorrectSelections: 0,
      missedSelections: 0,

      accuracy: null,
      totalMistakes: 0,

      mistakeCounts: {},
      recommendations: [],
      results: [],
    };
  }

  const correctSet = new Set(correct);
  const studentSet = new Set(student);

  // ==========================================
  // CORRECT SELECTIONS
  // ==========================================

  const correctSelections = student.filter((id) => correctSet.has(id));

  // ==========================================
  // INCORRECT SELECTIONS
  // ==========================================

  const incorrectSelections = student.filter((id) => !correctSet.has(id));

  // ==========================================
  // MISSED CORRECT ANSWERS
  // ==========================================

  const missedSelections = correct.filter((id) => !studentSet.has(id));

  // ==========================================
  // CREATE DETAILED ANALYSIS RESULTS
  // ==========================================

  const results = [
    ...correctSelections.map((id) => createCorrectResult(id, options)),

    ...incorrectSelections.map((id) =>
      createIncorrectResult(id, options, questionType),
    ),

    ...missedSelections.map((id) =>
      createMissingResult(id, options, questionType),
    ),
  ];

  // ==========================================
  // DIAGNOSTIC STATISTICS
  // ==========================================

  const correctCount = correctSelections.length;
  const incorrectCount = incorrectSelections.length;
  const missingCount = missedSelections.length;

  // Percentage of expected answers identified.
  const recall = Math.round((correctCount / correct.length) * 100);

  // Percentage of selections that were correct.
  const precision = student.length
    ? Math.round((correctCount / student.length) * 100)
    : 0;

  // Overall diagnostic accuracy.
  // Includes incorrect and missed selections.
  // This is NOT the official PTE score.
  const denominator = correctCount + incorrectCount + missingCount;

  const accuracy = denominator
    ? Math.round((correctCount / denominator) * 100)
    : 0;

  // ==========================================
  // MISTAKE CATEGORY COUNTS
  // ==========================================

  const mistakeCounts = {
    selection: incorrectCount,
    missing: missingCount,
  };

  // ==========================================
  // PERSONALIZED RECOMMENDATIONS
  // ==========================================

  const recommendations = buildRecommendations(
    questionType,
    incorrectCount,
    missingCount,
  );

  // ==========================================
  // FINAL ANALYSIS RESULT
  // ==========================================

  return {
    isValid: true,

    questionType,

    questionLabel: QUESTION_LABELS[questionType] || "Selection Question",

    studentAnswer: student,
    correctAnswer: correct,

    totalCorrectAnswers: correct.length,
    totalSelectedAnswers: student.length,

    correctSelections: correctCount,
    incorrectSelections: incorrectCount,
    missedSelections: missingCount,

    correctSelectionIds: correctSelections,
    incorrectSelectionIds: incorrectSelections,
    missedSelectionIds: missedSelections,

    isFullyCorrect: incorrectCount === 0 && missingCount === 0,

    accuracy,
    precision,
    recall,

    totalMistakes: incorrectCount + missingCount,

    mistakeCounts,
    recommendations,
    results,
  };
}
