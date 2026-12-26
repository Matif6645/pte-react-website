import { countWords as sharedCountWords } from "../../utils/wordCount.js";

import { useEffect, useRef, useState } from "react";

import { getScoringCapabilities, evaluateScoring } from "./aiApi";

import AIScoringResult from "./AIScoringResult";

import "./AIScoringLab.css";

export default function AIScoringLab({ onBack, systemStatus }) {
  const [capabilities, setCapabilities] = useState(null);
  const [mode, setMode] = useState("local");
  const [referenceText, setReferenceText] = useState("");
  const [studentAnswer, setStudentAnswer] = useState("");
  const [keyPoints, setKeyPoints] = useState("");
  const [allowPaidAPI, setAllowPaidAPI] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const running = useRef(false);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const response = await getScoringCapabilities();

        if (active) {
          setCapabilities(response.result);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setInitializing(false);
      }
    }

    initialize();

    return () => {
      active = false;
    };
  }, []);

  const paidMode = mode !== "local";

  const wordCount = sharedCountWords(studentAnswer);

  function changeMode(nextMode) {
    setMode(nextMode);
    setAllowPaidAPI(false);
    setResult(null);
    setError("");
  }

  async function runEvaluation(event) {
    event.preventDefault();

    if (running.current) return;

    if (!studentAnswer.trim() || !referenceText.trim()) {
      setError("Please enter the transcript and answer.");
      return;
    }

    if (paidMode && !allowPaidAPI) {
      setError("Please approve paid API usage.");
      return;
    }

    const points = keyPoints
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

    if (points.length > 30 || points.some((item) => item.length > 500)) {
      setError("Use up to 30 key points, with 500 characters each.");
      return;
    }

    running.current = true;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await evaluateScoring({
        questionType: "listening-sst",
        studentAnswer: studentAnswer.trim(),
        referenceText: referenceText.trim(),
        keyPoints: points,
        mode,
        allowPaidAPI: paidMode && allowPaidAPI,
      });

      setResult(response.result);
    } catch (err) {
      setError(err.message);
    } finally {
      running.current = false;
      setLoading(false);
      setAllowPaidAPI(false);
    }
  }

  const providers = systemStatus?.providers || {};

  return (
    <div className="asl-page">
      <button
        type="button"
        className="asl-back"
        onClick={onBack}
        disabled={loading}
      >
        <i className="fa-solid fa-arrow-left" />
        Back to AI Management
      </button>

      <header className="asl-header">
        <i className="fa-solid fa-brain" />

        <div>
          <h1>AI Scoring Lab</h1>
          <p>Hybrid AI Evaluation System</p>
        </div>
      </header>

      <div className="asl-metrics">
        <StatusCard
          name="NLP Engine"
          detail={providers.languageTool?.online ? "Online" : "Unavailable"}
          ready={providers.languageTool?.online}
        />

        <StatusCard
          name="Qwen 2.5"
          detail={
            providers.ollama?.modelAvailable ? "Available" : "Unavailable"
          }
          ready={providers.ollama?.modelAvailable}
        />

        <StatusCard
          name="GPT"
          detail={
            providers.openai?.configured
              ? "Configured — unverified"
              : "Not configured"
          }
        />
      </div>

      {initializing && (
        <div className="asl-panel">Loading Scoring Agent...</div>
      )}

      {error && (
        <div className="asl-error" role="alert">
          {error}
        </div>
      )}

      {capabilities && (
        <form className="asl-panel" onSubmit={runEvaluation}>
          <h2>Evaluation Settings</h2>

          <fieldset disabled={loading}>
            <label htmlFor="asl-type">Question Type</label>

            <select id="asl-type">
              <option value="listening-sst">Summarize Spoken Text (SST)</option>
            </select>

            <label>AI Evaluation Mode</label>

            <div className="asl-modes">
              {capabilities.modes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={mode === item.id}
                  className={`asl-mode ${mode === item.id ? "selected" : ""}`}
                  onClick={() => changeMode(item.id)}
                >
                  <i className="fa-solid fa-microchip" />

                  <strong>{item.name}</strong>

                  <small>
                    {item.engines
                      .map((engine) => engine.toUpperCase())
                      .join(" + ")}
                  </small>

                  <span>
                    {item.paidAPIRequired ? "Paid API" : "No API charges"}
                  </span>
                </button>
              ))}
            </div>

            <label htmlFor="asl-reference">Reference Transcript</label>

            <textarea
              id="asl-reference"
              rows={6}
              maxLength={20000}
              required
              value={referenceText}
              onChange={(event) => setReferenceText(event.target.value)}
              placeholder="Enter the original listening transcript..."
            />

            <label htmlFor="asl-keypoints">
              Expected Key Points (Optional)
            </label>

            <textarea
              id="asl-keypoints"
              rows={3}
              maxLength={15000}
              value={keyPoints}
              onChange={(event) => setKeyPoints(event.target.value)}
              placeholder="Enter one key point per line..."
            />

            <div className="asl-label-row">
              <label htmlFor="asl-answer">Student Answer</label>

              <span>{wordCount} words</span>
            </div>

            <textarea
              id="asl-answer"
              rows={5}
              maxLength={10000}
              required
              value={studentAnswer}
              onChange={(event) => setStudentAnswer(event.target.value)}
              placeholder="Enter the student's summary..."
            />

            {paidMode && (
              <label className="asl-consent">
                <input
                  type="checkbox"
                  checked={allowPaidAPI}
                  onChange={(event) => setAllowPaidAPI(event.target.checked)}
                />
                I approve paid OpenAI API usage for this evaluation.
              </label>
            )}

            <button
              type="submit"
              className="asl-submit"
              disabled={
                loading ||
                !studentAnswer.trim() ||
                !referenceText.trim() ||
                (paidMode && !allowPaidAPI)
              }
            >
              <i
                className={
                  loading ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-brain"
                }
              />

              {loading ? "AI Evaluation in Progress..." : "Run AI Evaluation"}
            </button>
          </fieldset>

          {loading && (
            <p role="status">
              The selected AI engines are analysing the answer. Please wait.
            </p>
          )}
        </form>
      )}

      <AIScoringResult result={result} />
    </div>
  );
}

function StatusCard({ name, detail, ready }) {
  return (
    <article className="asl-metric">
      <i className="fa-solid fa-server" />

      <strong>{name}</strong>

      <span className={ready === true ? "green" : ready === false ? "red" : ""}>
        {detail}
      </span>
    </article>
  );
}
