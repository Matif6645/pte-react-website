import {
  buildBaseQuestion,
  buildAudioProperties,
  buildOptions,
  splitLines,
  splitComma,
} from "./questionHelpers.js";

// ============================================
// LISTENING QUESTION MAPPER
// Supports all eight PTE Listening question types.
// ============================================

// ============================================
// FILL IN THE BLANKS HELPER
// Passage uses ___ for missing words.
// ============================================

function parseFibSegments(passage, answers) {
  const parts = String(passage || "").split(/___+/);

  const segments = [];

  parts.forEach((text, index) => {
    if (text) {
      segments.push({
        type: "text",
        value: text,
      });
    }

    if (index < parts.length - 1) {
      segments.push({
        type: "blank",
        answer: answers[index] || "",
      });
    }
  });

  if (!segments.length) {
    return [
      {
        type: "text",
        value: "Type the missing words: ",
      },
      {
        type: "blank",
        answer: answers[0] || "answer",
      },
    ];
  }

  return segments;
}

// ============================================
// HIGHLIGHT INCORRECT WORDS HELPER
// Format: {{wrong|correct}}
// ============================================

function parseHiwWords(passage) {
  const raw = String(passage || "").trim();

  if (!raw) {
    return [
      {
        id: 0,
        text: "Transcript",
        isWrong: false,
        correct: "",
      },
    ];
  }

  const tokens = [];

  const re = /\{\{([^|}]+)\|([^}]+)\}\}|(\S+)/g;

  let match;
  let id = 0;

  while ((match = re.exec(raw)) !== null) {
    if (match[1] != null) {
      tokens.push({
        id: id++,
        text: match[1],
        isWrong: true,
        correct: match[2],
      });
    } else {
      tokens.push({
        id: id++,
        text: match[3],
        isWrong: false,
        correct: "",
      });
    }
  }

  return tokens;
}

// ============================================
// MAIN LISTENING QUESTION MAPPER
// Converts Supabase questions into the format
// expected by student practice components.
// ============================================

export function mapListeningQuestion(adminQ, typeId) {
  // Common question properties.

  const base = buildBaseQuestion(adminQ);

  // Audio URL, private storage path,
  // transcript and answer explanation.

  const audio = buildAudioProperties(adminQ);

  // ==========================================
  // 1. SUMMARIZE SPOKEN TEXT (SST)
  // ==========================================

  if (typeId === "listening-sst") {
    return {
      ...base,
      ...audio,

      questionText:
        adminQ.questionText ||
        "You will hear a short lecture. Write a summary for a fellow student who was not present. You should write 50–70 words.",
    };
  }

  // ==========================================
  // 2. MULTIPLE CHOICE — MULTIPLE ANSWERS
  //
  // Supports:
  // - Supabase database questions
  // - Private Supabase audio storage
  // - JSONB multiple correct answers
  // - Audio transcripts
  // - Answer explanations
  // - Categories and subcategories
  // ==========================================

  if (typeId === "listening-mcq-multiple") {
    const payload = adminQ.payload || {};

    // ========================================
    // NORMALISE MULTIPLE CORRECT ANSWERS
    // Supports camelCase, snake_case and payload.
    // ========================================

    const rawAnswers =
      adminQ.correctAnswers ??
      adminQ.correct_answers ??
      payload.correctAnswers ??
      [];

    let answerValues = rawAnswers;

    // Support JSON arrays stored as strings.

    if (typeof answerValues === "string") {
      try {
        const parsed = JSON.parse(answerValues);

        answerValues = Array.isArray(parsed)
          ? parsed
          : splitComma(answerValues);
      } catch {
        answerValues = splitComma(answerValues);
      }
    }

    const answers = (Array.isArray(answerValues) ? answerValues : [])
      .map((answer) => String(answer).trim().toUpperCase())
      .filter((answer) => /^[A-F]$/.test(answer));

    // ========================================
    // NORMALISE ANSWER OPTION FIELDS
    // Supports camelCase and database snake_case.
    // ========================================

    const normalisedQuestion = {
      ...adminQ,

      optionA: adminQ.optionA || adminQ.option_a || payload.optionA || "",

      optionB: adminQ.optionB || adminQ.option_b || payload.optionB || "",

      optionC: adminQ.optionC || adminQ.option_c || payload.optionC || "",

      optionD: adminQ.optionD || adminQ.option_d || payload.optionD || "",

      optionE: adminQ.optionE || adminQ.option_e || payload.optionE || "",

      optionF: adminQ.optionF || adminQ.option_f || payload.optionF || "",
    };

    // Build answer options and remove empty choices.

    const options = buildOptions(normalisedQuestion, true).filter((option) =>
      String(option.text || "").trim(),
    );

    // Remove duplicate answer IDs.

    const correctAnswers = [...new Set(answers)];

    // Warn if the database answer key is incomplete.

    if (
      correctAnswers.length === 0 ||
      correctAnswers.some(
        (answer) => !options.some((option) => option.id === answer),
      )
    ) {
      console.warn("Invalid MCMA answer key:", adminQ.id, adminQ.title);
    }

    // ========================================
    // RETURN COMPLETE MCMA QUESTION
    // ========================================

    return {
      ...base,
      ...audio,

      // Existing audio URL, if available.

      audioUrl:
        audio.audioUrl ||
        adminQ.audioUrl ||
        adminQ.audio_url ||
        payload.audioUrl ||
        "",

      // Private Supabase Storage path.

      audioPath:
        audio.audioPath ||
        adminQ.audioPath ||
        adminQ.audio_path ||
        payload.audioPath ||
        "",

      // Complete recording transcript.

      transcript:
        audio.transcript || adminQ.transcript || payload.transcript || "",

      // Explanation displayed after checking answers.

      explanation:
        audio.explanation || adminQ.explanation || payload.explanation || "",

      // Dynamic category and subcategory.

      subcategory:
        base.subcategory || adminQ.subcategory || payload.subcategory || "",

      // Optional passage information.

      passage: splitLines(adminQ.passage || payload.passage || ""),

      // Main listening question.

      questionText:
        adminQ.questionText ||
        adminQ.question_text ||
        payload.questionText ||
        "Listen to the recording and select all correct answers.",

      // Multiple answer options.

      options,

      // Correct answers from database.

      correctAnswers,

      // Preserve additional database information.

      payload,
    };
  }

  // ==========================================
  // 3. FILL IN THE BLANKS (FIB)
  // ==========================================

  if (typeId === "listening-fib") {
    const answers = splitComma(adminQ.correctAnswers);

    return {
      ...base,
      ...audio,

      questionText:
        adminQ.questionText ||
        "Listen to the recording and type the missing words in the blanks.",

      segments: parseFibSegments(adminQ.passage, answers),
    };
  }

  // ==========================================
  // 4. HIGHLIGHT CORRECT SUMMARY (HCS)
  // ==========================================

  if (typeId === "listening-hcs") {
    return {
      ...base,
      ...audio,

      passage: splitLines(adminQ.passage).length
        ? splitLines(adminQ.passage)
        : ["Passage not added yet."],

      prompt: adminQ.passage || "",

      questionText:
        adminQ.questionText ||
        "Click on the paragraph that best relates to the recording.",

      options: buildOptions(adminQ),

      correctAnswer: adminQ.correctAnswer || "A",
    };
  }

  // ==========================================
  // 5. MULTIPLE CHOICE — SINGLE ANSWER
  //
  // Supports:
  // - Private Supabase audio storage
  // - Audio transcripts
  // - Answer explanations
  // - Categories and subcategories
  // ==========================================

  if (typeId === "listening-mcq-single") {
    return {
      ...base,
      ...audio,

      passage: splitLines(adminQ.passage).length
        ? splitLines(adminQ.passage)
        : ["Passage not added yet."],

      prompt: adminQ.passage || "",

      questionText:
        adminQ.questionText ||
        "Listen to the recording and choose the correct answer.",

      options: buildOptions(adminQ),

      correctAnswer: adminQ.correctAnswer || "A",
    };
  }

  // ==========================================
  // 6. SELECT MISSING WORD (SMW)
  // ==========================================

  if (typeId === "listening-smw") {
    return {
      ...base,
      ...audio,

      passage: splitLines(adminQ.passage).length
        ? splitLines(adminQ.passage)
        : ["Passage not added yet."],

      prompt: adminQ.passage || "",

      questionText:
        adminQ.questionText ||
        "At the end of the recording the last word is replaced by a beep. Select the correct option.",

      options: buildOptions(adminQ),

      correctAnswer: adminQ.correctAnswer || "A",
    };
  }

  // ==========================================
  // 7. HIGHLIGHT INCORRECT WORDS (HIW)
  // ==========================================

  if (typeId === "listening-hiw") {
    return {
      ...base,
      ...audio,

      questionText:
        adminQ.questionText ||
        "Listen to the recording and click on the words in the transcript that are different from what the speaker says.",

      words: parseHiwWords(adminQ.passage),
    };
  }

  // ==========================================
  // 8. WRITE FROM DICTATION (WFD)
  //
  // DATABASE QUESTION BANK — 1,377 QUESTIONS
  //
  // Supports:
  // - One-word question titles
  // - Original question source IDs
  // - Private Supabase audio storage
  // - Original recording transcripts
  // - Correct sentence for word-based scoring
  // - Dynamic categories and difficulty
  //
  // Storage bucket: pte-audio
  // Storage folder: listening/WFD/
  //
  // IMPORTANT:
  // Storage paths are case-sensitive.
  // Do not convert WFD to lowercase.
  // ==========================================

  if (typeId === "listening-wfd") {
    const payload = adminQ.payload || {};

    // ========================================
    // ORIGINAL RECORDING TRANSCRIPT
    // ========================================

    const transcript = String(
      adminQ.transcript || payload.transcript || audio.transcript || "",
    ).trim();

    // ========================================
    // CORRECT ANSWER
    //
    // Database correct_answer takes priority.
    // Never use questionText as the answer,
    // because it may contain instructions.
    // ========================================

    const answer =
      [
        adminQ.correctAnswer,
        adminQ.correct_answer,
        payload.correctAnswer,
        payload.correct_answer,
        payload.answer,
        transcript,
        adminQ.passage,
      ]
        .filter((value) => typeof value === "string")
        .map((value) => value.trim())
        .find((value) => value && value !== "A") || "";

    // ========================================
    // ORIGINAL SOURCE QUESTION ID
    //
    // This ID matches the original audio file.
    // Do not confuse it with the database ID.
    // ========================================

    const sourceId =
      adminQ.sourceId ??
      adminQ.source_id ??
      payload.sourceId ??
      payload.source_id ??
      null;

    // ========================================
    // PRIVATE AUDIO STORAGE PATH
    //
    // Use the exact path stored in Supabase.
    // Do not generate paths from question titles
    // or automatically assigned database IDs.
    // ========================================

    const audioPath = String(
      adminQ.audioPath ||
        adminQ.audio_path ||
        payload.audioPath ||
        payload.audio_path ||
        audio.audioPath ||
        "",
    ).trim();

    // ========================================
    // EXISTING AUDIO URL
    //
    // Retained for compatibility with questions
    // that already have an accessible audio URL.
    // Private storage uses signed URLs in JSX.
    // ========================================

    const audioUrl = String(
      adminQ.audioUrl ||
        adminQ.audio_url ||
        payload.audioUrl ||
        audio.audioUrl ||
        "",
    ).trim();

    // ========================================
    // QUESTION VALIDATION
    // ========================================

    if (!answer) {
      console.warn(
        "WFD question has no correct answer:",
        adminQ.id,
        adminQ.title,
      );

      return null;
    }

    if (!audioPath && !audioUrl) {
      console.warn("WFD question has no audio:", adminQ.id, adminQ.title);

      return null;
    }

    // ========================================
    // RETURN COMPLETE WFD QUESTION
    // ========================================

    return {
      ...base,
      ...audio,

      // Preserve database ID for student attempts.

      databaseId: adminQ.id,

      // Preserve original question bank ID.

      sourceId,

      // One-word title from database.

      title: adminQ.title || base.title || "UNTITLED",

      // Category and subcategory.

      category: adminQ.category || base.category || "SCIENCE",

      subcategory:
        adminQ.subcategory || payload.subcategory || base.subcategory || "",

      // Question difficulty.

      difficulty: adminQ.difficulty || base.difficulty || "Easy",

      // Question time.

      time: adminQ.time || base.time || "00:20",

      // Exact private storage path.

      audioPath,

      // Existing audio URL, if available.

      audioUrl,

      // Storage bucket.

      audioBucket: "pte-audio",

      // Original recording transcript.

      transcript: transcript || answer,

      // Correct sentence for existing scoring.

      answer,

      // Additional compatibility field.

      correctAnswer: answer,

      // Student instructions.

      questionText:
        adminQ.questionText ||
        adminQ.question_text ||
        payload.questionText ||
        "Listen to the sentence and type exactly what you hear.",

      // Original audio filename.

      filename:
        adminQ.filename || payload.filename || audioPath.split("/").pop() || "",

      // Original recording voice.

      voice: adminQ.voice || payload.voice || "",

      // Question bank identifier.

      bank: adminQ.bank || payload.bank || "",

      // Preserve additional database information.

      payload: {
        ...payload,
        sourceId,
        audioPath,
        transcript: transcript || answer,
        correctAnswer: answer,
      },
    };
  }

  // ==========================================
  // UNSUPPORTED LISTENING QUESTION TYPE
  // ==========================================

  console.warn("Unsupported listening question type:", typeId);

  return base;
}
