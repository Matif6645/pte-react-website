// ==========================================
// HOMOPHONE DICTIONARY
// Words with the same pronunciation but
// different spellings or meanings.
// ==========================================

const HOMOPHONE_GROUPS = [
  ["there", "their", "they're"],
  ["to", "too", "two"],
  ["your", "you're"],
  ["its", "it's"],
  ["hear", "here"],
  ["right", "write", "rite"],
  ["peace", "piece"],
  ["weather", "whether"],
  ["principal", "principle"],
  ["sight", "site", "cite"],
  ["flower", "flour"],
  ["sea", "see"],
  ["no", "know"],
  ["new", "knew"],
  ["one", "won"],
  ["week", "weak"],
  ["whole", "hole"],
  ["break", "brake"],
  ["buy", "by", "bye"],
  ["meet", "meat"],
  ["read", "reed"],
  ["red", "read"],
  ["allowed", "aloud"],
  ["accept", "except"], // Near-homophones
  ["complement", "compliment"],
  ["stationary", "stationery"],
  ["serial", "cereal"],
  ["role", "roll"],
  ["sale", "sail"],
  ["mail", "male"],
  ["fair", "fare"],
  ["pair", "pear", "pare"],
  ["plain", "plane"],
  ["board", "bored"],
  ["course", "coarse"],
  ["steel", "steal"],
  ["weight", "wait"],
  ["through", "threw"],
  ["past", "passed"],
  ["higher", "hire"],
  ["source", "sauce"], // Accent-dependent
  ["morning", "mourning"],
  ["capital", "capitol"],
  ["desert", "dessert"], // Context-dependent
  ["presence", "presents"],
  ["profit", "prophet"],
  ["patience", "patients"],
  ["genes", "jeans"],
  ["cell", "sell"],
  ["scene", "seen"],
  ["sole", "soul"],
];

// ==========================================
// HOMOPHONE DETECTION ENGINE
// ==========================================

export function checkHomophone(studentAnswer, correctAnswer) {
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
  // FIND MATCHING HOMOPHONE GROUP
  // ==========================================

  const group = HOMOPHONE_GROUPS.find(
    (words) => words.includes(student) && words.includes(correct),
  );

  if (!group) {
    return null;
  }

  // Some pairs depend on pronunciation,
  // accent or sentence context.
  const uncertainPairs = [
    "accept|except",
    "sauce|source",
    "desert|dessert",
    "read|reed",
    "read|red",
  ];

  const pairKey = [student, correct].sort().join("|");

  const uncertain = uncertainPairs.includes(pairKey);

  // ==========================================
  // RETURN EDUCATIONAL FEEDBACK
  // ==========================================

  return {
    isCorrect: false,
    category: "pronunciation",
    errorType: uncertain ? "possible_sound_confusion" : "homophone",
    studentAnswer: student,
    correctAnswer: correct,
    confidence: uncertain ? "medium" : "high",
    relatedWords: group,
    message: uncertain
      ? "These words may sound similar depending on pronunciation or context."
      : "These words sound the same but have different spellings or meanings.",
    recommendation: `Listen carefully and use "${correct}" instead of "${student}".`,
  };
}
