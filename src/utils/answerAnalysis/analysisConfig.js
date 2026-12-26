// ==========================================
// UNIVERSAL ANSWER ANALYSIS CONFIGURATION
// ==========================================
//
// Defines the analysis engines required
// for each PTE question type.
//
// Educational analysis remains independent
// of the original PTE scoring system.
//
// ==========================================

export const ANALYSIS_CONFIG = {
  // ==========================================
  // READING
  // ==========================================

  "fill-blanks-dropdown": {
    skill: "reading",
    mode: "word",
    engines: ["grammar", "vocabulary", "wordForm", "collocation"],
  },

  "fill-blanks-drag": {
    skill: "reading",
    mode: "word",
    engines: ["grammar", "vocabulary", "wordForm", "collocation"],
  },

  "reorder-paragraphs": {
    skill: "reading",
    mode: "sequence",
    engines: ["wordOrder", "coherence", "sequence"],
  },

  "mcq-single": {
    skill: "reading",
    mode: "selection",
    engines: ["comprehension", "selection"],
  },

  "mcq-multiple": {
    skill: "reading",
    mode: "selection",
    engines: ["comprehension", "selection"],
  },

  // ==========================================
  // LISTENING
  // ==========================================

  "listening-wfd": {
    skill: "listening",
    mode: "sentence",
    engines: [
      "spelling",
      "grammar",
      "vocabulary",
      "wordForm",
      "homophone",
      "missingWords",
      "extraWords",
      "wordOrder",
      "capitalization",
      "punctuation",
    ],
  },

  "listening-fib": {
    skill: "listening",
    mode: "word",
    engines: [
      "spelling",
      "grammar",
      "vocabulary",
      "wordForm",
      "homophone",
      "missingWords",
      "capitalization",
    ],
  },

  "listening-hiw": {
    skill: "listening",
    mode: "selection",
    engines: ["selection", "wordRecognition", "listening"],
  },

  "listening-hcs": {
    skill: "listening",
    mode: "selection",
    engines: ["selection", "comprehension", "mainIdea"],
  },

  "listening-smw": {
    skill: "listening",
    mode: "selection",
    engines: ["selection", "vocabulary", "context", "prediction"],
  },

  "listening-mcq-single": {
    skill: "listening",
    mode: "selection",
    engines: ["selection", "comprehension"],
  },

  "listening-mcq-multiple": {
    skill: "listening",
    mode: "selection",
    engines: ["selection", "comprehension"],
  },

  "listening-sst": {
    skill: "listening",
    mode: "text",
    engines: [
      "content",
      "grammar",
      "spelling",
      "vocabulary",
      "punctuation",
      "coherence",
      "form",
    ],
  },

  // ==========================================
  // WRITING
  // ==========================================

  "write-essay": {
    skill: "writing",
    mode: "text",
    engines: [
      "content",
      "grammar",
      "spelling",
      "vocabulary",
      "wordForm",
      "punctuation",
      "capitalization",
      "coherence",
      "structure",
      "form",
      "repetition",
    ],
  },

  "summarize-written-text": {
    skill: "writing",
    mode: "text",
    engines: [
      "content",
      "grammar",
      "spelling",
      "vocabulary",
      "punctuation",
      "coherence",
      "form",
      "repetition",
    ],
  },

  // ==========================================
  // SPEAKING
  // ==========================================

  "read-aloud": {
    skill: "speaking",
    mode: "speech",
    engines: [
      "pronunciation",
      "fluency",
      "missingWords",
      "extraWords",
      "wordOrder",
    ],
  },

  "repeat-sentence": {
    skill: "speaking",
    mode: "speech",
    engines: [
      "pronunciation",
      "fluency",
      "missingWords",
      "extraWords",
      "wordOrder",
      "wordRecognition",
    ],
  },

  "describe-image": {
    skill: "speaking",
    mode: "speech",
    engines: [
      "pronunciation",
      "fluency",
      "content",
      "grammar",
      "vocabulary",
      "repetition",
    ],
  },

  "retell-lecture": {
    skill: "speaking",
    mode: "speech",
    engines: [
      "pronunciation",
      "fluency",
      "content",
      "grammar",
      "vocabulary",
      "coherence",
      "repetition",
    ],
  },

  "answer-short-question": {
    skill: "speaking",
    mode: "speech",
    engines: ["wordRecognition", "vocabulary", "accuracy"],
  },
};

// ==========================================
// DEFAULT CONFIGURATION
// Used when a question type is not registered.
// ==========================================

export const DEFAULT_ANALYSIS_CONFIG = {
  skill: "unknown",
  mode: "none",
  engines: [],
};

// ==========================================
// GET QUESTION ANALYSIS CONFIGURATION
// ==========================================

export function getAnalysisConfig(questionType) {
  return ANALYSIS_CONFIG[questionType] || DEFAULT_ANALYSIS_CONFIG;
}

// ==========================================
// CHECK WHETHER AN ENGINE IS ENABLED
// ==========================================

export function isEngineEnabled(questionType, engine) {
  const config = getAnalysisConfig(questionType);

  return config.engines.includes(engine);
}

// ==========================================
// GET ALL ENABLED ENGINES
// ==========================================

export function getEnabledEngines(questionType) {
  return [...getAnalysisConfig(questionType).engines];
}

// ==========================================
// GET ANALYSIS MODE
// ==========================================

export function getAnalysisMode(questionType) {
  return getAnalysisConfig(questionType).mode;
}

// ==========================================
// GET QUESTION SKILL
// ==========================================

export function getAnalysisSkill(questionType) {
  return getAnalysisConfig(questionType).skill;
}
