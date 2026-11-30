
import {
  routeEvaluation,
  getSupportedQuestionTypes,
  normalizeQuestionType,
} from "./taskRouter.js";

import {
  checkWhisper,
  readTimestamps,
  generateTimestamps,
} from "./tools/whisper.js";

import {
  validateTimestamps,
} from "./tools/timestampValidator.js";

import {
  alignWords,
} from "./tools/wordAlignment.js";

// ==========================================
// MASTER LISTENING AI
// CENTRAL INTELLIGENCE CONTROLLER
// ==========================================

const ENGINE_NAME = "Master Listening AI";
const ENGINE_VERSION = "1.0.0";

// ==========================================
// 1. CHECK ENGINE STATUS
// ==========================================

export async function getEngineStatus() {
  let whisper;

  try {
    whisper = await checkWhisper();
  } catch (error) {
    whisper = {
      available: false,
      error: error.message,
    };
  }

  const questionTypes =
    getSupportedQuestionTypes();

  const implemented = questionTypes.filter(
    item => item.implemented
  ).length;

  return {
    engine: ENGINE_NAME,
    version: ENGINE_VERSION,
    status: "online",

    audioEngineAvailable: whisper.available,
    whisper,

    totalQuestionTypes: questionTypes.length,
    implementedQuestionTypes: implemented,

    questionTypes,
  };
}

// ==========================================
// 2. STUDENT ANSWER EVALUATION
// ==========================================

export async function evaluateStudentAnswer({
  questionType,
  questionId = null,
  data,
}) {
  const startedAt = performance.now();

  const type =
    normalizeQuestionType(questionType);

  // Automatically select the evaluator
  const result = await routeEvaluation(
    type,
    data
  );

  return {
    ...result,

    questionId,
    engineVersion: ENGINE_VERSION,

    processingTimeMs: Number(
      (performance.now() - startedAt)
        .toFixed(2)
    ),

    evaluatedAt: new Date().toISOString(),
  };
}

// ==========================================
// 3. ADMIN AUDIO PROCESSING
// Generate or reuse existing timestamps
// ==========================================

export async function processAudio({
  audioPath,
  timestampPath,
  transcript,
}) {
  if (
    typeof audioPath !== "string" ||
    !audioPath.trim() ||
    typeof timestampPath !== "string" ||
    !timestampPath.trim()
  ) {
    throw new Error(
      "Audio path and timestamp path are required."
    );
  }

  if (
    typeof transcript !== "string" ||
    !transcript.trim()
  ) {
    throw new Error(
      "Original transcript is required."
    );
  }

  const startedAt = performance.now();

  // Generate timestamps or reuse saved data
  const words = await generateTimestamps(
    audioPath,
    timestampPath
  );

  // Validate timestamps
  const validation =
    validateTimestamps(words);

  if (!validation.valid) {
    return {
      success: false,
      stage: "timestamp-validation",
      validation,
    };
  }

  // Match timestamps to original transcript
  const alignment = alignWords(
    transcript,
    words
  );

  return {
    success: true,
    engine: ENGINE_NAME,

    totalWords: words.length,
    validation,
    alignment,

    requiresReview:
      validation.warnings.length > 0 ||
      alignment.matchRate < 100,

    processingTimeMs: Number(
      (performance.now() - startedAt)
        .toFixed(2)
    ),
  };
}

// ==========================================
// 4. PROCESS EXISTING TIMESTAMPS
// No need to run Whisper again
// ==========================================

export async function processExistingTimestamps({
  timestampPath,
  transcript,
}) {
  if (
    typeof transcript !== "string" ||
    !transcript.trim()
  ) {
    throw new Error(
      "Original transcript is required."
    );
  }

  const words = await readTimestamps(
    timestampPath
  );

  const validation =
    validateTimestamps(words);

  if (!validation.valid) {
    return {
      success: false,
      stage: "timestamp-validation",
      validation,
    };
  }

  const alignment = alignWords(
    transcript,
    words
  );

  return {
    success: true,
    engine: ENGINE_NAME,
    totalWords: words.length,
    validation,
    alignment,

    requiresReview:
      validation.warnings.length > 0 ||
      alignment.matchRate < 100,
  };
}

// ==========================================
// 5. EXPORT MASTER ENGINE
// ==========================================

const masterListeningAI = {
  name: ENGINE_NAME,
  version: ENGINE_VERSION,

  getEngineStatus,
  evaluateStudentAnswer,
  processAudio,
  processExistingTimestamps,
  getSupportedQuestionTypes,
};

export default masterListeningAI;
