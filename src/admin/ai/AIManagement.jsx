import { useEffect, useState } from "react";

import { getAIStatus } from "./aiApi";

import AIIconStudio from "./AIIconStudio";
import AIScoringLab from "./AIScoringLab";

import "./AIManagement.css";

export default function AIManagement() {
  const [status, setStatus] = useState(null);
  const [activeStudio, setActiveStudio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStatus() {
    setLoading(true);
    setError("");

    try {
      const result = await getAIStatus();
      setStatus(result);
    } catch (err) {
      setStatus(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  // ========================================
  // AI ICON STUDIO
  // ========================================

  if (activeStudio === "design") {
    return <AIIconStudio onBack={() => setActiveStudio(null)} />;
  }

  // ========================================
  // AI SCORING LAB
  // ========================================

  if (activeStudio === "scoring") {
    return (
      <AIScoringLab
        systemStatus={status}
        onBack={() => {
          setActiveStudio(null);
          loadStatus();
        }}
      />
    );
  }

  const providers = status?.providers || {};
  const agents = status?.agents || [];

  return (
    <div className="ai-management">
      <header className="ai-management-header">
        <div>
          <h1>
            <i className="fa-solid fa-brain" />
            AI Management
          </h1>

          <p>Central Intelligence System</p>
        </div>

        <button
          onClick={loadStatus}
          disabled={loading}
          className="ai-refresh-button"
        >
          <i className="fa-solid fa-rotate" />

          {loading ? "Checking..." : "Refresh"}
        </button>
      </header>

      {loading && (
        <div className="ai-message">Connecting to AI Controller...</div>
      )}

      {error && <div className="ai-error">{error}</div>}

      {status && (
        <>
          <div className="ai-provider-grid">
            <ProviderCard
              icon="fa-brain"
              title="Local AI Model"
              value={providers.ollama?.selectedModel}
              ready={providers.ollama?.modelAvailable}
            />

            <ProviderCard
              icon="fa-server"
              title="Ollama"
              value={providers.ollama?.provider}
              ready={providers.ollama?.online}
            />

            <ProviderCard
              icon="fa-palette"
              title="Iconify"
              value={`${providers.iconify?.approvedCollections || 0} collections`}
              ready={
                providers.iconify?.online && providers.iconify?.searchAvailable
              }
            />

            <ProviderCard
              icon="fa-spell-check"
              title="LanguageTool"
              value={
                providers.languageTool?.version
                  ? `Version ${providers.languageTool.version}`
                  : "NLP Grammar Engine"
              }
              ready={providers.languageTool?.online}
            />

            <ProviderCard
              icon="fa-cloud"
              title="OpenAI"
              value={
                providers.openai?.configured ? "Configured" : "Not configured"
              }
            />
          </div>

          <h2 className="ai-section-title">AI Agents</h2>

          <div className="ai-agent-grid">
            {agents.map((agent) => (
              <article className="ai-agent-card" key={agent.id}>
                <div className="ai-agent-icon">
                  <i
                    className={
                      agent.id === "scoring"
                        ? "fa-solid fa-brain"
                        : "fa-solid fa-robot"
                    }
                  />
                </div>

                <h3>{agent.name}</h3>

                {agent.id === "design" && (
                  <button
                    type="button"
                    className="ai-open-studio"
                    disabled={agent.status !== "ready"}
                    onClick={() => setActiveStudio("design")}
                  >
                    <i className="fa-solid fa-wand-magic-sparkles" />
                    Open Icon Studio
                  </button>
                )}

                {agent.id === "scoring" && (
                  <button
                    type="button"
                    className="ai-open-studio"
                    disabled={!agent.enabled}
                    onClick={() => setActiveStudio("scoring")}
                  >
                    <i className="fa-solid fa-flask" />
                    Open Scoring Lab
                  </button>
                )}

                <p>{agent.description}</p>

                <span className={`ai-status ai-status-${agent.status}`}>
                  {agent.status}
                </span>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ProviderCard({ icon, title, value, ready }) {
  return (
    <article className="ai-provider-card">
      <div className="ai-agent-icon">
        <i className={`fa-solid ${icon}`} />
      </div>

      <p>{title}</p>

      <h3>{value || "Unavailable"}</h3>

      {typeof ready === "boolean" && (
        <span
          className={
            ready
              ? "ai-status ai-status-ready"
              : "ai-status ai-status-unavailable"
          }
        >
          {ready ? "Ready" : "Unavailable"}
        </span>
      )}
    </article>
  );
}
