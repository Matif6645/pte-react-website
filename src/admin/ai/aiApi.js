import { supabase } from "../supabaseClient";

const API_URL = (import.meta.env.VITE_AI_API_URL || "").replace(/\/+$/, "");

// ==========================================
// AUTHENTICATED AI REQUEST
// ==========================================

async function aiRequest(endpoint, { method = "GET", body } = {}) {
  if (!API_URL) {
    throw new Error("AI API URL is not configured.");
  }

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

  const token = data.session?.access_token;

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(`${API_URL}/api/ai${endpoint}`, {
    method,

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },

    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),

    signal: AbortSignal.timeout(300000),
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(
      result.error || result.result?.message || "AI request failed.",
    );
  }

  return result;
}

// ==========================================
// CENTRAL AI MANAGEMENT
// ==========================================

export function getAIStatus() {
  return aiRequest("/status");
}

export function getAIAgents() {
  return aiRequest("/agents");
}

// ==========================================
// AI DESIGN AGENT
// ==========================================

export function getIconCollections() {
  return aiRequest("/icons/collections");
}

export function searchIcons(payload) {
  return aiRequest("/icons/search", {
    method: "POST",
    body: payload,
  });
}

export function verifyIcon(iconName) {
  return aiRequest("/icons/verify", {
    method: "POST",
    body: { iconName },
  });
}

export function recommendIcons(payload) {
  return aiRequest("/icons/recommend", {
    method: "POST",
    body: payload,
  });
}

// ==========================================
// WEBSITE ICON MANAGEMENT
// ==========================================

export function getWebsiteIconLocations() {
  return aiRequest("/website-icons/locations");
}

export function getWebsiteIcons() {
  return aiRequest("/website-icons");
}

export function publishWebsiteIcon(payload) {
  return aiRequest("/website-icons/publish", {
    method: "POST",
    body: payload,
  });
}

// ==========================================
// AI SCORING AGENT
// ==========================================

export function getScoringCapabilities() {
  return aiRequest("/scoring/capabilities");
}

export function evaluateScoring(payload) {
  return aiRequest("/scoring/evaluate", {
    method: "POST",
    body: payload,
  });
}
