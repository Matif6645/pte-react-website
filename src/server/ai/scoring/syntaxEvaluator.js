// ==========================================
// PTE SYNTAX EVALUATOR
// Version: 1.0.0
// ==========================================

const SYNTAX_API_URL = process.env.SYNTAX_API_URL || "http://127.0.0.1:8082";

// ==========================================
// SERVER HEALTH
// ==========================================

export async function checkSyntaxStatus() {
  try {
    const response = await fetch(`${SYNTAX_API_URL}/health`, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error("Syntax service unavailable.");
    }

    const data = await response.json();

    return {
      ...data,
      online: data.success === true,
    };
  } catch {
    return {
      success: false,
      online: false,
      provider: "spacy",
      status: "offline",
    };
  }
}

// ==========================================
// GRAMMAR EVALUATION
// ==========================================

export async function evaluateWithSyntax({ text = "" } = {}) {
  const startedAt = Date.now();

  const failure = (message, unavailable = false) => ({
    success: false,
    engine: "PTE Syntax Evaluator",
    provider: "spacy",
    message,
    serviceUnavailable: unavailable,
    results: [],
    executionTimeMs: Date.now() - startedAt,
    paidAPIUsed: false,
    requiresReview: true,
    eligibleForAutomaticPenalty: false,
    affectsOriginalScore: false,
  });

  if (typeof text !== "string" || !text.trim() || text.length > 10000) {
    return failure("Invalid text input.");
  }

  try {
    const response = await fetch(`${SYNTAX_API_URL}/grammar`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        text,
      }),

      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Syntax API HTTP ${response.status}`);
    }

    const data = await response.json();

    if (
      data.success !== true ||
      !Array.isArray(data.results) ||
      data.text !== text
    ) {
      return failure("Invalid syntax API response.");
    }

    return {
      ...data,

      success: true,

      engine: "PTE Syntax Evaluator",
      version: "1.0.0",

      provider: "spacy",

      syntaxExecutionTimeMs: data.executionTimeMs,

      executionTimeMs: Date.now() - startedAt,

      paidAPIUsed: false,

      requiresReview: true,

      eligibleForAutomaticPenalty: false,

      affectsOriginalScore: false,
    };
  } catch {
    return failure("Local syntax service unavailable.", true);
  }
}
