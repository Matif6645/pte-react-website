// src/server/ai/aiRoutes.js
// Version 1.1.0

import {
  getWebsiteIconLocations,
  getWebsiteIcons,
  publishWebsiteIcon,
} from "./tools/websiteIcons.js";

import { getAIStatus, getAIAgents, executeAITask } from "./controller.js";

import { requireAdmin } from "./middleware/requireAdmin.js";

// ==========================================
// AI CONCURRENCY PROTECTION
// ==========================================

let activeGeneration = false;

// ==========================================
// STANDARD ERROR RESPONSE
// ==========================================

function handleAIError(res, error) {
  console.error("AI route error:", error?.name || "UnknownError");

  return res.status(500).json({
    success: false,
    error: "AI task failed. Check server terminal.",
  });
}

function badRequest(res, message) {
  return res.status(400).json({
    success: false,
    error: message,
  });
}

function busyResponse(res) {
  return res.status(429).json({
    success: false,
    error: "AI is busy. Please try again.",
  });
}

// ==========================================
// REGISTER CENTRAL AI ROUTES
// ==========================================

export function registerAIRoutes(app) {
  // Protect every central AI endpoint.

  app.use("/api/ai", requireAdmin);

  // ========================================
  // WEBSITE ICON LOCATIONS
  // ========================================

  app.get("/api/ai/website-icons/locations", (req, res) => {
    return res.json({
      success: true,
      locations: getWebsiteIconLocations(),
    });
  });

  // ========================================
  // GET PUBLISHED WEBSITE ICONS
  // ========================================

  app.get("/api/ai/website-icons", async (req, res) => {
    try {
      const result = await getWebsiteIcons();

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // PUBLISH WEBSITE ICON
  // ========================================

  app.post("/api/ai/website-icons/publish", async (req, res) => {
    try {
      const { iconKey, iconName, color, size, attribution } = req.body || {};

      const result = await publishWebsiteIcon({
        iconKey,
        iconName,
        color,
        size,
        attribution,
        adminId: req.aiAdmin.id,
      });

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // GET AI SYSTEM STATUS
  // ========================================

  app.get("/api/ai/status", async (req, res) => {
    try {
      const result = await getAIStatus();

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // GET AVAILABLE AI AGENTS
  // ========================================

  app.get("/api/ai/agents", (req, res) => {
    return res.json({
      success: true,
      agents: getAIAgents(),
    });
  });

  // ========================================
  // GET ICON COLLECTIONS
  // ========================================

  app.get("/api/ai/icons/collections", async (req, res) => {
    try {
      const result = await executeAITask({
        agent: "design",
        task: "get-collections",
      });

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // SEARCH REAL ICONS
  // ========================================

  app.post("/api/ai/icons/search", async (req, res) => {
    try {
      const { query, limit = 32, collections } = req.body || {};

      if (typeof query !== "string" || !query.trim() || query.length > 100) {
        return badRequest(res, "A valid search query is required.");
      }

      if (collections !== undefined && !Array.isArray(collections)) {
        return badRequest(res, "Collections must be an array.");
      }

      const result = await executeAITask({
        agent: "design",
        task: "search-icons",

        payload: {
          query,
          limit,
          collections,
        },
      });

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // VERIFY ICON
  // ========================================

  app.post("/api/ai/icons/verify", async (req, res) => {
    try {
      const { iconName } = req.body || {};

      if (
        typeof iconName !== "string" ||
        !iconName.trim() ||
        iconName.length > 150
      ) {
        return badRequest(res, "A valid icon name is required.");
      }

      const result = await executeAITask({
        agent: "design",
        task: "verify-icon",

        payload: {
          iconName,
        },
      });

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // AI ICON RECOMMENDATIONS
  // ========================================

  app.post("/api/ai/icons/recommend", async (req, res) => {
    const {
      purpose,
      style = "professional",
      count = 4,
      collections,
    } = req.body || {};

    if (
      typeof purpose !== "string" ||
      !purpose.trim() ||
      purpose.length > 500
    ) {
      return badRequest(res, "A valid icon purpose is required.");
    }

    if (typeof style !== "string" || style.length > 100) {
      return badRequest(res, "Invalid icon style.");
    }

    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return badRequest(res, "Count must be between 1 and 10.");
    }

    if (collections !== undefined && !Array.isArray(collections)) {
      return badRequest(res, "Collections must be an array.");
    }

    if (activeGeneration) {
      return busyResponse(res);
    }

    activeGeneration = true;

    try {
      const result = await executeAITask({
        agent: "design",
        task: "recommend-icons",

        payload: {
          purpose,
          style,
          count,
          collections,
        },
      });

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    } finally {
      activeGeneration = false;
    }
  });

  // ========================================
  // SCORING AGENT CAPABILITIES
  // GET /api/ai/scoring/capabilities
  // ========================================

  app.get("/api/ai/scoring/capabilities", async (req, res) => {
    try {
      const result = await executeAITask({
        agent: "scoring",
        task: "get-capabilities",
      });

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    }
  });

  // ========================================
  // AI SCORING EVALUATION
  // POST /api/ai/scoring/evaluate
  // ========================================

  app.post("/api/ai/scoring/evaluate", async (req, res) => {
    const {
      questionType = "listening-sst",
      studentAnswer,
      referenceText,
      keyPoints = [],
      mode = "local",
      allowPaidAPI = false,
    } = req.body || {};

    // Validate question type.

    if (questionType !== "listening-sst") {
      return badRequest(res, "Only SST is currently supported.");
    }

    // Validate operating mode.

    if (!["local", "cloud", "full"].includes(mode)) {
      return badRequest(res, "Invalid scoring mode.");
    }

    // Validate student answer.

    if (
      typeof studentAnswer !== "string" ||
      !studentAnswer.trim() ||
      studentAnswer.length > 10000
    ) {
      return badRequest(res, "A valid student answer is required.");
    }

    // Validate reference transcript.

    if (
      typeof referenceText !== "string" ||
      !referenceText.trim() ||
      referenceText.length > 20000
    ) {
      return badRequest(res, "A valid reference transcript is required.");
    }

    // Validate expected key points.

    if (
      !Array.isArray(keyPoints) ||
      keyPoints.length > 30 ||
      keyPoints.some((item) => typeof item !== "string" || item.length > 500)
    ) {
      return badRequest(res, "Invalid expected key points.");
    }

    // Prevent accidental paid API usage.

    const requiresPaidAPI = mode === "cloud" || mode === "full";

    if (requiresPaidAPI && allowPaidAPI !== true) {
      return res.status(400).json({
        success: false,
        error: "Paid API permission is required.",
        code: "PAID_API_PERMISSION_REQUIRED",
      });
    }

    if (requiresPaidAPI && !process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        success: false,
        error: "OpenAI is not configured.",
        code: "OPENAI_NOT_CONFIGURED",
      });
    }

    // Share concurrency protection with
    // the AI Design Agent.

    if (activeGeneration) {
      return busyResponse(res);
    }

    activeGeneration = true;

    try {
      const result = await executeAITask({
        agent: "scoring",
        task: "evaluate",

        payload: {
          questionType,
          studentAnswer,
          referenceText,
          keyPoints,
          mode,
          allowPaidAPI,
        },
      });

      if (!result.success) {
        return res.status(503).json(result);
      }

      return res.json(result);
    } catch (error) {
      return handleAIError(res, error);
    } finally {
      activeGeneration = false;
    }
  });

  console.log(
    "Central AI routes registered with Supabase admin authentication.",
  );

  console.log("AI Scoring Agent routes registered.");
}
