// ==========================================
// PTE CONTRASTIVE GRAMMAR ENGINE
// Version: 1.1.0
// ==========================================

const GRAMMAR_RULES = Object.freeze({
  AGREEMENT_SENT_START_2: "subject_verb_agreement",
  MD_BASEFORM: "modal_verb",
  PRP_HAVE_VB: "auxiliary_verb",
  EN_A_VS_AN: "article",
  CD_NN: "noun_number",
});

// ==========================================
// 1. CHECK GRAMMAR WITH LANGUAGETOOL
// ==========================================

export async function checkGrammar(text) {
  const endpoint =
    process.env.LANGUAGETOOL_URL || "http://127.0.0.1:8081/v2/check";

  const response = await fetch(endpoint, {
    method: "POST",

    body: new URLSearchParams({
      text,
      language: "en-AU",
    }),

    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`LanguageTool HTTP ${response.status}`);
  }

  const data = await response.json();

  if (!Array.isArray(data.matches)) {
    throw new Error("Invalid LanguageTool response.");
  }

  return data.matches.map((item) => {
    if (
      typeof item.rule?.id !== "string" ||
      !Number.isInteger(item.offset) ||
      !Number.isInteger(item.length) ||
      item.offset < 0 ||
      item.length < 0 ||
      item.offset + item.length > text.length
    ) {
      throw new Error("Invalid LanguageTool match.");
    }

    return {
      ruleId: item.rule.id,

      message: item.message,

      offset: item.offset,

      length: item.length,

      original: text.slice(item.offset, item.offset + item.length),

      replacements: (item.replacements || [])
        .map((replacement) => replacement.value)
        .filter((value) => typeof value === "string"),
    };
  });
}

// ==========================================
// 2. CHECK WHETHER FLAGS OVERLAP
// ==========================================

function overlaps(match, start, end) {
  if (match.length === 0) {
    return match.offset >= start && match.offset <= end;
  }

  const matchEnd = match.offset + match.length;

  return match.offset < end && matchEnd > start;
}

// ==========================================
// 3. MAP EXISTING ERROR LOCATIONS
// ==========================================

function mapExistingFlag(match, offset, originalLength, correctionLength) {
  const originalEnd = offset + originalLength;

  const lengthDifference = correctionLength - originalLength;

  // Flags touching the edited word cannot
  // automatically be treated as unchanged.

  if (overlaps(match, offset, originalEnd)) {
    return null;
  }

  // Flags before the correction retain
  // their original location.

  if (match.offset + match.length <= offset) {
    return { ...match };
  }

  // Flags after the correction may move
  // when the replacement changes length.

  if (match.offset >= originalEnd) {
    return {
      ...match,

      offset: match.offset + lengthDifference,
    };
  }

  return null;
}

// ==========================================
// 4. COMPARE INDIVIDUAL FLAGS
// ==========================================

function sameFlag(first, second) {
  return (
    first.ruleId === second.ruleId &&
    first.offset === second.offset &&
    first.length === second.length &&
    first.original === second.original
  );
}

// ==========================================
// 5. COMPARE ORIGINAL AND CORRECTED TEXT
// ==========================================

export async function compareGrammar({
  text = "",
  original = "",
  correction = "",
  offset,
} = {}) {
  const startedAt = Date.now();

  const buildResult = (decision, explanation, details = {}) => ({
    success: true,

    engine: "PTE Contrastive Grammar Engine",

    version: "1.1.0",

    original,

    correction,

    decision,

    explanation,

    ...details,

    executionTimeMs: Date.now() - startedAt,

    requiresReview: true,

    eligibleForAutomaticPenalty: false,

    affectsOriginalScore: false,
  });

  // ========================================
  // INPUT VALIDATION
  // ========================================

  if (
    typeof text !== "string" ||
    typeof original !== "string" ||
    typeof correction !== "string" ||
    !text.trim() ||
    !original.trim() ||
    !correction.trim() ||
    text.length > 10000 ||
    original.length > 100 ||
    correction.length > 100 ||
    original === correction ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    text.slice(offset, offset + original.length) !== original
  ) {
    return buildResult("uncertain", "Invalid correction location.");
  }

  const originalEnd = offset + original.length;

  const correctedEnd = offset + correction.length;

  const correctedText =
    text.slice(0, offset) + correction + text.slice(originalEnd);

  try {
    // ======================================
    // COMPARE BOTH TEXT VERSIONS
    // ======================================

    const [before, after] = await Promise.all([
      checkGrammar(text),

      checkGrammar(correctedText),
    ]);

    // ======================================
    // FIND EXACT GRAMMAR RULE EVIDENCE
    // ======================================

    const matchingRules = before.filter(
      (item) =>
        item.offset === offset &&
        item.length === original.length &&
        item.original === original &&
        item.replacements.includes(correction) &&
        Object.hasOwn(GRAMMAR_RULES, item.ruleId),
    );

    // ======================================
    // MAP UNRELATED EXISTING FLAGS
    // ======================================

    const mappedExistingFlags = before

      .map((item) =>
        mapExistingFlag(item, offset, original.length, correction.length),
      )

      .filter(Boolean);

    // ======================================
    // IDENTIFY NEW FLAGS
    // ======================================

    const unmatchedExistingFlags = [...mappedExistingFlags];

    const newFlags = [];

    const unchangedFlags = [];

    for (const item of after) {
      const matchingIndex = unmatchedExistingFlags.findIndex((existing) =>
        sameFlag(existing, item),
      );

      if (matchingIndex >= 0) {
        unchangedFlags.push(item);

        unmatchedExistingFlags.splice(matchingIndex, 1);
      } else {
        newFlags.push(item);
      }
    }

    // ======================================
    // CHECK TARGETED CORRECTION
    // ======================================

    const remainingTargetFlags = after.filter((item) =>
      overlaps(item, offset, correctedEnd),
    );

    const unresolvedTargetRules = remainingTargetFlags.filter((item) =>
      matchingRules.some((rule) => rule.ruleId === item.ruleId),
    );

    const targetResolved =
      matchingRules.length > 0 && unresolvedTargetRules.length === 0;

    // ======================================
    // BUILD DIAGNOSTIC EVIDENCE
    // ======================================

    const details = {
      originalText: text,

      correctedText,

      originalFlags: before.length,

      correctedFlags: after.length,

      matchingRules,

      targetResolved,

      remainingTargetFlags,

      unresolvedTargetRules,

      unchangedFlags,

      newFlags,

      totalUnchangedFlags: unchangedFlags.length,

      totalNewFlags: newFlags.length,
    };

    // ======================================
    // SUPPORT VERIFIED CORRECTION
    // ======================================

    if (
      matchingRules.length > 0 &&
      targetResolved &&
      remainingTargetFlags.length === 0 &&
      newFlags.length === 0
    ) {
      return buildResult(
        "supported",

        "A recognised grammar rule recommends this correction. The targeted issue is resolved without introducing new reported issues.",

        {
          ...details,

          grammarCategory: GRAMMAR_RULES[matchingRules[0].ruleId],

          validationMethod: "targeted_rule_resolution",
        },
      );
    }

    // ======================================
    // NEW OR UNRESOLVED FLAGS
    // ======================================

    if (newFlags.length > 0) {
      return buildResult(
        "uncertain",

        "The correction introduces new or changed grammar flags that require review.",

        details,
      );
    }

    // ======================================
    // INSUFFICIENT EVIDENCE
    // ======================================

    return buildResult(
      "uncertain",

      "Additional contextual evidence is required.",

      details,
    );
  } catch {
    return buildResult(
      "uncertain",

      "LanguageTool verification is unavailable.",

      {
        success: false,

        serviceUnavailable: true,
      },
    );
  }
}
