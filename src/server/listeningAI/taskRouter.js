import { evaluateFIB } from "./evaluators/fibEvaluator.js";
import { evaluateWFD } from "./evaluators/wfdEvaluator.js";

// ==========================================
// MASTER LISTENING AI
// CENTRAL QUESTION TYPE ROUTER
// ==========================================

// All listening question types
const QUESTION_TYPES = {
  // ==========================================
  // 1. FILL IN THE BLANKS
  // ==========================================

  "listening-fib": {
    name: "Fill in the Blanks",
    implemented: true,
    evaluator: evaluateFIB,
    tools: ["whisper", "wordAlignment", "timestampValidator"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 2. WRITE FROM DICTATION
  // ==========================================

  "listening-wfd": {
    name: "Write From Dictation",
    implemented: true,
    evaluator: evaluateWFD,
    tools: ["whisper", "wordAlignment", "timestampValidator"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 3. HIGHLIGHT INCORRECT WORDS
  // ==========================================

  "listening-hiw": {
    name: "Highlight Incorrect Words",
    implemented: false,
    evaluator: null,
    tools: ["whisper", "wordAlignment"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 4. HIGHLIGHT CORRECT SUMMARY
  // ==========================================

  "listening-hcs": {
    name: "Highlight Correct Summary",
    implemented: false,
    evaluator: null,
    tools: ["whisper", "wordAlignment"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 5. SELECT MISSING WORD
  // ==========================================

  "listening-smw": {
    name: "Select Missing Word",
    implemented: false,
    evaluator: null,
    tools: ["whisper", "wordAlignment"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 6. MULTIPLE CHOICE SINGLE ANSWER
  // ==========================================

  "listening-mcsa": {
    name: "Multiple Choice Single Answer",
    implemented: false,
    evaluator: null,
    tools: ["whisper", "wordAlignment"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 7. MULTIPLE CHOICE MULTIPLE ANSWERS
  // ==========================================

  "listening-mcma": {
    name: "Multiple Choice Multiple Answers",
    implemented: false,
    evaluator: null,
    tools: ["whisper", "wordAlignment"],
    requiresLiveAI: false,
  },

  // ==========================================
  // 8. SUMMARIZE SPOKEN TEXT
  // Develop last — existing OpenAI API remains
  // unchanged until hybrid integration
  // ==========================================

  "listening-sst": {
    name: "Summarize Spoken Text",
    implemented: false,
    evaluator: null,
    tools: ["whisper", "grammar", "languageModel", "openAI"],
    requiresLiveAI: true,
  },
};

// ==========================================
// QUESTION TYPE ALIASES
// Supports short names and database names
// ==========================================

const ALIASES = {
  fib: "listening-fib",
  wfd: "listening-wfd",
  hiw: "listening-hiw",
  hcs: "listening-hcs",
  smw: "listening-smw",
  mcsa: "listening-mcsa",
  mcma: "listening-mcma",
  sst: "listening-sst",

  "fill in the blanks": "listening-fib",
  "listening fill in the blanks": "listening-fib",

  "write from dictation": "listening-wfd",
  "listening write from dictation": "listening-wfd",

  "highlight incorrect words": "listening-hiw",
  "listening highlight incorrect words": "listening-hiw",

  "highlight correct summary": "listening-hcs",
  "listening highlight correct summary": "listening-hcs",

  "select missing word": "listening-smw",
  "listening select missing word": "listening-smw",

  "multiple choice single answer": "listening-mcsa",
  "listening multiple choice single answer": "listening-mcsa",

  "multiple choice multiple answers": "listening-mcma",
  "listening multiple choice multiple answers": "listening-mcma",

  "summarize spoken text": "listening-sst",
  "listening summarize spoken text": "listening-sst",
};

// ==========================================
// NORMALIZE QUESTION TYPE
// Converts different names into standard IDs
// ==========================================

export function normalizeQuestionType(type) {
  const value = String(type ?? "")
    .trim()
    .toLowerCase();

  return Object.hasOwn(ALIASES, value) ? ALIASES[value] : value;
}

// ==========================================
// GET QUESTION CONFIGURATION
// ==========================================

export function getQuestionConfig(questionType) {
  const type = normalizeQuestionType(questionType);

  if (!Object.hasOwn(QUESTION_TYPES, type)) {
    throw new Error(`Unsupported question type: ${questionType}`);
  }

  const config = QUESTION_TYPES[type];

  return {
    questionType: type,
    ...config,
    tools: [...config.tools],
  };
}

// ==========================================
// ROUTE STUDENT ANSWERS TO CORRECT EVALUATOR
// ==========================================

export async function routeEvaluation(questionType, data) {
  const config = getQuestionConfig(questionType);

  // Check whether evaluator is implemented
  if (!config.implemented || typeof config.evaluator !== "function") {
    throw new Error(`${config.name} evaluator is not implemented yet.`);
  }

  // Validate evaluation data
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Evaluation data must be a valid object.");
  }

  // Execute the selected evaluator
  const result = await config.evaluator(data);

  // Return standardized evaluation result
  return {
    ...result,
    engine: "Master Listening AI",
    evaluator: config.name,
    requiresLiveAI: config.requiresLiveAI,
  };
}

// ==========================================
// LIST ALL LISTENING QUESTION TYPES
// ==========================================

export function getSupportedQuestionTypes() {
  return Object.entries(QUESTION_TYPES).map(([type, config]) => ({
    questionType: type,
    name: config.name,
    implemented: config.implemented,
    requiresLiveAI: config.requiresLiveAI,
    tools: [...config.tools],
  }));
}
