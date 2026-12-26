const CRITERIA = [
  { id: "content", label: "Content", max: 4 },
  { id: "grammar", label: "Grammar", max: 2 },
  { id: "vocabulary", label: "Vocabulary", max: 2 },
  { id: "spelling", label: "Spelling", max: 2 },
  { id: "form", label: "Form", max: 2 },
];

export default function AIScoringResult({ result }) {
  if (!result) return null;

  const assessment = result.assessment;

  const score =
    assessment?.available === true
      ? assessment.score ?? null
      : null;

  const diagnosticScore =
    result.diagnosticScore ?? result.score ?? null;

  const warnings = Array.isArray(assessment?.warnings)
    ? assessment.warnings
    : [];
  const analysis = result.errorAnalysis || {};
  const counts = analysis.validationCounts || {};
  const corrections = analysis.results || [];
  const resolution = result.scoring?.resolution || {};
  const performance = result.performance || {};
  const usage = result.usage || {};
  const health = result.engineHealth || {};

  return (
    <section className="asl-results">
      <div className="asl-panel">
        <h2>
          <i className="fa-solid fa-chart-column" />
          Evaluation Results
        </h2>

        <div className="asl-notice">
          Experimental result — student marks are unchanged.
        </div>

        <div className="asl-metrics">
          <Metric
            label="Provisional Assessment"
            value={
              score
                ? `${score.finalScore}/${score.maximumScore}`
                : "Pending review"
            }
          />

          <Metric label="Diagnostic Raw Score" value={diagnosticScore?.rawScore ?? "—"} />

          <Metric label="Word Count" value={diagnosticScore?.wordCount ?? "—"} />

          <Metric
            label="Processing Time"
            value={
              performance.totalExecutionTimeMs != null
                ? `${(performance.totalExecutionTimeMs / 1000).toFixed(2)}s`
                : "—"
            }
          />
        </div>

        <p>
          Assessment status:{" "}
          {assessment?.status ?? "review_required"}
        </p>

        <p>Engine status: {result.status}</p>

        {diagnosticScore && (
          <p>
            Diagnostic estimate: {diagnosticScore.finalScore}/
            {diagnosticScore.maximumScore}.
            Not a validated student assessment.
          </p>
        )}

        {warnings.length > 0 && (
          <div className="asl-notice">
            <strong>Assessment review reasons</strong>
            <ul>
              {warnings.map((warning, index) => (
                <li key={index}>
                  {String(warning.code || "REVIEW_REQUIRED")
                    .replaceAll("_", " ")}
                </li>
              ))}
            </ul>
          </div>
        )}

        {score?.formFeedback && <p>{score.formFeedback}</p>}

        {!score && (
          <p>Assessment withheld. Manual review is required.</p>
        )}
      </div>

      <div className="asl-panel">
        <h2>Provisional Assessment Breakdown</h2>

        {CRITERIA.map((criterion) => {
          const value = score?.scores?.[criterion.id];

          return (
            <div className="asl-score-row" key={criterion.id}>
              <span>{criterion.label}</span>

              <div className="asl-progress">
                <div
                  style={{
                    width: `${((value ?? 0) / criterion.max) * 100}%`,
                  }}
                />
              </div>

              <strong>
                {value ?? "—"}/{criterion.max}
              </strong>
            </div>
          );
        })}
      </div>

      <div className="asl-panel">
        <h2>Diagnostic AI Model Comparison</h2>

        <div className="asl-table-wrapper">
          <table className="asl-table">
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Qwen</th>
                <th>GPT</th>
                <th>Resolved</th>
              </tr>
            </thead>

            <tbody>
              {CRITERIA.filter((item) => item.id !== "form").map((item) => {
                const row = resolution[item.id];

                return (
                  <tr key={item.id}>
                    <td>{item.label}</td>
                    <td>{row?.qwenScore ?? "—"}</td>
                    <td>{row?.gptScore ?? "—"}</td>
                    <td>{row?.score ?? "Review"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="asl-panel">
        <h2>Contextual Validation</h2>

        <div className="asl-metrics">
          <Metric
            label="Supported"
            value={counts.supported ?? 0}
            color="green"
          />

          <Metric label="Rejected" value={counts.rejected ?? 0} color="red" />

          <Metric
            label="Uncertain"
            value={counts.uncertain ?? 0}
            color="orange"
          />
        </div>

        {corrections.length === 0 && (
          <p>No correction suggestions were returned.</p>
        )}

        {corrections.map((item, index) => (
          <article key={index} className="asl-correction">
            <div className="asl-correction-header">
              <div>
                <span className="asl-original">{item.original}</span>

                <i className="fa-solid fa-arrow-right" />

                <span className="asl-replacement">{item.correction}</span>
              </div>

              <span className={`asl-tag asl-${item.contextualDecision}`}>
                {item.contextualDecision}
              </span>
            </div>

            <p>{item.contextualExplanation || "Manual review required."}</p>

            <small>
              Category: {item.category || "Unknown"}
              {" · "}
              Evidence confidence: {item.confidence}
            </small>
          </article>
        ))}
      </div>

      <div className="asl-panel">
        <h2>AI Engine Performance</h2>

        <div className="asl-table-wrapper">
          <table className="asl-table">
            <thead>
              <tr>
                <th>Engine</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>

            <tbody>
              {["nlp", "spacy", "qwen", "gpt"].map((engine) => {
                const time = performance[`${engine}ExecutionTimeMs`];

                const status = health.completed?.includes(engine)
                  ? "Completed"
                  : health.failed?.includes(engine)
                    ? "Failed"
                    : health.degraded?.includes(engine)
                      ? "Degraded"
                      : "Not selected";

                return (
                  <tr key={engine}>
                    <td>{engine.toUpperCase()}</td>
                    <td>{status}</td>
                    <td>{time == null ? "—" : `${time} ms`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="asl-metrics">
          <Metric
            label="Local Tokens"
            value={usage.local?.totalTokens ?? "—"}
          />

          <Metric
            label="Cloud Tokens"
            value={usage.cloud?.totalTokens ?? "—"}
          />

          <Metric
            label="Paid API Requested"
            value={usage.paidAPIRequested ? "Yes" : "No"}
          />
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value, color = "" }) {
  return (
    <article className="asl-metric">
      <span>{label}</span>
      <strong className={color}>{value}</strong>
    </article>
  );
}
