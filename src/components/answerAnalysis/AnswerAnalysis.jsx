import { useState } from "react";
import "./AnswerAnalysis.css";

// ==========================================
// ERROR CATEGORY LABELS
// ==========================================

const ERROR_LABELS = {
  correct: "Correct Answer",
  missing_answer: "Missing Answer",
  missing_letters: "Missing Letters",
  extra_letters: "Extra Letters",
  incorrect_letter: "Incorrect Letter",
  swapped_letters: "Swapped Letters",
  word_difference: "Possible Spelling Error",
  singular_instead_of_plural: "Singular Instead of Plural",
  plural_instead_of_singular: "Plural Instead of Singular",
  verb_form: "Incorrect Verb Form",
  word_form: "Incorrect Word Form",
  possible_word_form: "Possible Word Form Error",
  synonym: "Similar Meaning",
  antonym: "Opposite Meaning",
  related_vocabulary: "Related Vocabulary",
  different_vocabulary: "Different Vocabulary",
  homophone: "Homophone",
  possible_sound_confusion: "Possible Sound Confusion",
  capitalization_difference: "Capitalization Difference",
};

// ==========================================
// ERROR BREAKDOWN CATEGORY LABELS
// ==========================================

const CATEGORY_LABELS = {
  grammar: "Grammar",
  spelling: "Spelling",
  vocabulary: "Vocabulary",
  word_form: "Word Form",
  pronunciation: "Sound Confusion",
  capitalization: "Capitalization",
  missing: "Missing Answers",
  other: "Other Errors",
};

// ==========================================
// LETTER-BY-LETTER SPELLING COMPARISON
// ==========================================

function LetterComparison({ differences = [] }) {
  if (!differences.length) return null;

  return (
    <div className="aa_letter_comparison">
      <div className="aa_letter_row">
        <span className="aa_label">Your spelling</span>

        <div className="aa_letters">
          {differences
            .filter((part) => part.type !== "missing")
            .map((part, index) => (
              <span key={index} className={`aa_letter_${part.type}`}>
                {part.text}
              </span>
            ))}
        </div>
      </div>

      <div className="aa_letter_row">
        <span className="aa_label">Correct spelling</span>

        <div className="aa_letters">
          {differences
            .filter((part) => part.type !== "extra")
            .map((part, index) => (
              <span key={index} className={`aa_letter_${part.type}`}>
                {part.text}
              </span>
            ))}
        </div>
      </div>

      <div className="aa_legend">
        <span className="aa_legend_extra">Incorrect or extra letters</span>

        <span className="aa_legend_missing">Required letters</span>
      </div>
    </div>
  );
}

// ==========================================
// REUSABLE ANSWER ANALYSIS COMPONENT
// Existing scoring remains authoritative.
// ==========================================

export default function AnswerAnalysis({ results = [], score = null }) {
  const [expanded, setExpanded] = useState({});

  if (!results.length) return null;

  // ==========================================
  // SCORE SUMMARY
  // ==========================================

  const total = score?.total ?? results.length;

  const correct =
    score?.correct ??
    results.filter((result) => result.scoreCorrect ?? result.isCorrect === true)
      .length;

  const incorrect = total - correct;

  const accuracy = total ? Math.round((correct / total) * 100) : 0;

  // ==========================================
  // ERROR CATEGORY BREAKDOWN
  // Always display every major error category,
  // including categories with zero errors.
  // ==========================================

  const errorCounts = {
    grammar: 0,
    spelling: 0,
    vocabulary: 0,
    word_form: 0,
    pronunciation: 0,
    capitalization: 0,
    missing: 0,
    other: 0,
  };

  results.forEach((result) => {
    const accepted = result.scoreCorrect ?? result.isCorrect === true;

    // Do not count answers accepted by the scoring rules.
    if (accepted) return;

    let category = result.category || "other";

    // Display word form separately from grammar.
    // Each incorrect answer is counted only once.
    if (
      result.errorType === "word_form" ||
      result.errorType === "possible_word_form"
    ) {
      category = "word_form";
    }

    // Handle unknown categories safely.
    if (!Object.prototype.hasOwnProperty.call(errorCounts, category)) {
      category = "other";
    }

    errorCounts[category] += 1;
  });

  // Hide Other Errors unless an unknown error is detected.
  const visibleCategories = Object.entries(errorCounts).filter(
    ([category, count]) => category !== "other" || count > 0,
  );

  // ==========================================
  // EXPAND OR COLLAPSE INDIVIDUAL ANSWERS
  // ==========================================

  function toggleAnswer(index) {
    setExpanded((previous) => ({
      ...previous,
      [index]: !previous[index],
    }));
  }

  return (
    <section className="aa_container">
      {/* Analysis heading */}
      <div className="aa_header">
        <div className="aa_header_icon">
          <i className="fa-solid fa-chart-simple" />
        </div>

        <div>
          <h2>Detailed Answer Analysis</h2>
          <p>Understand your mistakes and improve your answers.</p>
        </div>
      </div>

      {/* Score summary */}
      <div className="aa_summary">
        <div className="aa_summary_card">
          <span className="aa_summary_value aa_green">
            {correct}/{total}
          </span>

          <span>Correct Answers</span>
        </div>

        <div className="aa_summary_card">
          <span className="aa_summary_value aa_red">{incorrect}</span>

          <span>Incorrect Answers</span>
        </div>

        <div className="aa_summary_card">
          <span className="aa_summary_value aa_purple">{accuracy}%</span>

          <span>Accuracy</span>
        </div>
      </div>

      {/* Individual answer results */}
      <div className="aa_results">
        {results.map((result, index) => {
          const accepted = result.scoreCorrect ?? result.isCorrect === true;

          const isExpanded = !!expanded[index];

          const label = accepted
            ? "Correct Answer"
            : ERROR_LABELS[result.errorType] || "Review Answer";

          return (
            <article
              key={index}
              className={`aa_result_card ${
                accepted ? "aa_correct" : "aa_incorrect"
              }`}
            >
              {/* Clickable result heading */}
              <button
                type="button"
                className="aa_result_header"
                onClick={() => toggleAnswer(index)}
                aria-expanded={isExpanded}
              >
                <span className="aa_status_icon">
                  <i
                    className={
                      accepted
                        ? "fa-solid fa-circle-check"
                        : "fa-solid fa-circle-xmark"
                    }
                  />
                </span>

                <span className="aa_result_title">
                  <strong>Blank {result.blankNumber || index + 1}</strong>

                  <span className="aa_error_label">{label}</span>
                </span>

                <i
                  className={`fa-solid ${
                    isExpanded ? "fa-chevron-up" : "fa-chevron-down"
                  } aa_chevron`}
                />
              </button>

              {/* Student and correct answers */}
              <div className="aa_answer_comparison">
                <div className="aa_answer_box">
                  <span className="aa_label">Your Answer</span>

                  <strong className={accepted ? "aa_green" : "aa_red"}>
                    {result.studentAnswer || "No answer"}
                  </strong>
                </div>

                <i className="fa-solid fa-arrow-right aa_arrow" />

                <div className="aa_answer_box">
                  <span className="aa_label">Correct Answer</span>

                  <strong className="aa_green">{result.correctAnswer}</strong>
                </div>
              </div>

              {/* Expandable educational feedback */}
              {isExpanded && (
                <div className="aa_explanation">
                  <h4>
                    {accepted ? "Answer Feedback" : "Why is this incorrect?"}
                  </h4>

                  <p>
                    {accepted
                      ? "Your answer was accepted by the scoring rules."
                      : result.message}
                  </p>

                  {/* Letter-by-letter spelling feedback */}
                  {!accepted && result.category === "spelling" && (
                    <LetterComparison differences={result.differences} />
                  )}

                  {/* Learning recommendation */}
                  {!accepted && result.recommendation && (
                    <div className="aa_recommendation">
                      <i className="fa-regular fa-lightbulb" />

                      <div>
                        <strong>Recommendation</strong>

                        <p>{result.recommendation}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* ==========================================
          ERROR BREAKDOWN
          All major categories remain visible.
          ========================================== */}

      <div className="aa_breakdown">
        <h3>Error Breakdown</h3>

        {visibleCategories.map(([category, count]) => (
          <div key={category} className="aa_breakdown_row">
            <span className="aa_category_name">
              {CATEGORY_LABELS[category] || category}
            </span>

            <div
              className="aa_progress_track"
              role="progressbar"
              aria-label={CATEGORY_LABELS[category]}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={
                incorrect ? Math.round((count / incorrect) * 100) : 0
              }
            >
              <div
                className="aa_progress_fill"
                style={{
                  width: `${incorrect ? (count / incorrect) * 100 : 0}%`,
                }}
              />
            </div>

            <strong>{count}</strong>
          </div>
        ))}

        {/* Total number of incorrect answers */}
        <div className="aa_breakdown_total">
          <span>Total Errors</span>
          <strong>{incorrect}</strong>
        </div>
      </div>

      {/* Educational feedback disclaimer */}
      <p className="aa_footer">
        Error analysis is based on automated language rules. It does not change
        your original score.
      </p>
    </section>
  );
}
