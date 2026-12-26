// ==========================================
// UNIVERSAL COLLOCATION CHECKER
// ==========================================
//
// Detects common incorrect word combinations.
//
// Reusable for:
// - Reading Fill in the Blanks
// - Listening Fill in the Blanks
// - Write From Dictation
// - Write Essay
// - Summarize Written Text
// - Summarize Spoken Text
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

// ==========================================
// COLLOCATION KNOWLEDGE BASE
// ==========================================

export const COLLOCATION_RULES = [
  {
    correct: "make a decision",
    incorrect: ["do a decision", "take a decision"],
    explanation:
      'The common collocation is "make a decision". "Take a decision" is also acceptable in British English.',
    alternatives: ["take a decision"],
  },
  {
    correct: "make progress",
    incorrect: ["do progress"],
    explanation: 'Use "make" when describing progress.',
  },
  {
    correct: "make an effort",
    incorrect: ["do an effort"],
    explanation: 'The verb "make" naturally combines with "effort".',
  },
  {
    correct: "make a mistake",
    incorrect: ["do a mistake"],
    explanation: 'Use "make a mistake" rather than "do a mistake".',
  },
  {
    correct: "make a contribution",
    incorrect: ["do a contribution"],
    explanation: 'The noun "contribution" commonly combines with "make".',
  },
  {
    correct: "do research",
    incorrect: ["make research"],
    alternatives: ["conduct research", "carry out research"],
    explanation: 'Use "do", "conduct" or "carry out" with research.',
  },
  {
    correct: "do homework",
    incorrect: ["make homework"],
    explanation: 'Use "do" when referring to completing homework.',
  },
  {
    correct: "take responsibility",
    incorrect: ["make responsibility", "do responsibility"],
    explanation: 'Use "take responsibility" when accepting a duty.',
  },
  {
    correct: "take action",
    incorrect: ["do action"],
    explanation: 'The common expression is "take action".',
  },
  {
    correct: "take advantage",
    incorrect: ["make advantage"],
    explanation: 'Use "take advantage" when benefiting from an opportunity.',
  },
  {
    correct: "pay attention",
    incorrect: ["give attention to", "make attention", "do attention"],
    alternatives: ["give attention to"],
    explanation: 'The expression "pay attention" means to concentrate.',
  },
  {
    correct: "draw a conclusion",
    incorrect: ["do a conclusion"],
    alternatives: ["reach a conclusion", "come to a conclusion"],
    explanation: 'Use "draw" or "reach" when forming a conclusion.',
  },
  {
    correct: "raise awareness",
    incorrect: ["rise awareness"],
    explanation: '"Raise" is used when someone increases awareness.',
  },
  {
    correct: "pose a threat",
    incorrect: ["do a threat"],
    explanation: 'Use "pose a threat" when describing a potential danger.',
  },
  {
    correct: "meet requirements",
    incorrect: ["do requirements"],
    alternatives: ["satisfy requirements", "fulfil requirements"],
    explanation: 'Use "meet" or "satisfy" with requirements.',
  },
  {
    correct: "gain experience",
    incorrect: ["make experience"],
    alternatives: ["acquire experience", "get experience"],
    explanation: 'Use "gain" or "acquire" when developing experience.',
  },
  {
    correct: "acquire knowledge",
    incorrect: ["make knowledge"],
    alternatives: ["gain knowledge"],
    explanation: "Knowledge is commonly acquired or gained.",
  },
  {
    correct: "play a role",
    incorrect: ["do a role"],
    explanation: 'The verb "play" commonly combines with "role".',
  },
  {
    correct: "heavy rain",
    incorrect: ["strong rain"],
    explanation: 'Use "heavy" to describe a large amount of rain.',
  },
  {
    correct: "strong evidence",
    incorrect: ["heavy evidence"],
    alternatives: ["compelling evidence"],
    explanation:
      'Use "strong" or "compelling" to describe convincing evidence.',
  },
  {
    correct: "significant impact",
    incorrect: ["significantly impact"],
    alternatives: ["significantly impact"],
    explanation:
      '"Significant impact" is a noun phrase. "Significantly impact" can be a valid verb phrase.',
  },
  {
    correct: "high demand",
    incorrect: ["tall demand"],
    alternatives: ["strong demand"],
    explanation: 'Use "high" or "strong" to describe demand.',
  },
  {
    correct: "economic growth",
    incorrect: ["economical growth"],
    explanation:
      '"Economic" relates to the economy, while "economical" means cost-efficient.',
  },
  {
    correct: "natural resources",
    incorrect: ["naturally resources"],
    explanation: 'Use the adjective "natural" before the noun "resources".',
  },
  {
    correct: "environmental protection",
    incorrect: ["environmentally protection"],
    explanation: 'Use the adjective "environmental" before "protection".',
  },
  {
    correct: "scientific research",
    incorrect: ["scientifically research"],
    alternatives: ["scientifically research"],
    explanation:
      '"Scientific research" is a noun phrase. The adverb may be valid in a verb phrase.',
  },
  {
    correct: "achieve a goal",
    incorrect: ["do a goal"],
    alternatives: ["reach a goal", "attain a goal"],
    explanation: 'Use "achieve", "reach" or "attain" with a goal.',
  },
  {
    correct: "solve a problem",
    incorrect: ["do a problem"],
    alternatives: ["resolve a problem", "do a problem"],
    explanation:
      'Use "solve" for finding a solution. "Do a problem" may be acceptable for an exercise.',
  },
  {
    correct: "make a difference",
    incorrect: ["do a difference"],
    explanation: 'The common expression is "make a difference".',
  },
  {
    correct: "reach an agreement",
    incorrect: ["do an agreement"],
    alternatives: ["make an agreement"],
    explanation: 'Use "reach" or "make" when forming an agreement.',
  },
];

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
// CHECK COMPLETE PHRASE
// Avoid matching partial words.
// ==========================================

function containsPhrase(text, phrase) {
  const normalizedText = ` ${normalizeText(text)} `;
  const normalizedPhrase = ` ${normalizeText(phrase)} `;

  return normalizedText.includes(normalizedPhrase);
}

// ==========================================
// CHECK ACCEPTABLE ALTERNATIVES
// ==========================================

function isAcceptableAlternative(rule, phrase) {
  return (rule.alternatives || []).some(
    (alternative) => normalizeText(alternative) === normalizeText(phrase),
  );
}

// ==========================================
// CREATE STANDARD ANALYSIS RESULT
// ==========================================

function createResult(rule, incorrectPhrase) {
  return {
    isCorrect: false,

    category: "collocation",

    errorType: "incorrect_collocation",

    studentAnswer: incorrectPhrase,

    correctAnswer: rule.correct,

    message: rule.explanation,

    recommendation: `Practise the word combination "${rule.correct}".`,

    confidence: "medium",

    differences: [],

    alternatives: rule.alternatives || [],
  };
}

// ==========================================
// CHECK INDIVIDUAL ANSWERS WITH CONTEXT
// ==========================================
//
// Example:
//
// checkCollocation(
//   "do",
//   "make",
//   "Students should ____ a decision."
// );
//
// ==========================================

export function checkCollocation(studentAnswer, correctAnswer, context = "") {
  const student = normalizeText(studentAnswer);
  const correct = normalizeText(correctAnswer);

  if (!student || !correct || student === correct) {
    return null;
  }

  // Build complete phrases using blank context.
  let studentPhrase = student;
  let correctPhrase = correct;

  if (String(context).includes("____")) {
    studentPhrase = normalizeText(String(context).replace("____", student));

    correctPhrase = normalizeText(String(context).replace("____", correct));
  }

  // Search the collocation knowledge base.
  for (const rule of COLLOCATION_RULES) {
    if (!containsPhrase(correctPhrase, rule.correct)) {
      continue;
    }

    for (const incorrectPhrase of rule.incorrect) {
      // Avoid marking valid alternatives as errors.
      if (isAcceptableAlternative(rule, incorrectPhrase)) {
        continue;
      }

      if (containsPhrase(studentPhrase, incorrectPhrase)) {
        return {
          ...createResult(rule, incorrectPhrase),

          studentWord: studentAnswer,
          correctWord: correctAnswer,
        };
      }
    }
  }

  // No known collocation error detected.
  return null;
}

// ==========================================
// ANALYZE COLLOCATIONS IN A FULL TEXT
// Useful for essays and summaries.
// ==========================================

export function analyzeCollocations(text) {
  const normalized = normalizeText(text);
  const results = [];
  const detected = new Set();

  if (!normalized) {
    return {
      hasError: false,
      totalErrors: 0,
      results: [],
    };
  }

  for (const rule of COLLOCATION_RULES) {
    for (const incorrectPhrase of rule.incorrect) {
      if (isAcceptableAlternative(rule, incorrectPhrase)) {
        continue;
      }

      if (!containsPhrase(normalized, incorrectPhrase)) {
        continue;
      }

      const key = normalizeText(incorrectPhrase);

      // Prevent duplicate diagnostic messages.
      if (detected.has(key)) {
        continue;
      }

      detected.add(key);

      results.push(createResult(rule, incorrectPhrase));
    }
  }

  return {
    hasError: results.length > 0,
    totalErrors: results.length,
    results,
  };
}

// ==========================================
// GET COMMON COLLOCATIONS FOR STUDY
// ==========================================

export function getCollocationExamples() {
  return COLLOCATION_RULES.map((rule) => ({
    phrase: rule.correct,
    explanation: rule.explanation,
    alternatives: rule.alternatives || [],
  }));
}
