
// ==========================================
// OLLAMA LOCAL AI CONNECTION
// Version: 1.2.0
// Default model: Qwen 2.5 7B
// ==========================================

const getBaseUrl = () =>
  (
    process.env.OLLAMA_BASE_URL ||
    "http://127.0.0.1:11434"
  ).replace(/\/+$/, "");

const getModel = () =>
  process.env.OLLAMA_MODEL || "qwen2.5:7b";

// ==========================================
// 1. INTERNAL API REQUEST
// ==========================================

async function ollamaRequest(
  endpoint,
  options = {},
  timeoutMs = 120000
) {
  const response = await fetch(
    `${getBaseUrl()}${endpoint}`,
    {
      ...options,

      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },

      signal: AbortSignal.timeout(timeoutMs),
    }
  );

  if (!response.ok) {
    const error = new Error(
      `Ollama request failed: ${response.status}`
    );

    error.status = response.status;

    throw error;
  }

  return response.json();
}

// ==========================================
// 2. PERFORMANCE HELPERS
// ==========================================

function normalizeCount(value) {
  return Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : null;
}

function toMilliseconds(value) {
  return Number.isFinite(value) && value >= 0
    ? Math.round(value / 1000000)
    : null;
}

function calculateTokensPerSecond(
  tokens,
  duration
) {
  if (
    !Number.isFinite(tokens) ||
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    return null;
  }

  return Number(
    (tokens / (duration / 1e9)).toFixed(2)
  );
}

// ==========================================
// 3. CHECK OLLAMA STATUS
// ==========================================

export async function checkOllamaStatus() {
  try {
    const data = await ollamaRequest(
      "/api/tags",
      {},
      5000
    );

    const models = (data.models || []).map(
      (item) => item.name
    );

    return {
      online: true,

      provider: "ollama",

      selectedModel: getModel(),

      modelAvailable: models.includes(
        getModel()
      ),

      availableModels: models,
    };
  } catch (error) {
    return {
      online: false,

      provider: "ollama",

      selectedModel: getModel(),

      error: error.message,
    };
  }
}

// ==========================================
// 4. GENERATE AI RESPONSE
// ==========================================

export async function generateWithOllama({
  prompt,

  system = "",

  json = false,

  schema = null,

  temperature = 0.2,

  numCtx = 4096,

  numPredict = 1024,

  keepAlive =
    process.env.OLLAMA_KEEP_ALIVE || "30m",

  timeoutMs = 120000,
} = {}) {
  const startedAt = Date.now();

  if (
    typeof prompt !== "string" ||
    !prompt.trim()
  ) {
    throw new Error(
      "A valid AI prompt is required."
    );
  }

  if (
    !Number.isInteger(numCtx) ||
    numCtx < 512 ||
    numCtx > 32768
  ) {
    throw new Error(
      "Invalid context window."
    );
  }

  if (
    !Number.isInteger(numPredict) ||
    numPredict < 1 ||
    numPredict > 8192
  ) {
    throw new Error(
      "Invalid generation limit."
    );
  }

  if (
    !Number.isFinite(temperature) ||
    temperature < 0 ||
    temperature > 2
  ) {
    throw new Error(
      "Invalid temperature."
    );
  }

  if (
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1000 ||
    timeoutMs > 300000
  ) {
    throw new Error(
      "Invalid request timeout."
    );
  }

  const model = getModel();

  const body = {
    model,

    prompt: prompt.trim(),

    system,

    stream: false,

    keep_alive: keepAlive,

    options: {
      temperature,

      num_ctx: numCtx,

      num_predict: numPredict,
    },
  };

  if (
    schema !== null &&
    (
      typeof schema !== "object" ||
      Array.isArray(schema) ||
      Object.keys(schema).length === 0
    )
  ) {
    throw new Error("Invalid JSON schema.");
  }

  if (schema !== null) {
    body.format = schema;
  } else if (json) {
    body.format = "json";
  }

  const result = await ollamaRequest(
    "/api/generate",
    {
      method: "POST",

      body: JSON.stringify(body),
    },
    timeoutMs
  );

  // ========================================
  // 5. RESPONSE VALIDATION
  // ========================================

  if (
    result.done !== true ||
    result.done_reason === "length"
  ) {
    throw new Error(
      "Ollama returned an incomplete response."
    );
  }

  const content = result.response?.trim();

  if (!content) {
    throw new Error(
      "Ollama returned an empty response."
    );
  }

  let data = content;

  if (json || schema !== null) {
    try {
      data = JSON.parse(content);
    } catch {
      throw new Error(
        "Ollama returned invalid JSON."
      );
    }
  }

  // ========================================
  // 6. ACCURATE TOKEN TRACKING
  // ========================================

  const inputTokens = normalizeCount(
    result.prompt_eval_count
  );

  const outputTokens = normalizeCount(
    result.eval_count
  );

  const totalTokens =
    inputTokens !== null &&
    outputTokens !== null
      ? inputTokens + outputTokens
      : null;

  // ========================================
  // 7. FINAL RESPONSE
  // ========================================

  return {
    provider: "ollama",

    model: result.model || model,

    version: "1.2.0",

    data,

    usage: {
      inputTokens,

      outputTokens,

      totalTokens,
    },

    usageIncomplete:
      inputTokens === null ||
      outputTokens === null,

    durationMs: toMilliseconds(
      result.total_duration
    ),

    performance: {
      totalDurationMs: toMilliseconds(
        result.total_duration
      ),

      modelLoadingMs: toMilliseconds(
        result.load_duration
      ),

      promptProcessingMs: toMilliseconds(
        result.prompt_eval_duration
      ),

      generationMs: toMilliseconds(
        result.eval_duration
      ),

      tokensPerSecond:
        calculateTokensPerSecond(
          outputTokens,
          result.eval_duration
        ),

      requestExecutionMs:
        Date.now() - startedAt,
    },

    configuration: {
      temperature,

      numCtx,

      numPredict,

      keepAlive,

      timeoutMs,
    },

    doneReason: result.done_reason ?? null,

    paidAPIUsed: false,
  };
}
