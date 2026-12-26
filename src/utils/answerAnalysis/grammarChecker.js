import pluralize from "pluralize";
import nlp from "compromise";

// ==========================================
// AUXILIARY VERB KNOWLEDGE BASE
// ==========================================

const AUXILIARY_VERBS = {
  be: {
    present: ["am", "is", "are"],
    past: ["was", "were"],
    base: ["be"],
    participle: ["been"],
    progressive: ["being"],
  },

  have: {
    present: ["have", "has"],
    past: ["had"],
    progressive: ["having"],
  },

  do: {
    present: ["do", "does"],
    past: ["did"],
    participle: ["done"],
    progressive: ["doing"],
  },
};

// ==========================================
// IRREGULAR VERB KNOWLEDGE BASE
//
// Explicit rules improve recognition when
// automatic NLP cannot identify a verb.
// ==========================================

const IRREGULAR_VERBS = [
  ["go", "goes", "went", "gone", "going"],
  ["come", "comes", "came", "coming"],
  ["take", "takes", "took", "taken", "taking"],
  ["give", "gives", "gave", "given", "giving"],
  ["see", "sees", "saw", "seen", "seeing"],
  ["write", "writes", "wrote", "written", "writing"],
  ["speak", "speaks", "spoke", "spoken", "speaking"],
  ["eat", "eats", "ate", "eaten", "eating"],
  ["drink", "drinks", "drank", "drunk", "drinking"],
  ["begin", "begins", "began", "begun", "beginning"],
  ["break", "breaks", "broke", "broken", "breaking"],
  ["choose", "chooses", "chose", "chosen", "choosing"],
  ["drive", "drives", "drove", "driven", "driving"],
  ["fall", "falls", "fell", "fallen", "falling"],
  ["forget", "forgets", "forgot", "forgotten", "forgetting"],
  ["grow", "grows", "grew", "grown", "growing"],
  ["know", "knows", "knew", "known", "knowing"],
  ["rise", "rises", "rose", "risen", "rising"],
  ["run", "runs", "ran", "running"],
  ["sing", "sings", "sang", "sung", "singing"],
  ["swim", "swims", "swam", "swum", "swimming"],
  ["think", "thinks", "thought", "thinking"],
  ["buy", "buys", "bought", "buying"],
  ["bring", "brings", "brought", "bringing"],
  ["teach", "teaches", "taught", "teaching"],
  ["catch", "catches", "caught", "catching"],
  ["find", "finds", "found", "finding"],
  ["feel", "feels", "felt", "feeling"],
  ["leave", "leaves", "left", "leaving"],
  ["lose", "loses", "lost", "losing"],
  ["make", "makes", "made", "making"],
  ["meet", "meets", "met", "meeting"],
  ["pay", "pays", "paid", "paying"],
  ["say", "says", "said", "saying"],
  ["sell", "sells", "sold", "selling"],
  ["send", "sends", "sent", "sending"],
  ["sit", "sits", "sat", "sitting"],
  ["stand", "stands", "stood", "standing"],
  ["tell", "tells", "told", "telling"],
  ["understand", "understands", "understood", "understanding"],
  ["win", "wins", "won", "winning"],
  ["build", "builds", "built", "building"],
  ["keep", "keeps", "kept", "keeping"],
  ["sleep", "sleeps", "slept", "sleeping"],
  ["hold", "holds", "held", "holding"],
  ["become", "becomes", "became", "becoming"],
  ["lead", "leads", "led", "leading"],
  ["mean", "means", "meant", "meaning"],
  ["hear", "hears", "heard", "hearing"],
  ["read", "reads", "reading"],
  ["wear", "wears", "wore", "worn", "wearing"],
  ["shake", "shakes", "shook", "shaken", "shaking"],
  ["steal", "steals", "stole", "stolen", "stealing"],
  ["throw", "throws", "threw", "thrown", "throwing"],
  ["fly", "flies", "flew", "flown", "flying"],
];

// ==========================================
// ARTICLE KNOWLEDGE BASE
// ==========================================

const ARTICLES = new Set(["a", "an", "the"]);

// ==========================================
// DEMONSTRATIVE KNOWLEDGE BASE
// ==========================================

const DEMONSTRATIVES = {
  this: {
    number: "singular",
    distance: "near",
  },

  these: {
    number: "plural",
    distance: "near",
  },

  that: {
    number: "singular",
    distance: "far",
  },

  those: {
    number: "plural",
    distance: "far",
  },
};

// ==========================================
// MODAL VERB KNOWLEDGE BASE
// ==========================================

const MODAL_GROUPS = [
  ["can", "could"],
  ["will", "would"],
  ["shall", "should"],
  ["may", "might"],
];

// ==========================================
// PRONOUN KNOWLEDGE BASE
//
// Subject, object, possessive and
// reflexive forms of related pronouns.
// ==========================================

const PRONOUN_GROUPS = [
  ["i", "me", "my", "mine", "myself"],
  ["we", "us", "our", "ours", "ourselves"],
  ["he", "him", "his", "himself"],
  ["she", "her", "hers", "herself"],
  ["they", "them", "their", "theirs", "themselves"],
  ["you", "your", "yours", "yourself", "yourselves"],
  ["it", "its", "itself"],
  ["who", "whom", "whose"],
];

// ==========================================
// NORMALIZE WORD
// ==========================================

function normalizeWord(word) {
  return String(word ?? "")
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'");
}

// ==========================================
// STANDARD GRAMMAR RESULT
// ==========================================

function createGrammarResult(student, correct, errorType, message, extra = {}) {
  return {
    isCorrect: false,

    category: "grammar",

    errorType,

    studentAnswer: student,
    correctAnswer: correct,

    message,

    recommendation: `Use "${correct}" instead of "${student}".`,

    confidence: "medium",

    ...extra,
  };
}

// ==========================================
// GET AUXILIARY VERB INFORMATION
// ==========================================

function getAuxiliaryInfo(word) {
  for (const [baseVerb, forms] of Object.entries(AUXILIARY_VERBS)) {
    for (const [form, words] of Object.entries(forms)) {
      if (words.includes(word)) {
        return {
          baseVerb,
          form,
        };
      }
    }
  }

  return null;
}

// ==========================================
// CHECK AUXILIARY VERB DIFFERENCES
//
// Examples:
// were -> are
// was -> is
// have -> has
// did -> does
// been -> being
// ==========================================

function checkAuxiliaryVerb(student, correct) {
  const studentInfo = getAuxiliaryInfo(student);
  const correctInfo = getAuxiliaryInfo(correct);

  if (
    !studentInfo ||
    !correctInfo ||
    studentInfo.baseVerb !== correctInfo.baseVerb
  ) {
    return null;
  }

  // Past instead of present.
  if (studentInfo.form === "past" && correctInfo.form === "present") {
    return createGrammarResult(
      student,
      correct,
      "past_instead_of_present",
      "You used a past-tense verb form instead of the expected present-tense form.",
      {
        baseVerb: correctInfo.baseVerb,
        studentForm: "past",
        correctForm: "present",
        confidence: "high",
      },
    );
  }

  // Present instead of past.
  if (studentInfo.form === "present" && correctInfo.form === "past") {
    return createGrammarResult(
      student,
      correct,
      "present_instead_of_past",
      "You used a present-tense verb form instead of the expected past-tense form.",
      {
        baseVerb: correctInfo.baseVerb,
        studentForm: "present",
        correctForm: "past",
        confidence: "high",
      },
    );
  }

  // Different forms within the same tense.
  if (
    studentInfo.form === correctInfo.form &&
    ["present", "past"].includes(correctInfo.form)
  ) {
    return createGrammarResult(
      student,
      correct,
      "subject_verb_agreement",
      "The verb form differs from the expected form. Check subject-verb agreement and sentence context.",
      {
        baseVerb: correctInfo.baseVerb,
        confidence: "medium",
      },
    );
  }

  // Other auxiliary verb form differences.
  return createGrammarResult(
    student,
    correct,
    "auxiliary_verb_form",
    "You used a different grammatical form of the auxiliary verb.",
    {
      baseVerb: correctInfo.baseVerb,
      studentForm: studentInfo.form,
      correctForm: correctInfo.form,
      confidence: "high",
    },
  );
}

// ==========================================
// CHECK ARTICLES
//
// Examples:
// a -> an
// an -> the
// the -> a
// ==========================================

function checkArticle(student, correct) {
  if (!ARTICLES.has(student) || !ARTICLES.has(correct)) {
    return null;
  }

  return createGrammarResult(
    student,
    correct,
    "incorrect_article",
    "You used a different article from the expected answer.",
    {
      confidence: "high",
      recommendation:
        'Review the use of "a", "an" and "the" in sentence context.',
    },
  );
}

// ==========================================
// CHECK DEMONSTRATIVES
//
// Examples:
// this -> these
// those -> that
// ==========================================

function checkDemonstrative(student, correct) {
  const studentInfo = DEMONSTRATIVES[student];
  const correctInfo = DEMONSTRATIVES[correct];

  if (!studentInfo || !correctInfo) {
    return null;
  }

  if (studentInfo.number !== correctInfo.number) {
    return createGrammarResult(
      student,
      correct,
      "demonstrative_number",
      "The expected demonstrative has a different singular or plural form.",
      {
        confidence: "high",
      },
    );
  }

  return createGrammarResult(
    student,
    correct,
    "demonstrative_difference",
    "You used a different demonstrative from the expected answer.",
    {
      confidence: "medium",
    },
  );
}

// ==========================================
// CHECK MODAL VERBS
//
// Examples:
// can -> could
// will -> would
// may -> might
// ==========================================

function checkModalVerb(student, correct) {
  const related = MODAL_GROUPS.some(
    (group) => group.includes(student) && group.includes(correct),
  );

  if (!related) return null;

  return createGrammarResult(
    student,
    correct,
    "modal_verb_difference",
    "You used a different modal verb. This may change the meaning, certainty or time reference.",
    {
      confidence: "medium",
    },
  );
}

// ==========================================
// CHECK PRONOUN FORMS
//
// Examples:
// they -> them
// he -> him
// we -> us
// ==========================================

function checkPronoun(student, correct) {
  const related = PRONOUN_GROUPS.some(
    (group) => group.includes(student) && group.includes(correct),
  );

  if (!related) return null;

  return createGrammarResult(
    student,
    correct,
    "pronoun_form",
    "You used a different grammatical form of the pronoun.",
    {
      confidence: "medium",
    },
  );
}

// ==========================================
// CHECK IRREGULAR VERB FORMS
// ==========================================

function checkIrregularVerb(student, correct) {
  const group = IRREGULAR_VERBS.find(
    (forms) => forms.includes(student) && forms.includes(correct),
  );

  if (!group) return null;

  // Some forms can also be nouns.
  // Do not assume the exact sentence role.
  return createGrammarResult(
    student,
    correct,
    "irregular_verb_form",
    "These words belong to the same irregular verb family but have different forms.",
    {
      baseVerb: group[0],

      confidence: "medium",
    },
  );
}

// ==========================================
// GET BASE VERB
//
// Uses direct NLP analysis and controlled
// sentence context as a fallback.
//
// Prevents unrelated auxiliary verbs from
// being returned as the target verb.
// ==========================================

function getBaseVerb(word) {
  const value = normalizeWord(word);

  if (!value) return null;

  // ==========================================
  // KNOWN AUXILIARY VERBS
  // ==========================================

  const auxiliary = getAuxiliaryInfo(value);

  if (auxiliary) {
    return auxiliary.baseVerb;
  }

  // ==========================================
  // KNOWN IRREGULAR VERBS
  // ==========================================

  const irregularGroup = IRREGULAR_VERBS.find((group) => group.includes(value));

  if (irregularGroup) {
    return irregularGroup[0];
  }

  // ==========================================
  // EXCLUDE COMMON FUNCTION WORDS
  // ==========================================

  const excludedWords = new Set([
    "as",
    "while",
    "although",
    "because",
    "unless",
    "until",
    "whereas",
    "whether",
    "if",
    "and",
    "or",
    "but",
    "nor",
    "than",
    "then",
    "when",
    "where",
    "which",
    "what",
    "that",
    "who",
    "with",
    "without",
    "from",
    "into",
    "onto",
    "upon",
    "through",
    "during",
    "between",
    "among",
    "despite",
    "in",
    "on",
    "at",
    "by",
    "of",
    "to",
    "for",
    "about",
    "under",
    "above",
    "a",
    "an",
    "the",
    "this",
    "these",
    "those",
    "he",
    "she",
    "it",
    "they",
    "we",
    "you",
    "i",
    "me",
    "him",
    "her",
    "them",
    "us",
    "our",
    "their",
    "very",
    "too",
    "quite",
    "rather",
    "not",
    "never",
    "always",
  ]);

  if (excludedWords.has(value)) {
    return null;
  }

  // ==========================================
  // SAFE VERB EXTRACTION
  //
  // Only accept a verb that matches the
  // original target word before conversion.
  // ==========================================

  function extractBaseVerb(text) {
    const verbs = nlp(text).verbs();

    for (let i = 0; i < verbs.length; i++) {
      const verb = verbs.eq(i);

      const recognized = verb.text().trim().toLowerCase();

      // Ignore unrelated verbs.
      if (recognized !== value) {
        continue;
      }

      const base = verb.toInfinitive().text().trim().toLowerCase();

      if (base && !/\s/.test(base) && !excludedWords.has(base)) {
        return base;
      }
    }

    return null;
  }

  // ==========================================
  // METHOD 1: DIRECT WORD ANALYSIS
  // ==========================================

  const directResult = extractBaseVerb(value);

  if (directResult) {
    return directResult;
  }

  // ==========================================
  // METHOD 2: CONTROLLED SENTENCE CONTEXT
  //
  // Useful when NLP cannot recognize a
  // word without surrounding context.
  // ==========================================

  const contexts = [
    `They ${value} new products.`,
    `People ${value} things.`,
    `They ${value} every day.`,
    `They ${value} yesterday.`,
  ];

  for (const sentence of contexts) {
    const baseVerb = extractBaseVerb(sentence);

    if (baseVerb) {
      return baseVerb;
    }
  }

  // No reliable verb recognition.
  return null;
}

// ==========================================
// GRAMMAR ERROR DETECTION ENGINE
//
// Detects:
// - Auxiliary verb forms
// - Tense differences
// - Possible subject-verb agreement issues
// - Articles
// - Demonstratives
// - Modal verbs
// - Pronoun forms
// - Singular and plural differences
// - Irregular verb forms
// - Regular verb forms
//
// Educational feedback only.
// Does not calculate the original PTE score.
//
// ==========================================

export function checkGrammar(studentAnswer, correctAnswer) {
  const student = normalizeWord(studentAnswer);
  const correct = normalizeWord(correctAnswer);

  // Ignore empty or identical answers.
  if (!student || !correct || student === correct) {
    return null;
  }

  // This engine compares individual words.
  // Complete sentences use sentenceAnalyzer
  // and contextual LanguageTool analysis.
  if (/\s/.test(student) || /\s/.test(correct)) {
    return null;
  }

  // ==========================================
  // AUXILIARY VERB DETECTION
  // ==========================================

  const auxiliaryResult = checkAuxiliaryVerb(student, correct);

  if (auxiliaryResult) {
    return auxiliaryResult;
  }

  // ==========================================
  // ARTICLE DETECTION
  // ==========================================

  const articleResult = checkArticle(student, correct);

  if (articleResult) {
    return articleResult;
  }

  // ==========================================
  // DEMONSTRATIVE DETECTION
  // ==========================================

  const demonstrativeResult = checkDemonstrative(student, correct);

  if (demonstrativeResult) {
    return demonstrativeResult;
  }

  // ==========================================
  // MODAL VERB DETECTION
  // ==========================================

  const modalResult = checkModalVerb(student, correct);

  if (modalResult) {
    return modalResult;
  }

  // ==========================================
  // PRONOUN DETECTION
  // ==========================================

  const pronounResult = checkPronoun(student, correct);

  if (pronounResult) {
    return pronounResult;
  }

  // ==========================================
  // SINGULAR INSTEAD OF PLURAL
  //
  // Original functionality preserved.
  // ==========================================

  if (
    pluralize.isSingular(student) &&
    pluralize.isPlural(correct) &&
    pluralize.plural(student) === correct
  ) {
    return createGrammarResult(
      student,
      correct,
      "singular_instead_of_plural",
      "You may have used the singular form instead of the plural form.",
      {
        confidence: "medium",
      },
    );
  }

  // ==========================================
  // PLURAL INSTEAD OF SINGULAR
  // ==========================================

  if (
    pluralize.isPlural(student) &&
    pluralize.isSingular(correct) &&
    pluralize.singular(student) === correct
  ) {
    return createGrammarResult(
      student,
      correct,
      "plural_instead_of_singular",
      "You may have used the plural form instead of the singular form.",
      {
        confidence: "medium",
      },
    );
  }

  // ==========================================
  // IRREGULAR VERB DETECTION
  //
  // Examples:
  // go -> went
  // write -> written
  // take -> took
  // ==========================================

  const irregularResult = checkIrregularVerb(student, correct);

  if (irregularResult) {
    return irregularResult;
  }

  // ==========================================
  // AUTOMATIC VERB FORM DETECTION
  //
  // Examples:
  // develop -> developed
  // study -> studied
  // protect -> protecting
  // ==========================================

  const studentVerb = getBaseVerb(student);
  const correctVerb = getBaseVerb(correct);

  if (studentVerb && correctVerb && studentVerb === correctVerb) {
    return createGrammarResult(
      student,
      correct,
      "verb_form",
      "You may have used the wrong grammatical form of the verb.",
      {
        baseVerb: correctVerb,
        confidence: "medium",
      },
    );
  }

  // ==========================================
  // NO RECOGNIZED GRAMMAR DIFFERENCE
  //
  // Allow the master engine to continue
  // with spelling, vocabulary and
  // word formation analysis.
  // ==========================================

  return null;
}
