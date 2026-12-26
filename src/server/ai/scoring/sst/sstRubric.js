import { countWords as sharedCountWords } from "../../../../utils/wordCount.js";


/**
 * SST Master Scoring Rubric
 * Version: 1.0.0
 *
 * Independent practice scoring rules.
 * No GPT or Qwen dependency.
 */

export const SST_RUBRIC = Object.freeze({
  version: "1.0.0",
  questionType: "listening-sst",
  maximumScore: 12,

  criteria: Object.freeze({
    content: 4,
    grammar: 2,
    vocabulary: 2,
    spelling: 2,
    form: 2,
  }),

  wordLimits: Object.freeze({
    idealMinimum: 50,
    idealMaximum: 70,
    absoluteMinimum: 40,
    absoluteMaximum: 100,
  }),
});

// ==========================================
// WORD COUNT
// ==========================================

export function countWords(text = "") {
  return sharedCountWords(text);
}

// ==========================================
// FORM SCORING
// ==========================================

export function scoreForm(studentAnswer = "") {
  const wordCount = countWords(studentAnswer);

  const {
    idealMinimum,
    idealMaximum,
    absoluteMinimum,
    absoluteMaximum,
  } = SST_RUBRIC.wordLimits;

  let score = 0;
  let feedback = "";

  if (
    wordCount >= idealMinimum &&
    wordCount <= idealMaximum
  ) {
    score = 2;
    feedback = "Your summary meets the required word count.";
  } else if (
    wordCount >= absoluteMinimum &&
    wordCount <= absoluteMaximum
  ) {
    score = 1;
    feedback = "Aim for a summary of 50–70 words.";
  } else {
    score = 0;
    feedback = "Your summary is outside the accepted word limits.";
  }

  return {
    score,
    maximum: 2,
    wordCount,
    feedback,
    validForm: score > 0,
  };
}

// ==========================================
// VALIDATE INDIVIDUAL SCORES
// ==========================================

export function validateScore(criterion, value) {
  if (
    !Object.prototype.hasOwnProperty.call(
      SST_RUBRIC.criteria,
      criterion
    )
  ) {
    throw new Error(`Unknown SST criterion: ${criterion}`);
  }

  const maximum = SST_RUBRIC.criteria[criterion];

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > maximum
  ) {
    throw new Error(
      `Invalid ${criterion} score. Expected 0–${maximum}.`
    );
  }

  return value;
}

// ==========================================
// CALCULATE FINAL SST SCORE
// ==========================================

export function calculateSSTScore({
  studentAnswer = "",
  content,
  grammar,
  vocabulary,
  spelling,
} = {}) {
  const formResult = scoreForm(studentAnswer);

  const scores = {
    content: validateScore("content", content),
    grammar: validateScore("grammar", grammar),
    vocabulary: validateScore("vocabulary", vocabulary),
    spelling: validateScore("spelling", spelling),
    form: formResult.score,
  };

  // Preserve the original criterion scores
  // for diagnostic feedback.
  const rawScore = Object.values(scores).reduce(
    (total, score) => total + score,
    0
  );

  const zeroScoreReasons = [];

  if (scores.form === 0) {
    zeroScoreReasons.push("invalid_form");
  }

  if (scores.content === 0) {
    zeroScoreReasons.push("invalid_content");
  }

  const finalScore =
    zeroScoreReasons.length > 0 ? 0 : rawScore;

  return {
    rubricVersion: SST_RUBRIC.version,
    questionType: SST_RUBRIC.questionType,

    scores,
    rawScore,
    finalScore,

    maximumScore: SST_RUBRIC.maximumScore,

    percentage: Number(
      (
        (finalScore / SST_RUBRIC.maximumScore) *
        100
      ).toFixed(2)
    ),

    wordCount: formResult.wordCount,
    formFeedback: formResult.feedback,

    zeroScoreReasons,
    isValid: zeroScoreReasons.length === 0,
  };
}
