// ==========================================
// MASTER LISTENING AI
// FILL IN THE BLANKS EVALUATOR
// ==========================================

// Normalize answers for comparison
function normalizeAnswer(value) {
  return String(value ?? "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// ==========================================
// SPELLING DISTANCE
// Calculates differences between two words
// ==========================================

function spellingDistance(a, b) {
  const matrix = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i++) {
    matrix[i][0] = i;
  }

  for (let j = 0; j <= b.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[a.length][b.length];
}

// ==========================================
// EVALUATE FIB ANSWERS
// ==========================================

export function evaluateFIB({ correctAnswers, studentAnswers }) {
  if (
    !Array.isArray(correctAnswers) ||
    correctAnswers.length === 0 ||
    correctAnswers.some(
      (answer) => typeof answer !== "string" || !answer.trim(),
    )
  ) {
    throw new Error("Correct answers are missing or invalid.");
  }

  if (!Array.isArray(studentAnswers)) {
    throw new Error("Student answers must be an array.");
  }

  if (studentAnswers.length > correctAnswers.length) {
    throw new Error("Too many student answers.");
  }

  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let spellingMistakes = 0;

  // ==========================================
  // CHECK EACH BLANK
  // ==========================================

  const results = correctAnswers.map((answer, index) => {
    const expected = normalizeAnswer(answer);

    const studentAnswer = studentAnswers[index] ?? "";

    const submitted = normalizeAnswer(studentAnswer);

    let status;
    let feedback;
    let score = 0;

    if (!submitted) {
      status = "unanswered";
      feedback = "You did not answer this blank.";
      unanswered++;
    } else if (submitted === expected) {
      status = "correct";
      feedback = "Correct answer.";
      score = 1;
      correct++;
    } else {
      incorrect++;

      const distance = spellingDistance(submitted, expected);

      if (expected.length >= 4 && distance <= 1) {
        status = "spelling";
        feedback = "Possible spelling mistake.";
        spellingMistakes++;
      } else {
        status = "incorrect";
        feedback = "Incorrect word.";
      }
    }

    return {
      blankNumber: index + 1,
      studentAnswer,
      correctAnswer: answer,
      status,
      score,
      maxScore: 1,
      feedback,
    };
  });

  // ==========================================
  // GENERATE FINAL SCORE
  // ==========================================

  const totalBlanks = correctAnswers.length;

  const accuracy = Number(((correct / totalBlanks) * 100).toFixed(2));

  return {
    questionType: "listening-fib",
    totalBlanks,
    score: correct,
    maxScore: totalBlanks,
    accuracy,
    correct,
    incorrect,
    unanswered,
    spellingMistakes,
    results,
  };
}
