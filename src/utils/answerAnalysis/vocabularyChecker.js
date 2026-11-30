import { distance as levenshteinDistance } from "fastest-levenshtein";

// ==========================================
// RELATED VOCABULARY GROUPS
// Common vocabulary relationships in PTE.
// ==========================================

const VOCABULARY_GROUPS = [
  ["diversity", "biodiversity"],
  ["car", "vehicle", "automobile"],
  ["environment", "nature", "ecosystem"],
  ["student", "learner", "pupil"],
  ["teacher", "educator", "instructor"],
  ["research", "study", "investigation"],
  ["climate", "weather", "temperature"],
  ["energy", "power", "electricity"],
  ["technology", "innovation", "invention"],
  ["conservation", "preservation", "protection"],
  ["ocean", "sea", "water"],
  ["employment", "occupation", "career"],
];

// ==========================================
// COMMON SYNONYMS
// ==========================================

const SYNONYMS = [
  ["big", "large"],
  ["small", "little"],
  ["quick", "fast", "rapid"],
  ["important", "significant"],
  ["begin", "start", "commence"],
  ["end", "finish", "conclude"],
  ["difficult", "hard", "challenging"],
  ["easy", "simple"],
  ["increase", "rise", "grow"],
  ["decrease", "decline", "reduce"],
  ["help", "assist", "aid"],
  ["correct", "accurate", "right"],
];

// ==========================================
// COMMON ANTONYMS
// ==========================================

const ANTONYMS = [
  ["hot", "cold"],
  ["increase", "decrease"],
  ["positive", "negative"],
  ["success", "failure"],
  ["accept", "reject"],
  ["early", "late"],
  ["high", "low"],
  ["strong", "weak"],
  ["similar", "different"],
  ["include", "exclude"],
  ["possible", "impossible"],
  ["natural", "artificial"],
];

// ==========================================
// VOCABULARY DETECTION ENGINE
// ==========================================

export function checkVocabulary(studentAnswer, correctAnswer) {
  const student = String(studentAnswer ?? "")
    .trim()
    .toLowerCase();

  const correct = String(correctAnswer ?? "")
    .trim()
    .toLowerCase();

  // Ignore empty or identical answers
  if (!student || !correct || student === correct) {
    return null;
  }

  // Common result structure
  const result = {
    isCorrect: false,
    category: "vocabulary",
    studentAnswer: student,
    correctAnswer: correct,
    recommendation: `Use "${correct}" instead of "${student}".`,
  };

  // ==========================================
  // CHECK SYNONYMS
  // ==========================================

  const synonym = SYNONYMS.find(
    (group) => group.includes(student) && group.includes(correct),
  );

  if (synonym) {
    return {
      ...result,
      errorType: "synonym",
      message:
        "You used a word with a similar meaning, but the exact answer is required.",
      relatedWords: synonym,
    };
  }

  // ==========================================
  // CHECK ANTONYMS
  // ==========================================

  const antonym = ANTONYMS.find(
    (group) => group.includes(student) && group.includes(correct),
  );

  if (antonym) {
    return {
      ...result,
      errorType: "antonym",
      message: "Your answer has an opposite meaning to the required word.",
    };
  }

  // ==========================================
  // CHECK RELATED VOCABULARY
  // ==========================================

  const related = VOCABULARY_GROUPS.find(
    (group) => group.includes(student) && group.includes(correct),
  );

  if (related) {
    return {
      ...result,
      errorType: "related_vocabulary",
      message:
        "You used a related word, but it is not the required vocabulary.",
      relatedWords: related,
    };
  }

  // ==========================================
  // CHECK SPELLING SIMILARITY
  // Leave likely spelling errors for the
  // spelling checker.
  //
  // Browser-compatible Levenshtein distance.
  // No Node.js dependencies required.
  // ==========================================

  const distance = levenshteinDistance(student, correct);

  const maxLength = Math.max(student.length, correct.length);

  const similarity = 1 - distance / maxLength;

  if (distance <= 1 || similarity >= 0.65) {
    return null;
  }

  // ==========================================
  // DIFFERENT VOCABULARY
  // ==========================================

  return {
    ...result,
    errorType: "different_vocabulary",
    confidence: "low",
    similarity: Number(similarity.toFixed(2)),
    message: "Your answer differs from the required word.",
  };
}
