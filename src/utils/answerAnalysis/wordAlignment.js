// ==========================================
// UNIVERSAL WORD ALIGNMENT ENGINE
// ==========================================
//
// Reusable for:
// - Write From Dictation
// - Repeat Sentence
// - Read Aloud
// - Other sentence comparison tasks
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

// Convert a sentence into individual words.
export function tokenize(text) {
  return String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

// Normalize words for comparison.
export function normalizeWord(word) {
  return String(word ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

// ==========================================
// RELATED GRAMMATICAL WORDS
// ==========================================

const GRAMMAR_GROUPS = [
  ["am", "is", "are", "was", "were", "be", "been", "being"],
  ["have", "has", "had", "having"],
  ["do", "does", "did", "done", "doing"],
  ["a", "an", "the"],
  ["this", "that", "these", "those"],
  ["he", "she", "it", "they", "we"],
  ["his", "her", "their", "our", "its"],
  ["in", "on", "at", "by", "to", "from"],
  ["can", "could"],
  ["will", "would"],
  ["shall", "should"],
  ["may", "might"],
];

function areRelated(a, b) {
  return GRAMMAR_GROUPS.some((group) => group.includes(a) && group.includes(b));
}

// ==========================================
// LETTER EDIT DISTANCE
// Helps align possible spelling mistakes.
// ==========================================

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i++) {
    dp[i][0] = i;
  }

  for (let j = 0; j <= b.length; j++) {
    dp[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );

      // Adjacent swapped letters.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }

  return dp[a.length][b.length];
}

// ==========================================
// WORD SIMILARITY
// ==========================================

export function getWordSimilarity(first, second) {
  const a = normalizeWord(first);
  const b = normalizeWord(second);

  if (a === b) return 1;

  const maxLength = Math.max(a.length, b.length);

  if (!maxLength) return 1;

  return 1 - editDistance(a, b) / maxLength;
}

// ==========================================
// WEIGHTED SUBSTITUTION COST
// Prefer meaningful word relationships.
// ==========================================

function substitutionCost(student, correct) {
  const a = normalizeWord(student);
  const b = normalizeWord(correct);

  // Exact word match.
  if (a === b) return 0;

  // Related grammar forms.
  if (areRelated(a, b)) return 0.45;

  // Possible spelling difference.
  const similarity = getWordSimilarity(a, b);

  if (similarity >= 0.8) return 0.5;
  if (similarity >= 0.65) return 0.8;

  // Unrelated word substitution.
  return 1.25;
}

// ==========================================
// MAIN WORD ALIGNMENT FUNCTION
// ==========================================

export function alignWords(studentAnswer, correctAnswer) {
  const student = tokenize(studentAnswer);
  const correct = tokenize(correctAnswer);

  const rows = student.length + 1;
  const cols = correct.length + 1;

  const dp = Array.from({ length: rows }, () => Array(cols).fill(0));

  // Initialize extra and missing word costs.
  for (let i = 0; i < rows; i++) {
    dp[i][0] = i;
  }

  for (let j = 0; j < cols; j++) {
    dp[0][j] = j;
  }

  // ==========================================
  // CALCULATE ALIGNMENT COSTS
  // ==========================================

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + substitutionCost(student[i - 1], correct[j - 1]),
      );
    }
  }

  // ==========================================
  // RECONSTRUCT WORD ALIGNMENT
  // ==========================================

  const results = [];

  let i = student.length;
  let j = correct.length;

  const equal = (a, b) => Math.abs(a - b) < 0.000001;

  while (i > 0 || j > 0) {
    // Correct word or substituted word.
    if (
      i > 0 &&
      j > 0 &&
      equal(
        dp[i][j],
        dp[i - 1][j - 1] + substitutionCost(student[i - 1], correct[j - 1]),
      )
    ) {
      const a = student[i - 1];
      const b = correct[j - 1];

      results.push({
        type:
          normalizeWord(a) === normalizeWord(b) ? "correct" : "substitution",

        studentAnswer: a,
        correctAnswer: b,
        studentIndex: i - 1,
        correctIndex: j - 1,
        similarity: getWordSimilarity(a, b),
      });

      i--;
      j--;
    }

    // Missing word.
    else if (j > 0 && equal(dp[i][j], dp[i][j - 1] + 1)) {
      results.push({
        type: "missing",
        studentAnswer: "",
        correctAnswer: correct[j - 1],
        studentIndex: null,
        correctIndex: j - 1,
        similarity: 0,
      });

      j--;
    }

    // Extra word.
    else {
      results.push({
        type: "extra",
        studentAnswer: student[i - 1],
        correctAnswer: "",
        studentIndex: i - 1,
        correctIndex: null,
        similarity: 0,
      });

      i--;
    }
  }

  return results.reverse();
}
