// ============================================
// SHARED QUESTION HELPERS
// Used by Reading and Listening question mappers.
// ============================================

// ============================================
// COMMON QUESTION PROPERTIES
// ============================================

export function buildBaseQuestion(adminQ) {
  return {
    id: `admin-${adminQ.id}`,

    title: adminQ.title || "UNTITLED",

    difficulty: adminQ.difficulty || "Easy",

    time: adminQ.time || "00:20",

    category: adminQ.category || "SCIENCE & TECHNOLOGY",

    subcategory: adminQ.subcategory || adminQ.payload?.subcategory || "",

    fromAdmin: true,
  };
}

// ============================================
// SPLIT TEXT INTO SEPARATE LINES
// Supports text and existing arrays.
// ============================================

export function splitLines(text) {
  if (Array.isArray(text)) {
    return text.map((line) => String(line).trim()).filter(Boolean);
  }

  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

// ============================================
// CONVERT ANSWERS INTO AN ARRAY
// Supports:
// - Comma-separated text
// - Existing arrays
// - JSON array strings
// ============================================

export function splitComma(text) {
  if (Array.isArray(text)) {
    return text.map((item) => String(item).trim()).filter(Boolean);
  }

  const value = String(text || "").trim();

  if (!value) return [];

  // Support JSON arrays stored as text.
  if (value.startsWith("[")) {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Continue with normal comma splitting.
    }
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// ============================================
// BUILD MULTIPLE-CHOICE OPTIONS
//
// Supports:
// - camelCase fields
// - snake_case database fields
// - Payload option fields
// - Options A, B, C, D, E and F
//
// withE = false: Standard single-answer questions
// withE = true: Multiple-answer questions
// ============================================

export function buildOptions(adminQ, withE = false) {
  const payload = adminQ.payload || {};

  // Read an option from different database formats.
  function getOption(letter) {
    const lower = letter.toLowerCase();

    return String(
      adminQ[`option${letter}`] ||
        adminQ[`option_${lower}`] ||
        payload[`option${letter}`] ||
        payload[`option_${lower}`] ||
        "",
    ).trim();
  }

  // Preserve the original four-option behaviour.
  const options = [
    { id: "A", text: getOption("A") || "Option A" },
    { id: "B", text: getOption("B") || "Option B" },
    { id: "C", text: getOption("C") || "Option C" },
    { id: "D", text: getOption("D") || "Option D" },
  ];

  // Additional options for multiple-answer questions.
  if (withE) {
    const optionE = getOption("E");
    const optionF = getOption("F");

    if (optionE) {
      options.push({
        id: "E",
        text: optionE,
      });
    }

    if (optionF) {
      options.push({
        id: "F",
        text: optionF,
      });
    }
  }

  return options;
}

// ============================================
// SHARED AUDIO PROPERTIES
//
// Supports:
// - External audio URLs
// - Private Supabase Storage paths
// - Recording transcripts
// - Answer explanations
// - camelCase and snake_case fields
// ============================================

export function buildAudioProperties(adminQ) {
  const payload = adminQ.payload || {};

  return {
    // Existing public or external audio URL.
    audioUrl:
      adminQ.audioUrl ||
      adminQ.audio_url ||
      payload.audioUrl ||
      payload.audio_url ||
      "",

    // Private Supabase Storage file path.
    audioPath:
      adminQ.audioPath ||
      adminQ.audio_path ||
      payload.audioPath ||
      payload.audio_path ||
      "",

    // Complete recording transcript.
    transcript:
      adminQ.transcript ||
      payload.transcript ||
      adminQ.passage ||
      payload.passage ||
      "",

    // Answer explanation.
    explanation: adminQ.explanation || payload.explanation || "",
  };
}
