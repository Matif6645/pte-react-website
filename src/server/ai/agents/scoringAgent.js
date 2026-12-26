// ==========================================
// PTE AI SCORING AGENT
// Version: 1.1.0
// ==========================================

import { evaluateMasterSST, SCORING_MODES } from "../scoring/masterEngine.js";

// ==========================================
// 1. AGENT CONFIGURATION
// ==========================================

export const SCORING_AGENT = Object.freeze({
  id: "scoring",

  name: "AI Scoring Agent",

  version: "1.1.0",

  description: "Experimental hybrid PTE scoring and error analysis.",

  supportedQuestionTypes: Object.freeze(["listening-sst"]),

  supportedModes: Object.freeze(["local", "cloud", "full"]),

  defaultMode: "local",

  experimental: true,

  eligibleForProduction: false,
});

// ==========================================
// 2. SUPPORTED CAPABILITIES
// ==========================================

export function getScoringCapabilities() {
  return {
    success: true,

    agent: SCORING_AGENT,

    modes: [
      {
        id: "local",

        name: "Local AI",

        engines: ["nlp", "spacy", "qwen"],

        paidAPIRequired: false,
      },

      {
        id: "cloud",

        name: "Cloud AI",

        engines: ["nlp", "spacy", "gpt"],

        paidAPIRequired: true,
      },

      {
        id: "full",

        name: "Full AI",

        engines: ["nlp", "spacy", "qwen", "gpt"],

        paidAPIRequired: true,
      },
    ],

    features: {
      scoring: true,

      grammarAnalysis: true,

      spellingAnalysis: true,

      vocabularyAnalysis: true,

      contentAnalysis: true,

      contextualValidation: true,

      confidenceAnalysis: true,

      tokenMonitoring: true,

      performanceMonitoring: true,

      automaticStudentPenalties: false,
    },

    requiresReview: true,
  };
}

// ==========================================
// 3. VALIDATE REQUEST
// ==========================================

function validateRequest(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("A valid scoring request is required.");
  }

  const {
    questionType = "listening-sst",
    studentAnswer = "",
    referenceText = "",
    keyPoints = [],
    mode = "local",
    allowPaidAPI = false,
  } = payload;

  if (!SCORING_AGENT.supportedQuestionTypes.includes(questionType)) {
    throw new Error(`Unsupported question type: ${questionType}`);
  }

  if (!Object.prototype.hasOwnProperty.call(SCORING_MODES, mode)) {
    throw new Error(`Unsupported scoring mode: ${mode}`);
  }

  if (typeof studentAnswer !== "string" || !studentAnswer.trim()) {
    throw new Error("Student answer is required.");
  }

  if (typeof referenceText !== "string" || !referenceText.trim()) {
    throw new Error("Reference transcript is required.");
  }

  if (studentAnswer.length > 10000) {
    throw new Error("Student answer is too long.");
  }

  if (referenceText.length > 20000) {
    throw new Error("Reference transcript is too long.");
  }

  if (
    !Array.isArray(keyPoints) ||
    keyPoints.length > 30 ||
    keyPoints.some((item) => typeof item !== "string" || item.length > 500)
  ) {
    throw new Error("Invalid expected key points.");
  }

  // Prevent accidental paid API requests.

  if (SCORING_MODES[mode].includes("gpt") && allowPaidAPI !== true) {
    throw new Error("Paid API permission is required for this mode.");
  }

  return {
    questionType,

    studentAnswer: studentAnswer.trim(),

    referenceText: referenceText.trim(),

    keyPoints,

    mode,
  };
}

// ==========================================
// 4. EXECUTE SCORING EVALUATION
// ==========================================

export async function evaluateScoring(payload = {}) {
  const startedAt = Date.now();

  const input = validateRequest(payload);

  const result = await evaluateMasterSST({
    studentAnswer: input.studentAnswer,

    referenceText: input.referenceText,

    keyPoints: input.keyPoints,

    mode: input.mode,
  });

  return {
    success: result.success,

    agent: "scoring",

    agentVersion: SCORING_AGENT.version,

    engine: result.engine,

    engineVersion: result.version,

    questionType: input.questionType,

    mode: input.mode,

    status: result.status,

    engineHealth: result.engineHealth,

    score: result.score,

    diagnosticScore: result.diagnosticScore,

    assessmentAvailable: result.assessmentAvailable,

    assessment: result.assessment,

    recovery: result.recovery,

    syntaxAnalysis: result.syntaxAnalysis,

    scoring: result.scoring,

    errorAnalysis: result.errorAnalysis,

    usage: result.usage,

    performance: {
      ...result.performance,

      agentExecutionTimeMs: Date.now() - startedAt,
    },

    experimental: true,

    requiresReview: true,

    eligibleForProduction: false,

    affectsOriginalScore: false,
  };
}

// ==========================================
// 5. CENTRAL AGENT TASK HANDLER
// ==========================================

export async function executeScoringTask(task, payload = {}) {
  switch (task) {
    case "get-capabilities":
      return getScoringCapabilities();

    case "evaluate":
      return await evaluateScoring(payload);

    default:
      throw new Error(`Unsupported scoring task: ${task}`);
  }
}
