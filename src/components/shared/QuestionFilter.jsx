import { useEffect, useMemo, useState } from "react";
import "./QuestionFilter.css";

// ==========================================
// SHARED QUESTION FILTER
// Used by all four PTE skills.
// ==========================================

export default function QuestionFilter({
  open,
  onClose,
  questions = [],
  currentQuestion,
  attemptedQuestionIds = null,
  filterStatusError = "",
  onSelectQuestion,
}) {
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");

  // ==========================================
  // AVAILABLE CATEGORIES
  // ==========================================

  const categories = useMemo(
    () => [...new Set(questions.map((q) => q.category).filter(Boolean))],
    [questions],
  );

  // ==========================================
  // ATTEMPTED QUESTION IDS
  // ==========================================

  const attemptedIds = useMemo(
    () =>
      new Set(
        Array.isArray(attemptedQuestionIds)
          ? attemptedQuestionIds.map(String)
          : [],
      ),
    [attemptedQuestionIds],
  );

  const hasAttemptData = Array.isArray(attemptedQuestionIds);

  // ==========================================
  // FILTER QUESTIONS
  // ==========================================

  const results = useMemo(() => {
    const term = search.trim().toLowerCase();

    return questions.filter((q) => {
      const matchesCategory = category === "all" || q.category === category;

      const matchesDifficulty =
        difficulty === "all" || q.difficulty === difficulty;

      const matchesSearch =
        !term ||
        String(q.title || "")
          .toLowerCase()
          .includes(term) ||
        String(q.id).toLowerCase().includes(term);

      const attempted = attemptedIds.has(String(q.id));

      const matchesStatus =
        !hasAttemptData ||
        status === "all" ||
        (status === "attempted" && attempted) ||
        (status === "new" && !attempted);

      return (
        matchesCategory && matchesDifficulty && matchesSearch && matchesStatus
      );
    });
  }, [
    questions,
    category,
    difficulty,
    status,
    search,
    attemptedIds,
    hasAttemptData,
  ]);

  // ==========================================
  // ESCAPE KEY CLOSES THE FILTER
  // ==========================================

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose?.();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  function clearFilters() {
    setCategory("all");
    setDifficulty("all");
    setStatus("all");
    setSearch("");
  }

  function selectQuestion(question) {
    if (typeof onSelectQuestion !== "function") return;

    onSelectQuestion(question);
    onClose?.();
  }

  if (!open) return null;

  return (
    <div
      className="shared_question_filter practice_filter_overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <section
        className="practice_filter_dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Question Filter"
      >
        {/* FILTER HEADER */}

        <div className="practice_filter_header">
          <div>
            <h3>Question Filter</h3>
            <p>Find a question and jump directly to it.</p>
          </div>

          <button
            type="button"
            className="practice_filter_close"
            aria-label="Close question filter"
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* FILTER CONTROLS */}

        <div className="practice_filter_controls">
          <label>
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            Difficulty
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </label>

          <label>
            Practice status
            <select
              value={hasAttemptData ? status : "all"}
              disabled={!hasAttemptData}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All Questions</option>
              <option value="attempted">Attempted</option>
              <option value="new">Not Attempted</option>
            </select>
          </label>

          <label>
            Question title or ID
            <input
              type="search"
              value={search}
              placeholder="Search questions..."
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        {filterStatusError && (
          <p className="practice_filter_note" role="status">
            {filterStatusError}
          </p>
        )}

        {/* RESULTS SUMMARY */}

        <div className="practice_filter_summary">
          <strong>{results.length} questions found</strong>

          <button type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>

        {/* QUESTION RESULTS */}

        <div className="practice_filter_results">
          {results.length === 0 && <p>No matching questions found.</p>}

          {results.map((q) => (
            <button
              type="button"
              key={`${q.category}-${q.id}`}
              disabled={typeof onSelectQuestion !== "function"}
              className={`practice_filter_result ${
                String(q.id) === String(currentQuestion?.id) &&
                q.category === currentQuestion?.category
                  ? "is-current"
                  : ""
              }`}
              onClick={() => selectQuestion(q)}
            >
              <span>
                <strong>
                  #{q.id} · {q.title}
                </strong>

                <small>
                  {q.category}

                  {attemptedIds.has(String(q.id)) ? " · Attempted" : ""}
                </small>
              </span>

              <span
                className={`practice_filter_difficulty ${String(
                  q.difficulty || "",
                ).toLowerCase()}`}
              >
                {q.difficulty || "Unrated"}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
