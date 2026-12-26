// src/server/ai/controller.js
// Version 1.1.0

import { checkOllamaStatus } from "./models/ollama.js";

import {
  checkIconifyStatus,
  searchIcons,
  verifyIcon,
  getIconCollections,
} from "./tools/iconify.js";

import { recommendIcons } from "./agents/designAgent.js";

import { executeScoringTask } from "./agents/scoringAgent.js";

// ==========================================
// AI AGENT REGISTRY
// ==========================================

const AI_AGENTS = [
  {
    id: "design",
    name: "AI Design Agent",
    description: "Search and recommend website icons",
    provider: "ollama",
    enabled: true,
  },
  {
    id: "guide",
    name: "AI Practice Guide Agent",
    description: "Generate educational practice guides",
    provider: "ollama",
    enabled: false,
  },
  {
    id: "video",
    name: "AI Video Agent",
    description: "Generate educational video scripts",
    provider: "ollama",
    enabled: false,
  },
  {
    id: "scoring",
    name: "AI Scoring Agent",
    description: "Experimental hybrid PTE scoring",
    provider: "hybrid",
    enabled: true,
    experimental: true,
    supportedQuestionTypes: ["listening-sst"],
    supportedModes: ["local", "cloud", "full"],
  },
  {
    id: "grammar",
    name: "AI Grammar Agent",
    description: "Analyse grammar and vocabulary",
    provider: "ollama",
    enabled: false,
  },
  {
    id: "question",
    name: "AI Question Agent",
    description: "Generate personalised practice questions",
    provider: "ollama",
    enabled: false,
  },
  {
    id: "tutor",
    name: "AI Tutor Agent",
    description: "Provide personalised student feedback",
    provider: "ollama",
    enabled: false,
  },
];

// ==========================================
// LANGUAGE TOOL STATUS
// ==========================================

async function checkLanguageToolStatus() {
  const startedAt = Date.now();

  try {
    const endpoint =
      process.env.LANGUAGETOOL_URL || "http://127.0.0.1:8081/v2/check";

    const body = new URLSearchParams({
      text: "This is a test.",
      language: "en-AU",
    });

    const response = await fetch(endpoint, {
      method: "POST",

      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },

      body,

      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error("LanguageTool is unavailable.");
    }

    const data = await response.json();

    return {
      online: Array.isArray(data.matches),
      language: "en-AU",
      version: data.software?.version || null,
      executionTimeMs: Date.now() - startedAt,
    };
  } catch {
    return {
      online: false,
      language: "en-AU",
      version: null,
      executionTimeMs: Date.now() - startedAt,
    };
  }
}

// ==========================================
// CENTRAL AI STATUS
// ==========================================

export async function getAIStatus() {
  const [ollama, iconify, languageTool] = await Promise.all([
    checkOllamaStatus(),
    checkIconifyStatus(),
    checkLanguageToolStatus(),
  ]);

  const localAIReady = ollama.online && ollama.modelAvailable;

  const openAIConfigured = Boolean(process.env.OPENAI_API_KEY);

  const designAgentReady =
    localAIReady && iconify.online && iconify.searchAvailable;

  const localScoringReady = localAIReady && languageTool.online;

  const cloudScoringConfigured = openAIConfigured && languageTool.online;

  const fullScoringConfigured = localScoringReady && openAIConfigured;

  function getAgentStatus(agent) {
    if (!agent.enabled) {
      return "planned";
    }

    if (agent.id === "design") {
      return designAgentReady ? "ready" : "unavailable";
    }

    if (agent.id === "scoring") {
      if (localScoringReady) {
        return "ready";
      }

      if (localAIReady || openAIConfigured) {
        return "degraded";
      }

      return "unavailable";
    }

    return "unavailable";
  }

  return {
    success: true,

    system: "PTE Central AI Controller",

    version: "1.1.0",

    status: designAgentReady && localScoringReady ? "online" : "degraded",

    providers: {
      ollama,

      iconify,

      languageTool,

      openai: {
        configured: openAIConfigured,
        connectivityVerified: false,
        managedBy: "existing-server",
      },
    },

    scoringModes: {
      local: {
        ready: localScoringReady,
        paidAPIRequired: false,
      },

      cloud: {
        configured: cloudScoringConfigured,
        connectivityVerified: false,
        paidAPIRequired: true,
      },

      full: {
        configured: fullScoringConfigured,
        connectivityVerified: false,
        paidAPIRequired: true,
      },
    },

    agents: AI_AGENTS.map((agent) => ({
      ...agent,
      status: getAgentStatus(agent),
    })),

    timestamp: new Date().toISOString(),
  };
}

// ==========================================
// GET ALL AI AGENTS
// ==========================================

export function getAIAgents() {
  return AI_AGENTS.map((agent) => ({
    ...agent,
  }));
}

// ==========================================
// EXECUTE AI TASK
// ==========================================

export async function executeAITask({ agent, task, payload = {} } = {}) {
  const startedAt = Date.now();

  const selectedAgent = AI_AGENTS.find((item) => item.id === agent);

  if (!selectedAgent) {
    throw new Error("Unknown AI agent.");
  }

  if (!selectedAgent.enabled) {
    throw new Error(`${selectedAgent.name} is not enabled yet.`);
  }

  let result;

  switch (agent) {
    // ======================================
    // DESIGN AGENT
    // ======================================

    case "design": {
      switch (task) {
        case "recommend-icons":
          result = await recommendIcons(payload);
          break;

        case "search-icons":
          result = await searchIcons(payload);
          break;

        case "verify-icon":
          result = await verifyIcon(payload.iconName);
          break;

        case "get-collections":
          result = getIconCollections();
          break;

        default:
          throw new Error("Unsupported design task.");
      }

      break;
    }

    // ======================================
    // SCORING AGENT
    // ======================================

    case "scoring": {
      result = await executeScoringTask(task, payload);

      break;
    }

    default:
      throw new Error("This AI agent is not implemented yet.");
  }

  const success = result?.success !== false && result?.valid !== false;

  return {
    success,

    agent,

    agentName: selectedAgent.name,

    task,

    result,

    executionTimeMs: Date.now() - startedAt,

    timestamp: new Date().toISOString(),
  };
}
