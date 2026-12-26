// ==========================================
// UNIVERSAL LANGUAGETOOL CHECKER
// ==========================================
//
// Detects possible:
// - Grammar errors
// - Spelling errors
// - Vocabulary usage issues
// - Punctuation errors
// - Capitalization errors
// - Redundancy
// - Writing style issues
//
// Designed for a self-hosted LanguageTool
// server with no paid API calls.
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

// ==========================================
// LANGUAGETOOL CONFIGURATION
// ==========================================

export const LANGUAGE_TOOL_CONFIG = {
  endpoint: "http://localhost:8081/v2/check",

  language: "en-AU",

  timeout: 15000,

  maxCharacters: 20000,
};

// ==========================================
// NORMALIZE LANGUAGETOOL ERROR CATEGORY
// ==========================================

function getErrorCategory(match) {
  const category = String(match?.rule?.category?.id ?? "").toUpperCase();

  const issueType = String(match?.rule?.issueType ?? "").toLowerCase();

  const ruleId = String(match?.rule?.id ?? "").toUpperCase();

  // Capitalization errors.
  if (
    category === "CASING" ||
    ruleId.includes("UPPERCASE") ||
    ruleId.includes("LOWERCASE")
  ) {
    return "capitalization";
  }

  // Spelling errors.
  if (category === "TYPOS" || issueType === "misspelling") {
    return "spelling";
  }

  // Punctuation errors.
  if (category === "PUNCTUATION" || issueType === "punctuation") {
    return "punctuation";
  }

  // Redundancy.
  if (category.includes("REDUNDANCY") || issueType === "redundancy") {
    return "redundancy";
  }

  // Possible repetition.
  if (category.includes("REPETITION")) {
    return "repetition";
  }

  // Incorrect word usage.
  if (
    category.includes("CONFUSED_WORDS") ||
    category.includes("WORD_CHOICE") ||
    issueType === "terminology"
  ) {
    return "vocabulary";
  }

  // Grammar issues.
  if (
    category === "GRAMMAR" ||
    issueType === "grammar" ||
    issueType === "agreement"
  ) {
    return "grammar";
  }

  // Writing style suggestions.
  if (
    category === "STYLE" ||
    issueType === "style" ||
    issueType === "register"
  ) {
    return "style";
  }

  // Typographical issues.
  if (issueType === "typographical") {
    return "typography";
  }

  return "other";
}

// ==========================================
// NORMALIZE ERROR TYPE
// ==========================================

function getErrorType(match) {
  return String(match?.rule?.id || "language_tool_issue").toLowerCase();
}

// ==========================================
// GET SUGGESTED REPLACEMENTS
// ==========================================

function getReplacements(match) {
  const replacements = Array.isArray(match?.replacements)
    ? match.replacements
    : [];

  return [
    ...new Set(
      replacements
        .map((item) => item?.value)
        .filter((value) => typeof value === "string"),
    ),
  ].slice(0, 5);
}

// ==========================================
// CONVERT LANGUAGETOOL MATCH
// INTO OUR UNIVERSAL RESULT FORMAT
// ==========================================

function createResult(match, text) {
  const offset = Number(match.offset);
  const length = Number(match.length);

  const studentAnswer = text.slice(offset, offset + length);

  const replacements = getReplacements(match);

  const correctAnswer = replacements[0] ?? "";

  const category = getErrorCategory(match);

  return {
    studentAnswer,
    correctAnswer,

    category,

    errorType: getErrorType(match),

    message: match.message || "A possible language issue was detected.",

    recommendation:
      replacements.length > 0
        ? correctAnswer === ""
          ? "Consider removing this text."
          : `Consider using "${correctAnswer}".`
        : "Review this section of your answer.",

    // LanguageTool suggestions are not
    // guaranteed to be confirmed errors.
    isCorrect: null,

    confidence: "medium",

    source: "LanguageTool",

    offset,
    length,

    endOffset: offset + length,

    replacements,

    ruleId: match?.rule?.id || "",

    ruleDescription: match?.rule?.description || "",

    originalCategory: match?.rule?.category?.name || "",

    issueType: match?.rule?.issueType || "",

    shortMessage: match?.shortMessage || "",

    sentence: match?.sentence || "",

    context: match?.context?.text || "",

    differences: [],
  };
}

// ==========================================
// VALIDATE MATCH POSITIONS
// ==========================================

function isValidMatch(match, text) {
  if (!match) return false;

  return (
    Number.isInteger(match.offset) &&
    Number.isInteger(match.length) &&
    match.offset >= 0 &&
    match.length >= 0 &&
    match.offset <= text.length &&
    match.offset + match.length <= text.length
  );
}

// ==========================================
// REMOVE DUPLICATE RESULTS
// ==========================================

function removeDuplicateResults(results) {
  const seen = new Set();

  return results.filter((result) => {
    const key = [
      result.offset,
      result.length,
      result.category,
      result.correctAnswer,
    ].join("|");

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

// ==========================================
// BUILD MISTAKE CATEGORY COUNTS
// ==========================================

function buildMistakeCounts(results) {
  const counts = {
    grammar: 0,
    spelling: 0,
    vocabulary: 0,
    punctuation: 0,
    capitalization: 0,
    repetition: 0,
    redundancy: 0,
    style: 0,
    typography: 0,
    other: 0,
  };

  results.forEach((result) => {
    const category = result.category;

    if (Object.prototype.hasOwnProperty.call(counts, category)) {
      counts[category]++;
    } else {
      counts.other++;
    }
  });

  return counts;
}

// ==========================================
// BUILD LEARNING RECOMMENDATIONS
// ==========================================

function buildRecommendations(counts) {
  const recommendations = [];

  const learningTips = {
    grammar: {
      title: "Improve grammatical accuracy",
      message:
        "Review verb tenses, sentence structure, articles and subject-verb agreement.",
    },

    spelling: {
      title: "Improve spelling",
      message:
        "Practise the correct spelling of flagged words and review common spelling patterns.",
    },

    vocabulary: {
      title: "Improve word choice",
      message:
        "Choose words that accurately communicate your intended meaning.",
    },

    punctuation: {
      title: "Improve punctuation",
      message: "Review commas, full stops and other punctuation marks.",
    },

    capitalization: {
      title: "Review capitalization",
      message:
        "Use capital letters at sentence beginnings and for proper nouns.",
    },

    repetition: {
      title: "Reduce unnecessary repetition",
      message: "Review repeated words and expressions.",
    },

    redundancy: {
      title: "Write more concisely",
      message:
        "Remove unnecessary words while preserving the original meaning.",
    },

    style: {
      title: "Improve academic writing style",
      message: "Use clear, precise and appropriately formal language.",
    },

    typography: {
      title: "Review text formatting",
      message: "Check spacing and other typographical conventions.",
    },

    other: {
      title: "Review language suggestions",
      message:
        "Read the remaining suggestions and decide whether they improve your answer.",
    },
  };

  Object.entries(counts).forEach(([category, count]) => {
    if (count > 0 && learningTips[category]) {
      recommendations.push({
        category,
        count,
        ...learningTips[category],
      });
    }
  });

  return recommendations;
}

// ==========================================
// EMPTY OR UNAVAILABLE RESULT
// ==========================================

function createUnavailableResult(
  message,
  status = "unavailable",
  language = LANGUAGE_TOOL_CONFIG.language,
) {
  return {
    isValid: false,

    available: false,

    status,

    source: "LanguageTool",

    language,

    message,

    totalFlags: null,

    mistakeCounts: null,

    recommendations: [],

    results: [],
  };
}

// ==========================================
// MASTER LANGUAGETOOL CHECKER
// ==========================================

export async function checkLanguageTool(studentAnswer, options = {}) {
  const text = String(studentAnswer ?? "");

  const {
    endpoint = LANGUAGE_TOOL_CONFIG.endpoint,

    language = LANGUAGE_TOOL_CONFIG.language,

    timeout = LANGUAGE_TOOL_CONFIG.timeout,

    maxCharacters = LANGUAGE_TOOL_CONFIG.maxCharacters,
  } = options;

  // ==========================================
  // VALIDATE STUDENT ANSWER
  // ==========================================

  if (!text.trim()) {
    return createUnavailableResult(
      "No student answer was provided.",
      "empty_answer",
      language,
    );
  }

  if (text.length > maxCharacters) {
    return createUnavailableResult(
      "The answer exceeds the configured analysis length.",
      "text_too_long",
      language,
    );
  }

  // ==========================================
  // PREPARE API REQUEST
  // ==========================================

  const controller = new AbortController();

  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const body = new URLSearchParams();

    body.set("text", text);

    body.set("language", language);

    // ========================================
    // SEND REQUEST TO LOCAL SERVER
    // ========================================

    const response = await fetch(endpoint, {
      method: "POST",

      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },

      body: body.toString(),

      signal: controller.signal,
    });

    // Handle unavailable server.
    if (!response.ok) {
      return createUnavailableResult(
        `LanguageTool returned HTTP ${response.status}.`,
        "server_error",
        language,
      );
    }

    const data = await response.json();

    // ========================================
    // VALIDATE API RESPONSE
    // ========================================

    if (!Array.isArray(data.matches)) {
      return createUnavailableResult(
        "LanguageTool returned an invalid response.",
        "invalid_response",
        language,
      );
    }

    // ========================================
    // CONVERT RESULTS
    // ========================================

    let results = data.matches
      .filter((match) => isValidMatch(match, text))
      .map((match) => createResult(match, text));

    results = removeDuplicateResults(results);

    results.sort((a, b) => a.offset - b.offset);

    // ========================================
    // BUILD CATEGORY COUNTS
    // ========================================

    const mistakeCounts = buildMistakeCounts(results);

    const recommendations = buildRecommendations(mistakeCounts);

    const incompleteResults = Boolean(data.warnings?.incompleteResults);

    // ========================================
    // FINAL ANALYSIS RESULT
    // ========================================

    return {
      isValid: true,

      available: true,

      status: incompleteResults ? "partial" : "success",

      source: "LanguageTool",

      analysisMethod: "self_hosted_language_tool",

      language,

      studentAnswer: text,

      totalFlags: results.length,

      incompleteResults,

      mistakeCounts,

      recommendations,

      results,

      message: incompleteResults
        ? "Language analysis returned partial results."
        : results.length === 0
          ? "No issues were detected by the current checker."
          : `${results.length} possible language issues were detected.`,
    };
  } catch (error) {
    // ========================================
    // GRACEFUL ERROR HANDLING
    // ========================================
    //
    // If LanguageTool is unavailable,
    // the existing PTE analysis system
    // can continue working independently.
    //
    // ========================================

    if (error.name === "AbortError") {
      return createUnavailableResult(
        "LanguageTool analysis timed out.",
        "timeout",
        language,
      );
    }

    return createUnavailableResult(
      "Unable to connect to the LanguageTool server.",
      "connection_error",
      language,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

// ==========================================
// CHECK LANGUAGETOOL SERVER AVAILABILITY
// ==========================================

export async function checkLanguageToolStatus(options = {}) {
  const result = await checkLanguageTool("This is a connection test.", options);

  return {
    available: result.available,

    status: result.status,

    message: result.available
      ? "LanguageTool server is connected."
      : result.message,
  };
}
