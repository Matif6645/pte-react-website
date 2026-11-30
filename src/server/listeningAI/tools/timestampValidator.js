// ==========================================
// MASTER LISTENING AI
// SHARED TIMESTAMP VALIDATOR
// ==========================================

export function validateTimestamps(words) {
  const errors = [];
  const warnings = [];

  // ==========================================
  // CHECK TIMESTAMP ARRAY
  // ==========================================

  if (!Array.isArray(words) || words.length === 0) {
    return {
      valid: false,
      totalWords: 0,
      errors: ["No timestamp data available."],
      warnings: [],
    };
  }

  let previousStart = 0;
  let previousEnd = 0;

  // ==========================================
  // VALIDATE EACH WORD
  // ==========================================

  words.forEach((item, index) => {
    const wordNumber = index + 1;

    if (!item || typeof item !== "object") {
      errors.push(`Word ${wordNumber}: Invalid record.`);
      return;
    }

    const { word, start, end } = item;

    // Check word text
    if (typeof word !== "string" || !word.trim()) {
      errors.push(`Word ${wordNumber}: Missing text.`);
    }

    // Check numerical timestamps
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      errors.push(`Word ${wordNumber}: Invalid timestamps.`);
      return;
    }

    // Check negative timestamps
    if (start < 0 || end < 0) {
      errors.push(`Word ${wordNumber}: Negative timestamp.`);
    }

    // Check start and end order
    if (end <= start) {
      errors.push(`Word ${wordNumber}: Invalid duration.`);
    }

    // Check chronological order
    if (start < previousStart) {
      errors.push(`Word ${wordNumber}: Incorrect order.`);
    }

    // Check overlapping timestamps
    if (start < previousEnd - 0.001) {
      warnings.push(`Word ${wordNumber}: Overlapping timing.`);
    }

    // Check unusually short durations
    const duration = end - start;

    if (duration > 0 && duration < 0.03) {
      warnings.push(`Word ${wordNumber}: Very short duration.`);
    }

    // Check unusually long durations
    if (duration > 3) {
      warnings.push(`Word ${wordNumber}: Very long duration.`);
    }

    previousStart = start;
    previousEnd = end;
  });

  // ==========================================
  // GENERATE VALIDATION REPORT
  // ==========================================

  return {
    valid: errors.length === 0,
    totalWords: words.length,
    errorCount: errors.length,
    warningCount: warnings.length,
    errors,
    warnings,
  };
}
