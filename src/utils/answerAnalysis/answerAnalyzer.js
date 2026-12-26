// ==========================================
// IMPORT ORIGINAL ANSWER ANALYSIS ENGINES
// ==========================================

import { compareLetters } from "./letterComparison.js";
import { checkSpelling } from "./spellingChecker.js";
import { checkGrammar } from "./grammarChecker.js";
import { checkWordForm } from "./wordFormChecker.js";
import { checkVocabulary } from "./vocabularyChecker.js";
import { checkHomophone } from "./homophoneChecker.js";

// ==========================================
// IMPORT UNIVERSAL ANALYSIS CONFIGURATION
// ==========================================

import { getAnalysisConfig, isEngineEnabled } from "./analysisConfig.js";

// ==========================================
// IMPORT NEW ANALYSIS ENGINES
// ==========================================

import { alignWords } from "./wordAlignment.js";

import { checkWordOrder } from "./wordOrderChecker.js";

import { checkCollocation, analyzeCollocations } from "./collocationChecker.js";

import {
  checkPunctuation,
  analyzeTextPunctuation,
} from "./punctuationChecker.js";

import { analyzeSelection } from "./selectionAnalyzer.js";

import { analyzeContent } from "./contentAnalyzer.js";

import { analyzeCoherence } from "./coherenceChecker.js";

import { analyzePronunciation } from "./pronunciationChecker.js";

import { analyzeFluency } from "./fluencyChecker.js";

import { checkLanguageTool } from "./languageToolChecker.js";

// ==========================================
// MASTER ANSWER ANALYZER
// Provides educational feedback independently
// of the original PTE scoring system.
//
// ORIGINAL FUNCTION - PRESERVED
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

  // Prefer explicitly recognised word families.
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

  // Prefer known vocabulary relationships.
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

  // Swapped letters are a strong spelling signal.
  if (spellingResult?.errorType === "swapped_letters") {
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
// ORIGINAL FUNCTION - PRESERVED
//
// Existing Listening Fill in the Blanks
// components can continue using this.
// ==========================================

export function analyzeAnswers(answers = []) {
  return answers.map((answer, index) => ({
    blankNumber: index + 1,

    ...analyzeAnswer(answer.studentAnswer, answer.correctAnswer),
  }));
}

// ==========================================
// UNIVERSAL CATEGORY LABELS
// ==========================================

export const ANALYSIS_CATEGORIES = {
  correct: "Correct Answer",
  spelling: "Spelling",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  wordForm: "Word Formation",
  homophone: "Homophones",
  collocation: "Collocation",
  missing: "Missing Answer",
  extra: "Extra Words",
  wordOrder: "Word Order",
  capitalization: "Capitalization",
  punctuation: "Punctuation",
  selection: "Answer Selection",
  comprehension: "Comprehension",
  content: "Content",
  coherence: "Coherence",
  pronunciation: "Pronunciation",
  fluency: "Oral Fluency",
  wordRecognition: "Word Recognition",
  repetition: "Repetition",
  redundancy: "Redundancy",
  style: "Writing Style",
  typography: "Typography",
  structure: "Structure",
  sequence: "Sequence",
  form: "Form",
  other: "Other",
  system: "System",
};

// ==========================================
// NORMALIZE CATEGORY NAMES
// Supports naming conventions used by
// the original and new analysis engines.
// ==========================================

function normalizeCategory(category) {
  const aliases = {
    word_form: "wordForm",
    word_formation: "wordForm",
    homophones: "homophone",
    missing_word: "missing",
    extra_word: "extra",
    word_order: "wordOrder",
    capitalisation: "capitalization",
    word_recognition: "wordRecognition",
    oral_fluency: "fluency",
    incorrect_selection: "selection",
    missingContent: "content",
    partialContent: "content",
  };

  const value = aliases[category] || category || "other";

  return Object.prototype.hasOwnProperty.call(ANALYSIS_CATEGORIES, value)
    ? value
    : "other";
}

// ==========================================
// STANDARDIZE ANALYSIS RESULTS
// ==========================================

function normalizeResult(result) {
  const category = normalizeCategory(result.category);

  return {
    ...result,

    category,

    categoryLabel: ANALYSIS_CATEGORIES[category],

    differences: Array.isArray(result.differences) ? result.differences : [],
  };
}

// ==========================================
// REMOVE EXACT DUPLICATE RESULTS
//
// Keep repeated mistakes at different
// locations as separate occurrences.
// ==========================================

function removeDuplicateResults(results = []) {
  const seen = new Set();

  return results.filter((result) => {
    const key = JSON.stringify([
      result.category,
      result.errorType,
      result.studentAnswer,
      result.correctAnswer,
      result.blankNumber,
      result.wordNumber,
      result.wordIndex,
      result.studentIndex,
      result.correctIndex,
      result.sentenceNumber,
      result.offset,
      result.startTime,
      result.id,
    ]);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

// ==========================================
// BUILD MISTAKE CATEGORY COUNTS
//
// Confirmed differences and possible
// diagnostic flags are kept separate.
// ==========================================

function buildMistakeCounts(results = []) {
  const mistakeCounts = {};
  const possibleIssueCounts = {};

  results.forEach((result) => {
    const category = normalizeCategory(result.category);

    // Exclude correct answers and system messages.
    if (
      category === "correct" ||
      category === "system" ||
      result.isCorrect === true
    ) {
      return;
    }

    if (result.isCorrect === false) {
      mistakeCounts[category] = (mistakeCounts[category] || 0) + 1;
    } else {
      possibleIssueCounts[category] = (possibleIssueCounts[category] || 0) + 1;
    }
  });

  return {
    mistakeCounts,
    possibleIssueCounts,
  };
}

// ==========================================
// REMOVE DUPLICATE RECOMMENDATIONS
// ==========================================

function removeDuplicateRecommendations(recommendations = []) {
  const seen = new Set();

  return recommendations.filter((item) => {
    const key = JSON.stringify([item.category, item.title, item.message]);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

// ==========================================
// BUILD RECOMMENDATIONS FROM RESULTS
// ==========================================

function getResultRecommendations(results) {
  return results
    .filter(
      (item) =>
        item.isCorrect !== true &&
        item.category !== "system" &&
        item.recommendation,
    )
    .map((item) => ({
      category: item.category,

      title: ANALYSIS_CATEGORIES[item.category] || "Review your answer",

      message: item.recommendation,
    }));
}

// ==========================================
// ANALYZE WORD-BASED QUESTIONS
//
// Reading Fill in the Blanks
// Listening Fill in the Blanks
// ==========================================

function analyzeWordQuestion(input, questionType) {
  const answers = Array.isArray(input.answers)
    ? input.answers
    : [
        {
          studentAnswer: input.studentAnswer,
          correctAnswer: input.correctAnswer,
          context: input.context || "",
        },
      ];

  return answers.map((answer, index) => {
    const baseResult = analyzeAnswer(
      answer.studentAnswer,
      answer.correctAnswer,
    );

    // Check collocations only when enabled
    // and relevant context is available.
    if (
      baseResult.isCorrect === false &&
      baseResult.category !== "missing" &&
      isEngineEnabled(questionType, "collocation")
    ) {
      const collocationResult = checkCollocation(
        answer.studentAnswer,
        answer.correctAnswer,
        answer.context || "",
      );

      if (collocationResult) {
        return {
          ...baseResult,
          ...collocationResult,

          // Preserve the original blank answers.
          studentAnswer: baseResult.studentAnswer,

          correctAnswer: baseResult.correctAnswer,

          studentPhrase: collocationResult.studentAnswer,

          correctPhrase: collocationResult.correctAnswer,

          blankNumber: index + 1,
        };
      }
    }

    return {
      ...baseResult,
      blankNumber: index + 1,
    };
  });
}

// ==========================================
// ANALYZE PARAGRAPH SEQUENCES
//
// Each paragraph should have a stable ID.
//
// Example:
//
// studentAnswer: ["B", "A", "C"]
// correctAnswer: ["A", "B", "C"]
//
// Positional feedback only.
// Does not calculate the official RO score.
// ==========================================

function analyzeSequenceQuestion(studentAnswer, correctAnswer) {
  const student = Array.isArray(studentAnswer) ? studentAnswer.map(String) : [];

  const correct = Array.isArray(correctAnswer) ? correctAnswer.map(String) : [];

  const isValid =
    correct.length > 0 &&
    new Set(correct).size === correct.length &&
    new Set(student).size === student.length &&
    student.every((id) => correct.includes(id));

  if (!isValid) {
    return {
      isValid: false,
      totalParagraphs: correct.length,
      correctPositions: null,
      results: [],
    };
  }

  const results = correct.map((expectedId, index) => {
    const actualId = student[index] ?? "";

    const matched = actualId === expectedId;

    return {
      paragraphNumber: index + 1,

      studentAnswer: actualId,

      correctAnswer: expectedId,

      category: matched ? "correct" : "sequence",

      errorType: matched
        ? "correct_paragraph_position"
        : "incorrect_paragraph_position",

      isCorrect: matched,

      message: matched
        ? "This paragraph is in the expected position."
        : `Position ${index + 1} should contain paragraph "${expectedId}".`,

      recommendation: matched
        ? null
        : "Review topic sentences, pronouns, linking words and the logical progression of ideas.",

      confidence: "high",

      differences: [],
    };
  });

  return {
    isValid: true,

    totalParagraphs: correct.length,

    correctPositions: results.filter((item) => item.isCorrect).length,

    results,
  };
}

// ==========================================
// UNIVERSAL ANSWER ANALYZER
//
// Automatically selects analysis engines
// according to the question configuration.
//
// IMPORTANT:
// This function is asynchronous.
// Use await analyzeQuestion(...).
//
// Original analyzeAnswer() and
// analyzeAnswers() remain synchronous.
// ==========================================

export async function analyzeQuestion(input = {}) {
  const {
    questionType = "",

    studentAnswer = "",

    correctAnswer = "",

    referenceText = "",

    keyPoints = [],

    options = [],

    transcript = null,

    wordTimestamps = [],

    durationSeconds = null,

    acousticData = null,

    // Disabled until the backend is connected.
    useLanguageTool = false,

    languageToolOptions = {},
  } = input;

  // ==========================================
  // GET QUESTION CONFIGURATION
  // ==========================================

  const config = getAnalysisConfig(questionType);

  const enabled = (engine) => isEngineEnabled(questionType, engine);

  const sections = {};

  const engineStatus = {};

  let results = [];
  let recommendations = [];
  let isValid = true;

  // ==========================================
  // ADD ENGINE RESULTS
  // ==========================================

  function addSection(
    name,
    analysis,
    { includeResults = true, includeRecommendations = true } = {},
  ) {
    if (!analysis) return;

    sections[name] = analysis;

    engineStatus[name] =
      analysis.available === false || analysis.isValid === false
        ? "unavailable"
        : "completed";

    if (includeResults && Array.isArray(analysis.results)) {
      results.push(...analysis.results);
    }

    if (includeRecommendations && Array.isArray(analysis.recommendations)) {
      recommendations.push(...analysis.recommendations);
    }
  }

  // ==========================================
  // OPTIONAL LANGUAGETOOL ANALYSIS
  //
  // The browser should call our own backend
  // rather than a public LanguageTool server.
  // ==========================================

  async function runLanguageTool(text) {
    if (!useLanguageTool || !String(text).trim()) {
      return null;
    }

    const analysis = await checkLanguageTool(text, {
      endpoint: "/api/analyze-language",
      ...languageToolOptions,
    });

    addSection("languageTool", analysis, {
      // Kept separately to avoid counting
      // the same language issue twice.
      includeResults: config.mode === "text",
    });

    return analysis;
  }

  // ==========================================
  // MODE 1: WORD ANALYSIS
  //
  // Reading Fill in the Blanks
  // Listening Fill in the Blanks
  // ==========================================

  if (config.mode === "word") {
    const wordResults = analyzeWordQuestion(input, questionType);

    addSection("wordAnalysis", {
      results: wordResults,
    });

    isValid =
      wordResults.length > 0 &&
      wordResults.every((item) => item.category !== "system");
  }

  // ==========================================
  // MODE 2: SENTENCE ANALYSIS
  //
  // Write From Dictation
  // ==========================================
  else if (config.mode === "sentence") {
    // Dynamic import prevents a static
    // circular dependency:
    //
    // sentenceAnalyzer imports analyzeAnswer
    // from this master file.

    const { analyzeSentence } = await import("./sentenceAnalyzer.js");

    const sentenceAnalysis = analyzeSentence(studentAnswer, correctAnswer);

    addSection("sentenceAnalysis", sentenceAnalysis);

    isValid = sentenceAnalysis.isValid;

    if (isValid) {
      // ======================================
      // WORD ORDER ANALYSIS
      // ======================================

      if (enabled("wordOrder")) {
        addSection("wordOrder", checkWordOrder(studentAnswer, correctAnswer), {
          // These may overlap with missing,
          // extra and substituted words.
          includeResults: false,
        });
      }

      // ======================================
      // PUNCTUATION ANALYSIS
      // ======================================

      if (enabled("punctuation") || enabled("capitalization")) {
        addSection(
          "punctuation",
          checkPunctuation(studentAnswer, correctAnswer),
          {
            // Sentence analysis already checks
            // basic capitalization and punctuation.
            includeResults: false,
          },
        );
      }

      // ======================================
      // WORD ALIGNMENT DETAILS
      // ======================================

      sections.wordAlignment = alignWords(studentAnswer, correctAnswer);

      await runLanguageTool(studentAnswer);
    }
  }

  // ==========================================
  // MODE 3: SELECTION ANALYSIS
  //
  // MCQ Single
  // MCQ Multiple
  // Highlight Incorrect Words
  // Highlight Correct Summary
  // Select Missing Word
  // ==========================================
  else if (config.mode === "selection") {
    const selectionAnalysis = analyzeSelection({
      questionType,
      studentAnswer,
      correctAnswer,
      options,
    });

    addSection("selectionAnalysis", selectionAnalysis);

    isValid = selectionAnalysis.isValid;
  }

  // ==========================================
  // MODE 4: PARAGRAPH SEQUENCE ANALYSIS
  //
  // Reorder Paragraphs
  // ==========================================
  else if (config.mode === "sequence") {
    const sequenceAnalysis = analyzeSequenceQuestion(
      studentAnswer,
      correctAnswer,
    );

    addSection("sequenceAnalysis", sequenceAnalysis);

    isValid = sequenceAnalysis.isValid;
  }

  // ==========================================
  // MODE 5: FREE-TEXT ANALYSIS
  //
  // Write Essay
  // Summarize Written Text
  // Summarize Spoken Text
  // ==========================================
  else if (config.mode === "text") {
    const text = String(studentAnswer ?? "").trim();

    isValid = Boolean(text);

    if (isValid) {
      // ======================================
      // CONTENT ANALYSIS
      // ======================================

      if (enabled("content")) {
        addSection(
          "content",
          analyzeContent({
            questionType,
            studentAnswer: text,
            referenceText,
            keyPoints,
          }),
        );
      }

      // ======================================
      // COHERENCE ANALYSIS
      // ======================================

      if (enabled("coherence") || enabled("structure")) {
        addSection(
          "coherence",
          analyzeCoherence({
            questionType,
            studentAnswer: text,
          }),
        );
      }

      // ======================================
      // PUNCTUATION ANALYSIS
      // ======================================

      if (enabled("punctuation") || enabled("capitalization")) {
        addSection("punctuation", analyzeTextPunctuation(text));
      }

      // ======================================
      // COLLOCATION ANALYSIS
      // ======================================

      addSection("collocation", analyzeCollocations(text));

      // ======================================
      // ADVANCED LANGUAGE ANALYSIS
      // ======================================

      const languageAnalysis = await runLanguageTool(text);

      if (!languageAnalysis?.available) {
        engineStatus.contextualGrammar = "unavailable";

        engineStatus.contextualSpelling = "unavailable";
      }
    }
  }

  // ==========================================
  // MODE 6: SPEAKING ANALYSIS
  //
  // Read Aloud
  // Repeat Sentence
  // Describe Image
  // Retell Lecture
  // Answer Short Question
  // ==========================================
  else if (config.mode === "speech") {
    const speechText = String(transcript ?? studentAnswer ?? "").trim();

    const hasTranscript = Boolean(speechText);

    isValid = hasTranscript || Boolean(acousticData);

    if (isValid) {
      // ======================================
      // PRONUNCIATION ANALYSIS
      // ======================================

      if (enabled("pronunciation")) {
        const pronunciationAnalysis = analyzePronunciation({
          questionType,

          transcript: speechText,

          referenceText: referenceText || correctAnswer,

          wordTimestamps,

          acousticData,
        });

        // If speech recognition is unavailable,
        // do not treat every reference word
        // as a missing spoken word.
        if (!hasTranscript) {
          pronunciationAnalysis.results =
            pronunciationAnalysis.acousticAnalysis?.results || [];

          pronunciationAnalysis.transcriptAccuracy = null;

          pronunciationAnalysis.wordErrorRate = null;

          pronunciationAnalysis.transcriptAnalysis = {
            available: false,
            results: [],
          };

          pronunciationAnalysis.mistakeCounts = {
            pronunciation:
              pronunciationAnalysis.acousticAnalysis?.flaggedWords || 0,
          };

          pronunciationAnalysis.recommendations = [];
        }

        addSection("pronunciation", pronunciationAnalysis);
      }

      // ======================================
      // ORAL FLUENCY ANALYSIS
      // ======================================

      if (enabled("fluency") && hasTranscript) {
        addSection(
          "fluency",
          analyzeFluency({
            questionType,
            transcript: speechText,
            wordTimestamps,
            durationSeconds,
          }),
        );
      }

      // ======================================
      // CONTENT ANALYSIS
      // ======================================

      if (enabled("content") && hasTranscript) {
        addSection(
          "content",
          analyzeContent({
            questionType,
            studentAnswer: speechText,
            referenceText,
            keyPoints,
          }),
        );
      }

      // ======================================
      // COHERENCE ANALYSIS
      // ======================================

      if (enabled("coherence") && hasTranscript) {
        addSection(
          "coherence",
          analyzeCoherence({
            questionType,
            studentAnswer: speechText,
          }),
        );
      }

      // ======================================
      // ANSWER SHORT QUESTION
      // Exact accepted answer matching.
      // ======================================

      if (questionType === "answer-short-question" && hasTranscript) {
        const acceptedAnswers = (
          Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer]
        ).filter((answer) => String(answer ?? "").trim());

        const normalize = (value) =>
          String(value ?? "")
            .toLowerCase()
            .replace(/[.!?]+$/g, "")
            .trim();

        const matchedAnswer = acceptedAnswers.find(
          (answer) => normalize(answer) === normalize(speechText),
        );

        if (acceptedAnswers.length > 0) {
          const matched = matchedAnswer !== undefined;

          addSection("shortAnswer", {
            isValid: true,

            results: [
              {
                studentAnswer: speechText,

                correctAnswer: matchedAnswer ?? acceptedAnswers.join(" / "),

                category: matched ? "correct" : "wordRecognition",

                errorType: matched
                  ? "correct_short_answer"
                  : "short_answer_difference",

                isCorrect: matched ? true : null,

                message: matched
                  ? "The transcript matches an accepted answer."
                  : "The recognized answer differs from the configured answers.",

                recommendation: matched
                  ? null
                  : "Replay the recording and review the accepted answer.",

                differences: [],
              },
            ],
          });
        } else {
          isValid = false;
        }
      }

      // Avoid punctuation-based grammar
      // judgments on automatically generated
      // speaking transcripts by default.
    }
  }

  // ==========================================
  // UNKNOWN QUESTION TYPE
  // ==========================================
  else {
    isValid = false;

    engineStatus.configuration = "unknown_question_type";
  }

  // ==========================================
  // STANDARDIZE AND DEDUPLICATE RESULTS
  // ==========================================

  results = removeDuplicateResults(results.map(normalizeResult));

  // ==========================================
  // BUILD MISTAKE CATEGORY COUNTS
  // ==========================================

  const { mistakeCounts, possibleIssueCounts } = buildMistakeCounts(results);

  const totalMistakes = Object.values(mistakeCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  const totalPossibleIssues = Object.values(possibleIssueCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  // ==========================================
  // BUILD LEARNING RECOMMENDATIONS
  // ==========================================

  recommendations = removeDuplicateRecommendations([
    ...recommendations,

    ...getResultRecommendations(results),
  ]);

  // ==========================================
  // FINAL UNIVERSAL ANALYSIS RESULT
  // ==========================================

  return {
    isValid,

    questionType,

    skill: config.skill,

    mode: config.mode,

    configuredEngines: [...config.engines],

    engineStatus,

    studentAnswer,
    correctAnswer,

    // Educational diagnostic statistics.
    totalMistakes,
    totalPossibleIssues,

    totalFlags: totalMistakes + totalPossibleIssues,

    mistakeCounts,
    possibleIssueCounts,

    recommendations,

    // Detailed results from each engine.
    sections,

    // Combined primary feedback.
    results,

    // Original PTE scoring remains separate.
    affectsOriginalScore: false,
  };
}

// ==========================================
// ANALYZE MULTIPLE QUESTIONS
//
// Uses sequential processing to avoid
// sending too many server requests at once.
// ==========================================

export async function analyzeQuestions(questions = []) {
  const results = [];

  for (const question of questions) {
    const analysis = await analyzeQuestion(question);

    results.push({
      questionId: question.questionId ?? question.id ?? null,

      ...analysis,
    });
  }

  return results;
}

