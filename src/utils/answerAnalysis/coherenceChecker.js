// ==========================================
// UNIVERSAL COHERENCE CHECKER
// ==========================================
//
// Detects:
// - Linking words and transitions
// - Repeated linking words
// - Paragraph organization
// - Possible disconnected ideas
// - Sentence length
// - Possible sentence fragments
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

import { extractKeywords } from "./contentAnalyzer.js";

// ==========================================
// LINKING WORD KNOWLEDGE BASE
// ==========================================

export const LINKING_WORDS = {
  addition: ["furthermore", "moreover", "in addition", "additionally", "also"],

  contrast: [
    "however",
    "nevertheless",
    "in contrast",
    "on the other hand",
    "although",
    "whereas",
  ],

  causeAndEffect: [
    "therefore",
    "consequently",
    "as a result",
    "because",
    "thus",
    "hence",
  ],

  examples: ["for example", "for instance", "such as", "to illustrate"],

  sequence: ["firstly", "secondly", "finally", "subsequently", "initially"],

  conclusion: [
    "in conclusion",
    "to summarize",
    "to summarise",
    "overall",
    "to conclude",
    "in summary",
  ],

  comparison: ["similarly", "likewise", "in the same way"],
};

// ==========================================
// NORMALIZE TEXT
// ==========================================

function normalizeText(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}'-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ==========================================
// COUNT WORDS
// ==========================================

function countWords(text) {
  return normalizeText(text).split(/\s+/).filter(Boolean).length;
}

// ==========================================
// SPLIT TEXT INTO SENTENCES
// ==========================================

export function splitSentences(text) {
  const value = String(text ?? "").trim();

  if (!value) return [];

  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });

    return [...segmenter.segment(value)]
      .map((item) => item.segment.trim())
      .filter(Boolean);
  }

  return (value.match(/[^.!?]+(?:[.!?]+|$)/g) || [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

// ==========================================
// SPLIT TEXT INTO PARAGRAPHS
// ==========================================

export function splitParagraphs(text) {
  return String(text ?? "")
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

// ==========================================
// STANDARD FEEDBACK RESULT
// ==========================================

function createResult({
  studentAnswer = "",
  errorType,
  message,
  recommendation,
  confidence = "medium",
  sentenceNumber = null,
}) {
  return {
    category: "coherence",
    errorType,
    studentAnswer,
    correctAnswer: "",
    message,
    recommendation,
    confidence,
    sentenceNumber,

    // Diagnostic flag, not a scoring penalty.
    isCorrect: null,
    differences: [],
  };
}

// ==========================================
// COUNT LINKING WORD OCCURRENCES
// ==========================================

function countPhrase(text, phrase) {
  const words = normalizeText(text).split(/\s+/).filter(Boolean);

  const target = normalizeText(phrase).split(/\s+/).filter(Boolean);

  if (!target.length) return 0;

  let count = 0;

  for (let i = 0; i <= words.length - target.length; i++) {
    const matched = target.every((word, index) => words[i + index] === word);

    if (matched) {
      count++;
      i += target.length - 1;
    }
  }

  return count;
}

// ==========================================
// ANALYZE LINKING WORDS
// ==========================================

export function analyzeLinkingWords(text) {
  const detected = [];
  const categoryCounts = {};

  Object.entries(LINKING_WORDS).forEach(([category, phrases]) => {
    categoryCounts[category] = 0;

    phrases.forEach((phrase) => {
      const count = countPhrase(text, phrase);

      if (count > 0) {
        detected.push({
          phrase,
          category,
          count,
        });

        categoryCounts[category] += count;
      }
    });
  });

  const totalLinkingWords = detected.reduce((sum, item) => sum + item.count, 0);

  return {
    totalLinkingWords,

    uniqueLinkingWords: detected.length,

    categoryCounts,

    detected,
  };
}

// ==========================================
// CHECK REPEATED LINKING WORDS
// ==========================================

function checkRepeatedLinkingWords(linkingAnalysis) {
  return linkingAnalysis.detected

    .filter((item) => item.count >= 3)

    .map((item) =>
      createResult({
        studentAnswer: item.phrase,

        errorType: "repeated_linking_word",

        message: `"${item.phrase}" appears ${item.count} times.`,

        recommendation:
          "Review whether these repeated transitions are necessary. Use alternatives where they preserve the meaning.",
      }),
    );
}

// ==========================================
// CHECK SENTENCE LENGTH
// ==========================================

function checkSentenceLength(sentences) {
  const results = [];

  sentences.forEach((sentence, index) => {
    const length = countWords(sentence);

    // Possible overly long sentence.
    if (length > 40) {
      results.push(
        createResult({
          studentAnswer: sentence,

          sentenceNumber: index + 1,

          errorType: "long_sentence",

          message: `Sentence ${index + 1} contains ${length} words.`,

          recommendation:
            "Review the sentence structure and consider simplifying complex clauses where appropriate.",

          confidence: "medium",
        }),
      );
    }

    // Possible incomplete sentence.
    else if (length > 0 && length < 4) {
      results.push(
        createResult({
          studentAnswer: sentence,

          sentenceNumber: index + 1,

          errorType: "possible_sentence_fragment",

          message:
            "This sentence is very short and may need further development.",

          recommendation:
            "Check whether the sentence expresses a complete idea.",

          confidence: "low",
        }),
      );
    }
  });

  return results;
}

// ==========================================
// CALCULATE KEYWORD OVERLAP
// Between neighboring sentences.
//
// This is a basic coherence signal.
// It does not measure semantic meaning.
// ==========================================

function calculateKeywordOverlap(firstSentence, secondSentence) {
  const first = new Set(extractKeywords(firstSentence));

  const second = new Set(extractKeywords(secondSentence));

  if (!first.size || !second.size) {
    return null;
  }

  const shared = [...first].filter((word) => second.has(word));

  const union = new Set([...first, ...second]);

  return {
    sharedKeywords: shared,

    overlap: Math.round((shared.length / union.size) * 100),
  };
}

// ==========================================
// CHECK CONNECTIONS BETWEEN SENTENCES
// ==========================================

function checkSentenceConnections(sentences) {
  const connections = [];

  for (let i = 0; i < sentences.length - 1; i++) {
    const current = sentences[i];
    const next = sentences[i + 1];

    const overlap = calculateKeywordOverlap(current, next);

    const linking = analyzeLinkingWords(next);

    connections.push({
      fromSentence: i + 1,

      toSentence: i + 2,

      sharedKeywords: overlap?.sharedKeywords || [],

      keywordOverlap: overlap?.overlap ?? null,

      linkingWords: linking.detected,

      hasConnectionSignal:
        Boolean(overlap?.sharedKeywords.length) ||
        linking.totalLinkingWords > 0,
    });
  }

  return connections;
}

// ==========================================
// CHECK PARAGRAPH STRUCTURE
// ==========================================

function checkParagraphStructure(paragraphs, questionType) {
  const results = [];

  // Paragraph structure is especially
  // relevant to essay questions.
  if (questionType === "write-essay" && paragraphs.length === 1) {
    results.push(
      createResult({
        errorType: "limited_paragraph_structure",

        message: "Your essay is written as one paragraph.",

        recommendation:
          "Consider organizing your essay into an introduction, body paragraphs and conclusion.",
      }),
    );
  }

  return results;
}

// ==========================================
// BUILD LEARNING RECOMMENDATIONS
// ==========================================

function buildRecommendations({
  results,
  linkingAnalysis,
  sentenceCount,
  questionType,
}) {
  const recommendations = [];

  const errorTypes = new Set(results.map((item) => item.errorType));

  if (sentenceCount >= 4 && linkingAnalysis.totalLinkingWords === 0) {
    recommendations.push({
      category: "coherence",

      title: "Connect your ideas",

      message:
        "Consider using suitable transitions when introducing examples, contrasting ideas or explaining results.",
    });
  }

  if (errorTypes.has("repeated_linking_word")) {
    recommendations.push({
      category: "coherence",

      title: "Vary your transitions",

      message: "Avoid unnecessary repetition of the same linking expressions.",
    });
  }

  if (errorTypes.has("long_sentence")) {
    recommendations.push({
      category: "coherence",

      title: "Improve sentence clarity",

      message:
        questionType === "summarize-written-text"
          ? "Keep the required single-sentence format while simplifying unnecessary clauses."
          : "Consider dividing complex ideas into clearer sentences.",
    });
  }

  if (errorTypes.has("possible_sentence_fragment")) {
    recommendations.push({
      category: "coherence",

      title: "Develop complete ideas",

      message:
        "Check whether each sentence communicates a complete and meaningful idea.",
    });
  }

  if (errorTypes.has("limited_paragraph_structure")) {
    recommendations.push({
      category: "coherence",

      title: "Improve essay organization",

      message:
        "Organize related ideas into separate paragraphs and connect them logically.",
    });
  }

  return recommendations;
}

// ==========================================
// MASTER COHERENCE CHECKER
// ==========================================

export function analyzeCoherence({
  studentAnswer = "",
  questionType = "",
} = {}) {
  const text = String(studentAnswer ?? "").trim();

  const sentences = splitSentences(text);

  const paragraphs = splitParagraphs(text);

  const wordCount = countWords(text);

  // ==========================================
  // LINKING WORD ANALYSIS
  // ==========================================

  const linkingAnalysis = analyzeLinkingWords(text);

  // ==========================================
  // SENTENCE CONNECTION ANALYSIS
  // ==========================================

  const connections = checkSentenceConnections(sentences);

  const connectedPairs = connections.filter(
    (item) => item.hasConnectionSignal,
  ).length;

  const connectionCoverage =
    connections.length > 0
      ? Math.round((connectedPairs / connections.length) * 100)
      : null;

  // ==========================================
  // COLLECT DIAGNOSTIC RESULTS
  // ==========================================

  const results = [
    ...checkRepeatedLinkingWords(linkingAnalysis),

    ...checkSentenceLength(sentences),

    ...checkParagraphStructure(paragraphs, questionType),
  ];

  // ==========================================
  // RECOMMENDATIONS
  // ==========================================

  const recommendations = buildRecommendations({
    results,
    linkingAnalysis,
    sentenceCount: sentences.length,
    questionType,
  });

  // ==========================================
  // FINAL COHERENCE ANALYSIS RESULT
  // ==========================================

  return {
    isValid: Boolean(text),

    questionType,

    analysisMethod: "local_coherence_rules",

    semanticAnalysisAvailable: false,

    wordCount,

    sentenceCount: sentences.length,

    paragraphCount: paragraphs.length,

    averageSentenceLength:
      sentences.length > 0 ? Math.round(wordCount / sentences.length) : 0,

    totalLinkingWords: linkingAnalysis.totalLinkingWords,

    uniqueLinkingWords: linkingAnalysis.uniqueLinkingWords,

    linkingWords: linkingAnalysis.detected,

    linkingWordCategories: linkingAnalysis.categoryCounts,

    connectionCoverage,

    connections,

    totalFlags: results.length,

    mistakeCounts: {
      coherence: results.length,
    },

    recommendations,

    results,
  };
}
