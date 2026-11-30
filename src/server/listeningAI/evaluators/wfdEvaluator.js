import { alignWords } from "../tools/wordAlignment.js";

// ==========================================
// MASTER LISTENING AI
// WRITE FROM DICTATION EVALUATOR
// ==========================================

// Normalize sentence for word comparison
function tokenize(sentence) {
  return String(sentence ?? "")
    .normalize("NFC")
    .trim()
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
}

// ==========================================
// GENERATE INDIVIDUAL WORD FEEDBACK
// ==========================================

function getFeedback(item) {
  switch (item.status) {
    case "matched":
      return "Correct word.";

    case "substituted":
      return "Incorrect word or spelling.";

    case "missing":
      return "You missed this word.";

    case "extra":
      return "This word is not required here.";

    default:
      return "Review this word.";
  }
}

// ==========================================
// EVALUATE WRITE FROM DICTATION
// ==========================================

export function evaluateWFD({ correctSentence, studentSentence }) {
  if (typeof correctSentence !== "string" || !correctSentence.trim()) {
    throw new Error("Correct sentence is missing.");
  }

  if (typeof studentSentence !== "string") {
    throw new Error("Student sentence must be text.");
  }

  const originalWords = tokenize(correctSentence);
  const studentWords = tokenize(studentSentence);

  if (originalWords.length === 0) {
    throw new Error("No valid original words.");
  }

  // ==========================================
  // REUSE SHARED WORD ALIGNMENT ENGINE
  // No audio timestamps needed for scoring
  // ==========================================

  const alignment =
    studentWords.length > 0
      ? alignWords(
          originalWords.join(" "),
          studentWords.map((word) => ({
            word,
            start: null,
            end: null,
          })),
        )
      : {
          matched: 0,
          substituted: 0,
          missing: originalWords.length,
          extra: 0,
          words: originalWords.map((word, index) => ({
            id: index + 1,
            word,
            recognizedWord: null,
            status: "missing",
          })),
          extraWords: [],
        };

  // ==========================================
  // GENERATE WORD-BY-WORD RESULTS
  // ==========================================

  const results = alignment.words.map((item) => ({
    wordNumber: item.id,
    correctWord: item.word,
    studentWord: item.recognizedWord,
    status: item.status,
    score: item.status === "matched" ? 1 : 0,
    maxScore: 1,
    feedback: getFeedback(item),
  }));

  const extraWords = alignment.extraWords.map((item) => ({
    studentWord: item.word,
    status: "extra",
    score: 0,
    feedback: getFeedback(item),
  }));

  // ==========================================
  // CALCULATE FINAL PRACTICE SCORE
  // ==========================================

  const totalWords = originalWords.length;
  const score = alignment.matched;

  const accuracy = Number(((score / totalWords) * 100).toFixed(2));

  // ==========================================
  // RETURN STRUCTURED EVALUATION
  // ==========================================

  return {
    questionType: "listening-wfd",

    correctSentence,
    studentSentence,

    totalWords,
    totalStudentWords: studentWords.length,

    score,
    maxScore: totalWords,
    accuracy,

    correct: alignment.matched,
    incorrect: alignment.substituted,
    missing: alignment.missing,
    extra: alignment.extra,

    results,
    extraWords,

    requiresLiveAI: false,
  };
}
