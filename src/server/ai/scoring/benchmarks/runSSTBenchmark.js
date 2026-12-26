// SST Benchmark Runner — V1.0.0
// Read-only experiment. Local mode only.

import { mkdir, writeFile, rename } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";

import dataset, {
  validateSSTBenchmarkDataset,
  SST_BENCHMARK_VERSION,
} from "./sstBenchmarkDataset.js";

export function selectCases(split = "development", limit = 10) {
  if (!["development", "holdout", "all"].includes(split)) {
    throw new Error("Invalid split.");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be an integer from 1 to 100.");
  }

  const groups = new Map();

  for (const item of dataset) {
    if (split !== "all" && item.split !== split) continue;

    if (!groups.has(item.category)) {
      groups.set(item.category, []);
    }

    groups.get(item.category).push(item);
  }

  const selected = [];

  while (selected.length < limit) {
    let added = false;

    for (const group of groups.values()) {
      if (group.length && selected.length < limit) {
        selected.push(group.shift());
        added = true;
      }
    }

    if (!added) break;
  }

  return selected;
}

export async function runSSTBenchmark({
  split = "development",
  limit = 10,
  evaluator,
  resultsDirectory = fileURLToPath(new URL("./results/", import.meta.url)),
} = {}) {
  validateSSTBenchmarkDataset();

  const selected = selectCases(split, limit);

  if (typeof evaluator !== "function") {
    const module = await import("../masterEngine.js");
    evaluator = module.evaluateMasterSST;
  }

  await mkdir(resultsDirectory, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");

  const outputPath = join(
    resultsDirectory,
    `sst-${split}-${stamp}-${randomUUID().slice(0, 8)}.json`,
  );

  const report = {
    version: "1.0.0",
    datasetVersion: SST_BENCHMARK_VERSION,
    mode: "local",
    split,
    startedAt: new Date().toISOString(),
    status: "running",
    selectedCases: selected.map((item) => item.id),
    results: [],
    summary: null,
    teacherVerified: false,
    paidAPIRequested: false,
    affectsOriginalScore: false,
  };

  async function saveReport() {
    const temp = outputPath + ".tmp";

    await writeFile(temp, JSON.stringify(report, null, 2), "utf8");

    await rename(temp, outputPath);
  }

  await saveReport();

  for (const item of selected) {
    const started = Date.now();

    console.log(
      `[${report.results.length + 1}/${selected.length}] ` +
        `${item.id} — ${item.category}`,
    );

    let record;

    try {
      const result = await evaluator({
        studentAnswer: item.studentAnswer,
        referenceText: item.referenceText,
        keyPoints: item.keyPoints,
        mode: "local",
      });

      const safetyPassed =
        result?.affectsOriginalScore === false &&
        result?.eligibleForProduction === false &&
        result?.usage?.paidAPIRequested === false;

      record = {
        id: item.id,
        category: item.category,
        topicId: item.topicId,
        split: item.split,
        wordCount: item.wordCount,
        expectedErrors: item.expectedErrors,
        expectedScores: item.expectedScores,
        teacherVerified: item.teacherVerified,

        success: result?.success === true,
        status: result?.status ?? "unknown",
        safetyPassed,

        actual: {
          engineVersion: result?.version ?? null,
          score: result?.score ?? null,
          scoring: result?.scoring ?? null,
          engineHealth: result?.engineHealth ?? null,
          corrections: result?.errorAnalysis?.results ?? [],
          validationCounts: result?.errorAnalysis?.validationCounts ?? null,
          usage: result?.usage ?? null,
          performance: result?.performance ?? null,
          recovery: result?.recovery ?? null,
        },

        executionTimeMs: Date.now() - started,
      };
    } catch (error) {
      record = {
        id: item.id,
        category: item.category,
        topicId: item.topicId,
        split: item.split,
        wordCount: item.wordCount,
        expectedErrors: item.expectedErrors,
        expectedScores: item.expectedScores,
        teacherVerified: item.teacherVerified,

        success: false,
        status: "failed",
        safetyPassed: null,
        actual: null,

        error: error?.message ?? String(error),

        executionTimeMs: Date.now() - started,
      };
    }

    report.results.push(record);

    console.log(
      `  ${record.status} | ` +
        `score: ${record.actual?.score?.finalScore ?? "none"} | ` +
        `${record.executionTimeMs}ms`,
    );

    await saveReport();

    if (record.safetyPassed === false) {
      report.status = "stopped_safety_check";
      break;
    }
  }

  report.summary = {
    requested: selected.length,

    attempted: report.results.length,

    successful: report.results.filter((r) => r.success).length,

    failed: report.results.filter((r) => !r.success).length,

    degraded: report.results.filter((r) => r.status === "degraded").length,

    reviewRequired: report.results.filter((r) => r.status === "review_required")
      .length,

    scored: report.results.filter((r) =>
      Number.isFinite(r.actual?.score?.finalScore),
    ).length,

    safetyChecksPassed: report.results.filter((r) => r.safetyPassed === true)
      .length,

    expectedCorrections: report.results.reduce(
      (n, r) => n + r.expectedErrors.length,
      0,
    ),
  };

  if (report.status === "running") {
    report.status = "completed";
  }

  report.completedAt = new Date().toISOString();

  await saveReport();

  console.log(JSON.stringify(report.summary, null, 2));

  console.log("Report:", outputPath);

  return { report, outputPath };
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const [split = "development", count = "10"] = process.argv.slice(2);

    if (process.argv.length > 4) {
      throw new Error(
        "Usage: node runSSTBenchmark.js [development|holdout|all] [limit]",
      );
    }

    const { report } = await runSSTBenchmark({
      split,
      limit: Number(count),
    });

    if (report.status !== "completed" || report.summary.failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Benchmark failed:", error.message);
    process.exitCode = 1;
  }
}
