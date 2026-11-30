import pluralize from "pluralize";
import nlp from "compromise";

// ==========================================
// GET BASE VERB
// Uses sentence context to recognise verbs.
// Example: developed -> develop
// ==========================================

function getBaseVerb(word) {
  const contexts = [
    `They ${word} a material.`,
    `They are ${word}.`,
    `They have ${word}.`,
  ];

  for (const sentence of contexts) {
    const verb = nlp(sentence)
      .verbs()
      .toInfinitive()
      .text()
      .trim()
      .toLowerCase();

    if (verb && !verb.includes(" ")) {
      return verb;
    }
  }

  return null;
}

// ==========================================
// GRAMMAR ERROR DETECTION ENGINE
// Detects singular, plural and verb forms.
// ==========================================

export function checkGrammar(studentAnswer, correctAnswer) {
  const student = String(studentAnswer ?? "")
    .trim()
    .toLowerCase();

  const correct = String(correctAnswer ?? "")
    .trim()
    .toLowerCase();

  // Ignore empty or identical answers
  if (!student || !correct || student === correct) {
    return null;
  }

  // ==========================================
  // SINGULAR INSTEAD OF PLURAL
  // ==========================================

  if (
    pluralize.isSingular(student) &&
    pluralize.isPlural(correct) &&
    pluralize.plural(student) === correct
  ) {
    return {
      isCorrect: false,
      category: "grammar",
      errorType: "singular_instead_of_plural",
      studentAnswer: student,
      correctAnswer: correct,
      message: "You used the singular form instead of the plural form.",
      recommendation: `Use "${correct}" instead of "${student}".`,
    };
  }

  // ==========================================
  // PLURAL INSTEAD OF SINGULAR
  // ==========================================

  if (
    pluralize.isPlural(student) &&
    pluralize.isSingular(correct) &&
    pluralize.singular(student) === correct
  ) {
    return {
      isCorrect: false,
      category: "grammar",
      errorType: "plural_instead_of_singular",
      studentAnswer: student,
      correctAnswer: correct,
      message: "You used the plural form instead of the singular form.",
      recommendation: `Use "${correct}" instead of "${student}".`,
    };
  }

  // ==========================================
  // VERB FORM DETECTION
  // Examples:
  // develop -> developed
  // go -> went
  // study -> studied
  // ==========================================

  const studentVerb = getBaseVerb(student);
  const correctVerb = getBaseVerb(correct);

  if (
    studentVerb &&
    correctVerb &&
    studentVerb === correctVerb &&
    !["be", "have"].includes(studentVerb)
  ) {
    return {
      isCorrect: false,
      category: "grammar",
      errorType: "verb_form",
      studentAnswer: student,
      correctAnswer: correct,
      baseVerb: correctVerb,
      message: "You may have used the wrong grammatical form of the verb.",
      recommendation: `Use "${correct}" instead of "${student}".`,
    };
  }

  // No recognised grammar error
  return null;
}
