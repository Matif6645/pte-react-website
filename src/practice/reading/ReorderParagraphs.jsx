import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";
import reorderIcon from "../../assets/reorder-icon.png";
import "./ReorderParagraphs.css";

// Match the category names used in the admin question database.
// Only categories containing questions are shown in this practice screen.
const CATEGORY_NAMES = [
  "SCIENCE",
  "ENVIRONMENT",
  "EDUCATION",
  "BUSINESS",
  "HEALTH",
  "HISTORY",
  "ARTS",
  "SOCIETY",
  "PSYCHOLOGY",
];

// Support legacy question records without changing their stored values.
function normalizeCategory(value) {
  const name = String(value || "")
    .trim()
    .toUpperCase();
  const aliases = {
    "SCIENCE & TECHNOLOGY": "SCIENCE",
    BIOLOGY: "SCIENCE",
    "MEDICAL SCIENCE": "HEALTH",
    MEDICAL: "HEALTH",
  };
  return aliases[name] || name || "SCIENCE";
}

function shuffleParagraphs(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Avoid presenting the original sequence for any paragraph count.
  if (copy.length > 1 && copy.every((p, i) => p.id === list[i].id)) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }
  return copy;
}

function emptySlots(count) {
  return Array.from({ length: count }, () => null);
}

// Draw each selected paragraph's connection using its current on-screen position.
// Measuring the SVG itself keeps the lines aligned at different page zoom levels.
function ReorderConnections({ boardRef, answers, jumbled, isChecked }) {
  const svgRef = useRef(null);
  const [geometry, setGeometry] = useState({ width: 1, height: 1, lines: [] });

  useLayoutEffect(() => {
    const board = boardRef.current;
    const svg = svgRef.current;
    if (!board || !svg) return;

    let frame = 0;
    const sources = new Map(
      Array.from(board.querySelectorAll("[data-paragraph-id]")).map(
        (element) => [element.dataset.paragraphId, element],
      ),
    );
    const slots = board.querySelectorAll(".answer_slots > .answer_slot");

    function measure() {
      const bounds = svg.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const lines = [];
      answers.forEach((paragraph, index) => {
        if (!paragraph) return;
        const source = sources.get(String(paragraph.id));
        const target = slots[index];
        if (!source || !target) return;

        const from = source.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        // On narrow screens the columns stack; avoid lines crossing the text.
        if (to.left <= from.right) return;

        lines.push({
          id: paragraph.id,
          x1: from.right - bounds.left,
          y1: from.top + from.height / 2 - bounds.top,
          x2: to.left - bounds.left,
          y2: to.top + to.height / 2 - bounds.top,
        });
      });

      const next = { width: bounds.width, height: bounds.height, lines };
      setGeometry((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    }

    function scheduleMeasure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    measure();
    // Recalculate after cards grow, the viewport resizes, or answers move.
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(board);
    sources.forEach((element) => observer.observe(element));
    slots.forEach((element) => observer.observe(element));
    window.addEventListener("resize", scheduleMeasure);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [boardRef, answers, jumbled, isChecked]);

  return (
    <svg
      ref={svgRef}
      className="reorder_connections"
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {geometry.lines.map(({ id, x1, y1, x2, y2 }) => (
        <g key={id}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} />
          <circle cx={x1} cy={y1} r="2.5" />
          <circle cx={x2} cy={y2} r="2.5" />
        </g>
      ))}
    </svg>
  );
}

function ReorderParagraphs({ onBack, initialCategory }) {
  const boardRef = useRef(null);
  const [selectedCategory, setSelectedCategory] = useState(
    normalizeCategory(initialCategory || "SCIENCE"),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [jumbledMap, setJumbledMap] = useState({});
  const [answersMap, setAnswersMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});
  const [dragParaId, setDragParaId] = useState(null);
  const [dragFrom, setDragFrom] = useState(null);

  // Load only real database questions. No hardcoded fallback.
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadQuestions() {
      try {
        const { data, error } = await supabase
          .from("reorder_paragraphs")
          .select("id, title, difficulty, category, time, payload")
          .order("id", { ascending: true });
        if (error) throw error;
        // Convert the JSONB payload to the existing reorder board format.
        const rows = (data || [])
          .map((row) => {
            const payload = row.payload || {};
            // Preserve explicit answer order; never guess an answer for malformed data.
            const rawParagraphs = payload.paragraphsList || payload.paragraphs;
            const paragraphsList = Array.isArray(rawParagraphs)
              ? rawParagraphs.map((p) => ({ ...p, id: String(p?.id ?? "") }))
              : [];
            const correctOrder = Array.isArray(payload.correctOrder)
              ? payload.correctOrder.map(String)
              : [];
            if (
              !Array.isArray(paragraphsList) ||
              paragraphsList.length < 2 ||
              !Array.isArray(correctOrder) ||
              correctOrder.length !== paragraphsList.length ||
              new Set(correctOrder).size !== correctOrder.length ||
              new Set(paragraphsList.map((p) => p?.id)).size !==
                paragraphsList.length ||
              !paragraphsList.every(
                (p) =>
                  p &&
                  p.id &&
                  typeof p.text === "string" &&
                  p.text.trim() &&
                  correctOrder.includes(p.id),
              )
            ) {
              console.warn(
                `Skipping invalid paragraph payload for question ${row.id}`,
              );
              return null;
            }
            return {
              ...row,
              title: row.title || "Untitled question",
              difficulty: row.difficulty || "Medium",
              category: normalizeCategory(row.category),
              paragraphs: paragraphsList.length,
              paragraphsList,
              correctOrder,
            };
          })
          .filter(Boolean);
        if (!cancelled) {
          setQuestions(rows);
          if (data?.length && !rows.length) {
            setLoadError(
              "Questions were found, but none have a valid paragraph answer key.",
            );
          }
        }
      } catch (error) {
        if (!cancelled)
          setLoadError(error.message || "Unable to load questions.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadQuestions();
    return () => {
      cancelled = true;
    };
  }, []);

  // Derive category totals from loaded questions, including Supabase records.
  const categoryCounts = useMemo(() => {
    const counts = {};
    questions.forEach((q) => {
      const category = normalizeCategory(q.category);
      counts[category] = (counts[category] || 0) + 1;
    });
    return counts;
  }, [questions]);

  const categories = useMemo(() => {
    const ordered = CATEGORY_NAMES.filter((cat) => categoryCounts[cat] > 0);
    const extras = Object.keys(categoryCounts).filter(
      (cat) => !CATEGORY_NAMES.includes(cat),
    );
    return [...ordered, ...extras];
  }, [categoryCounts]);

  // If the initial category has no questions, show the first populated category.
  useEffect(() => {
    if (categories.length && !categories.includes(selectedCategory)) {
      setSelectedCategory(categories[0]);
      setCurrentIndex(0);
    }
  }, [categories, selectedCategory]);

  const filteredQuestions = useMemo(() => {
    const byCategory = questions.filter(
      (q) => normalizeCategory(q.category) === selectedCategory,
    );
    const term = search.trim().toLowerCase();
    if (!term) return byCategory;

    return byCategory.filter(
      (q) =>
        q.title.toLowerCase().includes(term) ||
        String(q.id).includes(term) ||
        q.difficulty.toLowerCase().includes(term),
    );
  }, [questions, selectedCategory, search]);

  const total = filteredQuestions.length;
  const safeIndex = total === 0 ? 0 : Math.min(currentIndex, total - 1);
  const question = filteredQuestions[safeIndex];
  const isChecked = question ? Boolean(checkedMap[question.id]) : false;

  useEffect(() => {
    if (!question) return;
    setJumbledMap((prev) => {
      if (prev[question.id]) return prev;
      return {
        ...prev,
        [question.id]: shuffleParagraphs(
          question.correctOrder.map((id) =>
            question.paragraphsList.find((p) => p.id === id),
          ),
        ),
      };
    });
    setAnswersMap((prev) => {
      if (prev[question.id]) return prev;
      return {
        ...prev,
        [question.id]: emptySlots(question.paragraphs),
      };
    });
  }, [question]);

  const jumbled = question ? jumbledMap[question.id] || [] : [];
  const answers = question
    ? answersMap[question.id] || emptySlots(question.paragraphs)
    : [];

  const usedIds = useMemo(
    () => new Set(answers.filter(Boolean).map((p) => p.id)),
    [answers],
  );

  const score = useMemo(() => {
    if (!question || !isChecked) return null;
    let right = 0;
    answers.forEach((para, index) => {
      if (para && para.id === question.correctOrder[index]) right += 1;
    });
    return { right, total: question.correctOrder.length };
  }, [question, isChecked, answers]);

  function changeCategory(category) {
    setSelectedCategory(normalizeCategory(category));
    setCurrentIndex(0);
    setSearch("");
  }

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;
    setCurrentIndex(index);
  }

  function updateAnswers(next) {
    if (!question) return;
    setAnswersMap((prev) => ({ ...prev, [question.id]: next }));
  }

  function addToAnswer(para) {
    if (!question || isChecked || usedIds.has(para.id)) return;
    const next = [...answers];
    const emptyIndex = next.findIndex((slot) => slot === null);
    if (emptyIndex === -1) return;
    next[emptyIndex] = para;
    updateAnswers(next);
  }

  function removeFromAnswer(slotIndex) {
    if (!question || isChecked) return;
    const next = [...answers];
    next[slotIndex] = null;
    updateAnswers(next);
  }

  function moveAnswer(slotIndex, direction) {
    if (!question || isChecked) return;
    const target = slotIndex + direction;
    if (target < 0 || target >= answers.length) return;
    const next = [...answers];
    [next[slotIndex], next[target]] = [next[target], next[slotIndex]];
    updateAnswers(next);
  }

  function handleReset() {
    if (!question) return;
    updateAnswers(emptySlots(question.paragraphs));
    setCheckedMap((prev) => ({ ...prev, [question.id]: false }));
    setJumbledMap((prev) => ({
      ...prev,
      [question.id]: shuffleParagraphs(
        question.correctOrder.map((id) =>
          question.paragraphsList.find((p) => p.id === id),
        ),
      ),
    }));
  }

  function handleCheck() {
    if (!question) return;
    if (answers.some((slot) => slot === null)) return;
    setCheckedMap((prev) => ({ ...prev, [question.id]: true }));
  }

  function onDragStartPara(para, from, index) {
    if (isChecked) return;
    setDragParaId(para.id);
    setDragFrom({ side: from, index });
  }

  function onDragOverSlot(e) {
    e.preventDefault();
  }

  function onDropToSlot(slotIndex) {
    if (!question || isChecked || dragParaId == null) return;

    const para =
      question.paragraphsList.find((p) => p.id === dragParaId) || null;
    if (!para) return;

    const next = [...answers];

    if (dragFrom?.side === "answer") {
      const fromIndex = dragFrom.index;
      if (fromIndex === slotIndex) {
        setDragParaId(null);
        setDragFrom(null);
        return;
      }
      const temp = next[slotIndex];
      next[slotIndex] = next[fromIndex];
      next[fromIndex] = temp;
    } else if (!next[slotIndex] && !usedIds.has(para.id)) {
      next[slotIndex] = para;
    } else {
      setDragParaId(null);
      setDragFrom(null);
      return;
    }

    updateAnswers(next);
    setDragParaId(null);
    setDragFrom(null);
  }

  function onDragEnd() {
    setDragParaId(null);
    setDragFrom(null);
  }

  return (
    <PracticeShared
      // Use the updated shared Reading layout while retaining the reorder board.
      readingEnhanced
      studentScore={isChecked ? score : null}
      discussionQuestionType="reorder-paragraphs"
      studyGuideText="Identify the opening paragraph, then follow references, linking words and the logical sequence of ideas. Review the paragraph order before checking your answer."
      title="Reorder Paragraphs"
      description="Select the jumbled paragraphs on the left to place them in your answer. Use the arrows to change their order. You can also drag and drop."
      headingImage={reorderIcon}
      categories={categories}
      selectedCategory={selectedCategory}
      categoryCounts={categoryCounts}
      filterQuestions={questions}
      onSelectFilteredQuestion={(item) => {
        if (!item) return;
        const category = normalizeCategory(item.category);
        const index = questions
          .filter((q) => q.category === category)
          .findIndex((q) => String(q.id) === String(item.id));
        if (index < 0) return;
        setSelectedCategory(category);
        setSearch("");
        setCurrentIndex(index);
      }}
      onCategoryChange={changeCategory}
      search={search}
      onSearchChange={(value) => {
        setSearch(value);
        setCurrentIndex(0);
      }}
      question={question}
      questionNumber={total ? safeIndex + 1 : 0}
      totalQuestions={total}
      details={
        question
          ? [
              { icon: "fa-regular fa-clock", text: question.time },
              {
                icon: "fa-solid fa-layer-group",
                text: `${question.paragraphs} PARAGRAPHS`,
              },
              {
                icon: "fa-solid fa-tag",
                text: normalizeCategory(question.category),
              },
            ]
          : []
      }
      onBack={onBack}
      onReset={handleReset}
      onCheck={handleCheck}
      checkDisabled={!question || isChecked || answers.some((s) => s === null)}
      checkLabel={isChecked ? "Checked" : "Check Answer"}
      onPrevious={() => goToQuestion(safeIndex - 1)}
      onNext={() => goToQuestion(safeIndex + 1)}
      previousDisabled={safeIndex === 0 || total === 0}
      nextDisabled={safeIndex === total - 1 || total === 0}
    >
      {loading && <p role="status">Loading questions...</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && !question && (
        <p>
          No questions found. Check the selected category or database access.
        </p>
      )}
      {question && (
        <>
          <div className="reorder_board" ref={boardRef}>
            {/* Decorative lines follow the student's placements, not the solution. */}
            <ReorderConnections
              boardRef={boardRef}
              answers={answers}
              jumbled={jumbled}
              isChecked={isChecked}
            />
            <section className="reorder_column">
              <div className="reorder_column_header">
                <i className="fa-solid fa-shuffle"></i>
                <h4>Jumbled Paragraphs</h4>
              </div>

              <div className="jumbled_list">
                {jumbled.map((para) => {
                  const used = usedIds.has(para.id);
                  return (
                    <div
                      key={para.id}
                      data-paragraph-id={para.id}
                      className={
                        used ? "jumble_card jumble_used" : "jumble_card"
                      }
                      draggable={!isChecked && !used}
                      onDragStart={() => onDragStartPara(para, "jumbled", null)}
                      onDragEnd={onDragEnd}
                    >
                      <div className="jumble_card_top">
                        {!isChecked && (
                          <button
                            type="button"
                            className={
                              used ? "icon_btn used_btn" : "icon_btn add_btn"
                            }
                            onClick={() => addToAnswer(para)}
                            disabled={used}
                          >
                            <i
                              className={`fa-solid ${
                                used ? "fa-check" : "fa-plus"
                              }`}
                            ></i>
                          </button>
                        )}
                      </div>
                      <p className="jumble_text">{para.text}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="reorder_column">
              <div className="reorder_column_header">
                <i className="fa-solid fa-list-ol"></i>
                <h4>Your Answer</h4>
              </div>

              <div className="answer_slots">
                {answers.map((para, slotIndex) => {
                  let statusClass = "";
                  if (isChecked && para) {
                    statusClass =
                      para.id === question.correctOrder[slotIndex]
                        ? "slot_correct"
                        : "slot_wrong";
                  }

                  return (
                    <div
                      key={`slot-${slotIndex}`}
                      className={
                        para
                          ? `answer_slot filled_slot ${statusClass}`
                          : "answer_slot empty_slot"
                      }
                      onDragOver={onDragOverSlot}
                      onDrop={() => onDropToSlot(slotIndex)}
                    >
                      <span className="slot_number">{slotIndex + 1}</span>

                      {para ? (
                        <div
                          className="answer_card"
                          draggable={!isChecked}
                          onDragStart={() =>
                            onDragStartPara(para, "answer", slotIndex)
                          }
                          onDragEnd={onDragEnd}
                        >
                          <div className="answer_card_top">
                            {!isChecked && (
                              <button
                                type="button"
                                className="icon_btn remove_btn"
                                onClick={() => removeFromAnswer(slotIndex)}
                              >
                                <i className="fa-solid fa-xmark"></i>
                              </button>
                            )}
                          </div>
                          <p className="jumble_text">{para.text}</p>
                          {!isChecked && (
                            <div className="answer_move_btns">
                              <button
                                type="button"
                                className="move_arrow_btn"
                                onClick={() => moveAnswer(slotIndex, -1)}
                                disabled={slotIndex === 0}
                              >
                                <i className="fa-solid fa-chevron-up"></i>
                              </button>
                              <button
                                type="button"
                                className="move_arrow_btn"
                                onClick={() => moveAnswer(slotIndex, 1)}
                                disabled={slotIndex === answers.length - 1}
                              >
                                <i className="fa-solid fa-chevron-down"></i>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="slot_placeholder">Select a paragraph</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {isChecked && score && (
            <p className="score_text">
              Score: {score.right} / {score.total} correct
            </p>
          )}
        </>
      )}
    </PracticeShared>
  );
}

export default ReorderParagraphs;
