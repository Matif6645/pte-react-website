import { getQuestionsByType } from "./questionStore";
import { mapListeningQuestion } from "./questionMappers/listeningQuestions.js";

// ============================================
// HELPER FUNCTIONS
// ============================================

function splitLines(text) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitComma(text) {
  if (Array.isArray(text)) {
    return text.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(text || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildOptions(adminQ, withE = false) {
  const options = [
    { id: "A", text: adminQ.optionA || "Option A" },
    { id: "B", text: adminQ.optionB || "Option B" },
    { id: "C", text: adminQ.optionC || "Option C" },
    { id: "D", text: adminQ.optionD || "Option D" },
  ];

  if (withE && adminQ.optionE) {
    options.push({
      id: "E",
      text: adminQ.optionE,
    });
  }

  return options;
}

// ============================================
// DROPDOWN QUESTION HELPERS
// ============================================

// Convert a passage containing ___ into
// text and dropdown blank segments.
//
// Example:
// "Plants need ___ and ___ to grow."
//
// Each blank receives its own dropdown options.

function buildDropdownSegments(passage, optionsByBlank) {
  const parts = String(passage || "").split(/___+/);

  const segments = [];

  parts.forEach((part, index) => {
    segments.push({
      type: "text",
      value: part,
    });

    if (index < parts.length - 1) {
      segments.push({
        type: "blank",
        options: optionsByBlank[index] || [],
      });
    }
  });

  return segments;
}

// ============================================
// DROPDOWN VALIDATION
// Ensure the number of blanks matches
// the number of correct answers.
// ============================================

function validateDropdownQuestion(segments, answers) {
  if (!Array.isArray(segments)) {
    return false;
  }

  if (!Array.isArray(answers)) {
    return false;
  }

  const blanks = segments.filter((segment) => segment.type === "blank");

  if (blanks.length === 0) {
    return false;
  }

  if (blanks.length !== answers.length) {
    return false;
  }

  return blanks.every((blank, index) => {
    return (
      Array.isArray(blank.options) &&
      blank.options.length > 0 &&
      blank.options.includes(answers[index])
    );
  });
}

// ============================================
// BUILD DROPDOWN QUESTION
// Supports existing segments from Supabase,
// or passages using ___ placeholders.
// ============================================

function buildDropdownQuestion(adminQ, base) {
  const answers = splitComma(adminQ.correctAnswers);

  // ------------------------------------------
  // FORMAT 1: Existing segments in JSONB
  // ------------------------------------------

  if (Array.isArray(adminQ.segments) && adminQ.segments.length > 0) {
    const segments = adminQ.segments;

    if (!validateDropdownQuestion(segments, answers)) {
      console.warn("Invalid Dropdown question:", adminQ.id);

      return null;
    }

    return {
      ...base,
      blanks: answers.length,
      segments,
      correctAnswers: answers,
    };
  }

  // ------------------------------------------
  // FORMAT 2: Passage with ___ placeholders
  // ------------------------------------------

  const passage = String(adminQ.passage || "");

  const blankCount = (passage.match(/___+/g) || []).length;

  if (blankCount === 0 || blankCount !== answers.length) {
    console.warn("Dropdown passage or answers are invalid:", adminQ.id);

    return null;
  }

  // wordBank can contain a common list of
  // dropdown choices for every blank.

  const wordBank = splitComma(adminQ.wordBank);

  // Optional: different choices for each blank.
  // Example:
  // [
  //   ["more", "less", "equal"],
  //   ["same", "opposite", "both"]
  // ]

  const optionsByBlank = Array.isArray(adminQ.optionsByBlank)
    ? adminQ.optionsByBlank.map(splitComma)
    : answers.map((answer) => {
        const options = [...wordBank];

        if (!options.includes(answer)) {
          options.push(answer);
        }

        return options;
      });

  const segments = buildDropdownSegments(passage, optionsByBlank);

  if (!validateDropdownQuestion(segments, answers)) {
    console.warn("Invalid Dropdown options:", adminQ.id);

    return null;
  }

  return {
    ...base,
    blanks: answers.length,
    segments,
    correctAnswers: answers,
  };
}

// ============================================
// CONVERT ADMIN QUESTION TO STUDENT FORMAT
// ============================================

function mapToPractice(adminQ, typeId) {
  // ==========================================
  // LISTENING — DEDICATED QUESTION MAPPER
  //
  // All eight Listening question types are
  // handled by listeningQuestions.js.
  //
  // WFD includes:
  // - Original transcript
  // - Correct sentence
  // - Private Supabase audio path
  // - Original source question ID
  // - Category and difficulty
  // ==========================================

  if (typeId.startsWith("listening-")) {
    return mapListeningQuestion(adminQ, typeId);
  }

  // ==========================================
  // COMMON QUESTION PROPERTIES
  // Reading, Writing and Speaking.
  // ==========================================

  const base = {
    // Prefix prevents collisions with sample IDs.

    id: `admin-${adminQ.id}`,

    title: adminQ.title || "UNTITLED",

    difficulty: adminQ.difficulty || "Easy",

    time: adminQ.time || "00:20",

    category: adminQ.category || "SCIENCE & TECHNOLOGY",

    fromAdmin: true,
  };

  // ==========================================
  // READING: FILL IN THE BLANKS DROPDOWN
  // ==========================================

  if (typeId === "fill-blanks-dropdown") {
    return buildDropdownQuestion(adminQ, base);
  }

  // ==========================================
  // READING: MULTIPLE CHOICE SINGLE ANSWER
  // ==========================================

  if (typeId === "mcq-single") {
    const defaultText = "Choose the correct answer.";

    return {
      ...base,

      audioUrl: adminQ.audioUrl || "",

      passage: splitLines(adminQ.passage).length
        ? splitLines(adminQ.passage)
        : ["Passage not added yet."],

      questionText: adminQ.questionText || defaultText,

      prompt: adminQ.passage || "",

      options: buildOptions(adminQ),

      correctAnswer: adminQ.correctAnswer || "A",
    };
  }

  // ==========================================
  // READING: MULTIPLE CHOICE MULTIPLE ANSWERS
  // ==========================================

  if (typeId === "mcq-multiple") {
    return {
      ...base,

      audioUrl: adminQ.audioUrl || "",

      passage: splitLines(adminQ.passage).length
        ? splitLines(adminQ.passage)
        : ["Passage not added yet."],

      questionText: adminQ.questionText || "Select all correct answers.",

      prompt: adminQ.passage || "",

      options: buildOptions(adminQ, true),

      correctAnswers: splitComma(adminQ.correctAnswers).length
        ? splitComma(adminQ.correctAnswers)
        : ["A"],
    };
  }

  // ==========================================
  // READING: REORDER PARAGRAPHS
  // ==========================================

  if (typeId === "reorder-paragraphs") {
    const lines = splitLines(adminQ.paragraphs);

    const paragraphsList = (
      lines.length ? lines : ["Paragraph 1", "Paragraph 2"]
    ).map((text, index) => ({
      id: String.fromCharCode(65 + index),
      text,
    }));

    return {
      ...base,

      paragraphs: paragraphsList.length,

      correctOrder: paragraphsList.map((paragraph) => paragraph.id),

      paragraphsList,
    };
  }

  // ==========================================
  // WRITING: WRITE ESSAY
  // ==========================================

  if (typeId === "write-essay") {
    return {
      ...base,

      prompt:
        adminQ.passage?.trim() ||
        adminQ.questionText?.trim() ||
        "Write an essay on the given topic.",

      questionText:
        adminQ.questionText ||
        "You will have 20 minutes to plan, write and revise an essay about the topic below. Your response will be judged on how well you develop a position, organize your ideas, present supporting details, and control the elements of standard written English. You should write 200–300 words.",

      minWords: 200,

      maxWords: 300,
    };
  }

  // ==========================================
  // WRITING: SUMMARIZE WRITTEN TEXT
  // ==========================================

  if (typeId === "summarize-written-text") {
    return {
      ...base,

      passage: adminQ.passage || "",

      questionText:
        adminQ.questionText ||
        "Read the passage below and summarize it using one sentence. You should write 5–75 words.",

      minWords: 5,

      maxWords: 75,
    };
  }

  // ==========================================
  // READING: FILL IN THE BLANKS DRAG & DROP
  // ==========================================

  if (typeId === "fill-blanks-drag") {
    const answers = splitComma(adminQ.correctAnswers).length
      ? splitComma(adminQ.correctAnswers)
      : splitComma(adminQ.wordBank).slice(0, 3);

    const wordBank = splitComma(adminQ.wordBank).length
      ? splitComma(adminQ.wordBank)
      : [...answers, "option", "choice"];

    const passageText = adminQ.passage || "Complete the blanks below:";

    // Use existing segments when available.
    // Otherwise construct blanks from passage.

    let segments;

    if (Array.isArray(adminQ.segments) && adminQ.segments.length > 0) {
      segments = adminQ.segments;
    } else if (/___+/.test(passageText)) {
      const parts = passageText.split(/___+/);

      segments = [];

      parts.forEach((part, index) => {
        segments.push({
          type: "text",
          value: part,
        });

        if (index < parts.length - 1) {
          segments.push({
            type: "blank",
          });
        }
      });
    } else {
      // Preserve the original fallback format.

      segments = [
        {
          type: "text",
          value: `${passageText} `,
        },
      ];

      answers.forEach((answer, index) => {
        segments.push({
          type: "blank",
        });

        if (index < answers.length - 1) {
          segments.push({
            type: "text",
            value: " ",
          });
        }
      });
    }

    return {
      ...base,

      blanks: answers.length || 1,

      segments,

      wordBank,

      correctAnswers: answers.length ? answers : ["answer"],
    };
  }

  // ==========================================
  // DEFAULT QUESTION FORMAT
  // ==========================================

  return base;
}

// ============================================
// LOAD QUESTIONS FROM SUPABASE
//
// Loads only the requested question type.
//
// DATABASE-ONLY QUESTION BANKS:
//
// 1. Listening MCMA
// 2. Write from Dictation (WFD)
//
// These question types use:
// - Database questions only.
// - No hardcoded questions.
// - No sample question fallback.
// - Database errors passed to the component.
//
// WFD supports all 1,377 imported questions
// through questionStore.js pagination.
//
// Other question types:
// - Preserve existing behaviour.
// ============================================

export async function getMergedQuestions(typeId, defaultQuestions = []) {
  // ==========================================
  // DATABASE-ONLY QUESTION TYPES
  //
  // Add other question types here when their
  // complete database banks are ready.
  // ==========================================

  const databaseOnlyTypes = ["listening-mcq-multiple", "listening-wfd"];

  const databaseOnly = databaseOnlyTypes.includes(typeId);

  try {
    // ========================================
    // FETCH QUESTIONS FROM SUPABASE
    //
    // getQuestionsByType uses pagination
    // to retrieve the complete question bank.
    // ========================================

    const list = await getQuestionsByType(typeId);

    const adminList = Array.isArray(list) ? list : [];

    // ========================================
    // MAP DATABASE QUESTIONS
    //
    // Convert questions into the format
    // expected by student components.
    // ========================================

    const adminMapped = adminList
      .map((question) => mapToPractice(question, typeId))
      .filter(Boolean);

    // ========================================
    // DATABASE-ONLY MODE
    //
    // Do not include hardcoded questions.
    // MCMA and WFD use Supabase only.
    // ========================================

    if (databaseOnly) {
      // Display loading information in the
      // browser developer console.

      console.info(`[${typeId}] Database questions: ${adminList.length}`);

      console.info(
        `[${typeId}] Valid practice questions: ${adminMapped.length}`,
      );

      // Warn if invalid records were removed.

      if (adminMapped.length !== adminList.length) {
        console.warn(
          `[${typeId}] ${
            adminList.length - adminMapped.length
          } invalid questions were excluded.`,
        );
      }

      return adminMapped;
    }

    // ========================================
    // EXISTING QUESTION TYPES
    //
    // Preserve default questions while other
    // question banks are under development.
    // ========================================

    return [...defaultQuestions, ...adminMapped];
  } catch (error) {
    console.error("getMergedQuestions error:", error);

    // ========================================
    // DATABASE-ONLY ERROR HANDLING
    //
    // Allow the practice component to display
    // the actual database loading error.
    //
    // Do not show sample questions if the
    // WFD or MCMA database request fails.
    // ========================================

    if (databaseOnly) {
      throw error;
    }

    // ========================================
    // EXISTING FALLBACK BEHAVIOUR
    // Preserve functionality for other types.
    // ========================================

    return defaultQuestions;
  }
}
