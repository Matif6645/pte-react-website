import { useState } from "react";
import "./AnswerAnalysis.css";

// ==========================================
// ERROR CATEGORY LABELS
// ==========================================

const ERROR_LABELS = {
  correct: "Correct Answer",
  missing_answer: "Missing Answer",
  missing_word: "Missing Word",
  extra_word: "Extra Word",
  missing_letters: "Missing Letters",
  extra_letters: "Extra Letters",
  incorrect_letter: "Incorrect Letter",
  swapped_letters: "Swapped Letters",
  word_difference: "Possible Spelling Error",
  singular_instead_of_plural: "Singular Instead of Plural",
  plural_instead_of_singular: "Plural Instead of Singular",
  verb_form: "Verb Form Difference",
  irregular_verb_form: "Irregular Verb Form",
  auxiliary_verb_form: "Auxiliary Verb Form",
  past_instead_of_present: "Past Instead of Present",
  present_instead_of_past: "Present Instead of Past",
  subject_verb_agreement: "Subject-Verb Agreement",
  incorrect_article: "Article Difference",
  demonstrative_number: "Demonstrative Number",
  demonstrative_difference: "Demonstrative Difference",
  modal_verb_difference: "Modal Verb Difference",
  pronoun_form: "Pronoun Form",
  word_form: "Incorrect Word Form",
  possible_word_form: "Possible Word Form Error",
  synonym: "Similar Meaning",
  antonym: "Opposite Meaning",
  related_vocabulary: "Related Vocabulary",
  different_vocabulary: "Different Vocabulary",
  homophone: "Homophone",
  possible_sound_confusion: "Possible Sound Confusion",
  capitalization_difference: "Capitalization Difference",
  punctuation_difference: "Punctuation Difference",
  missing_punctuation: "Missing Punctuation",
  extra_punctuation: "Extra Punctuation",
  incorrect_punctuation: "Incorrect Punctuation",
  incorrect_collocation: "Incorrect Collocation",
  swapped_words: "Swapped Words",
  misplaced_word: "Misplaced Word",
  incorrect_word_sequence: "Incorrect Word Sequence",
  incorrect_selection: "Incorrect Selection",
  missed_selection: "Missed Selection",
  correct_selection: "Correct Selection",
  incorrect_paragraph_position: "Incorrect Paragraph Position",
  repeated_phrase: "Repeated Phrase",
  repeated_spoken_word: "Repeated Spoken Word",
  filler_word: "Filler Word",
  long_pause: "Long Pause",
  very_long_pause: "Very Long Pause",
  possible_pronunciation_issue: "Possible Pronunciation Issue",
  low_recognition_confidence: "Low Recognition Confidence",
};

// ==========================================
// UNIVERSAL CATEGORY CONFIGURATION
// ==========================================

const CATEGORIES = {
  grammar: {
    label: "Grammar",
    icon: "fa-book-open",
    color: "#d97706",
  },

  spelling: {
    label: "Spelling",
    icon: "fa-spell-check",
    color: "#dc4444",
  },

  vocabulary: {
    label: "Vocabulary",
    icon: "fa-language",
    color: "#7653e3",
  },

  wordForm: {
    label: "Word Formation",
    icon: "fa-font",
    color: "#0891b2",
  },

  homophone: {
    label: "Homophones",
    icon: "fa-headphones",
    color: "#2563eb",
  },

  collocation: {
    label: "Collocation",
    icon: "fa-puzzle-piece",
    color: "#9333ea",
  },

  missing: {
    label: "Missing Answers",
    icon: "fa-circle-minus",
    color: "#dc4444",
  },

  extra: {
    label: "Extra Words",
    icon: "fa-circle-plus",
    color: "#ea580c",
  },

  wordOrder: {
    label: "Word Order",
    icon: "fa-arrow-right-arrow-left",
    color: "#4f46e5",
  },

  capitalization: {
    label: "Capitalization",
    icon: "fa-text-height",
    color: "#64748b",
  },

  punctuation: {
    label: "Punctuation",
    icon: "fa-paragraph",
    color: "#64748b",
  },

  selection: {
    label: "Selection",
    icon: "fa-list-check",
    color: "#dc4444",
  },

  sequence: {
    label: "Sequence",
    icon: "fa-list-ol",
    color: "#7653e3",
  },

  comprehension: {
    label: "Comprehension",
    icon: "fa-book",
    color: "#7653e3",
  },

  content: {
    label: "Content",
    icon: "fa-file-lines",
    color: "#0891b2",
  },

  coherence: {
    label: "Coherence",
    icon: "fa-diagram-project",
    color: "#4f46e5",
  },

  pronunciation: {
    label: "Pronunciation",
    icon: "fa-microphone",
    color: "#9333ea",
  },

  fluency: {
    label: "Oral Fluency",
    icon: "fa-wave-square",
    color: "#0891b2",
  },

  wordRecognition: {
    label: "Word Recognition",
    icon: "fa-headphones",
    color: "#2563eb",
  },

  repetition: {
    label: "Repetition",
    icon: "fa-repeat",
    color: "#d97706",
  },

  redundancy: {
    label: "Redundancy",
    icon: "fa-align-left",
    color: "#64748b",
  },

  style: {
    label: "Writing Style",
    icon: "fa-pen-nib",
    color: "#7653e3",
  },

  typography: {
    label: "Typography",
    icon: "fa-font",
    color: "#64748b",
  },

  structure: {
    label: "Structure",
    icon: "fa-layer-group",
    color: "#7653e3",
  },

  form: {
    label: "Form",
    icon: "fa-file",
    color: "#64748b",
  },

  other: {
    label: "Other",
    icon: "fa-circle-info",
    color: "#64748b",
  },
};

// ==========================================
// NORMALIZE OLD AND NEW CATEGORY NAMES
// ==========================================

function getCategory(result) {
  const aliases = {
    word_form: "wordForm",
    word_formation: "wordForm",
    homophones: "homophone",
    word_order: "wordOrder",
    word_recognition: "wordRecognition",
    capitalisation: "capitalization",
    oral_fluency: "fluency",
    missing_word: "missing",
    extra_word: "extra",
  };

  if (
    result.errorType === "word_form" ||
    result.errorType === "possible_word_form"
  ) {
    return "wordForm";
  }

  const category = aliases[result.category] || result.category || "other";

  return CATEGORIES[category] ? category : "other";
}

// ==========================================
// FORMAT ANSWER VALUES SAFELY
// Supports strings, numbers and arrays.
// ==========================================

function formatAnswer(value, fallback = "—") {
  if (Array.isArray(value)) {
    return value.length ? value.map(String).join(", ") : fallback;
  }

  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  return String(value);
}

// ==========================================
// IDENTIFY RESULT STATUS
//
// Keep possible educational issues separate
// from confirmed answer differences.
// ==========================================

function getStatus(result) {
  if (result.category === "system") {
    return "system";
  }

  if (result.isCorrect === false) {
    return "incorrect";
  }

  if (result.category === "correct" || result.isCorrect === true) {
    return "correct";
  }

  if (result.isCorrect === null || result.category) {
    return "possible";
  }

  return result.scoreCorrect ? "correct" : "possible";
}

// ==========================================
// GET HUMAN-READABLE ERROR LABEL
// ==========================================

function getErrorLabel(result) {
  if (getStatus(result) === "correct") {
    return "Correct Answer";
  }

  return (
    ERROR_LABELS[result.errorType] ||
    result.categoryLabel ||
    CATEGORIES[getCategory(result)]?.label ||
    "Review Answer"
  );
}

// ==========================================
// LETTER-BY-LETTER SPELLING COMPARISON
// Original functionality preserved.
// ==========================================

function LetterComparison({ differences = [] }) {
  if (!Array.isArray(differences) || !differences.length) {
    return null;
  }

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
// ANIMATED PERFORMANCE RING
// ==========================================

function AccuracyRing({ accuracy, label = "Accuracy" }) {
  const radius = 48;

  const circumference = 2 * Math.PI * radius;

  const safeAccuracy = Number.isFinite(accuracy)
    ? Math.max(0, Math.min(100, accuracy))
    : null;

  const progress =
    safeAccuracy === null ? 0 : circumference * (safeAccuracy / 100);

  return (
    <div
      className="aa_accuracy_ring"
      role="img"
      aria-label={
        safeAccuracy === null
          ? `${label} unavailable`
          : `${label}: ${safeAccuracy}%`
      }
    >
      <svg viewBox="0 0 120 120">
        <circle className="aa_ring_track" cx="60" cy="60" r={radius} />

        <circle
          className="aa_ring_progress"
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={`${progress} ${circumference}`}
          transform="rotate(-90 60 60)"
        />
      </svg>

      <div className="aa_ring_content">
        <strong>{safeAccuracy === null ? "—" : `${safeAccuracy}%`}</strong>

        <span>{label}</span>
      </div>
    </div>
  );
}

// ==========================================
// PERFORMANCE STATISTIC CARD
// ==========================================

function StatCard({ label, value, icon, color }) {
  return (
    <div className="aa_stat_card">
      <div className="aa_stat_icon" style={{ color }}>
        <i className={`fa-solid ${icon}`} />
      </div>

      <div className="aa_stat_content">
        <strong style={{ color }}>{value}</strong>

        <span>{label}</span>
      </div>
    </div>
  );
}

// ==========================================
// COLOR-CODED SENTENCE COMPARISON
// ==========================================

function SentenceComparison({ words = [] }) {
  if (!words.length) return null;

  return (
    <div className="aa_sentence_section">
      <h3>
        <i className="fa-solid fa-align-left" />
        Sentence Comparison
      </h3>

      <div className="aa_sentence_box">
        <span className="aa_sentence_label">Your Answer</span>

        <div className="aa_sentence_words">
          {words.map((word, index) => (
            <span
              key={index}
              className={`aa_word aa_word_${word.type || "correct"}`}
              title={
                word.type === "missing"
                  ? `Missing: ${word.correctAnswer}`
                  : `Expected: ${word.correctAnswer || "—"}`
              }
            >
              {word.type === "missing"
                ? "[missing]"
                : formatAnswer(word.studentAnswer)}
            </span>
          ))}
        </div>
      </div>

      <div className="aa_sentence_box aa_expected_sentence">
        <span className="aa_sentence_label">Expected Answer</span>

        <div className="aa_sentence_words">
          {words
            .filter((word) => word.type !== "extra")
            .map((word, index) => (
              <span
                key={index}
                className={`aa_word ${
                  word.type === "correct"
                    ? "aa_expected_word"
                    : "aa_expected_highlight"
                }`}
              >
                {formatAnswer(word.correctAnswer)}
              </span>
            ))}
        </div>
      </div>

      <div className="aa_sentence_legend">
        <span>
          <b className="aa_dot aa_dot_green" />
          Correct
        </span>

        <span>
          <b className="aa_dot aa_dot_red" />
          Incorrect
        </span>

        <span>
          <b className="aa_dot aa_dot_amber" />
          Missing
        </span>

        <span>
          <b className="aa_dot aa_dot_blue" />
          Extra
        </span>
      </div>
    </div>
  );
}

// ==========================================
// GET INDIVIDUAL RESULT TITLE
// ==========================================

function getResultTitle(result, index, mode) {
  if (result.blankNumber !== undefined) {
    return `Blank ${result.blankNumber}`;
  }

  if (result.wordNumber !== undefined) {
    return `Word ${result.wordNumber}`;
  }

  if (result.paragraphNumber !== undefined) {
    return `Paragraph ${result.paragraphNumber}`;
  }

  if (result.sentenceNumber != null) {
    return `Sentence ${result.sentenceNumber}`;
  }

  if (mode === "selection") {
    return `Selection ${index + 1}`;
  }

  if (mode === "sentence") {
    return `Word ${index + 1}`;
  }

  if (mode === "word" || !mode) {
    return `Blank ${index + 1}`;
  }

  return `Feedback ${index + 1}`;
}

// ==========================================
// REUSABLE INDIVIDUAL RESULT CARD
// ==========================================

function ResultCard({ result, index, mode, expanded, onToggle }) {
  const status = getStatus(result);
  const category = getCategory(result);

  const accepted = status === "correct";
  const possible = status === "possible";

  const categoryInfo = CATEGORIES[category];

  return (
    <article className={`aa_result_card aa_${status}`}>
      {/* Clickable result heading */}

      <button
        type="button"
        className="aa_result_header"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <span className="aa_status_icon">
          <i
            className={`fa-solid ${
              accepted
                ? "fa-circle-check"
                : possible
                  ? "fa-circle-info"
                  : "fa-circle-xmark"
            }`}
          />
        </span>

        <span className="aa_result_title">
          <strong>{getResultTitle(result, index, mode)}</strong>

          <span
            className="aa_error_label"
            style={{
              color: accepted ? "#16834e" : categoryInfo.color,
            }}
          >
            {getErrorLabel(result)}
          </span>
        </span>

        <i
          className={`fa-solid ${
            expanded ? "fa-chevron-up" : "fa-chevron-down"
          } aa_chevron`}
        />
      </button>

      {/* Student and expected answers */}

      <div className="aa_answer_comparison">
        <div className="aa_answer_box">
          <span className="aa_label">Your Answer</span>

          <strong
            className={accepted ? "aa_green" : possible ? "aa_amber" : "aa_red"}
          >
            {formatAnswer(result.studentAnswer, "No answer")}
          </strong>
        </div>

        <i className="fa-solid fa-arrow-right aa_arrow" />

        <div className="aa_answer_box">
          <span className="aa_label">
            {possible ? "Suggested / Expected" : "Correct Answer"}
          </span>

          <strong className="aa_green">
            {formatAnswer(result.correctAnswer)}
          </strong>
        </div>
      </div>

      {/* Expandable educational feedback */}

      {expanded && (
        <div className="aa_explanation">
          <h4>
            {accepted
              ? "Answer Feedback"
              : possible
                ? "Possible Issue"
                : "Understanding the Difference"}
          </h4>

          <p>
            {result.message ||
              (accepted
                ? "Your answer matches the expected answer."
                : "Review the expected answer.")}
          </p>

          {/* Original letter comparison */}

          {!accepted && category === "spelling" && (
            <LetterComparison differences={result.differences} />
          )}

          {/* Collocation phrase comparison */}

          {result.studentPhrase && result.correctPhrase && (
            <div className="aa_phrase_comparison">
              <span className="aa_red">{result.studentPhrase}</span>

              <i className="fa-solid fa-arrow-right" />

              <span className="aa_green">{result.correctPhrase}</span>
            </div>
          )}

          {/* Recognition timestamps */}

          {Number.isFinite(result.startTime) &&
            Number.isFinite(result.endTime) && (
              <div className="aa_timestamp">
                <i className="fa-regular fa-clock" />
                {result.startTime.toFixed(2)}s{" — "}
                {result.endTime.toFixed(2)}s
              </div>
            )}

          {/* Learning recommendation */}

          {result.recommendation && (
            <div className="aa_recommendation">
              <i className="fa-regular fa-lightbulb" />

              <div>
                <strong>Learning Tip</strong>
                <p>{result.recommendation}</p>
              </div>
            </div>
          )}

          {/* Low-confidence warning */}

          {result.confidence === "low" && (
            <p className="aa_confidence_note">
              Automated suggestion — review the sentence context.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

// ==========================================
// DEFAULT CATEGORIES BY ANALYSIS MODE
// ==========================================

function getDefaultCategories(mode) {
  const configurations = {
    word: [
      "grammar",
      "spelling",
      "vocabulary",
      "wordForm",
      "homophone",
      "collocation",
      "capitalization",
      "missing",
    ],

    sentence: [
      "grammar",
      "spelling",
      "vocabulary",
      "wordForm",
      "homophone",
      "missing",
      "extra",
      "wordOrder",
      "capitalization",
      "punctuation",
    ],

    text: [
      "grammar",
      "spelling",
      "vocabulary",
      "collocation",
      "content",
      "coherence",
      "punctuation",
      "repetition",
    ],

    selection: ["selection", "missing"],

    sequence: ["sequence"],

    speech: [
      "pronunciation",
      "fluency",
      "wordRecognition",
      "content",
      "missing",
      "extra",
    ],
  };

  return configurations[mode] || configurations.word;
}

// ==========================================
// MASTER REUSABLE ANSWER ANALYSIS COMPONENT
//
// Supports both:
// 1. Existing results + score props.
// 2. New universal analysis object.
//
// Original PTE scoring remains authoritative.
// ==========================================

export default function AnswerAnalysis({
  results = [],
  score = null,
  analysis = null,
  questionType = "",
  studentAnswer = "",
  correctAnswer = "",
}) {
  const [expanded, setExpanded] = useState({});
  const [filter, setFilter] = useState("all");
  const [showCorrect, setShowCorrect] = useState(true);

  // ==========================================
  // READ OLD OR NEW ANALYSIS FORMAT
  // ==========================================

  const activeResults = Array.isArray(analysis?.results)
    ? analysis.results
    : Array.isArray(results)
      ? results
      : [];

  const mode =
    analysis?.mode ||
    (activeResults.some(
      (item) =>
        item.wordNumber !== undefined ||
        item.type === "missing" ||
        item.type === "substitution",
    )
      ? "sentence"
      : "word");

  const activeQuestionType = analysis?.questionType || questionType;

  const sentenceAnalysis = analysis?.sections?.sentenceAnalysis;

  const selectionAnalysis = analysis?.sections?.selectionAnalysis;

  const sequenceAnalysis = analysis?.sections?.sequenceAnalysis;

  const alignment =
    analysis?.sections?.wordAlignment ||
    (mode === "sentence"
      ? activeResults.filter((item) =>
          ["correct", "substitution", "missing", "extra"].includes(item.type),
        )
      : []);

  const usableResults = activeResults.filter(
    (item) => getStatus(item) !== "system",
  );

  // ==========================================
  // PRIMARY MISTAKE COUNTS
  //
  // Do not combine diagnostic flags with
  // the original scoring penalty.
  // ==========================================

  const errorCounts = {};
  const possibleCounts = {};

  getDefaultCategories(mode).forEach((category) => {
    errorCounts[category] = 0;
    possibleCounts[category] = 0;
  });

  usableResults.forEach((result) => {
    const category = getCategory(result);
    const status = getStatus(result);

    if (status === "incorrect") {
      errorCounts[category] = (errorCounts[category] || 0) + 1;
    }

    if (status === "possible") {
      possibleCounts[category] = (possibleCounts[category] || 0) + 1;
    }
  });

  const totalErrors = Object.values(errorCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  const totalPossibleIssues = Object.values(possibleCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  // ==========================================
  // SCORE SUMMARY
  //
  // The supplied score takes priority.
  // Diagnostic accuracy is never used to
  // change the original PTE score.
  // ==========================================

  const hasOriginalScore =
    Number.isFinite(score?.total) &&
    Number.isFinite(score?.correct) &&
    score.total >= 0;

  const hasReferenceAnswers = [
    "word",
    "sentence",
    "selection",
    "sequence",
  ].includes(mode);

  const correctResultCount = usableResults.filter(
    (item) => item.scoreCorrect ?? item.isCorrect === true,
  ).length;

  const total = hasOriginalScore
    ? score.total
    : (sentenceAnalysis?.totalWords ??
      selectionAnalysis?.totalCorrectAnswers ??
      sequenceAnalysis?.totalParagraphs ??
      (hasReferenceAnswers
        ? usableResults.filter((item) => item.type !== "extra").length
        : null));

  const correct = hasOriginalScore
    ? score.correct
    : (sentenceAnalysis?.correctWords ??
      selectionAnalysis?.correctSelections ??
      sequenceAnalysis?.correctPositions ??
      (hasReferenceAnswers ? correctResultCount : null));

  const accuracy =
    hasOriginalScore && total > 0
      ? Math.round((correct / total) * 100)
      : (sentenceAnalysis?.accuracy ??
        selectionAnalysis?.accuracy ??
        (hasReferenceAnswers && total > 0
          ? Math.round((correct / total) * 100)
          : null));

  const missingWords =
    sentenceAnalysis?.missingWords ??
    usableResults.filter((item) => item.type === "missing").length;

  const incorrectWords =
    sentenceAnalysis?.incorrectWords ??
    usableResults.filter((item) => item.type === "substitution").length;

  const extraWords =
    sentenceAnalysis?.extraWords ??
    usableResults.filter((item) => item.type === "extra").length;

  const hasWordStatistics = mode === "sentence" && alignment.length > 0;

  // ==========================================
  // COMBINE ERROR CATEGORIES FOR DISPLAY
  // ==========================================

  const categoryKeys = [
    ...new Set([...Object.keys(errorCounts), ...Object.keys(possibleCounts)]),
  ];

  const visibleCategories = categoryKeys.filter(
    (category) =>
      category !== "other" ||
      errorCounts[category] > 0 ||
      possibleCounts[category] > 0,
  );

  // ==========================================
  // INDIVIDUAL ANSWER FILTERS
  // Keep the original result index stable.
  // ==========================================

  const filteredResults = activeResults
    .map((result, index) => ({
      result,
      index,
    }))
    .filter(({ result }) => {
      const status = getStatus(result);

      if (status === "system") {
        return false;
      }

      if (!showCorrect && status === "correct") {
        return false;
      }

      if (filter === "all") return true;

      if (filter === "incorrect") {
        return status === "incorrect";
      }

      if (filter === "possible") {
        return status === "possible";
      }

      if (filter === "correct") {
        return status === "correct";
      }

      return status !== "correct" && getCategory(result) === filter;
    });

  // ==========================================
  // LEARNING RECOMMENDATIONS
  // ==========================================

  const recommendations = Array.isArray(analysis?.recommendations)
    ? analysis.recommendations
    : [];

  const uniqueRecommendations = [
    ...new Map(
      recommendations
        .filter((item) => item?.message)
        .map((item) => [item.message, item]),
    ).values(),
  ];

  // ==========================================
  // EXPAND / COLLAPSE
  // ==========================================

  function toggleAnswer(index) {
    setExpanded((previous) => ({
      ...previous,
      [index]: !previous[index],
    }));
  }

  function expandAll() {
    setExpanded(
      Object.fromEntries(filteredResults.map(({ index }) => [index, true])),
    );
  }

  function collapseAll() {
    setExpanded({});
  }

  function selectFilter(value) {
    setFilter(value);

    if (value === "correct") {
      setShowCorrect(true);
    }
  }

  if (!activeResults.length && !analysis) {
    return null;
  }

  // ==========================================
  // MAIN COMPONENT RENDER
  // ==========================================

  return (
    <section className="aa_container">
      {/* ANALYSIS HEADER */}

      <div className="aa_header">
        <div className="aa_header_icon">
          <i className="fa-solid fa-chart-simple" />
        </div>

        <div className="aa_header_text">
          <h2>Detailed Answer Analysis</h2>

          <p>Understand your mistakes and improve your performance.</p>
        </div>

        <span className="aa_analysis_badge">
          <i className="fa-solid fa-graduation-cap" />
          Learning Feedback
        </span>
      </div>

      {/* INVALID OR UNAVAILABLE ANALYSIS */}

      {analysis?.isValid === false && (
        <div className="aa_notice">
          <i className="fa-solid fa-circle-info" />
          Some analysis data is unavailable. Review the question configuration
          or submitted answer.
        </div>
      )}

      {/* PERFORMANCE DASHBOARD */}

      <div className="aa_performance">
        <div className="aa_performance_main">
          <AccuracyRing
            accuracy={accuracy}
            label={hasOriginalScore ? "Score" : "Match Rate"}
          />

          <div className="aa_performance_text">
            <h3>Performance Summary</h3>

            <p>
              {hasOriginalScore
                ? "Your original practice score."
                : accuracy !== null
                  ? "Diagnostic answer matching."
                  : "Educational language feedback."}
            </p>
          </div>
        </div>

        <div className="aa_stats">
          {total !== null && correct !== null && (
            <StatCard
              label={
                hasOriginalScore
                  ? "Original Score"
                  : hasWordStatistics
                    ? "Correct Words"
                    : "Correct Answers"
              }
              value={`${correct}/${total}`}
              icon="fa-circle-check"
              color="#16834e"
            />
          )}

          {hasWordStatistics ? (
            <>
              <StatCard
                label="Incorrect Words"
                value={incorrectWords}
                icon="fa-circle-xmark"
                color="#dc4444"
              />

              <StatCard
                label="Missing Words"
                value={missingWords}
                icon="fa-circle-minus"
                color="#d97706"
              />

              <StatCard
                label="Extra Words"
                value={extraWords}
                icon="fa-circle-plus"
                color="#2563eb"
              />
            </>
          ) : (
            <StatCard
              label="Answer Differences"
              value={totalErrors}
              icon="fa-circle-xmark"
              color="#dc4444"
            />
          )}

          <StatCard
            label="Possible Issues"
            value={totalPossibleIssues}
            icon="fa-circle-info"
            color="#7653e3"
          />
        </div>
      </div>

      {/* COLOR-CODED SENTENCE COMPARISON */}

      {hasWordStatistics && <SentenceComparison words={alignment} />}

      {/* ORIGINAL TEXT FALLBACK */}

      {!hasWordStatistics &&
        mode === "sentence" &&
        (studentAnswer || correctAnswer) && (
          <div className="aa_sentence_section">
            <h3>Sentence Comparison</h3>

            <div className="aa_sentence_box">
              <span className="aa_label">Your Answer</span>

              <p>{formatAnswer(studentAnswer, "No answer")}</p>
            </div>

            <div className="aa_sentence_box">
              <span className="aa_label">Expected Answer</span>

              <p>{formatAnswer(correctAnswer)}</p>
            </div>
          </div>
        )}

      {/* ERROR BREAKDOWN */}

      <div className="aa_breakdown">
        <div className="aa_section_heading">
          <h3>
            <i className="fa-solid fa-chart-bar" />
            Mistake Breakdown
          </h3>

          <span className="aa_count_label">{totalErrors} differences</span>
        </div>

        {visibleCategories.map((category) => {
          const info = CATEGORIES[category];

          const count = errorCounts[category] || 0;

          const possibleCount = possibleCounts[category] || 0;

          const percentage = totalErrors > 0 ? (count / totalErrors) * 100 : 0;

          return (
            <button
              key={category}
              type="button"
              className={`aa_breakdown_row ${
                filter === category ? "aa_breakdown_active" : ""
              }`}
              onClick={() =>
                selectFilter(filter === category ? "all" : category)
              }
              aria-pressed={filter === category}
            >
              <i
                className={`fa-solid ${info.icon} aa_category_icon`}
                style={{
                  color: info.color,
                }}
              />

              <span className="aa_category_name">{info.label}</span>

              <div
                className="aa_progress_track"
                role="progressbar"
                aria-label={info.label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percentage)}
              >
                <div
                  className="aa_progress_fill"
                  style={{
                    width: `${percentage}%`,
                    background: info.color,
                  }}
                />
              </div>

              <strong>{count}</strong>

              {possibleCount > 0 && (
                <span className="aa_possible_count" title="Possible issues">
                  +{possibleCount}?
                </span>
              )}
            </button>
          );
        })}

        <div className="aa_breakdown_total">
          <span>Total Answer Differences</span>

          <strong>{totalErrors}</strong>
        </div>

        {totalPossibleIssues > 0 && (
          <p className="aa_possible_note">
            {totalPossibleIssues} additional possible issues are shown
            separately from answer differences.
          </p>
        )}
      </div>

      {/* INDIVIDUAL ANSWER RESULTS */}

      <div className="aa_details">
        <div className="aa_section_heading">
          <h3>
            <i className="fa-solid fa-magnifying-glass" />
            Detailed Feedback
          </h3>

          <span className="aa_count_label">
            {filteredResults.length} results
          </span>
        </div>

        {/* FILTER TOOLBAR */}

        <div className="aa_filter_toolbar">
          <div className="aa_filters">
            {[
              ["all", "All"],
              ["incorrect", "Mistakes"],
              ["possible", "Possible Issues"],
              ["correct", "Correct"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`aa_filter_button ${
                  filter === value ? "aa_filter_active" : ""
                }`}
                aria-pressed={filter === value}
                onClick={() => selectFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="aa_category_select">
            <i className="fa-solid fa-filter" />

            <select
              aria-label="Filter by category"
              value={visibleCategories.includes(filter) ? filter : ""}
              onChange={(event) => selectFilter(event.target.value || "all")}
            >
              <option value="">All Categories</option>

              {visibleCategories.map((category) => (
                <option key={category} value={category}>
                  {CATEGORIES[category].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* EXPANSION CONTROLS */}

        <div className="aa_result_controls">
          <label className="aa_checkbox">
            <input
              type="checkbox"
              checked={showCorrect}
              onChange={(event) => setShowCorrect(event.target.checked)}
            />
            Show correct answers
          </label>

          <div className="aa_expand_controls">
            <button type="button" onClick={expandAll}>
              Expand All
            </button>

            <button type="button" onClick={collapseAll}>
              Collapse All
            </button>
          </div>
        </div>

        {/* DETAILED RESULT CARDS */}

        <div className="aa_results">
          {filteredResults.length === 0 ? (
            <div className="aa_empty">
              <i className="fa-regular fa-circle-check" />

              <p>No results match this filter.</p>
            </div>
          ) : (
            filteredResults.map(({ result, index }) => (
              <ResultCard
                key={`${activeQuestionType}-${index}`}
                result={result}
                index={index}
                mode={mode}
                expanded={!!expanded[index]}
                onToggle={() => toggleAnswer(index)}
              />
            ))
          )}
        </div>
      </div>

      {/* PERSONALIZED LEARNING PLAN */}

      {uniqueRecommendations.length > 0 && (
        <div className="aa_learning_plan">
          <div className="aa_section_heading">
            <h3>
              <i className="fa-solid fa-lightbulb" />
              Personalised Recommendations
            </h3>
          </div>

          {uniqueRecommendations.map((item, index) => (
            <div key={index} className="aa_learning_item">
              <div className="aa_learning_icon">
                <i className="fa-solid fa-graduation-cap" />
              </div>

              <div>
                <strong>{item.title || "Learning Tip"}</strong>

                <p>{item.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUPPLEMENTARY ENGINE DETAILS
          Avoid duplicate primary counts. */}

      {analysis?.sections &&
        [
          ["wordOrder", "Word Order"],
          ["punctuation", "Punctuation"],
          ["languageTool", "Advanced Language"],
        ].map(([name, label]) => {
          const section = analysis.sections[name];

          if (!section) return null;

          if (section.available === false) {
            return (
              <p key={name} className="aa_engine_note">
                {label}: {section.message || "Unavailable"}
              </p>
            );
          }

          if (!section.results?.length) {
            return null;
          }

          return (
            <details key={name} className="aa_supplementary">
              <summary>
                {label} — Additional Feedback ({section.results.length})
              </summary>

              {section.results.map((result, index) => (
                <ResultCard
                  key={index}
                  result={result}
                  index={index}
                  mode="text"
                  expanded={true}
                  onToggle={() => {}}
                />
              ))}

              <p className="aa_possible_note">
                Supplementary findings may overlap with primary results.
              </p>
            </details>
          );
        })}

      {/* EDUCATIONAL FEEDBACK DISCLAIMER */}

      <p className="aa_footer">
        <i className="fa-solid fa-circle-info" />
        Automated feedback may contain uncertain classifications. It does not
        change your original PTE practice score.
      </p>
    </section>
  );
}
