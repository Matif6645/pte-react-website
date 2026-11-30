import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import dotenv from "dotenv";

import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

// ==========================================
// ENVIRONMENT CONFIGURATION
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const SUPABASE_URL = process.env.SUPABASE_URL;

const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing Supabase credentials in server .env file.");
}

// ==========================================
// SUPABASE ADMIN CLIENT
// ==========================================

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

// ==========================================
// FILE AND DATABASE CONFIGURATION
// ==========================================

const BASE_DIR = path.join(os.homedir(), "KokoroTTS", "listening", "fib");

const ALIGNED_FILE = path.join(BASE_DIR, "FIB_121_Aligned_Repaired.json");

const REPORT_FILE = path.join(BASE_DIR, "FIB_Import_Report.json");

const SOURCE_TABLE = "questions";

const TARGET_TABLE = "listening_fill_blanks";

const SOURCE_TYPE = "Listening Fill in the Blanks";

const TARGET_TYPE = "listening-fib";

const AUDIO_BUCKET = "pte-audio";

const AUDIO_FOLDER = "listening/FIB";

const EXPECTED_QUESTIONS = 121;

// Only write to Supabase when --apply is provided
const APPLY_IMPORT = process.argv.includes("--apply");

// ==========================================
// MAIN IMPORT ENGINE
// ==========================================

async function importFIBBatch() {
  console.log("\nMASTER LISTENING AI");
  console.log("FIB Database Import Engine");

  console.log(APPLY_IMPORT ? "Mode: LIVE IMPORT\n" : "Mode: VALIDATION ONLY\n");

  // ==========================================
  // LOAD LOCAL ALIGNED QUESTIONS
  // ==========================================

  const raw = await fs.readFile(ALIGNED_FILE, "utf8");

  const alignedQuestions = JSON.parse(raw.replace(/^\uFEFF/, ""));

  if (!Array.isArray(alignedQuestions)) {
    throw new Error("Invalid aligned question file.");
  }

  if (alignedQuestions.length !== EXPECTED_QUESTIONS) {
    throw new Error(
      `Expected ${EXPECTED_QUESTIONS} questions, ` +
        `found ${alignedQuestions.length}.`,
    );
  }

  console.log(`Local aligned questions: ${alignedQuestions.length}`);

  // ==========================================
  // LOAD ORIGINAL SUPABASE QUESTIONS
  // ==========================================

  const { data: originalQuestions, error: sourceError } = await supabase
    .from(SOURCE_TABLE)
    .select("id, type, title, difficulty, category, time, payload")
    .eq("type", SOURCE_TYPE);

  if (sourceError) {
    throw new Error(sourceError.message);
  }

  if (originalQuestions.length !== EXPECTED_QUESTIONS) {
    throw new Error(
      `Expected ${EXPECTED_QUESTIONS} original questions, ` +
        `found ${originalQuestions.length}.`,
    );
  }

  console.log(`Original database questions: ${originalQuestions.length}`);

  // ==========================================
  // CHECK TARGET TABLE
  // ==========================================

  const { count: existingCount, error: targetError } = await supabase
    .from(TARGET_TABLE)
    .select("id", {
      count: "exact",
      head: true,
    });

  if (targetError) {
    throw new Error(targetError.message);
  }

  console.log(`Existing target questions: ${existingCount}`);

  // Prevent accidental duplicate imports
  if (existingCount !== 0) {
    throw new Error(
      "Target table is not empty. " + "Import stopped to prevent duplicates.",
    );
  }

  // ==========================================
  // BUILD ORIGINAL QUESTION LOOKUP
  // ==========================================

  const originalMap = new Map();

  for (const question of originalQuestions) {
    const audioPath = question.payload?.audio_path;

    if (!audioPath) {
      throw new Error(`Missing audio path: ${question.title}`);
    }

    if (originalMap.has(audioPath)) {
      throw new Error(`Duplicate original audio path: ${audioPath}`);
    }

    originalMap.set(audioPath, question);
  }

  // ==========================================
  // CHECK EXISTING AUDIO STORAGE
  // ==========================================

  const { data: audioFiles, error: audioError } = await supabase.storage
    .from(AUDIO_BUCKET)
    .list(AUDIO_FOLDER, {
      limit: 1000,
    });

  if (audioError) {
    throw new Error(audioError.message);
  }

  const audioNames = new Set(
    audioFiles
      .filter((file) => file.name.endsWith(".mp3"))
      .map((file) => file.name),
  );

  console.log(`Existing audio recordings: ${audioNames.size}\n`);

  // ==========================================
  // PREPARE QUESTION RECORDS
  // ==========================================

  const records = [];
  const failed = [];
  const seenAudioPaths = new Set();

  for (const [index, aligned] of alignedQuestions.entries()) {
    const progress = `[${index + 1}/${alignedQuestions.length}]`;

    try {
      // Validate audio filename
      if (
        typeof aligned.audio_filename !== "string" ||
        !aligned.audio_filename.endsWith(".mp3") ||
        /[\\/]/.test(aligned.audio_filename)
      ) {
        throw new Error("Invalid audio filename.");
      }

      const audioPath = `${AUDIO_FOLDER}/${aligned.audio_filename}`;

      if (seenAudioPaths.has(audioPath)) {
        throw new Error("Duplicate aligned audio path.");
      }

      // Match using exact audio path
      const original = originalMap.get(audioPath);

      if (!original) {
        throw new Error("Original database question not found.");
      }

      if (!audioNames.has(aligned.audio_filename)) {
        throw new Error("Audio file not found in Supabase Storage.");
      }

      // ==========================================
      // VALIDATE QUESTION CONTENT
      // ==========================================

      const originalPayload = original.payload;

      const answers = originalPayload.answers;

      const transcript = originalPayload.transcript;

      const questionText = originalPayload.question_with_blanks;

      if (
        !Array.isArray(answers) ||
        answers.length === 0 ||
        !answers.every((answer) => typeof answer === "string" && answer.trim())
      ) {
        throw new Error("Invalid answer array.");
      }

      if (typeof transcript !== "string" || !transcript.trim()) {
        throw new Error("Missing original transcript.");
      }

      if (typeof questionText !== "string" || !questionText.trim()) {
        throw new Error("Missing question text.");
      }

      // Ensure timestamps match the original content
      if (transcript !== aligned.transcript) {
        throw new Error("Original and aligned transcripts differ.");
      }

      if (JSON.stringify(answers) !== JSON.stringify(aligned.answers)) {
        throw new Error("Original and aligned answers differ.");
      }

      // ==========================================
      // VALIDATE WORD TIMESTAMPS
      // ==========================================

      if (
        !Array.isArray(aligned.word_timestamps) ||
        aligned.word_timestamps.length === 0
      ) {
        throw new Error("Missing word timestamps.");
      }

      for (const word of aligned.word_timestamps) {
        // Missing words may have null timestamps.
        // Preserve them for later manual review.
        if (
          word.status === "missing" &&
          word.start === null &&
          word.end === null
        ) {
          continue;
        }

        if (
          !Number.isFinite(word.start) ||
          !Number.isFinite(word.end) ||
          word.start < 0 ||
          word.end <= word.start
        ) {
          throw new Error(`Invalid timestamp: ${word.word}`);
        }
      }

      // ==========================================
      // PRESERVE ORIGINAL PAYLOAD
      // ==========================================

      const payload = {
        ...originalPayload,

        // Preserve original database identity
        original_database_id: original.id,

        // Preserve local question identity
        aligned_question_id: aligned.id,

        // Audio configuration
        audio_bucket: AUDIO_BUCKET,
        audio_path: audioPath,
        audio_filename: aligned.audio_filename,

        // Master Listening AI timestamps
        word_timestamps: aligned.word_timestamps,

        alignment_accuracy: aligned.alignment_accuracy,

        alignment_summary: aligned.alignment_summary,

        timestamp_warnings: aligned.timestamp_warnings,

        timestamp_repair: aligned.timestamp_repair,

        requires_review: Boolean(aligned.requires_review),

        // Import information
        alignment_imported_at: new Date().toISOString(),
      };

      // ==========================================
      // BUILD DEDICATED TABLE RECORD
      // ==========================================

      const record = {
        type: TARGET_TYPE,

        title: original.title,

        difficulty: original.difficulty,

        category: original.category,

        time: original.time,

        question_text: questionText,

        // Store permanent path, not expiring signed URL
        audio_url: audioPath,

        transcript,

        blanks: answers,

        payload,
      };

      records.push(record);

      seenAudioPaths.add(audioPath);

      console.log(
        `${progress} READY: ${original.title} | ` +
          `${aligned.alignment_accuracy}% | ` +
          `${aligned.requires_review ? "REVIEW" : "PASSED"}`,
      );
    } catch (error) {
      failed.push({
        id: aligned.id,
        title: aligned.title,
        error: error.message,
      });

      console.log(`${progress} FAILED: ${aligned.title}`);

      console.log(error.message);
    }
  }

  // ==========================================
  // GENERATE VALIDATION REPORT
  // ==========================================

  const report = {
    mode: APPLY_IMPORT ? "apply" : "validation",

    totalQuestions: alignedQuestions.length,

    originalQuestions: originalQuestions.length,

    audioFiles: audioNames.size,

    readyToImport: records.length,

    failed: failed.length,

    imported: 0,

    requiresReview: records.filter((record) => record.payload.requires_review)
      .length,

    passed: records.filter((record) => !record.payload.requires_review).length,

    failedQuestions: failed,
  };

  // Save validation results before any database write
  await fs.writeFile(REPORT_FILE, JSON.stringify(report, null, 2), "utf8");

  // ==========================================
  // STOP IF VALIDATION FAILS
  // ==========================================

  if (failed.length > 0 || records.length !== EXPECTED_QUESTIONS) {
    console.table({
      totalQuestions: report.totalQuestions,
      readyToImport: report.readyToImport,
      failed: report.failed,
      imported: 0,
    });

    throw new Error("Validation failed. No questions were imported.");
  }

  // ==========================================
  // IMPORT ALL QUESTIONS
  // ==========================================

  if (APPLY_IMPORT) {
    console.log("\nImporting all validated questions...");

    // One bulk insert instead of individual inserts
    const { error: importError, count: importedCount } = await supabase
      .from(TARGET_TABLE)
      .insert(records, {
        count: "exact",
      });

    if (importError) {
      throw new Error(importError.message);
    }

    report.imported = importedCount;

    // ==========================================
    // VERIFY FINAL DATABASE COUNT
    // ==========================================

    const { count: finalCount, error: verificationError } = await supabase
      .from(TARGET_TABLE)
      .select("id", {
        count: "exact",
        head: true,
      });

    if (verificationError) {
      throw new Error(verificationError.message);
    }

    report.databaseTotal = finalCount;

    if (finalCount !== EXPECTED_QUESTIONS) {
      report.verificationPassed = false;
      process.exitCode = 1;
    } else {
      report.verificationPassed = true;
    }
  }

  // ==========================================
  // SAVE FINAL IMPORT REPORT
  // ==========================================

  await fs.writeFile(REPORT_FILE, JSON.stringify(report, null, 2), "utf8");

  // ==========================================
  // DISPLAY FINAL RESULTS
  // ==========================================

  console.log("\n================================");

  console.log(
    APPLY_IMPORT
      ? "FIB DATABASE IMPORT FINISHED"
      : "FIB IMPORT VALIDATION COMPLETED",
  );

  console.log("================================");

  console.table({
    totalQuestions: report.totalQuestions,
    originalQuestions: report.originalQuestions,
    audioFiles: report.audioFiles,
    readyToImport: report.readyToImport,
    imported: report.imported,
    passed: report.passed,
    requiresReview: report.requiresReview,
    failed: report.failed,
  });

  if (APPLY_IMPORT) {
    console.log(`Final database count: ${report.databaseTotal}`);

    console.log(`Verification passed: ${report.verificationPassed}`);
  } else {
    console.log("\nValidation successful. No database changes made.");

    console.log("Run again with --apply to import all questions.");
  }

  console.log("\nImport report:");
  console.log(REPORT_FILE);
}

// ==========================================
// START IMPORT ENGINE
// ==========================================

importFIBBatch().catch((error) => {
  console.error("\nFIB import stopped:", error.message);

  process.exitCode = 1;
});
