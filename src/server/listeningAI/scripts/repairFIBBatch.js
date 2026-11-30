import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

import { repairTimestamps } from "../tools/timestampRepair.js";

// ==========================================
// FIB FOLDER CONFIGURATION
// ==========================================

const BASE_DIR = path.join(os.homedir(), "KokoroTTS", "listening", "fib");

const INPUT_DIR = path.join(BASE_DIR, "timestamps");

const OUTPUT_DIR = path.join(BASE_DIR, "timestamps_repaired");

const REPORT_FILE = path.join(BASE_DIR, "FIB_Repair_Report.json");

// ==========================================
// FIB BATCH REPAIR ENGINE
// ==========================================

async function repairFIBBatch() {
  await fs.mkdir(OUTPUT_DIR, {
    recursive: true,
  });

  const files = (
    await fs.readdir(INPUT_DIR, {
      withFileTypes: true,
    })
  )
    .filter((file) => file.isFile() && file.name.endsWith(".json"))
    .map((file) => file.name)
    .sort();

  const completed = [];
  const failed = [];

  let unchangedFiles = 0;
  let repairedFiles = 0;
  let jsonRepairs = 0;
  let durationRepairs = 0;
  let reviewFiles = 0;

  console.log("\nMASTER LISTENING AI");
  console.log("FIB Timestamp Repair Engine");
  console.log(`Total files: ${files.length}\n`);

  // ==========================================
  // PROCESS ALL TIMESTAMP FILES
  // ==========================================

  for (const [index, filename] of files.entries()) {
    const progress = `[${index + 1}/${files.length}]`;

    const outputPath = path.join(OUTPUT_DIR, filename);

    try {
      const rawContent = await fs.readFile(
        path.join(INPUT_DIR, filename),
        "utf8",
      );

      const result = repairTimestamps(rawContent);

      // ==========================================
      // HANDLE UNRESOLVED ERRORS
      // ==========================================

      if (!result.success) {
        // Remove stale output from an earlier run.
        await fs.rm(outputPath, {
          force: true,
        });

        failed.push({
          filename,
          corrections: result.corrections,
          unresolved: result.unresolved,
          validation: result.validation,
        });

        console.log(`${progress} FAILED: ${filename}`);

        continue;
      }

      // ==========================================
      // SAVE VALID WHISPER NDJSON
      // ==========================================

      const output = result.words
        .map((word) => JSON.stringify(word))
        .join("\n");

      await fs.writeFile(outputPath, output + "\n", "utf8");

      // ==========================================
      // COUNT SUCCESSFUL REPAIRS
      // ==========================================

      const formattingCount = result.corrections.filter(
        (item) => item.type === "json-format",
      ).length;

      const durationCount = result.corrections.filter(
        (item) => item.type === "zero-duration",
      ).length;

      jsonRepairs += formattingCount;
      durationRepairs += durationCount;

      if (result.corrections.length > 0) {
        repairedFiles++;

        console.log(
          `${progress} REPAIRED: ${filename} | ` +
            `JSON: ${formattingCount} | ` +
            `Duration: ${durationCount}`,
        );
      } else {
        unchangedFiles++;

        console.log(`${progress} VALID: ${filename}`);
      }

      if (result.requiresReview) {
        reviewFiles++;
      }

      completed.push({
        filename,
        totalWords: result.words.length,
        jsonRepairs: formattingCount,
        durationRepairs: durationCount,
        corrections: result.corrections,
        warnings: result.validation.warnings,
        requiresReview: result.requiresReview,
      });
    } catch (error) {
      await fs.rm(outputPath, {
        force: true,
      });

      failed.push({
        filename,
        error: error.message,
      });

      console.log(`${progress} FAILED: ${filename}`);

      console.log(error.message);
    }
  }

  // ==========================================
  // GENERATE FINAL REPAIR REPORT
  // ==========================================

  const report = {
    totalFiles: files.length,
    completed: completed.length,
    unchangedFiles,
    repairedFiles,
    failedFiles: failed.length,
    jsonRepairs,
    durationRepairs,
    reviewFiles,
    completedFiles: completed,
    failedDetails: failed,
  };

  await fs.writeFile(REPORT_FILE, JSON.stringify(report, null, 2), "utf8");

  console.log("\n================================");
  console.log("FIB TIMESTAMP REPAIR COMPLETED");
  console.log("================================");

  console.table({
    totalFiles: report.totalFiles,
    completed: report.completed,
    unchangedFiles: report.unchangedFiles,
    repairedFiles: report.repairedFiles,
    failedFiles: report.failedFiles,
    jsonRepairs: report.jsonRepairs,
    durationRepairs: report.durationRepairs,
    reviewFiles: report.reviewFiles,
  });

  console.log("\nRepaired timestamp folder:");
  console.log(OUTPUT_DIR);

  console.log("\nRepair report:");
  console.log(REPORT_FILE);

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

// ==========================================
// START BATCH REPAIR ENGINE
// ==========================================

repairFIBBatch().catch((error) => {
  console.error("Batch repair failed:", error.message);

  process.exitCode = 1;
});
