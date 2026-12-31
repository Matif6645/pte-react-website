import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";

import singleAnswerIcon from "../../assets/multiplechoisesingleanswer.png";

import "./MultipleChoiceSingleAnswer.css";
// Dedicated Reading table; supports migrated and admin-created questions.
function normalizeCategory(value) {
  return String(value || "SCIENCE")
    .trim()
    .toUpperCase();
}

function normalizeQuestion(row) {
  const payload = row.payload || {};
  const rawOptions =
    Array.isArray(payload.options) && payload.options.length
      ? payload.options
      : [
          row.option_a || payload.optionA,
          row.option_b || payload.optionB,
          row.option_c || payload.optionC,
          row.option_d || payload.optionD,
        ];
  const options = rawOptions
    .map((item, index) => ({
      id: String.fromCharCode(65 + index),
      text: String(
        typeof item === "object" && item !== null
          ? item.text || ""
          : item || "",
      ).trim(),
    }))
    .filter((option) => option.text);
  const index = payload.correctIndex;
  const key = String(payload.correctAnswer || "").trim();
  const correct =
    index !== null && index !== undefined && /^\d+$/.test(String(index))
      ? options.find(
          (option) => option.id === String.fromCharCode(65 + Number(index)),
        )
      : options.find((option) => option.id === key.toUpperCase()) ||
        options.find((option) => option.text === key);
  const passage = (
    Array.isArray(payload.passage)
      ? payload.passage
      : String(payload.passage || "").split(/\n\s*\n/)
  )
    .map((part) => String(part).trim())
    .filter(Boolean);
  const questionText = String(
    row.question_text || payload.questionText || payload.question || "",
  ).trim();
  if (!correct || options.length < 2 || !passage.length || !questionText) {
    console.warn("Skipping invalid Single Answer question:", row.id, row.title);
    return null;
  }
  return {
    ...row,
    category: normalizeCategory(row.category),
    passage,
    questionText,
    options,
    correctAnswer: correct.id,
    explanation: payload.explanation,
  };
}

function MultipleChoiceSingleAnswer({ onBack, initialCategory }) {
  const [selectedCategory, setSelectedCategory] = useState(
    normalizeCategory(initialCategory || ""),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedMap, setSelectedMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load database questions only; no hardcoded fallback.
  useEffect(() => {
    let cancelled = false;
    async function loadQuestions() {
      setLoading(true);
      setError("");
      try {
        const { data, error } = await supabase
          .from("multiple_choice_single")
          .select(
            "id,type,title,difficulty,category,time,payload,question_text,option_a,option_b,option_c,option_d",
          )
          .order("id", { ascending: true });
        if (error) throw error;
        const loaded = (data || []).map(normalizeQuestion).filter(Boolean);
        if (!cancelled) setQuestions(loaded);
      } catch (err) {
        if (!cancelled) setError(err.message || "Unable to load questions.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadQuestions();
    return () => {
      cancelled = true;
    };
  }, []);

  // Build categories and counts from the imported questions.
  const categoryCounts = useMemo(() => {
    const counts = {};
    questions.forEach((q) => {
      if (q.category) counts[q.category] = (counts[q.category] || 0) + 1;
    });
    return counts;
  }, [questions]);

  const categories = useMemo(
    () => Object.keys(categoryCounts).sort(),
    [categoryCounts],
  );

  // Select a valid category after the asynchronous database load.
  useEffect(() => {
    if (categories.length && !categories.includes(selectedCategory)) {
      const match = categories.find(
        (cat) =>
          cat.toLowerCase() === String(initialCategory || "").toLowerCase(),
      );
      setSelectedCategory(match || categories[0] || "");
      setCurrentIndex(0);
    }
  }, [categories, selectedCategory, initialCategory]);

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
  const isChecked = question ? Boolean(checkedMap[question.id]) : false;
  const selected = question ? selectedMap[question.id] || "" : "";

  const isCorrect = question && selected === question.correctAnswer;

  function changeCategory(category) {
    setSelectedCategory(normalizeCategory(category));
    setCurrentIndex(0);
    setSearch("");
  }

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;
    setCurrentIndex(index);
  }

  function selectOption(optionId) {
    if (!question || isChecked) return;
    setSelectedMap((prev) => ({ ...prev, [question.id]: optionId }));
  }

  function handleCheck() {
    if (!question || !selected) return;
    setCheckedMap((prev) => ({ ...prev, [question.id]: true }));
  }

  function handleReset() {
    if (!question) return;
    setSelectedMap((prev) => ({ ...prev, [question.id]: "" }));
    setCheckedMap((prev) => ({ ...prev, [question.id]: false }));
  }

  function optionClass(optionId) {
    const isSelected = selected === optionId;
    if (!isChecked) {
      return isSelected ? "mcq_option selected_option" : "mcq_option";
    }

    if (optionId === question.correctAnswer) return "mcq_option option_correct";
    if (isSelected && optionId !== question.correctAnswer) {
      return "mcq_option option_wrong";
    }
    return "mcq_option";
  }

  return (
    <PracticeShared
      title="Multiple Choice"
      type="Single Answer"
      description="Read the passage and choose the one option that best answers the question."
      headingImage={singleAnswerIcon}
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
              { icon: "fa-solid fa-circle-dot", text: "SINGLE ANSWER" },
              { icon: "fa-solid fa-tag", text: question.category },
            ]
          : []
      }
      onBack={onBack}
      onReset={handleReset}
      onCheck={handleCheck}
      checkDisabled={isChecked || !selected}
      checkLabel={isChecked ? "Checked" : "Check Answer"}
      onPrevious={() => goToQuestion(safeIndex - 1)}
      onNext={() => goToQuestion(safeIndex + 1)}
      previousDisabled={safeIndex === 0 || total === 0}
      nextDisabled={safeIndex === total - 1 || total === 0}
    >
      {loading && <p role="status">Loading questions...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !question && <p>No questions found.</p>}
      {question && (
        <>
          <div className="mcq_passage">
            {question.passage.map((para, index) => (
              <p key={index}>{para}</p>
            ))}
          </div>

          <p className="mcq_question_text">{question.questionText}</p>

          <div className="mcq_options_list">
            {question.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={optionClass(opt.id)}
                onClick={() => selectOption(opt.id)}
                disabled={isChecked}
              >
                <span className="mcq_radio">
                  {selected === opt.id ? (
                    <span className="mcq_radio_dot"></span>
                  ) : null}
                </span>
                <span className="mcq_option_label">{opt.id}.</span>
                <span className="mcq_option_text">{opt.text}</span>
              </button>
            ))}
          </div>

          {isChecked && (
            <>
              <p className="score_text">
                {isCorrect
                  ? "Correct!"
                  : `Wrong. Correct answer: ${question.correctAnswer}`}
              </p>
              {question.explanation && (
                <p className="mcq_question_text">{question.explanation}</p>
              )}
            </>
          )}
        </>
      )}
    </PracticeShared>
  );
}

export default MultipleChoiceSingleAnswer;
