// ==========================================
// SST BENCHMARK METRICS ENGINE
// Version: 1.0.0
// ==========================================

import { readFile, readdir, stat, mkdir, writeFile } from "node:fs/promises";

import { join, dirname, basename, resolve } from "node:path";

import { fileURLToPath, pathToFileURL } from "node:url";

const CRITERIA = ["content", "grammar", "vocabulary", "spelling", "form"];

function percentage(n, d) {
  return d ? Number(((100 * n) / d).toFixed(2)) : null;
}

// ==========================================
// 1. CORRECTION MATCHING
// ==========================================

function matches(expected, actual) {
  const alternatives = [
    expected.correction,

    ...(Array.isArray(expected.acceptableCorrections)
      ? expected.acceptableCorrections
      : []),
  ];

  return (
    Number.isInteger(expected.offset) &&
    Number.isInteger(actual.offset) &&
    expected.offset === actual.offset &&
    (expected.endOffset ?? expected.offset + expected.original.length) ===
      (actual.endOffset ?? actual.offset + actual.original.length) &&
    expected.original === actual.original &&
    expected.category === actual.category &&
    alternatives.includes(actual.correction)
  );
}

export function compareCorrections(expected, predictions) {
  const used = new Set();

  const matched = [];
  const unmatched = [];

  for (const prediction of predictions) {
    const index = expected.findIndex(
      (item, i) => !used.has(i) && matches(item, prediction),
    );

    if (index === -1) {
      unmatched.push(prediction);
    } else {
      used.add(index);

      matched.push({
        expected: expected[index],
        actual: prediction,
      });
    }
  }

  return {
    matched,

    unmatched,

    missed: expected.filter((_, i) => !used.has(i)),
  };
}

// ==========================================
// 2. PRECISION, RECALL AND F1 SCORE
// ==========================================

function correctionTotals(rows, key) {
  let tp = 0;
  let fp = 0;
  let fn = 0;

  for (const row of rows) {
    tp += row[key].matched.length;
    fp += row[key].unmatched.length;
    fn += row[key].missed.length;
  }

  return {
    expected: tp + fn,

    predicted: tp + fp,

    matched: tp,

    unmatched: fp,

    missed: fn,

    precisionPct: percentage(tp, tp + fp),

    recallPct: percentage(tp, tp + fn),

    f1Pct: percentage(2 * tp, 2 * tp + fp + fn),
  };
}

// ==========================================
// 3. SCORE AGREEMENT
// ==========================================

function scoreAgreement(rows, key) {
  let compared = 0;
  let exact = 0;
  let absoluteError = 0;

  for (const row of rows) {
    const expected = row.expectedScores?.[key];

    const actual =
      key === "finalScore"
        ? row.actualScore?.finalScore
        : row.actualScore?.scores?.[key];

    if (!Number.isFinite(expected) || !Number.isFinite(actual)) {
      continue;
    }

    compared++;

    if (expected === actual) exact++;

    absoluteError += Math.abs(expected - actual);
  }

  return {
    compared,

    exact,

    exactAgreementPct: percentage(exact, compared),

    meanAbsoluteError: compared
      ? Number((absoluteError / compared).toFixed(3))
      : null,
  };
}

// ==========================================
// 4. SUMMARISE BENCHMARK RESULTS
// ==========================================

function summarize(rows) {
  const evaluated = rows.filter((row) => row.evaluable);

  const noExpectedErrors = evaluated.filter((row) => row.expectedCount === 0);

  const cleanFlagged = noExpectedErrors.filter(
    (row) => row.supported.unmatched.length > 0,
  ).length;

  const cleanProposed = noExpectedErrors.filter(
    (row) => row.proposals.unmatched.length > 0,
  ).length;

  const fullyScored = evaluated.filter((row) =>
    CRITERIA.every(
      (key) =>
        Number.isFinite(row.expectedScores?.[key]) &&
        Number.isFinite(row.actualScore?.scores?.[key]),
    ),
  );

  const allExact = fullyScored.filter((row) =>
    CRITERIA.every(
      (key) => row.expectedScores[key] === row.actualScore.scores[key],
    ),
  ).length;

  return {
    attempted: rows.length,

    evaluated: evaluated.length,

    excludedUnavailable: rows.length - evaluated.length,

    degraded: rows.filter((row) => row.status === "degraded").length,

    proposals: correctionTotals(evaluated, "proposals"),

    supportedOnly: correctionTotals(evaluated, "supported"),

    uncertainCount: evaluated.reduce((n, row) => n + row.uncertainCount, 0),

    rejectedCount: evaluated.reduce((n, row) => n + row.rejectedCount, 0),

    unknownDecisionCount: evaluated.reduce(
      (n, row) => n + row.unknownDecisionCount,
      0,
    ),

    negativeControls: {
      cases: noExpectedErrors.length,

      casesWithAnyProposal: cleanProposed,

      casesWithSupportedUnmatched: cleanFlagged,

      proposalFlagRatePct: percentage(cleanProposed, noExpectedErrors.length),

      supportedFlagRatePct: percentage(cleanFlagged, noExpectedErrors.length),
    },

    scoring: {
      finalScore: scoreAgreement(evaluated, "finalScore"),

      allCriteria: {
        compared: fullyScored.length,

        exact: allExact,

        exactAgreementPct: percentage(allExact, fullyScored.length),
      },

      criteria: Object.fromEntries(
        CRITERIA.map((key) => [key, scoreAgreement(evaluated, key)]),
      ),

      casesWithConsistencyWarnings: evaluated.filter(
        (row) => row.consistencyWarnings > 0,
      ).length,
    },
  };
}

// ==========================================
// 5. ENGINE RELIABILITY
// ==========================================

function engineReliability(records, mode) {
  const result = {};

  for (const record of records) {
    const health = record.actual?.engineHealth;

    const requested = Array.isArray(health?.requested)
      ? health.requested
      : mode === "local"
        ? ["nlp", "spacy", "qwen"]
        : [];

    for (const name of new Set(requested)) {
      const item = (result[name] ??= {
        requested: 0,
        completed: 0,
        degraded: 0,
        failed: 0,
        unknown: 0,
      });

      item.requested++;

      const status =
        ["failed", "degraded", "completed"].find(
          (key) => Array.isArray(health?.[key]) && health[key].includes(name),
        ) ?? "unknown";

      item[status]++;
    }
  }

  for (const item of Object.values(result)) {
    item.completionRatePct = percentage(item.completed, item.requested);
  }

  return result;
}

// ==========================================
// 6. MAIN METRICS FUNCTION
// ==========================================

export function calculateBenchmarkMetrics(report) {
  if (!Array.isArray(report?.results)) {
    throw new Error("Invalid benchmark report: results array required.");
  }

  const ids = new Set();

  const rows = report.results.map((record) => {
    if (ids.has(record.id)) {
      throw new Error("Duplicate case: " + record.id);
    }

    ids.add(record.id);

    if (!Array.isArray(record.expectedErrors)) {
      throw new Error("Missing expectedErrors: " + record.id);
    }

    const evaluable =
      record.success === true && Array.isArray(record.actual?.corrections);

    const actual = evaluable ? record.actual.corrections : [];

    const supported = actual.filter(
      (item) => item.contextualDecision === "supported",
    );

    return {
      id: record.id,

      category: record.category,

      status: record.status,

      evaluable,

      expectedCount: record.expectedErrors.length,

      proposals: compareCorrections(record.expectedErrors, actual),

      supported: compareCorrections(record.expectedErrors, supported),

      uncertainCount: actual.filter(
        (item) => item.contextualDecision === "uncertain",
      ).length,

      rejectedCount: actual.filter(
        (item) => item.contextualDecision === "rejected",
      ).length,

      unknownDecisionCount: actual.filter(
        (item) =>
          !["supported", "uncertain", "rejected"].includes(
            item.contextualDecision,
          ),
      ).length,

      expectedScores: record.expectedScores,

      actualScore: record.actual?.score ?? null,

      consistencyWarnings:
        record.actual?.scoring?.consistency?.totalWarnings ?? 0,

      executionTimeMs: record.executionTimeMs,
    };
  });

  const categories = [...new Set(rows.map((row) => row.category))];

  return {
    version: "1.0.0",

    sourceReportVersion: report.version,

    datasetVersion: report.datasetVersion,

    split: report.split,

    mode: report.mode,

    sourceStatus: report.status,

    referenceStatus: "synthetic_draft_unverified",

    teacherVerifiedCases: report.results.filter(
      (r) => r.teacherVerified === true,
    ).length,

    matchingMethod: "exact_span_category_and_acceptable_correction_one_to_one",

    overall: summarize(rows),

    byCategory: Object.fromEntries(
      categories.map((category) => [
        category,
        summarize(rows.filter((row) => row.category === category)),
      ]),
    ),

    engineReliability: engineReliability(report.results, report.mode),

    safetyChecksPassed: report.results.filter((r) => r.safetyPassed === true)
      .length,

    paidAPIUsed: false,

    affectsOriginalScore: false,

    cases: rows,
  };
}

// ==========================================
// 7. FIND LATEST BENCHMARK REPORT
// ==========================================

async function latestReport() {
  const directory = fileURLToPath(new URL("./results/", import.meta.url));

  const files = (await readdir(directory)).filter((name) =>
    /^sst-(development|holdout|all)-.+\.json$/u.test(name),
  );

  const candidates = await Promise.all(
    files.map(async (name) => ({
      path: join(directory, name),

      time: (await stat(join(directory, name))).mtimeMs,
    })),
  );

  candidates.sort((a, b) => b.time - a.time);

  if (!candidates.length) {
    throw new Error("No benchmark report found.");
  }

  return candidates[0].path;
}

// ==========================================
// 8. RUN METRICS AND SAVE REPORT
// ==========================================

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const reportPath = process.argv[2]
      ? resolve(process.argv[2])
      : await latestReport();

    const report = JSON.parse(
      (await readFile(reportPath, "utf8")).replace(/^\uFEFF/u, ""),
    );

    const metrics = calculateBenchmarkMetrics(report);

    const outputDirectory = join(dirname(reportPath), "metrics");

    await mkdir(outputDirectory, { recursive: true });

    const outputPath = join(outputDirectory, "metrics-" + basename(reportPath));

    await writeFile(outputPath, JSON.stringify(metrics, null, 2), "utf8");

    console.log(
      JSON.stringify(
        {
          split: metrics.split,

          referenceStatus: metrics.referenceStatus,

          overall: metrics.overall,

          engineReliability: metrics.engineReliability,

          safetyChecksPassed: metrics.safetyChecksPassed,

          affectsOriginalScore: false,
        },
        null,
        2,
      ),
    );

    console.log("Metrics report:", outputPath);
  } catch (error) {
    console.error("Metrics failed:", error.message);

    process.exitCode = 1;
  }
}
