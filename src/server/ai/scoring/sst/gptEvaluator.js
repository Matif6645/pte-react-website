import OpenAI from "openai";

import { SST_PROMPT } from "../../../sstPrompt.js";

import { validateScore } from "./sstRubric.js";

// ==========================================
// GPT-4o MINI SST EVALUATOR
// ==========================================

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key is not configured.");
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 60000,
    maxRetries: 1,
  });
}

// ==========================================
// NORMALIZE LANGUAGE ERRORS
// ==========================================

function normalizeErrors(analysis, studentAnswer) {
  const categories = ["grammar", "vocabulary", "spelling"];

  const results = [];
  const seen = new Set();

  for (const category of categories) {
    const errors = analysis?.[category]?.errors;

    if (!Array.isArray(errors)) {
      throw new Error(`Missing GPT ${category} analysis.`);
    }

    for (const error of errors) {
      if (
        !error ||
        typeof error.original !== "string" ||
        typeof error.correction !== "string" ||
        !error.original.trim() ||
        !error.correction.trim() ||
        error.original === error.correction ||
        !studentAnswer.includes(error.original)
      ) {
        continue;
      }

      const key = JSON.stringify([category, error.original, error.correction]);

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);

      results.push({
        category,

        original: error.original,

        correction: error.correction,

        explanation:
          typeof error.explanation === "string" ? error.explanation : "",

        source: "gpt",

        confidence: "unverified",

        isCorrect: null,
      });
    }
  }

  return results;
}

// ==========================================
// NORMALIZE STRING ARRAYS
// ==========================================

function normalizeStrings(items) {
  return Array.isArray(items)
    ? items.filter((item) => typeof item === "string" && item.trim())
    : [];
}

// ==========================================
// EVALUATE SST WITH GPT
// ==========================================

export async function evaluateSSTWithGPT({
  studentAnswer = "",
  referenceText = "",
  keyPoints = [],
} = {}) {
  const startedAt = Date.now();

  const text = String(studentAnswer ?? "").trim();

  const reference = String(referenceText ?? "").trim();

  if (!text) {
    throw new Error("Student answer is required.");
  }

  if (!reference) {
    throw new Error("Reference transcript is required.");
  }

  const client = getOpenAIClient();

  const model = "gpt-4o-mini";

  const response = await client.chat.completions.create({
    model,

    temperature: 0,

    response_format: {
      type: "json_object",
    },

    messages: [
      {
        role: "system",
        content: SST_PROMPT,
      },
      {
        role: "user",

        content: JSON.stringify({
          transcript: reference,

          expectedKeyPoints: Array.isArray(keyPoints) ? keyPoints : [],

          studentAnswer: text,
        }),
      },
    ],
  });

  const choice = response.choices?.[0];

  if (choice?.finish_reason !== "stop") {
    throw new Error(
      `GPT evaluation incomplete: ${choice?.finish_reason || "unknown"}`,
    );
  }

  const rawContent = choice.message?.content;

  if (!rawContent) {
    throw new Error("GPT returned an empty response.");
  }

  let data;

  try {
    data = JSON.parse(rawContent);
  } catch {
    throw new Error("GPT returned invalid JSON.");
  }

  if (!data?.criteria) {
    throw new Error("GPT scoring criteria are missing.");
  }

  // Validate proposed marks against our shared rubric.

  const criteria = {
    content: validateScore("content", data.criteria.content),

    grammar: validateScore("grammar", data.criteria.grammar),

    vocabulary: validateScore("vocabulary", data.criteria.vocabulary),

    spelling: validateScore("spelling", data.criteria.spelling),
  };

  const errors = normalizeErrors(data.languageAnalysis, text);

  return {
    success: true,

    provider: "openai",

    model: response.model || model,

    engine: "GPT SST Evaluator",

    version: "1.0.0",

    questionType: "listening-sst",

    status: "completed",

    criteria,

    errors,

    coveredPoints: normalizeStrings(data.coveredPoints),

    missingPoints: normalizeStrings(data.missingPoints),

    mistakes: normalizeStrings(data.mistakes),

    suggestions: normalizeStrings(data.suggestions),

    feedback: typeof data.feedback === "string" ? data.feedback : "",

    languageSuggestions: {
      grammar: normalizeStrings(data.languageAnalysis?.grammar?.suggestions),

      vocabulary: normalizeStrings(
        data.languageAnalysis?.vocabulary?.suggestions,
      ),

      spelling: normalizeStrings(data.languageAnalysis?.spelling?.suggestions),
    },

    usage: {
      inputTokens: response.usage?.prompt_tokens ?? null,

      outputTokens: response.usage?.completion_tokens ?? null,

      totalTokens: response.usage?.total_tokens ?? null,
    },

    executionTimeMs: Date.now() - startedAt,

    requiresValidation: true,

    affectsOriginalScore: false,
  };
}
