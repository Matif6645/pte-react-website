
// ==========================================
// PTE LOCAL SPELLING VERIFIER
// Version: 1.1.0
// ==========================================

const DICTIONARY_RULE = /^MORFOLOGIK_RULE(?:_|$)/;

const WORD = /^[a-z]{3,}$/i;

const safeDecision = (
  decision,
  explanation,
  details = {}
) => ({

  success: true,

  decision,

  explanation,

  ...details,

  localAIUsed: false,

  paidAPIUsed: false,

  requiresReview: true,

  eligibleForAutomaticPenalty: false,

  affectsOriginalScore: false

});

// ==========================================
// 1. SINGLE SPELLING EDIT
// ==========================================

function isSingleEdit(a, b) {

  if (
    Math.abs(a.length - b.length) > 1 ||
    a === b
  ) return false;

  if (a.length === b.length) {

    const different = [];

    for (let i = 0; i < a.length; i++) {

      if (a[i] !== b[i]) different.push(i);

    }

    if (different.length === 1) return true;

    if (different.length !== 2) return false;

    const [i, j] = different;

    return (
      j === i + 1 &&
      a[i] === b[j] &&
      a[j] === b[i]
    );

  }

  const [shorter, longer] =
    a.length < b.length ? [a, b] : [b, a];

  let i = 0;

  while (
    i < shorter.length &&
    shorter[i] === longer[i]
  ) i++;

  return shorter.slice(i) === longer.slice(i + 1);

}

// ==========================================
// 2. DICTIONARY EVIDENCE
// ==========================================

export function hasSpellingDictionaryEvidence(error) {

  return Boolean(

    error?.category === "spelling" &&

    error.hasRuleEvidence &&

    Array.isArray(error.evidence) &&

    error.evidence.some(

      item =>

        item?.source === "nlp" &&

        item.original === error.original &&

        item.correction === error.correction &&

        DICTIONARY_RULE.test(item.ruleId || "")

    )

  );

}

// ==========================================
// 3. LOCAL LANGUAGETOOL REQUEST
// ==========================================

async function checkLanguageTool(text, language) {

  const response = await fetch(
    "http://127.0.0.1:8081/v2/check",
    {
      method: "POST",

      body: new URLSearchParams({
        text,
        language
      }),

      signal: AbortSignal.timeout(5000),

      redirect: "error"
    }
  );

  if (!response.ok) {

    throw new Error("LanguageTool unavailable");

  }

  const data = await response.json();

  return data.matches;

}

// ==========================================
// 4. VALIDATE DICTIONARY RESPONSE
// ==========================================

function validateMatches(matches, text) {

  if (!Array.isArray(matches)) {

    throw new Error("Invalid dictionary response");

  }

  for (const match of matches) {

    if (

      typeof match?.rule?.id !== "string" ||

      !Number.isInteger(match.offset) ||

      !Number.isInteger(match.length) ||

      match.offset < 0 ||

      match.length < 0 ||

      match.offset + match.length > text.length

    ) {

      throw new Error("Invalid dictionary match");

    }

  }

  return matches;

}

function dictionaryFlags(matches, offset, length) {

  return matches.filter(

    match =>

      DICTIONARY_RULE.test(match.rule.id) &&

      match.offset === offset &&

      match.length === length

  );

}

// ==========================================
// 5. DETECT NEW ERRORS
// ==========================================

function overlaps(match, start, end) {

  if (match.length === 0) {

    return match.offset >= start &&
           match.offset <= end;

  }

  return (

    match.offset < end &&

    match.offset + match.length > start

  );

}

function hasNewFlags(
  originals,
  corrected,
  offset,
  oldLength,
  newLength
) {

  const delta = newLength - oldLength;

  const oldEnd = offset + oldLength;

  const newEnd = offset + newLength;

  const key = (rule, start, length) =>

    JSON.stringify([rule, start, length]);

  const previous = new Set(

    originals

      .filter(
        m => !overlaps(m, offset, oldEnd)
      )

      .map(
        m => key(m.rule.id, m.offset, m.length)
      )

  );

  return corrected.some(m => {

    if (overlaps(m, offset, newEnd)) {

      return true;

    }

    const oldOffset =

      m.offset >= newEnd

        ? m.offset - delta

        : m.offset;

    return !previous.has(
      key(m.rule.id, oldOffset, m.length)
    );

  });

}

// ==========================================
// 6. MASTER SPELLING VERIFIER
// ==========================================

export async function verifyDictionarySpelling({

  error,

  context,

  checker = checkLanguageTool

} = {}) {

  const startedAt = Date.now();

  const finish = (
    decision,
    explanation,
    details = {}
  ) => safeDecision(
    decision,
    explanation,
    {
      ...details,
      executionTimeMs: Date.now() - startedAt
    }
  );

  if (!hasSpellingDictionaryEvidence(error)) {

    return finish(
      "uncertain",
      "Exact dictionary evidence is required."
    );

  }

  const {
    original,
    correction,
    offset,
    endOffset
  } = error;

  const text = context?.originalText;

  if (

    typeof text !== "string" ||

    typeof original !== "string" ||

    typeof correction !== "string" ||

    !WORD.test(original) ||

    !WORD.test(correction) ||

    !Number.isInteger(offset) ||

    offset < 0 ||

    endOffset !== offset + original.length ||

    text.slice(offset, endOffset) !== original ||

    /[\p{L}\p{N}\p{M}'\u2019\-]/u.test(
      text.slice(Math.max(0, offset - 1), offset)
    ) ||

    /[\p{L}\p{N}\p{M}'\u2019\-]/u.test(
      text.slice(endOffset, endOffset + 1)
    ) ||

    !isSingleEdit(original, correction)

  ) {

    return finish(
      "uncertain",
      "Only simple, precisely located spelling edits qualify."
    );

  }

  try {

    // Australian English check.

    const au = validateMatches(
      await checker(text, "en-AU"),
      text
    );

    const targets = dictionaryFlags(
      au,
      offset,
      original.length
    );

    if (!targets.some(

      match =>
        match.replacements?.[0]?.value === correction

    )) {

      return finish(
        "uncertain",
        "The proposed edit is not the top local dictionary suggestion."
      );

    }

    // Protect American and British spelling variants.

    const [usRaw, gbRaw] = await Promise.all([

      checker(text, "en-US"),

      checker(text, "en-GB")

    ]);

    const us = validateMatches(usRaw, text);

    const gb = validateMatches(gbRaw, text);

    if (

      !dictionaryFlags(
        us, offset, original.length
      ).length ||

      !dictionaryFlags(
        gb, offset, original.length
      ).length

    ) {

      return finish(
        "uncertain",
        "The original may be valid in another English dialect."
      );

    }

    // Build the corrected sentence.

    const correctedText =

      text.slice(0, offset) +

      correction +

      text.slice(endOffset);

    // Verify the correction.

    const after = validateMatches(

      await checker(correctedText, "en-AU"),

      correctedText

    );

    if (hasNewFlags(

      au,

      after,

      offset,

      original.length,

      correction.length

    )) {

      return finish(
        "uncertain",
        "The corrected text retains or introduces a reported issue."
      );

    }

    return finish(

      "supported",

      "The Australian dictionary recommends this small spelling edit, British and American dictionaries also flag the original, and the corrected text introduces no reported issues.",

      {
        method: "contrastive_dictionary_verification",

        dialects: ["en-AU", "en-US", "en-GB"],

        targetResolved: true
      }

    );

  } catch {

    return finish(

      "uncertain",

      "Local dictionary verification could not be completed."

    );

  }

}
