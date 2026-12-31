import { useEffect, useMemo, useState } from "react";
import { getMergedQuestions } from "../../admin/practiceQuestions.js";
import PracticeShared from "../shared/PracticeShared.jsx";
import dragDropIcon from "../../assets/fillindragdrop.png";
import "./FillInTheBlankDragDrop.css";

// Categories and questions are loaded from the database, not demo data.
function FillInTheBlankDragDrop({ onBack, initialCategory }) {
  const [selectedCategory, setSelectedCategory] = useState(
    String(initialCategory || "")
      .trim()
      .toUpperCase(),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [answers, setAnswers] = useState({});
  const [checkedMap, setCheckedMap] = useState({});
  const [selectedWord, setSelectedWord] = useState(null);
  const [dragWord, setDragWord] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Load only saved questions using the existing database helper.
  useEffect(() => {
    let cancelled = false;
    async function loadQuestions() {
      try {
        const merged = await getMergedQuestions("fill-blanks-drag", []);
        if (!Array.isArray(merged)) throw new Error("Invalid question data");
        if (!cancelled) {
          setQuestions(
            merged.map((q) => ({
              ...q,
              category:
                String(q.category || "Uncategorized")
                  .trim()
                  .toUpperCase() || "UNCATEGORIZED",
            })),
          );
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

  // Count actual questions and sort categories by highest question count.
  const categoryCounts = useMemo(() => {
    const counts = Object.create(null);
    questions.forEach((q) => {
      counts[q.category] = (counts[q.category] || 0) + 1;
    });
    return counts;
  }, [questions]);

  const categories = useMemo(
    () =>
      Object.keys(categoryCounts).sort(
        (a, b) => categoryCounts[b] - categoryCounts[a] || a.localeCompare(b),
      ),
    [categoryCounts],
  );

  // Select the requested category if available; otherwise use the largest.
  useEffect(() => {
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory(categories[0] || "");
      setCurrentIndex(0);
    }
  }, [categories, selectedCategory]);

  const filteredQuestions = useMemo(() => {
    const byCategory = questions.filter((q) => q.category === selectedCategory);
    const term = search.trim().toLowerCase();
    if (!term) return byCategory;

    return byCategory.filter(
      (q) =>
        String(q.title || "")
          .toLowerCase()
          .includes(term) ||
        String(q.id).includes(term) ||
        String(q.difficulty || "")
          .toLowerCase()
          .includes(term),
    );
  }, [questions, selectedCategory, search]);

  const total = filteredQuestions.length;
  const safeIndex = total === 0 ? 0 : Math.min(currentIndex, total - 1);
  const question = filteredQuestions[safeIndex];
  const questionAnswers = question ? answers[question.id] || {} : {};
  const isChecked = question ? Boolean(checkedMap[question.id]) : false;
  const correctList = question ? question.correctAnswers : [];

  const usedWords = useMemo(() => {
    return Object.values(questionAnswers).filter(Boolean);
  }, [questionAnswers]);

  const availableWords = useMemo(() => {
    if (!question) return [];
    const remaining = [...(question.wordBank || [])];
    usedWords.forEach((word) => {
      const idx = remaining.indexOf(word);
      if (idx !== -1) remaining.splice(idx, 1);
    });
    return remaining;
  }, [question, usedWords]);

  const score = useMemo(() => {
    if (!question || !isChecked) return null;
    let right = 0;
    correctList.forEach((ans, i) => {
      if (questionAnswers[i] === ans) right += 1;
    });
    return { right, total: correctList.length };
  }, [question, isChecked, questionAnswers, correctList]);

  function changeCategory(category) {
    setSelectedCategory(category);
    setCurrentIndex(0);
    setSearch("");
    setSelectedWord(null);
    setDragWord(null);
  }

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;
    setCurrentIndex(index);
    setSelectedWord(null);
    setDragWord(null);
  }

  function placeWord(blankIndex, word) {
    if (!question || isChecked || !word) return;

    setAnswers((prev) => {
      const current = { ...(prev[question.id] || {}) };
      current[blankIndex] = word;
      return { ...prev, [question.id]: current };
    });
    setSelectedWord(null);
    setDragWord(null);
  }

  function clearBlank(blankIndex) {
    if (!question || isChecked) return;
    setAnswers((prev) => {
      const current = { ...(prev[question.id] || {}) };
      delete current[blankIndex];
      return { ...prev, [question.id]: current };
    });
  }

  function handleBlankClick(blankIndex) {
    if (!question || isChecked) return;
    const filled = questionAnswers[blankIndex];

    if (filled) {
      clearBlank(blankIndex);
      return;
    }

    if (selectedWord) {
      placeWord(blankIndex, selectedWord);
    }
  }

  function handleWordClick(word) {
    if (isChecked) return;
    setSelectedWord((prev) => (prev === word ? null : word));
  }

  function handleCheck() {
    if (!question) return;
    const filledCount = Object.keys(questionAnswers).length;
    if (filledCount === 0) return;
    setCheckedMap((prev) => ({ ...prev, [question.id]: true }));
    setSelectedWord(null);
  }

  function handleReset() {
    if (!question) return;
    setAnswers((prev) => ({ ...prev, [question.id]: {} }));
    setCheckedMap((prev) => ({ ...prev, [question.id]: false }));
    setSelectedWord(null);
    setDragWord(null);
  }

  function blankClass(blankIndex) {
    const value = questionAnswers[blankIndex];
    let cls = "drag_blank";
    if (value) cls += " drag_blank_filled";
    if (!isChecked) return cls;

    if (value === correctList[blankIndex]) return `${cls} blank_correct`;
    return `${cls} blank_wrong`;
  }

  let blankCounter = -1;

  return (
    <PracticeShared
      title="Fill in the Blanks"
      type="Drag and Drop"
      description="Drag a word into each blank, or click a word then click a blank. Click a filled blank to remove the word."
      headingImage={dragDropIcon}
      categories={categories}
      selectedCategory={selectedCategory}
      categoryCounts={categoryCounts}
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
                text: `${question.blanks} BLANKS`,
              },
              { icon: "fa-solid fa-tag", text: question.category },
            ]
          : []
      }
      onBack={onBack}
      onReset={handleReset}
      onCheck={handleCheck}
      checkDisabled={isChecked || usedWords.length === 0}
      checkLabel={isChecked ? "Checked" : "Check Answer"}
      onPrevious={() => goToQuestion(safeIndex - 1)}
      onNext={() => goToQuestion(safeIndex + 1)}
      previousDisabled={safeIndex === 0 || total === 0}
      nextDisabled={safeIndex === total - 1 || total === 0}
    >
      {loading && <p>Loading questions...</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && !question && <p>No questions found.</p>}
      {question && (
        <>
          <div className="drag_passage">
            <p>
              {question.segments.map((segment, index) => {
                if (segment.type === "text") {
                  return <span key={index}>{segment.value}</span>;
                }

                blankCounter += 1;
                const blankIndex = blankCounter;
                const value = questionAnswers[blankIndex] || "";

                return (
                  <span
                    key={`${question.id}-blank-${blankIndex}`}
                    className="drag_blank_wrap"
                  >
                    <button
                      type="button"
                      className={blankClass(blankIndex)}
                      onClick={() => handleBlankClick(blankIndex)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const word =
                          dragWord || e.dataTransfer.getData("text/plain");
                        if (word) placeWord(blankIndex, word);
                      }}
                      disabled={isChecked}
                    >
                      {value || ""}
                    </button>

                    {isChecked && value !== correctList[blankIndex] && (
                      <span className="correct_answer_hint">
                        (Answer: {correctList[blankIndex]})
                      </span>
                    )}
                  </span>
                );
              })}
            </p>
          </div>

          <div className="drag_word_bank">
            <p className="drag_bank_label">Word Bank</p>
            <div className="drag_words_row">
              {availableWords.length === 0 ? (
                <p className="drag_bank_empty">All words placed</p>
              ) : (
                availableWords.map((word) => (
                  <button
                    key={`${question.id}-${word}`}
                    type="button"
                    className={
                      selectedWord === word
                        ? "drag_word_chip selected_chip"
                        : "drag_word_chip"
                    }
                    draggable={!isChecked}
                    onDragStart={(e) => {
                      setDragWord(word);
                      e.dataTransfer.setData("text/plain", word);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setDragWord(null)}
                    onClick={() => handleWordClick(word)}
                    disabled={isChecked}
                  >
                    {word}
                  </button>
                ))
              )}
            </div>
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

export default FillInTheBlankDragDrop;
