// SST experimental preview V1.1.0
// Local development only.

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function isLocalRequest(req) {
  if (!LOOPBACK.has(req.socket?.remoteAddress)) {
    return false;
  }

  const origin = req.headers?.origin;

  if (!origin) return true;

  try {
    const url = new URL(origin);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      LOCAL_HOSTS.has(url.hostname)
    );
  } catch {
    return false;
  }
}

let busy = false;

export function registerSSTPreviewRoute(
  app,
  {
    evaluate = async (input) => {
      const { evaluateMasterSST } = await import("./masterEngine.js");

      return evaluateMasterSST(input);
    },

    enabled = process.env.PTE_ENABLE_SST_PREVIEW === "1" &&
      process.env.NODE_ENV !== "production",
  } = {},
) {
  if (!enabled) return false;

  app.post("/api/score-sst-preview", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");

    if (!isLocalRequest(req)) {
      return res.status(403).json({
        error: "Local SST preview only.",
      });
    }

    const {
      type,
      studentAnswer,
      correctAnswer,
      keyPoints = [],
    } = req.body || {};

    if (
      type !== "listening-sst" ||
      typeof studentAnswer !== "string" ||
      !studentAnswer.trim() ||
      studentAnswer.length > 5000 ||
      typeof correctAnswer !== "string" ||
      !correctAnswer.trim() ||
      correctAnswer.length > 30000 ||
      !Array.isArray(keyPoints) ||
      keyPoints.length > 30 ||
      keyPoints.some(
        (p) => typeof p !== "string" || !p.trim() || p.length > 500,
      )
    ) {
      return res.status(400).json({
        error: "Invalid SST preview request.",
      });
    }

    if (busy) {
      return res.status(429).json({
        error: "SST preview is busy. Try again shortly.",
      });
    }

    busy = true;

    try {
      const answer = studentAnswer.trim();

      const result = await evaluate({
        studentAnswer: answer,

        referenceText: correctAnswer.trim(),

        keyPoints: keyPoints.map((p) => p.trim()),

        mode: "local",
      });

      // Production safety

      if (
        result?.affectsOriginalScore !== false ||
        result?.eligibleForProduction !== false ||
        result?.usage?.paidAPIRequested !== false
      ) {
        return res.status(503).json({
          error: "Experimental safety check failed.",
        });
      }

      if (result.success !== true) {
        return res.status(503).json({
          error: "SST preview is unavailable.",
        });
      }

      const all = Array.isArray(result.errorAnalysis?.results)
        ? result.errorAnalysis.results
        : [];

      const supported = all
        .filter(
          (item) =>
            item?.contextualDecision === "supported" &&
            item.eligibleForAutomaticPenalty === false &&
            item.affectsOriginalScore === false &&
            typeof item.original === "string" &&
            typeof item.correction === "string" &&
            Number.isInteger(item.offset) &&
            item.offset >= 0 &&
            Number.isInteger(item.endOffset) &&
            item.endOffset === item.offset + item.original.length &&
            answer.slice(item.offset, item.endOffset) === item.original,
        )
        .map((item) => ({
          original: item.original,

          correction: item.correction,

          offset: item.offset,

          endOffset: item.endOffset,

          category: item.category,

          explanation: item.contextualExplanation || item.explanation || "",

          confidence: item.confidence,
        }));

      return res.json({
        success: true,

        version: result.version,

        status: result.status,

        mode: "local",

        experimental: true,

        experimentalScore:
          result.assessment?.available === true
            ? result.assessment.score ?? null
            : null,

        assessmentAvailable:
          result.assessment?.available === true &&
          result.assessment?.score != null,

        assessmentStatus:
          result.assessment?.status ?? "review_required",

        scoreLabel:
          result.assessment?.available === true &&
          result.assessment?.score != null
            ? "Provisional practice estimate; not a student mark."
            : "Assessment pending review.",

        supportedCorrections: supported,

        uncertainCorrections: all.filter(
          (item) => item?.contextualDecision === "uncertain",
        ).length,

        engineHealth: result.engineHealth ?? null,

        requiresReview: true,

        eligibleForProduction: false,

        affectsOriginalScore: false,

        paidAPIRequested: false,
      });
    } catch {
      return res.status(503).json({
        error: "SST preview could not be completed.",
      });
    } finally {
      busy = false;
    }
  });

  return true;
}
