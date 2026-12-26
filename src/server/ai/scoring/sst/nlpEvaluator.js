import { analyzeQuestion } from "../../../../utils/answerAnalysis/answerAnalyzer.js";

import { scoreForm } from "./sstRubric.js";

// ==========================================
// LOCAL NLP EVALUATOR - SST
// ==========================================

export async function evaluateSSTWithNLP({
  studentAnswer = "",
  referenceText = "",
  keyPoints = [],
} = {}) {
  const startedAt = Date.now();

  const text = String(studentAnswer ?? "").trim();

  if (!text) {
    throw new Error("Student answer is required.");
  }

  const form = scoreForm(text);

  const analysis = await analyzeQuestion({
    questionType: "listening-sst",

    studentAnswer: text,

    referenceText,

    keyPoints,

    useLanguageTool: true,

    languageToolOptions: {
      endpoint:
        process.env.LANGUAGETOOL_URL || "http://127.0.0.1:8081/v2/check",

      language: "en-AU",

      timeout: 30000,
    },
  });

  const languageTool = analysis.sections?.languageTool;

  const results = analysis.results || [];

  const grammarIssues = results.filter((item) => item.category === "grammar");

  const spellingIssues = results.filter((item) => item.category === "spelling");

  const vocabularyIssues = results.filter(
    (item) => item.category === "vocabulary",
  );

  const punctuationIssues = results.filter(
    (item) => item.category === "punctuation",
  );

  const languageAvailable = languageTool?.available === true;

  return {
    success: analysis.isValid === true,

    provider: "local-nlp",

    engine: "PTE NLP Engine",

    version: "1.0.0",

    questionType: "listening-sst",

    status: languageAvailable
      ? languageTool.incompleteResults
        ? "partial"
        : "completed"
      : "degraded",

    // Deterministic form evaluation
    form: {
      score: form.score,
      maximum: form.maximum,
      wordCount: form.wordCount,
      feedback: form.feedback,
      validForm: form.validForm,
    },

    // Content diagnostics, not final marks
    content: {
      analysisMethod: analysis.sections?.content?.analysisMethod || null,

      keywordCoverage: analysis.sections?.content?.keywordCoverage ?? null,

      semanticAnalysisAvailable:
        analysis.sections?.content?.semanticAnalysisAvailable === true,

      details: analysis.sections?.content || null,

      score: null,
    },

    grammar: {
      available: languageAvailable,
      totalFlags: grammarIssues.length,
      issues: grammarIssues,
      score: null,
    },

    spelling: {
      available: languageAvailable,
      totalFlags: spellingIssues.length,
      issues: spellingIssues,
      score: null,
    },

    vocabulary: {
      totalFlags: vocabularyIssues.length,
      issues: vocabularyIssues,
      score: null,
    },

    punctuation: {
      totalFlags: punctuationIssues.length,
      issues: punctuationIssues,
    },

    diagnostics: {
      totalMistakes: analysis.totalMistakes,

      totalPossibleIssues: analysis.totalPossibleIssues,

      totalFlags: analysis.totalFlags,

      mistakeCounts: analysis.mistakeCounts,

      possibleIssueCounts: analysis.possibleIssueCounts,

      engineStatus: analysis.engineStatus,
    },

    recommendations: analysis.recommendations,

    results,

    usage: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    },

    executionTimeMs: Date.now() - startedAt,

    requiresValidation: true,

    affectsOriginalScore: false,
  };
}
