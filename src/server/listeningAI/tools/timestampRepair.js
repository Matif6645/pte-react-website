import { validateTimestamps } from "./timestampValidator.js";

// ==========================================
// TIMESTAMP REPAIR CONFIGURATION
// All raw timestamps are in milliseconds.
// ==========================================

const TARGET_DURATION = 80;
const MIN_NEIGHBOUR_DURATION = 100;

// ==========================================
// REPAIR MALFORMED JSON QUOTATION MARKS
// ==========================================

function parseTimestampLine(line) {
  try {
    return {
      data: JSON.parse(line),
      repaired: false,
    };
  } catch {
    // Recover the known Whisper output structure.
    const match = line.match(
      /^\s*\{"start":\s*(\d+),\s*"end":\s*(\d+),\s*"text":"(.*)",\s*"language":"([^"]+)"\s*\}\s*$/,
    );

    if (!match) {
      throw new Error(`Unrecognized timestamp format: ${line}`);
    }

    return {
      data: {
        start: Number(match[1]),
        end: Number(match[2]),
        text: match[3],
        language: match[4],
      },
      repaired: true,
    };
  }
}

// ==========================================
// MAIN TIMESTAMP REPAIR ENGINE
// ==========================================

export function repairTimestamps(rawContent) {
  const lines = rawContent
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());

  const words = [];
  const corrections = [];
  const unresolved = [];

  // ==========================================
  // STAGE 1: REPAIR JSON FORMATTING
  // ==========================================

  for (const [index, line] of lines.entries()) {
    try {
      const result = parseTimestampLine(line);

      words.push(result.data);

      if (result.repaired) {
        corrections.push({
          wordNumber: index + 1,
          word: result.data.text,
          type: "json-format",
          before: line,
          after: JSON.stringify(result.data),
        });
      }
    } catch (error) {
      unresolved.push({
        wordNumber: index + 1,
        type: "json-format",
        error: error.message,
      });
    }
  }

  // Do not silently remove unrecognized words.
  if (unresolved.length > 0) {
    return {
      success: false,
      words,
      corrections,
      unresolved,
    };
  }

  // ==========================================
  // STAGE 2: REPAIR ZERO-DURATION WORDS
  // ==========================================

  for (let i = 0; i < words.length; i++) {
    const current = words[i];
    const previous = words[i - 1];
    const next = words[i + 1];

    if (
      !Number.isFinite(current.start) ||
      !Number.isFinite(current.end) ||
      current.start < 0 ||
      current.end < current.start
    ) {
      unresolved.push({
        wordNumber: i + 1,
        word: current.text,
        type: "invalid-timestamp",
      });

      continue;
    }

    if (current.end > current.start) {
      continue;
    }

    const before = {
      ...current,
    };

    let neighbourBefore = null;
    let neighbourAfter = null;
    let repaired = false;

    // OPTION 1:
    // Use an available gap before the next word.

    if (next && next.start - current.end >= TARGET_DURATION) {
      current.end += TARGET_DURATION;
      repaired = true;
    }

    // OPTION 2:
    // Use an available gap after the previous word.
    else if (previous && current.start - previous.end >= TARGET_DURATION) {
      current.start -= TARGET_DURATION;
      repaired = true;
    }

    // OPTION 3:
    // Borrow time from the previous word.
    else if (
      previous &&
      previous.end === current.start &&
      previous.end - previous.start >= TARGET_DURATION + MIN_NEIGHBOUR_DURATION
    ) {
      neighbourBefore = { ...previous };

      previous.end -= TARGET_DURATION;
      current.start -= TARGET_DURATION;

      neighbourAfter = { ...previous };
      repaired = true;
    }

    // OPTION 4:
    // Borrow time from the next word.
    else if (
      next &&
      next.start === current.end &&
      next.end - next.start >= TARGET_DURATION + MIN_NEIGHBOUR_DURATION
    ) {
      neighbourBefore = { ...next };

      next.start += TARGET_DURATION;
      current.end += TARGET_DURATION;

      neighbourAfter = { ...next };
      repaired = true;
    }

    if (repaired) {
      corrections.push({
        wordNumber: i + 1,
        word: current.text,
        type: "zero-duration",
        estimated: true,
        before,
        after: { ...current },
        neighbourBefore,
        neighbourAfter,
      });
    } else {
      unresolved.push({
        wordNumber: i + 1,
        word: current.text,
        type: "zero-duration",
        error: "Insufficient neighbouring time.",
      });
    }
  }

  // ==========================================
  // STAGE 3: CONVERT TO SECONDS AND VALIDATE
  // ==========================================

  const normalizedWords = words.map((item, index) => ({
    id: index + 1,
    word: String(item.text ?? "").trim(),
    start: item.start / 1000,
    end: item.end / 1000,
    language: item.language || "en",
  }));

  const validation = validateTimestamps(normalizedWords);

  // ==========================================
  // RETURN REPAIR RESULTS
  // ==========================================

  return {
    success: validation.valid && unresolved.length === 0,

    words,
    normalizedWords,
    corrections,
    unresolved,
    validation,

    requiresReview:
      corrections.length > 0 ||
      unresolved.length > 0 ||
      validation.warnings.length > 0,
  };
}
