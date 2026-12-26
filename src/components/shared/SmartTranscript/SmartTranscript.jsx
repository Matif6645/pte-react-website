import { useState } from "react";
import "./SmartTranscript.css";

const SIGNALS = [
  "although",
  "however",
  "therefore",
  "because",
  "rather than",
  "for example",
  "but",
  "so",
  "even if",
  "instead",
  "once",
];
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Reusable: exact transcript remains the source of truth.
export default function SmartTranscript({
  transcript = "",
  analysis,
  title = "",
}) {
  const [tab, setTab] = useState("smart");
  const [enabled, setEnabled] = useState({
    main: true,
    detail: true,
    signal: true,
    vocab: true,
  });
  const text = String(transcript || "");
  const valid = analysis?.originalTranscript === text;
  const vocab =
    valid && Array.isArray(analysis.vocabulary) ? analysis.vocabulary : [];
  const main =
    valid && Array.isArray(analysis.mainIdeaIndices)
      ? analysis.mainIdeaIndices
      : [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  const words = [...SIGNALS, ...vocab.map((v) => v.word)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(\\b(?:${words.map(escapeRegExp).join("|")})\\b)`,
    "gi",
  );
  function renderSentence(sentence) {
    return sentence.split(pattern).map((part, i) => {
      const entry = vocab.find(
        (v) => v.word.toLowerCase() === part.toLowerCase(),
      );
      const signal = SIGNALS.includes(part.toLowerCase());
      if (enabled.vocab && entry)
        return (
          <mark key={i} className="st-vocab" title={entry.meaning}>
            {part}
          </mark>
        );
      if (enabled.signal && signal)
        return (
          <mark key={i} className="st-signal">
            {part}
          </mark>
        );
      return part;
    });
  }
  return (
    <section className="st-panel" aria-label="AI Smart Transcript">
      <header className="st-header">
        <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
        <div>
          <h3>AI Smart Transcript</h3>
          <p>{title}</p>
        </div>
      </header>
      <div className="st-tabs" aria-label="Transcript views">
        {[
          ["smart", "Smart Transcript"],
          ["original", "Original"],
          ["simple", "Simple English"],
          ["vocab", "Vocabulary"],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {!valid && (
        <p className="st-note">
          Prepared AI analysis is not available for this transcript yet.
          Original text and signal word highlighting are available.
        </p>
      )}
      {tab === "smart" && (
        <>
          <div className="st-filters">
            {[
              ["main", "Main idea"],
              ["detail", "Supporting details"],
              ["signal", "Signal words"],
              ["vocab", "Vocabulary"],
            ].map(([id, label]) => (
              <label key={id} className={`st-${id}`}>
                <input
                  type="checkbox"
                  checked={enabled[id]}
                  onChange={(e) =>
                    setEnabled((p) => ({ ...p, [id]: e.target.checked }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
          <p className="st-transcript">
            {sentences.map((sentence, i) => (
              <span
                key={i}
                className={
                  valid
                    ? main.includes(i)
                      ? enabled.main
                        ? "st-main"
                        : ""
                      : enabled.detail
                        ? "st-detail"
                        : ""
                    : ""
                }
              >
                {renderSentence(sentence)}{" "}
              </span>
            ))}
          </p>
        </>
      )}
      {tab === "original" && <p className="st-transcript">{text}</p>}
      {tab === "simple" && (
        <p className="st-transcript">
          {valid
            ? analysis.simpleEnglish || "Not available."
            : "Not available."}
        </p>
      )}
      {tab === "vocab" && (
        <div className="st-words">
          {vocab.length ? (
            vocab.map((v) => (
              <article key={v.word}>
                <strong>{v.word}</strong>
                <p>{v.meaning}</p>
                <small>Example: {v.example}</small>
              </article>
            ))
          ) : (
            <p>No vocabulary analysis available yet.</p>
          )}
        </div>
      )}
      {valid && analysis.keyTakeaway && (
        <aside className="st-takeaway">
          <strong>
            <i className="fa-regular fa-lightbulb" /> Key takeaway
          </strong>
          <p>{analysis.keyTakeaway}</p>
        </aside>
      )}
    </section>
  );
}
