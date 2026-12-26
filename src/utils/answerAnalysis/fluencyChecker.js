// ==========================================
// UNIVERSAL FLUENCY CHECKER
// ==========================================
//
// Reusable for:
// - Read Aloud
// - Repeat Sentence
// - Describe Image
// - Retell Lecture
//
// Supports transcripts and word timestamps
// from local speech recognition models.
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

import { tokenize } from "./wordAlignment.js";

// ==========================================
// DEFAULT FLUENCY CONFIGURATION
// Diagnostic thresholds, not PTE rules.
// ==========================================

export const FLUENCY_CONFIG = {
  slowSpeech: 100,
  fastSpeech: 190,
  hesitationPause: 0.8,
  longPause: 1.5,
  veryLongPause: 3,
};

// ==========================================
// FILLER WORD KNOWLEDGE BASE
// ==========================================

const FILLER_WORDS = new Set([
  "um",
  "uh",
  "erm",
  "er",
  "umm",
  "uhh",
  "hmm",
  "ah",
]);

const POSSIBLE_FILLER_PHRASES = ["you know", "i mean", "sort of", "kind of"];

// ==========================================
// NORMALIZE SPEECH WORDS
// ==========================================

function normalizeWord(word) {
  return String(word ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

// ==========================================
// VALIDATE NUMERIC VALUES
// ==========================================

function isValidNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function round(value, digits = 2) {
  return Number(value.toFixed(digits));
}

// ==========================================
// STANDARD ANALYSIS RESULT
// ==========================================

function createResult({
  studentAnswer = "",
  errorType,
  message,
  recommendation,
  confidence = "medium",
  startTime = null,
  endTime = null,
}) {
  return {
    category: "fluency",
    errorType,
    studentAnswer,
    correctAnswer: "",
    message,
    recommendation,
    confidence,
    startTime,
    endTime,

    // Educational diagnostic only.
    isCorrect: null,
    differences: [],
  };
}

// ==========================================
// VALIDATE WORD TIMESTAMPS
// ==========================================

function prepareTimestamps(wordTimestamps = [], duration = null) {
  if (!Array.isArray(wordTimestamps)) {
    return [];
  }

  return wordTimestamps
    .filter(
      (item) =>
        item &&
        normalizeWord(item.word) &&
        isValidNumber(item.start) &&
        isValidNumber(item.end) &&
        item.start >= 0 &&
        item.end > item.start &&
        (duration === null || item.end <= duration + 0.1),
    )
    .map((item) => ({
      ...item,
      word: String(item.word),
      start: item.start,
      end: duration === null ? item.end : Math.min(item.end, duration),
    }))
    .filter((item) => item.end > item.start)
    .sort((a, b) => a.start - b.start);
}

// ==========================================
// DETECT FILLER WORDS
// ==========================================

export function detectFillerWords(transcript, wordTimestamps = []) {
  const words = tokenize(transcript).map(normalizeWord).filter(Boolean);

  const results = [];

  // Individual filler words.
  words.forEach((word, index) => {
    if (!FILLER_WORDS.has(word)) return;

    results.push({
      ...createResult({
        studentAnswer: word,

        errorType: "filler_word",

        message: `The filler word "${word}" was detected.`,

        recommendation:
          "Practise speaking in complete phrases. Use natural short pauses instead of unnecessary fillers.",
      }),

      wordIndex: index,
    });
  });

  // Possible conversational filler phrases.
  // These phrases may also be meaningful.
  for (const phrase of POSSIBLE_FILLER_PHRASES) {
    const target = phrase.split(" ");

    for (let i = 0; i <= words.length - target.length; i++) {
      const matched = target.every((word, index) => words[i + index] === word);

      if (!matched) continue;

      results.push({
        ...createResult({
          studentAnswer: phrase,

          errorType: "possible_filler_phrase",

          message: `"${phrase}" may be a conversational filler.`,

          recommendation:
            "Review whether this expression is necessary in your response.",

          confidence: "low",
        }),

        wordIndex: i,
      });

      i += target.length - 1;
    }
  }

  return {
    fillerWordCount: results.filter((item) => item.errorType === "filler_word")
      .length,

    possibleFillerPhraseCount: results.filter(
      (item) => item.errorType === "possible_filler_phrase",
    ).length,

    results,
  };
}

// ==========================================
// DETECT CONSECUTIVE REPEATED WORDS
// Example: the the students
// ==========================================

export function detectSpeechRepetition(transcript) {
  const words = tokenize(transcript).map(normalizeWord).filter(Boolean);

  const results = [];

  for (let i = 0; i < words.length; i++) {
    let end = i + 1;

    while (end < words.length && words[end] === words[i]) {
      end++;
    }

    const occurrences = end - i;

    if (occurrences > 1) {
      results.push({
        ...createResult({
          studentAnswer: words.slice(i, end).join(" "),

          errorType: "repeated_spoken_word",

          message: `"${words[i]}" was repeated ${occurrences} times consecutively.`,

          recommendation:
            "Review whether the repetition was intentional or caused by hesitation.",
        }),

        wordIndex: i,
        occurrences,
        repeatedWords: occurrences - 1,
      });
    }

    i = end - 1;
  }

  return {
    repetitionCount: results.length,

    repeatedWordCount: results.reduce(
      (sum, item) => sum + item.repeatedWords,
      0,
    ),

    results,
  };
}

// ==========================================
// ANALYZE SPEAKING SPEED
// ==========================================

export function analyzeSpeakingSpeed(transcript, durationSeconds) {
  const wordCount = tokenize(transcript)
    .map(normalizeWord)
    .filter(Boolean).length;

  if (!isValidNumber(durationSeconds) || durationSeconds <= 0) {
    return {
      available: false,
      wordCount,
      wordsPerMinute: null,
      status: "unavailable",
      results: [],
    };
  }

  const wordsPerMinute = Math.round((wordCount / durationSeconds) * 60);

  const results = [];
  let status = "typical_range";

  // No recognized words.
  if (!wordCount) {
    status = "no_words_detected";
  }

  // Avoid unreliable speed classifications
  // for very short speaking samples.
  else if (wordCount < 10) {
    status = "short_sample";
  }

  // Possible slow speaking pace.
  else if (wordsPerMinute < FLUENCY_CONFIG.slowSpeech) {
    status = "slow";

    results.push(
      createResult({
        errorType: "slow_speaking_rate",

        message: `Your average speaking rate was ${wordsPerMinute} words per minute.`,

        recommendation:
          "Practise speaking smoothly in meaningful phrases without rushing.",

        confidence: "medium",
      }),
    );
  }

  // Possible fast speaking pace.
  else if (wordsPerMinute > FLUENCY_CONFIG.fastSpeech) {
    status = "fast";

    results.push(
      createResult({
        errorType: "fast_speaking_rate",

        message: `Your average speaking rate was ${wordsPerMinute} words per minute.`,

        recommendation:
          "Maintain a comfortable pace and ensure every word remains clear.",

        confidence: "medium",
      }),
    );
  }

  return {
    available: true,
    wordCount,
    durationSeconds: round(durationSeconds),
    wordsPerMinute,
    status,
    results,
  };
}

// ==========================================
// ANALYZE PAUSES BETWEEN SPOKEN WORDS
// ==========================================

export function analyzeSpeechPauses(wordTimestamps = [], duration = null) {
  const words = prepareTimestamps(wordTimestamps, duration);

  const pauses = [];
  const results = [];

  if (words.length < 2) {
    return {
      available: false,
      hesitationCount: null,
      longPauseCount: null,
      veryLongPauseCount: null,
      totalPauseDuration: null,
      longestPause: null,
      pauses: [],
      results: [],
    };
  }

  let previous = words[0];

  for (let i = 1; i < words.length; i++) {
    const current = words[i];

    const gap = Math.max(0, current.start - previous.end);

    if (gap >= FLUENCY_CONFIG.hesitationPause) {
      let type = "hesitation";

      if (gap >= FLUENCY_CONFIG.veryLongPause) {
        type = "very_long_pause";
      } else if (gap >= FLUENCY_CONFIG.longPause) {
        type = "long_pause";
      }

      pauses.push({
        type,
        duration: round(gap),
        start: previous.end,
        end: current.start,
        previousWord: previous.word,
        nextWord: current.word,
      });

      results.push(
        createResult({
          studentAnswer: `${previous.word} ... ${current.word}`,

          errorType: type,

          message: `A pause of approximately ${round(gap)} seconds was detected.`,

          recommendation:
            "Replay this section and check whether the pause interrupts the natural flow of your sentence.",

          startTime: previous.end,
          endTime: current.start,

          confidence: "medium",
        }),
      );
    }

    // Handle overlapping word timestamps.
    if (current.end > previous.end) {
      previous = current;
    }
  }

  const totalPauseDuration = pauses.reduce(
    (sum, item) => sum + item.duration,
    0,
  );

  return {
    available: true,

    hesitationCount: pauses.filter((item) => item.type === "hesitation").length,

    longPauseCount: pauses.filter((item) => item.type === "long_pause").length,

    veryLongPauseCount: pauses.filter((item) => item.type === "very_long_pause")
      .length,

    totalPauseDuration: round(totalPauseDuration),

    longestPause: pauses.length
      ? Math.max(...pauses.map((item) => item.duration))
      : 0,

    pauses,
    results,
  };
}

// ==========================================
// ESTIMATE SPEECH ACTIVITY
// Merge overlapping word intervals.
//
// These are timestamp-based estimates,
// not direct acoustic measurements.
// ==========================================

export function analyzeSpeechActivity(wordTimestamps = [], duration = null) {
  const words = prepareTimestamps(wordTimestamps, duration);

  if (!words.length) {
    return {
      available: false,
      speakingDuration: null,
      silenceDuration: null,
      speechRatio: null,
      initialSilence: null,
      finalSilence: null,
    };
  }

  const merged = [];

  words.forEach((word) => {
    const last = merged[merged.length - 1];

    if (last && word.start <= last.end) {
      last.end = Math.max(last.end, word.end);
    } else {
      merged.push({
        start: word.start,
        end: word.end,
      });
    }
  });

  const speakingDuration = merged.reduce(
    (sum, item) => sum + item.end - item.start,
    0,
  );

  const validDuration = isValidNumber(duration) && duration > 0;

  const silenceDuration = validDuration
    ? Math.max(0, duration - speakingDuration)
    : null;

  const speechRatio = validDuration
    ? Math.round((speakingDuration / duration) * 100)
    : null;

  const initialSilence = merged[0].start;

  const finalSilence = validDuration
    ? Math.max(0, duration - merged[merged.length - 1].end)
    : null;

  return {
    available: true,

    speakingDuration: round(speakingDuration),

    silenceDuration: silenceDuration === null ? null : round(silenceDuration),

    speechRatio,

    initialSilence: round(initialSilence),

    finalSilence: finalSilence === null ? null : round(finalSilence),
  };
}

// ==========================================
// PERSONALIZED LEARNING RECOMMENDATIONS
// ==========================================

function buildRecommendations({
  speedAnalysis,
  fillerAnalysis,
  repetitionAnalysis,
  pauseAnalysis,
}) {
  const recommendations = [];

  if (speedAnalysis.status === "slow") {
    recommendations.push({
      category: "fluency",
      title: "Improve speaking continuity",
      message:
        "Practise reading complete phrases at a comfortable, consistent pace.",
    });
  }

  if (speedAnalysis.status === "fast") {
    recommendations.push({
      category: "fluency",
      title: "Maintain a natural pace",
      message: "Avoid rushing. Prioritize clear and understandable speech.",
    });
  }

  if (fillerAnalysis.fillerWordCount > 0) {
    recommendations.push({
      category: "fluency",
      title: "Reduce unnecessary fillers",
      message:
        "Prepare your next idea before speaking and use short natural pauses.",
    });
  }

  if (repetitionAnalysis.repetitionCount > 0) {
    recommendations.push({
      category: "fluency",
      title: "Review repeated words",
      message:
        "Practise speaking in short meaningful chunks to reduce unnecessary restarts.",
    });
  }

  if (
    pauseAnalysis.longPauseCount > 0 ||
    pauseAnalysis.veryLongPauseCount > 0
  ) {
    recommendations.push({
      category: "fluency",
      title: "Improve speech flow",
      message:
        "Practise connecting words within phrases while retaining natural breathing pauses.",
    });
  }

  return recommendations;
}

// ==========================================
// MASTER FLUENCY ANALYZER
// ==========================================

export function analyzeFluency({
  questionType = "",
  transcript = "",
  wordTimestamps = [],
  durationSeconds = null,
} = {}) {
  const text = String(transcript ?? "").trim();

  const duration =
    isValidNumber(durationSeconds) && durationSeconds > 0
      ? durationSeconds
      : null;

  const timestamps = prepareTimestamps(wordTimestamps, duration);

  // ==========================================
  // RUN INDIVIDUAL ANALYSIS ENGINES
  // ==========================================

  const speedAnalysis = analyzeSpeakingSpeed(text, duration);

  const fillerAnalysis = detectFillerWords(text, timestamps);

  const repetitionAnalysis = detectSpeechRepetition(text);

  const pauseAnalysis = analyzeSpeechPauses(timestamps, duration);

  const activityAnalysis = analyzeSpeechActivity(timestamps, duration);

  // ==========================================
  // COMBINE DIAGNOSTIC RESULTS
  // ==========================================

  const results = [
    ...speedAnalysis.results,
    ...fillerAnalysis.results,
    ...repetitionAnalysis.results,
    ...pauseAnalysis.results,
  ];

  // ==========================================
  // MISTAKE CATEGORY COUNTS
  // These are diagnostic flags.
  // ==========================================

  const mistakeCounts = {
    fillerWords: fillerAnalysis.fillerWordCount,

    possibleFillerPhrases: fillerAnalysis.possibleFillerPhraseCount,

    repetition: repetitionAnalysis.repetitionCount,

    hesitation: pauseAnalysis.hesitationCount,

    longPauses: pauseAnalysis.longPauseCount,

    veryLongPauses: pauseAnalysis.veryLongPauseCount,

    speakingRate: speedAnalysis.results.length,
  };

  // ==========================================
  // LEARNING RECOMMENDATIONS
  // ==========================================

  const recommendations = buildRecommendations({
    speedAnalysis,
    fillerAnalysis,
    repetitionAnalysis,
    pauseAnalysis,
  });

  // ==========================================
  // FINAL FLUENCY ANALYSIS RESULT
  // ==========================================

  return {
    isValid: Boolean(text) || timestamps.length > 0,

    questionType,
    transcript: text,

    analysisMethod:
      timestamps.length > 0 ? "transcript_and_timestamps" : "transcript_only",

    timingAvailable: timestamps.length > 0,

    durationSeconds: duration,

    wordCount: speedAnalysis.wordCount,

    wordsPerMinute: speedAnalysis.wordsPerMinute,

    speakingRate: speedAnalysis.status,

    fillerWordCount: fillerAnalysis.fillerWordCount,

    repetitionCount: repetitionAnalysis.repetitionCount,

    hesitationCount: pauseAnalysis.hesitationCount,

    longPauseCount: pauseAnalysis.longPauseCount,

    veryLongPauseCount: pauseAnalysis.veryLongPauseCount,

    longestPause: pauseAnalysis.longestPause,

    speakingDuration: activityAnalysis.speakingDuration,

    silenceDuration: activityAnalysis.silenceDuration,

    speechRatio: activityAnalysis.speechRatio,

    // No fabricated PTE fluency score.
    fluencyScore: null,

    totalFlags: results.length,

    mistakeCounts,

    speedAnalysis,
    fillerAnalysis,
    repetitionAnalysis,
    pauseAnalysis,
    activityAnalysis,

    recommendations,
    results,
  };
}
