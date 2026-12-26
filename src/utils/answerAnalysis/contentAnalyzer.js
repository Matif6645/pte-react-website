// ==========================================
// UNIVERSAL CONTENT ANALYZER
// ==========================================
//
// Detects:
// - Key point coverage
// - Missing key points
// - Topic keyword coverage
// - Possible content repetition
// - Word count
//
// Reusable for writing and speaking questions.
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

// ==========================================
// COMMON ENGLISH STOP WORDS
// ==========================================

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "of",
  "to",
  "in",
  "on",
  "at",
  "for",
  "and",
  "or",
  "but",
  "with",
  "by",
  "as",
  "it",
  "its",
  "this",
  "that",
  "these",
  "those",
  "from",
  "has",
  "have",
  "had",
  "do",
  "does",
  "did",
  "can",
  "could",
  "will",
  "would",
  "should",
  "may",
  "might",
  "not",
  "they",
  "their",
  "them",
  "he",
  "she",
  "we",
  "our",
  "you",
  "your",
  "i",
  "me",
  "my",
  "his",
  "her",
  "which",
  "who",
  "what",
  "when",
  "where",
]);

// ==========================================
// TEXT NORMALIZATION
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
// TOKENIZE TEXT
// ==========================================

function tokenize(text) {
  return normalizeText(text).split(/\s+/).filter(Boolean);
}

// ==========================================
// EXTRACT IMPORTANT KEYWORDS
// ==========================================

export function extractKeywords(text) {
  return [
    ...new Set(
      tokenize(text).filter((word) => word.length > 2 && !STOP_WORDS.has(word)),
    ),
  ];
}

// ==========================================
// COUNT WORDS
// ==========================================

export function countWords(text) {
  return tokenize(text).length;
}

// ==========================================
// CHECK COMPLETE PHRASES
// Avoid partial word matches.
// ==========================================

function containsPhrase(text, phrase) {
  const source = normalizeText(text);
  const target = normalizeText(phrase);

  if (!target) return false;

  return ` ${source} `.includes(` ${target} `);
}

// ==========================================
// NORMALIZE EXPECTED KEY POINTS
// ==========================================
//
// Supports:
// "Renewable energy"
//
// Or:
// {
//   text: "Renewable energy",
//   alternatives: ["clean energy"],
//   keywords: ["renewable", "energy"]
// }
//
// ==========================================

function normalizeKeyPoint(point, index) {
  if (typeof point === "string") {
    return {
      id: index + 1,
      text: point,
      alternatives: [],
      keywords: extractKeywords(point),
    };
  }

  const text = String(point?.text ?? "").trim();

  return {
    id: point?.id ?? index + 1,
    text,

    alternatives: Array.isArray(point?.alternatives)
      ? point.alternatives.filter((value) => typeof value === "string")
      : [],

    keywords: Array.isArray(point?.keywords)
      ? extractKeywords(point.keywords.join(" "))
      : extractKeywords(text),
  };
}

// ==========================================
// ANALYZE INDIVIDUAL KEY POINT
// ==========================================

function analyzeKeyPoint(point, studentAnswer, studentKeywords) {
  // Check expected phrase and alternatives.
  const phrases = [point.text, ...point.alternatives];

  const matchedPhrase = phrases.find((phrase) =>
    containsPhrase(studentAnswer, phrase),
  );

  const matchedKeywords = point.keywords.filter((word) =>
    studentKeywords.has(word),
  );

  const missingKeywords = point.keywords.filter(
    (word) => !studentKeywords.has(word),
  );

  const keywordCoverage = point.keywords.length
    ? matchedKeywords.length / point.keywords.length
    : 0;

  // ==========================================
  // DETERMINE CONTENT COVERAGE
  // ==========================================

  let status = "missing";
  let confidence = "low";

  if (matchedPhrase) {
    status = "covered";
    confidence = "medium";
  } else if (keywordCoverage >= 0.75) {
    status = "possible";
    confidence = "medium";
  } else if (keywordCoverage > 0) {
    status = "partial";
    confidence = "low";
  }

  const messages = {
    covered: "The expected phrase or an accepted alternative was detected.",

    possible:
      "Most relevant keywords were detected. Meaning still needs verification.",

    partial: "Some relevant keywords were detected.",

    missing: "The current checker could not identify this key point.",
  };

  return {
    id: point.id,

    category: "content",

    errorType:
      status === "covered" ? "covered_key_point" : `${status}_key_point`,

    correctAnswer: point.text,

    studentAnswer: matchedPhrase || matchedKeywords.join(" "),

    status,
    confidence,

    isCorrect: status === "covered" ? true : null,

    keywordCoverage: Math.round(keywordCoverage * 100),

    matchedKeywords,
    missingKeywords,

    message: messages[status],

    recommendation:
      status === "covered" ? null : `Review the key idea: "${point.text}".`,

    differences: [],
  };
}

// ==========================================
// DETECT POSSIBLE PHRASE REPETITION
// ==========================================

export function detectContentRepetition(text) {
  const words = tokenize(text);

  const phrases = new Map();

  // Compare consecutive four-word phrases.
  for (let i = 0; i <= words.length - 4; i++) {
    const phrase = words.slice(i, i + 4).join(" ");

    // Ignore phrases with insufficient
    // meaningful vocabulary.
    if (extractKeywords(phrase).length < 2) {
      continue;
    }

    const positions = phrases.get(phrase) || [];

    positions.push(i);

    phrases.set(phrase, positions);
  }

  return [...phrases.entries()]
    .filter(([, positions]) => positions.length >= 3)
    .map(([phrase, positions]) => ({
      category: "repetition",

      errorType: "repeated_phrase",

      studentAnswer: phrase,

      correctAnswer: "",

      occurrences: positions.length,
      positions,

      isCorrect: null,
      confidence: "medium",

      message: `"${phrase}" appears ${positions.length} times.`,

      recommendation: "Check whether repeating this phrase is necessary.",

      differences: [],
    }));
}

// ==========================================
// CONTENT LEARNING RECOMMENDATIONS
// ==========================================

function buildRecommendations({
  missingPoints,
  partialPoints,
  possiblePoints,
  repetitionCount,
  hasKeyPoints,
}) {
  const recommendations = [];

  if (missingPoints > 0) {
    recommendations.push({
      category: "content",
      title: "Review missing key ideas",
      message:
        "Identify the main ideas and include them in your response using your own words.",
    });
  }

  if (partialPoints > 0) {
    recommendations.push({
      category: "content",
      title: "Develop your ideas",
      message:
        "Explain the relationship between important concepts rather than listing keywords.",
    });
  }

  if (possiblePoints > 0) {
    recommendations.push({
      category: "content",
      title: "Check meaning and context",
      message:
        "Make sure your keywords accurately communicate the intended meaning.",
    });
  }

  if (repetitionCount > 0) {
    recommendations.push({
      category: "repetition",
      title: "Reduce unnecessary repetition",
      message:
        "Review repeated phrases and combine similar ideas where appropriate.",
    });
  }

  if (!hasKeyPoints) {
    recommendations.push({
      category: "content",
      title: "Content reference required",
      message:
        "Configure expected key points for more meaningful content feedback.",
    });
  }

  return recommendations;
}

// ==========================================
// MASTER CONTENT ANALYZER
// ==========================================

export function analyzeContent({
  studentAnswer = "",
  referenceText = "",
  keyPoints = [],
  questionType = "",
} = {}) {
  const student = String(studentAnswer ?? "").trim();

  const reference = String(referenceText ?? "").trim();

  // ==========================================
  // EXTRACT STUDENT KEYWORDS
  // ==========================================

  const studentKeywords = new Set(extractKeywords(student));

  const referenceKeywords = extractKeywords(reference);

  // ==========================================
  // NORMALIZE KEY POINTS
  // ==========================================

  const expectedPoints = (Array.isArray(keyPoints) ? keyPoints : [])
    .map(normalizeKeyPoint)
    .filter((point) => point.text);

  // ==========================================
  // ANALYZE KEY POINT COVERAGE
  // ==========================================

  const keyPointResults = expectedPoints.map((point) =>
    analyzeKeyPoint(point, student, studentKeywords),
  );

  const coveredPoints = keyPointResults.filter(
    (item) => item.status === "covered",
  ).length;

  const possiblePoints = keyPointResults.filter(
    (item) => item.status === "possible",
  ).length;

  const partialPoints = keyPointResults.filter(
    (item) => item.status === "partial",
  ).length;

  const missingPoints = keyPointResults.filter(
    (item) => item.status === "missing",
  ).length;

  // ==========================================
  // KEYWORD COVERAGE
  // ==========================================

  const matchedKeywords = referenceKeywords.filter((word) =>
    studentKeywords.has(word),
  );

  const missingKeywords = referenceKeywords.filter(
    (word) => !studentKeywords.has(word),
  );

  const keywordCoverage =
    referenceKeywords.length > 0
      ? Math.round((matchedKeywords.length / referenceKeywords.length) * 100)
      : null;

  // ==========================================
  // PHRASE COVERAGE
  // Diagnostic only. Not a content score.
  // ==========================================

  const phraseCoverage = expectedPoints.length
    ? Math.round((coveredPoints / expectedPoints.length) * 100)
    : null;

  // ==========================================
  // REPETITION ANALYSIS
  // ==========================================

  const repetitionResults = detectContentRepetition(student);

  // ==========================================
  // LEARNING RECOMMENDATIONS
  // ==========================================

  const recommendations = buildRecommendations({
    missingPoints,
    partialPoints,
    possiblePoints,
    repetitionCount: repetitionResults.length,
    hasKeyPoints: expectedPoints.length > 0,
  });

  // ==========================================
  // FINAL CONTENT ANALYSIS RESULT
  // ==========================================

  return {
    isValid: Boolean(student),

    questionType,

    studentAnswer: student,
    referenceText: reference,

    analysisMethod: "local_keyword_matching",

    semanticAnalysisAvailable: false,

    wordCount: countWords(student),

    uniqueKeywords: studentKeywords.size,

    totalKeyPoints: expectedPoints.length,

    coveredPoints,
    possiblePoints,
    partialPoints,
    missingPoints,

    keywordCoverage,
    phraseCoverage,

    matchedKeywords,
    missingKeywords,

    repetitionCount: repetitionResults.length,

    // These are diagnostic flags,
    // not confirmed scoring penalties.
    mistakeCounts: {
      missingContent: missingPoints,
      partialContent: partialPoints,
      repetition: repetitionResults.length,
    },

    recommendations,

    keyPointResults,
    repetitionResults,

    results: [...keyPointResults, ...repetitionResults],
  };
}
