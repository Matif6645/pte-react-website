
// ==========================================
// PTE CONTRASTIVE SYNTAX ENGINE
// Version: 1.1.0
// Provider: Local spaCy
// ==========================================

import { evaluateWithSyntax } from "./syntaxEvaluator.js";

// ==========================================
// 1. SUPPORTED GRAMMATICAL RULES
// ==========================================

const SYNTAX_RULES = Object.freeze({
  PTE_SVA_001: "subject_verb_agreement",
  PTE_MODAL_001: "modal_verb",
});

// ==========================================
// 2. UNICODE OFFSET CONVERSION
// ==========================================

function toPythonOffset(text, offset) {
  return Array.from(
    text.slice(0, offset)
  ).length;
}

function unicodeLength(text) {
  return Array.from(text).length;
}

// ==========================================
// 3. WORD BOUNDARY VERIFICATION
// ==========================================

function hasWordBoundaries(text, offset, word) {

  const before = text.slice(0, offset);

  const after = text.slice(
    offset + word.length
  );

  const wordCharacter = /[\p{L}\p{N}\p{M}_'’\-]/u;

  const previousCharacter =
    Array.from(before).at(-1) || "";

  const nextCharacter =
    Array.from(after)[0] || "";

  return (
    !wordCharacter.test(previousCharacter) &&
    !wordCharacter.test(nextCharacter)
  );
}

// ==========================================
// 4. VERIFY REGULAR VERB INFLECTION
// ==========================================

function isRegularInflection(base, form) {

  base = base.toLowerCase();
  form = form.toLowerCase();

  if (/[^aeiou]y$/.test(base)) {

    return (
      form === base.slice(0, -1) + "ies"
    );
  }

  if (/(s|sh|ch|x|z|o)$/.test(base)) {

    return form === base + "es";
  }

  return form === base + "s";
}

function isVerbInflection(original, correction) {

  return (
    isRegularInflection(original, correction) ||
    isRegularInflection(correction, original)
  );
}

// ==========================================
// 5. MAP PYTHON CHARACTER OFFSETS
// ==========================================

function mapOffset(
  position,
  editOffset,
  originalLength,
  correctionLength
) {

  if (!Number.isInteger(position)) {
    return null;
  }

  if (position < editOffset) {
    return position;
  }

  if (position >= editOffset + originalLength) {

    return (
      position +
      correctionLength -
      originalLength
    );
  }

  return null;
}

// ==========================================
// 6. VERIFY GRAMMATICAL RELATIONSHIP
// ==========================================

function sameRelationship(
  before,
  after,
  offset,
  originalLength,
  correctionLength
) {

  if (!before || !after) {
    return false;
  }

  if (before.ruleId !== after.ruleId) {
    return false;
  }

  if (before.subject !== after.subject) {
    return false;
  }

  if (
    !before.subjectLemma ||
    !after.subjectLemma ||
    before.subjectLemma.toLowerCase() !==
      after.subjectLemma.toLowerCase()
  ) {
    return false;
  }

  if (
    !before.verbLemma ||
    !after.verbLemma ||
    before.verbLemma.toLowerCase() !==
      after.verbLemma.toLowerCase()
  ) {
    return false;
  }

  const expectedSubjectOffset = mapOffset(
    before.subjectOffset,
    offset,
    originalLength,
    correctionLength
  );

  if (
    expectedSubjectOffset === null ||
    expectedSubjectOffset !== after.subjectOffset
  ) {
    return false;
  }

  if (
    before.expectedVerbForm !==
    after.expectedVerbForm
  ) {
    return false;
  }

  // Verify the same modal construction.

  if (before.ruleId === "PTE_MODAL_001") {

    if (
      !before.modal ||
      before.modal !== after.modal
    ) {
      return false;
    }

    const expectedModalOffset = mapOffset(
      before.modalOffset,
      offset,
      originalLength,
      correctionLength
    );

    if (
      expectedModalOffset === null ||
      expectedModalOffset !== after.modalOffset
    ) {
      return false;
    }
  }

  return true;
}

// ==========================================
// 7. IDENTIFY UNRELATED NEW ERRORS
// ==========================================

function findNewErrors(
  before,
  after,
  offset,
  originalLength,
  correctionLength
) {

  const existingErrors = before.filter(
    item => item.decision === "possible_error"
  );

  const correctedErrors = after.filter(
    item => item.decision === "possible_error"
  );

  return correctedErrors.filter(item => {

    // The targeted verb is evaluated separately.

    if (item.verbOffset === offset) {
      return false;
    }

    return !existingErrors.some(existing => {

      const expectedVerbOffset = mapOffset(
        existing.verbOffset,
        offset,
        originalLength,
        correctionLength
      );

      return (
        expectedVerbOffset === item.verbOffset &&

        existing.verb === item.verb &&

        sameRelationship(
          existing,
          item,
          offset,
          originalLength,
          correctionLength
        )
      );
    });
  });
}

// ==========================================
// 8. MAIN CONTRASTIVE SYNTAX ENGINE
// ==========================================

export async function compareSyntax({

  text = "",
  original = "",
  correction = "",
  offset,

} = {}) {

  const startedAt = Date.now();

  const buildResult = (
    decision,
    explanation,
    details = {}
  ) => ({

    success: true,

    engine: "PTE Contrastive Syntax Engine",

    version: "1.1.0",

    provider: "spacy",

    original,
    correction,

    decision,
    explanation,

    ...details,

    executionTimeMs:
      Date.now() - startedAt,

    paidAPIUsed: false,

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

    text.slice(
      offset,
      offset + original.length
    ) !== original

  ) {

    return buildResult(
      "uncertain",
      "Invalid correction input."
    );
  }

  // Restrict analysis to single-word changes.

  const wordPattern = /^\p{L}+$/u;

  if (
    !wordPattern.test(original) ||
    !wordPattern.test(correction)
  ) {

    return buildResult(
      "uncertain",
      "Complex replacement requires review."
    );
  }

  if (
    !hasWordBoundaries(
      text,
      offset,
      original
    )
  ) {

    return buildResult(
      "uncertain",
      "Correction does not match a complete word."
    );
  }

  const correctedText =
    text.slice(0, offset) +
    correction +
    text.slice(offset + original.length);

  const pythonOffset =
    toPythonOffset(text, offset);

  const originalLength =
    unicodeLength(original);

  const correctionLength =
    unicodeLength(correction);

  try {

    // ======================================
    // ANALYSE BOTH TEXT VERSIONS
    // ======================================

    const [before, after] =
      await Promise.all([

        evaluateWithSyntax({
          text
        }),

        evaluateWithSyntax({
          text: correctedText
        }),

      ]);

    if (

      before?.success !== true ||
      after?.success !== true ||

      !Array.isArray(before.results) ||
      !Array.isArray(after.results)

    ) {

      return buildResult(

        "uncertain",

        "Syntax verification unavailable.",

        {
          success: false,
          serviceUnavailable: true
        }

      );
    }

    // ======================================
    // FIND EXACT GRAMMATICAL MATCHES
    // ======================================

    const originalMatches =
      before.results.filter(item =>

        Object.hasOwn(
          SYNTAX_RULES,
          item.ruleId
        ) &&

        item.verbOffset === pythonOffset &&

        item.verb === original

      );

    const correctedMatches =
      after.results.filter(item =>

        Object.hasOwn(
          SYNTAX_RULES,
          item.ruleId
        ) &&

        item.verbOffset === pythonOffset &&

        item.verb === correction

      );

    const originalRule =
      originalMatches[0];

    const correctedRule =
      correctedMatches[0];

    const evidence = {

      originalText: text,

      correctedText,

      originalRule:
        originalRule ?? null,

      correctedRule:
        correctedRule ?? null,

      originalPossibleErrors:
        before.totalPossibleErrors,

      correctedPossibleErrors:
        after.totalPossibleErrors,

    };

    // ======================================
    // VERIFY MATCHING RELATIONSHIPS
    // ======================================

    if (

      originalMatches.length !== 1 ||

      correctedMatches.length !== 1 ||

      !sameRelationship(

        originalRule,

        correctedRule,

        pythonOffset,

        originalLength,

        correctionLength

      )

    ) {

      return buildResult(

        "uncertain",

        "The same grammatical relationship could not be independently verified.",

        evidence

      );
    }

    // ======================================
    // VERIFY VERB INFLECTION
    // ======================================

    if (
      !isVerbInflection(
        original,
        correction
      )
    ) {

      return buildResult(

        "uncertain",

        "Verb replacement requires additional meaning verification.",

        evidence

      );
    }

    const grammarCategory =
      SYNTAX_RULES[originalRule.ruleId];

    // ======================================
    // IDENTIFY NEW UNRELATED ERRORS
    // ======================================

    const newErrors = findNewErrors(

      before.results,

      after.results,

      pythonOffset,

      originalLength,

      correctionLength

    );

    const details = {

      ...evidence,

      grammarCategory,

      ruleId: originalRule.ruleId,

      subjectVerified: true,

      verbLemmaVerified: true,

      newErrors,

      totalNewErrors: newErrors.length,

      validationMethod:
        "contrastive_syntax_verification",

    };

    // ======================================
    // SUPPORT VALID CORRECTION
    // ======================================

    if (

      originalRule.decision ===
        "possible_error" &&

      correctedRule.decision ===
        "agreement" &&

      newErrors.length === 0

    ) {

      const explanation =
        grammarCategory === "modal_verb"

          ? "The correction restores the required base verb form after a modal verb."

          : "The correction resolves a subject-verb agreement issue.";

      return buildResult(

        "supported",

        explanation,

        details

      );
    }

    // ======================================
    // REJECT INCORRECT CORRECTION
    // ======================================

    if (

      originalRule.decision ===
        "agreement" &&

      correctedRule.decision ===
        "possible_error"

    ) {

      return buildResult(

        "rejected",

        "The proposed correction introduces a grammatical error in the verified relationship.",

        details

      );
    }

    // ======================================
    // CONSERVATIVE FALLBACK
    // ======================================

    return buildResult(

      "uncertain",

      "Additional contextual evidence is required.",

      details

    );

  } catch {

    return buildResult(

      "uncertain",

      "Syntax comparison could not be completed.",

      {
        success: false
      }

    );
  }
}
