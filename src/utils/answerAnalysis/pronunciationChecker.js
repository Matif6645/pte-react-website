// ==========================================
// UNIVERSAL PRONUNCIATION CHECKER
// ==========================================
//
// Reusable for:
// - Read Aloud
// - Repeat Sentence
// - Describe Image
// - Retell Lecture
// - Answer Short Question
//
// Supports speech recognition transcripts
// and optional acoustic assessment data.
//
// Educational feedback only.
// Does not modify the original PTE score.
//
// ==========================================

import { alignWords, normalizeWord, tokenize } from "./wordAlignment.js";

// ==========================================
// STANDARD ANALYSIS RESULT
// ==========================================

function createResult({
  studentAnswer = "",
  correctAnswer = "",
  category = "wordRecognition",
  errorType,
  message,
  recommendation,
  confidence = "medium",
  studentIndex = null,
  correctIndex = null,
}) {
  return {
    studentAnswer,
    correctAnswer,
    category,
    errorType,
    message,
    recommendation,
    confidence,
    studentIndex,
    correctIndex,

    // Transcript differences do not prove
    // that a word was mispronounced.
    isCorrect: null,
    differences: [],
  };
}

// ==========================================
// VALIDATE NUMERIC VALUES
// ==========================================

function isValidNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

// ==========================================
// ANALYZE SPEECH TRANSCRIPT
// Compare recognized speech against
// the expected spoken sentence.
// ==========================================

export function analyzeSpeechTranscript(transcript, referenceText) {
  const student = String(transcript ?? "").trim();

  const correct = String(referenceText ?? "").trim();

  if (!correct) {
    return {
      isValid: false,
      available: false,
      message: "No reference transcript is configured.",
      results: [],
    };
  }

  const aligned = alignWords(student, correct);

  const results = [];

  let correctWords = 0;
  let substitutedWords = 0;
  let missingWords = 0;
  let extraWords = 0;

  aligned.forEach((word) => {
    // Correctly recognized word.
    if (word.type === "correct") {
      correctWords++;
      return;
    }

    // Missing word.
    if (word.type === "missing") {
      missingWords++;

      results.push(
        createResult({
          ...word,

          category: "missing",

          errorType: "unrecognized_expected_word",

          message: `"${word.correctAnswer}" was not detected in the speech transcript.`,

          recommendation:
            "Replay your recording and check whether this word was spoken clearly.",

          confidence: "medium",
        }),
      );

      return;
    }

    // Extra word.
    if (word.type === "extra") {
      extraWords++;

      results.push(
        createResult({
          ...word,

          category: "extra",

          errorType: "unexpected_spoken_word",

          message: `"${word.studentAnswer}" was detected but is not present in the reference sentence.`,

          recommendation:
            "Practise reproducing the original sentence without adding unnecessary words.",
        }),
      );

      return;
    }

    // Word substitution.
    substitutedWords++;

    results.push(
      createResult({
        ...word,

        category: "wordRecognition",

        errorType: "speech_word_difference",

        message: `Speech recognition detected "${word.studentAnswer}" instead of "${word.correctAnswer}".`,

        recommendation: `Replay your recording and practise saying "${word.correctAnswer}" clearly.`,

        confidence: "medium",
      }),
    );
  });

  const totalWords = tokenize(correct).length;

  // Transcript match percentage.
  // This is NOT a pronunciation score.
  const transcriptAccuracy = totalWords
    ? Math.round((correctWords / totalWords) * 100)
    : null;

  // Word error rate may exceed 100%
  // when many extra words are detected.
  const wordErrorRate = totalWords
    ? Math.round(
        ((substitutedWords + missingWords + extraWords) / totalWords) * 100,
      )
    : null;

  return {
    isValid: true,
    available: true,

    transcript: student,
    referenceText: correct,

    totalWords,
    recognizedWordCount: tokenize(student).length,

    correctWords,
    substitutedWords,
    missingWords,
    extraWords,

    transcriptAccuracy,
    wordErrorRate,

    results,
  };
}

// ==========================================
// RECOGNITION CONFIDENCE ANALYSIS
//
// Supports optional word-level confidence
// values supplied by a speech recognition
// backend.
//
// Low recognition confidence does NOT
// necessarily indicate poor pronunciation.
// ==========================================

export function analyzeRecognitionConfidence(
  wordTimestamps = [],
  threshold = 0.6,
) {
  const words = Array.isArray(wordTimestamps) ? wordTimestamps : [];

  const validThreshold =
    isValidNumber(threshold) && threshold >= 0 && threshold <= 1
      ? threshold
      : 0.6;

  const validWords = words.filter((item) => {
    return (
      item &&
      normalizeWord(item.word) &&
      isValidNumber(item.confidence) &&
      item.confidence >= 0 &&
      item.confidence <= 1
    );
  });

  const lowConfidenceWords = validWords.filter(
    (item) => item.confidence < validThreshold,
  );

  const averageConfidence = validWords.length
    ? Math.round(
        (validWords.reduce((sum, item) => sum + item.confidence, 0) /
          validWords.length) *
          100,
      )
    : null;

  const results = lowConfidenceWords.map((item) => ({
    ...createResult({
      studentAnswer: item.word,

      category: "wordRecognition",

      errorType: "low_recognition_confidence",

      message: `Speech recognition was uncertain about "${item.word}".`,

      recommendation:
        "Replay this part of the recording and check the clarity of the word.",

      confidence: "low",
    }),

    recognitionConfidence: Math.round(item.confidence * 100),

    startTime: isValidNumber(item.start) ? item.start : null,

    endTime: isValidNumber(item.end) ? item.end : null,
  }));

  return {
    available: validWords.length > 0,

    analyzedWords: validWords.length,

    averageConfidence,

    lowConfidenceCount: lowConfidenceWords.length,

    results,
  };
}

// ==========================================
// OPTIONAL ACOUSTIC PRONUNCIATION ANALYSIS
//
// Accepts data from a dedicated acoustic
// or phoneme assessment model.
//
// Expected input:
//
// {
//   model: "local-pronunciation-model",
//   overallScore: 82,
//   words: [
//     {
//       word: "environment",
//       score: 55,
//       expectedPhonemes: [],
//       detectedPhonemes: [],
//       start: 1.2,
//       end: 2.1
//     }
//   ]
// }
//
// Scores must be normalized to 0–100
// by the external assessment model.
//
// ==========================================

export function analyzeAcousticPronunciation(
  acousticData = null,
  threshold = 70,
) {
  if (!acousticData || typeof acousticData !== "object") {
    return {
      available: false,
      overallScore: null,
      assessedWords: 0,
      flaggedWords: 0,
      results: [],

      message: "An acoustic pronunciation model has not been connected.",
    };
  }

  const validThreshold =
    isValidNumber(threshold) && threshold >= 0 && threshold <= 100
      ? threshold
      : 70;

  const words = Array.isArray(acousticData.words) ? acousticData.words : [];

  const validWords = words.filter(
    (item) =>
      item &&
      normalizeWord(item.word) &&
      isValidNumber(item.score) &&
      item.score >= 0 &&
      item.score <= 100,
  );

  const flaggedWords = validWords.filter((item) => item.score < validThreshold);

  const results = flaggedWords.map((item) => ({
    ...createResult({
      studentAnswer: item.word,
      correctAnswer: item.word,

      category: "pronunciation",

      errorType: "possible_pronunciation_issue",

      message: `The acoustic model flagged "${item.word}" for pronunciation practice.`,

      recommendation: `Listen to a clear example of "${item.word}" and practise repeating it.`,

      confidence: "medium",
    }),

    pronunciationScore: Math.round(item.score),

    expectedPhonemes: item.expectedPhonemes || [],

    detectedPhonemes: item.detectedPhonemes || [],

    startTime: isValidNumber(item.start) ? item.start : null,

    endTime: isValidNumber(item.end) ? item.end : null,
  }));

  const suppliedScore = acousticData.overallScore;

  const overallScore =
    isValidNumber(suppliedScore) && suppliedScore >= 0 && suppliedScore <= 100
      ? Math.round(suppliedScore)
      : null;

  return {
    available: overallScore !== null || validWords.length > 0,

    model: acousticData.model || "unknown",

    overallScore,

    assessedWords: validWords.length,

    flaggedWords: flaggedWords.length,

    results,
  };
}

// ==========================================
// PERSONALIZED RECOMMENDATIONS
// ==========================================

function buildRecommendations({
  transcriptAnalysis,
  recognitionAnalysis,
  acousticAnalysis,
}) {
  const recommendations = [];

  if (transcriptAnalysis.missingWords > 0) {
    recommendations.push({
      category: "missing",

      title: "Improve word completeness",

      message: "Read or repeat complete phrases without skipping words.",
    });
  }

  if (transcriptAnalysis.substitutedWords > 0) {
    recommendations.push({
      category: "wordRecognition",

      title: "Improve spoken word accuracy",

      message: "Replay the original audio and compare it with your recording.",
    });
  }

  if (transcriptAnalysis.extraWords > 0) {
    recommendations.push({
      category: "extra",

      title: "Avoid unnecessary additions",

      message:
        "Focus on reproducing the expected words in reference-based speaking tasks.",
    });
  }

  if (recognitionAnalysis.lowConfidenceCount > 0) {
    recommendations.push({
      category: "wordRecognition",

      title: "Review speech clarity",

      message:
        "Replay uncertain words and check your speech clarity, microphone quality and background noise.",
    });
  }

  if (acousticAnalysis.flaggedWords > 0) {
    recommendations.push({
      category: "pronunciation",

      title: "Practise flagged words",

      message:
        "Listen to model pronunciations and practise the flagged words individually.",
    });
  }

  if (!acousticAnalysis.available) {
    recommendations.push({
      category: "system",

      title: "Pronunciation assessment unavailable",

      message:
        "Speech recognition can compare spoken words, but a dedicated acoustic model is required to assess pronunciation.",
    });
  }

  return recommendations;
}

// ==========================================
// MASTER PRONUNCIATION CHECKER
// ==========================================

export function analyzePronunciation({
  questionType = "",

  transcript = "",

  referenceText = "",

  wordTimestamps = [],

  acousticData = null,

  recognitionThreshold = 0.6,

  pronunciationThreshold = 70,
} = {}) {
  const text = String(transcript ?? "").trim();

  // Only exact-reference speaking tasks
  // should compare every word.
  const referenceBasedTasks = ["read-aloud", "repeat-sentence"];

  const requiresExactReference = referenceBasedTasks.includes(questionType);

  // ==========================================
  // TRANSCRIPT ANALYSIS
  // ==========================================

  const transcriptAnalysis = requiresExactReference
    ? analyzeSpeechTranscript(text, referenceText)
    : {
        available: false,
        correctWords: null,
        substitutedWords: 0,
        missingWords: 0,
        extraWords: 0,
        transcriptAccuracy: null,
        wordErrorRate: null,
        results: [],
      };

  // ==========================================
  // RECOGNITION CONFIDENCE
  // ==========================================

  const recognitionAnalysis = analyzeRecognitionConfidence(
    wordTimestamps,
    recognitionThreshold,
  );

  // ==========================================
  // ACOUSTIC PRONUNCIATION ANALYSIS
  // ==========================================

  const acousticAnalysis = analyzeAcousticPronunciation(
    acousticData,
    pronunciationThreshold,
  );

  // ==========================================
  // COMBINE DIAGNOSTIC RESULTS
  // ==========================================

  const results = [
    ...transcriptAnalysis.results,
    ...recognitionAnalysis.results,
    ...acousticAnalysis.results,
  ];

  // ==========================================
  // MISTAKE CATEGORY COUNTS
  // ==========================================

  const mistakeCounts = {
    pronunciation: acousticAnalysis.flaggedWords || 0,

    wordRecognition: transcriptAnalysis.substitutedWords || 0,

    missing: transcriptAnalysis.missingWords || 0,

    extra: transcriptAnalysis.extraWords || 0,
  };

  // ==========================================
  // RECOMMENDATIONS
  // ==========================================

  const recommendations = buildRecommendations({
    transcriptAnalysis,
    recognitionAnalysis,
    acousticAnalysis,
  });

  // ==========================================
  // FINAL PRONUNCIATION RESULT
  // ==========================================

  return {
    isValid: Boolean(text) || acousticAnalysis.available,

    questionType,

    transcript: text,
    referenceText,

    analysisMethod: acousticAnalysis.available
      ? "transcript_and_acoustic"
      : "transcript_only",

    pronunciationAvailable: acousticAnalysis.available,

    pronunciationScore: acousticAnalysis.overallScore,

    transcriptAccuracy: transcriptAnalysis.transcriptAccuracy ?? null,

    wordErrorRate: transcriptAnalysis.wordErrorRate ?? null,

    recognizedWordCount: tokenize(text).length,

    totalFlags: results.length,

    mistakeCounts,

    transcriptAnalysis,
    recognitionAnalysis,
    acousticAnalysis,

    recommendations,
    results,
  };
}
