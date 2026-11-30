import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

import { processExistingTimestamps } from "../masterListeningAI.js";

// ==========================================
// FILE AND FOLDER CONFIGURATION
// ==========================================

const BASE_DIR = path.join(os.homedir(), "KokoroTTS", "listening", "fib");

const QUESTIONS_FILE = path.join(BASE_DIR, "Listening_FIB_121_Speakers.json");

// Use repaired Whisper timestamps
const TIMESTAMP_DIR = path.join(BASE_DIR, "timestamps_repaired");

// Preserve original alignment results
const OUTPUT_DIR = path.join(BASE_DIR, "aligned_repaired");

// Existing timestamp repair report
const REPAIR_REPORT_FILE = path.join(BASE_DIR, "FIB_Repair_Report.json");

// ==========================================
// BATCH ALIGNMENT ENGINE
// ==========================================

async function alignFIBBatch() {
  await fs.mkdir(OUTPUT_DIR, {
    recursive: true,
  });

  const raw = await fs.readFile(QUESTIONS_FILE, "utf8");

  const source = JSON.parse(raw.replace(/^\uFEFF/, ""));

  const questions = Array.isArray(source) ? source : source.questions;

  if (!Array.isArray(questions)) {
    throw new Error("Invalid question file structure.");
  }

  // ==========================================
  // LOAD TIMESTAMP REPAIR REPORT
  // ==========================================

  const repairRaw = await fs.readFile(REPAIR_REPORT_FILE, "utf8");

  const repairReport = JSON.parse(repairRaw.replace(/^\uFEFF/, ""));

  if (!Array.isArray(repairReport.completedFiles)) {
    throw new Error("Invalid repair report structure.");
  }

  const repairMap = new Map(
    repairReport.completedFiles.map((item) => [item.filename, item]),
  );

  const completed = [];
  const failed = [];
  const review = [];

  console.log("\nMASTER LISTENING AI");
  console.log("FIB Repaired Batch Alignment");
  console.log(`Total questions: ${questions.length}`);
  console.log(`Repair records: ${repairMap.size}\n`);

  // ==========================================
  // PROCESS EACH QUESTION
  // ==========================================

  for (const [index, question] of questions.entries()) {
    const progress = `[${index + 1}/${questions.length}]`;

    try {
      if (!question.audio_filename || !question.transcript) {
        throw new Error("Missing audio filename or transcript.");
      }

      const audioName = path.parse(question.audio_filename).name;

      const timestampFilename = `${audioName}.json`;

      const timestampPath = path.join(TIMESTAMP_DIR, timestampFilename);

      // Retrieve repair history for this question
      const repairInfo = repairMap.get(timestampFilename);

      if (!repairInfo) {
        throw new Error("Timestamp repair record not found.");
      }

      // ==========================================
      // ALIGN REPAIRED TIMESTAMPS
      // ==========================================

      const result = await processExistingTimestamps({
        timestampPath,
        transcript: question.transcript,
      });

      if (!result.success) {
        throw new Error(JSON.stringify(result.validation));
      }

      // Preserve alignment and repair warnings
      const requiresReview =
        Boolean(result.requiresReview) || Boolean(repairInfo.requiresReview);

      // ==========================================
      // BUILD ALIGNED QUESTION DATA
      // ==========================================

      const alignedQuestion = {
        ...question,

        word_timestamps: result.alignment.words,

        alignment_accuracy: result.alignment.matchRate,

        alignment_summary: {
          matched: result.alignment.matched,

          substituted: result.alignment.substituted,

          missing: result.alignment.missing,

          extra: result.alignment.extra,
        },

        timestamp_warnings: result.validation.warnings,

        // Preserve original timestamp repair history
        timestamp_repair: {
          repaired: repairInfo.corrections.length > 0,

          json_repairs: repairInfo.jsonRepairs,

          duration_repairs: repairInfo.durationRepairs,

          corrections: repairInfo.corrections,

          warnings: repairInfo.warnings,

          requires_review: repairInfo.requiresReview,
        },

        requires_review: requiresReview,
      };

      // ==========================================
      // SAVE INDIVIDUAL ALIGNED QUESTION
      // ==========================================

      await fs.writeFile(
        path.join(OUTPUT_DIR, timestampFilename),
        JSON.stringify(alignedQuestion, null, 2),
        "utf8",
      );

      completed.push(alignedQuestion);

      // ==========================================
      // COLLECT QUESTIONS REQUIRING REVIEW
      // ==========================================

      if (requiresReview) {
        review.push({
          id: question.id,

          title: question.title,

          accuracy: result.alignment.matchRate,

          summary: alignedQuestion.alignment_summary,

          warnings: result.validation.warnings,

          repair: alignedQuestion.timestamp_repair,
        });
      }

      console.log(
        `${progress} ${question.title} | ` +
          `${result.alignment.matchRate}% | ` +
          `${requiresReview ? "REVIEW" : "PASSED"}`,
      );
    } catch (error) {
      failed.push({
        id: question.id,
        title: question.title,
        error: error.message,
      });

      console.log(`${progress} FAILED: ${question.title}`);

      console.log(error.message);
    }
  }

  // ==========================================
  // CALCULATE ALIGNMENT STATISTICS
  // ==========================================

  const averageAccuracy = completed.length
    ? Number(
        (
          completed.reduce(
            (sum, question) => sum + question.alignment_accuracy,
            0,
          ) / completed.length
        ).toFixed(2),
      )
    : 0;

  // Count questions with 100% word matching
  const perfectAlignment = completed.filter(
    (question) => question.alignment_accuracy === 100,
  ).length;

  // Count questions repaired by repair engine
  const repairedQuestions = completed.filter(
    (question) => question.timestamp_repair.repaired,
  ).length;

  // Count missing words
  const missingWords = completed.reduce(
    (sum, question) => sum + question.alignment_summary.missing,
    0,
  );

  // Count substituted words
  const substitutedWords = completed.reduce(
    (sum, question) => sum + question.alignment_summary.substituted,
    0,
  );

  // Count extra words
  const extraWords = completed.reduce(
    (sum, question) => sum + question.alignment_summary.extra,
    0,
  );

  // ==========================================
  // GENERATE FINAL REPORT
  // ==========================================

  const report = {
    totalQuestions: questions.length,

    completed: completed.length,

    passed: completed.length - review.length,

    requiresReview: review.length,

    failed: failed.length,

    averageAccuracy,

    perfectAlignment,

    repairedQuestions,

    missingWords,

    substitutedWords,

    extraWords,

    reviewQuestions: review,

    failedQuestions: failed,
  };

  // ==========================================
  // SAVE COMPLETE REPAIRED QUESTION BANK
  // ==========================================

  const alignedFile = path.join(BASE_DIR, "FIB_121_Aligned_Repaired.json");

  await fs.writeFile(alignedFile, JSON.stringify(completed, null, 2), "utf8");

  // ==========================================
  // SAVE REPAIRED ALIGNMENT REPORT
  // ==========================================

  const reportFile = path.join(BASE_DIR, "FIB_Alignment_Repaired_Report.json");

  await fs.writeFile(reportFile, JSON.stringify(report, null, 2), "utf8");

  // ==========================================
  // DISPLAY FINAL RESULTS
  // ==========================================

  console.log("\n================================");
  console.log("REPAIRED BATCH ALIGNMENT COMPLETED");
  console.log("================================");

  console.table({
    totalQuestions: report.totalQuestions,

    completed: report.completed,

    passed: report.passed,

    requiresReview: report.requiresReview,

    failed: report.failed,

    averageAccuracy: `${averageAccuracy}%`,

    perfectAlignment: report.perfectAlignment,

    repairedQuestions: report.repairedQuestions,

    missingWords: report.missingWords,

    substitutedWords: report.substitutedWords,

    extraWords: report.extraWords,
  });

  console.log("\nOutput folder:");
  console.log(OUTPUT_DIR);

  console.log("\nAligned question bank:");
  console.log(alignedFile);

  console.log("\nAlignment report:");
  console.log(reportFile);

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

// ==========================================
// START ENGINE
// ==========================================

alignFIBBatch().catch((error) => {
  console.error("Batch alignment failed:", error.message);

  process.exitCode = 1;
});
