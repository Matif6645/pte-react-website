import { stemmer } from "stemmer";

// ==========================================
// CUSTOM WORD FAMILIES
// Handles related words that stemming alone
// may not recognise correctly.
// ==========================================

const WORD_FAMILIES = [
  ["beautiful", "beautifully", "beauty", "beautify"],
  ["environment", "environmental", "environmentally"],
  ["conserve", "conservation", "conservationist"],
  ["develop", "development", "developmental"],
  ["educate", "education", "educational", "educator"],
  ["science", "scientific", "scientifically", "scientist"],
  ["possible", "possibility", "possibly"],
  ["effective", "effectively", "effectiveness"],
  ["different", "difference", "differently"],
  ["important", "importance", "importantly"],
  ["produce", "production", "productive", "productivity"],
  ["economy", "economic", "economical", "economically"],
  ["analyse", "analyze", "analysis", "analytical"],
  ["succeed", "success", "successful", "successfully"],
  ["create", "creation", "creative", "creativity"],
  ["decide", "decision", "decisive"],
  ["protect", "protection", "protective"],
  ["significant", "significance", "significantly"],
];

// ==========================================
// WORD FORM DETECTION ENGINE
// ==========================================

export function checkWordForm(studentAnswer, correctAnswer) {
  const student = String(studentAnswer ?? "")
    .trim()
    .toLowerCase();

  const correct = String(correctAnswer ?? "")
    .trim()
    .toLowerCase();

  // Ignore empty and identical answers
  if (!student || !correct || student === correct) {
    return null;
  }

  // ==========================================
  // CHECK CUSTOM WORD FAMILIES
  // ==========================================

  const family = WORD_FAMILIES.find(
    (words) => words.includes(student) && words.includes(correct),
  );

  if (family) {
    return {
      isCorrect: false,
      category: "grammar",
      errorType: "word_form",
      studentAnswer: student,
      correctAnswer: correct,
      confidence: "high",
      detectionMethod: "word_family",
      message: "You used a related word but not the required word form.",
      recommendation: `Use "${correct}" instead of "${student}".`,
      relatedWords: family,
    };
  }

  // ==========================================
  // CHECK COMMON STEM
  //
  // Browser-compatible Porter stemming.
  // Replaces natural.PorterStemmer.
  // ==========================================

  const studentStem = stemmer(student);
  const correctStem = stemmer(correct);

  if (studentStem === correctStem && studentStem.length >= 3) {
    return {
      isCorrect: false,
      category: "grammar",
      errorType: "possible_word_form",
      studentAnswer: student,
      correctAnswer: correct,
      confidence: "medium",
      detectionMethod: "stemming",
      commonStem: correctStem,
      message: "Your answer may be a different form of the required word.",
      recommendation: `Review the difference between "${student}" and "${correct}".`,
    };
  }

  // No recognised word form relationship
  return null;
}
