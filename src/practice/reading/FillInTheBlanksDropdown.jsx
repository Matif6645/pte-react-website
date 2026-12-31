import { useEffect, useMemo, useState } from "react";
import { getQuestionsByType } from "../../admin/questionStore.js";
import { CATEGORIES } from "../../admin/questionStore.js";
import PracticeShared from "../shared/PracticeShared.jsx";
import { supabase } from "../../admin/supabaseClient";
import "./FillInTheBlanksDropdown.css";

// ==========================================
// QUESTION TYPE
// All questions come from Supabase.
// No hardcoded sample questions.
// ==========================================

const QUESTION_TYPE = "fill-blanks-dropdown";
const categories = CATEGORIES;
const ALL_CATEGORIES = "all";

// ==========================================
// CONVERT SUPABASE QUESTIONS
// The questionStore returns payload fields
// such as segments and correctAnswers.
// ==========================================

function prepareQuestion(question) {
  if (!question) return null;

  const segments = Array.isArray(question.segments) ? question.segments : [];

  const correctAnswers = Array.isArray(question.correctAnswers)
    ? question.correctAnswers
    : String(question.correctAnswers || "")
        .split(",")
        .map((answer) => answer.trim())
        .filter(Boolean);

  const blanks = segments.filter((segment) => segment.type === "blank");

  // Skip incomplete questions rather than
  // displaying broken dropdowns to students.
  if (blanks.length === 0 || blanks.length !== correctAnswers.length) {
    console.warn("Invalid Dropdown question:", question.id);
    return null;
  }

  const validOptions = blanks.every((blank, index) => {
    return (
      Array.isArray(blank.options) &&
      blank.options.length > 0 &&
      blank.options.includes(correctAnswers[index])
    );
  });

  if (!validOptions) {
    console.warn("Invalid Dropdown options:", question.id);
    return null;
  }

  return {
    ...question,

    // Keep the same ID format as practiceQuestions.js.
    // This preserves existing attempt-history IDs.
    id: `admin-${question.id}`,

    title: question.title || "UNTITLED",
    difficulty: question.difficulty || "Easy",
    category: question.category || "SCIENCE & TECHNOLOGY",
    time: question.time || "00:20",

    // Preserve the assigned subcategory from Supabase question data.
    subcategory: String(
      question.subcategory || question.payload?.subcategory || "",
    ).trim(),

    segments,
    correctAnswers,
    blanks: blanks.length,
    fromAdmin: true,
  };
}

// ==========================================
// DROPDOWN BLANK COMPONENT
// Preserves existing CSS and feedback.
// ==========================================

function BlankSelect({
  options,
  value,
  onChange,
  checked,
  isCorrect,
  correctAnswer,
}) {
  let statusClass = "";

  if (checked) {
    statusClass = isCorrect ? "blank_correct" : "blank_wrong";
  }

  return (
    <span className="blank_wrap">
      <select
        className={`blank_dropdown ${statusClass}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={checked}
      >
        <option value="">Select</option>

        {options.map((option, index) => (
          <option key={`${option}-${index}`} value={option}>
            {option}
          </option>
        ))}
      </select>

      {checked && !isCorrect && (
        <span className="correct_answer_hint">(Answer: {correctAnswer})</span>
      )}
    </span>
  );
}

// ==========================================
// MAIN READING COMPONENT
// ==========================================

function FillInTheBlanksDropdown({ onBack, initialCategory }) {
  // ==========================================
  // CATEGORY AND QUESTION NAVIGATION
  // ==========================================

  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory && categories.includes(initialCategory)
      ? initialCategory
      : ALL_CATEGORIES,
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedSubcategory, setSelectedSubcategory] = useState("All");
  const [search, setSearch] = useState("");

  // ==========================================
  // SUPABASE QUESTIONS
  // No default questions.
  // ==========================================

  const [questions, setQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [questionError, setQuestionError] = useState("");

  // ==========================================
  // STUDENT ANSWERS
  // ==========================================

  const [answers, setAnswers] = useState({});
  const [checkedMap, setCheckedMap] = useState({});

  // ==========================================
  // ATTEMPT HISTORY
  // Each Check Answer inserts a new row.
  // Reset never deletes saved attempts.
  // ==========================================

  const [attemptRefreshKey, setAttemptRefreshKey] = useState(0);

  const [savingAttempt, setSavingAttempt] = useState(false);

  const [attemptError, setAttemptError] = useState("");

  const [attemptedQuestionIds, setAttemptedQuestionIds] = useState(null);

  const [filterStatusError, setFilterStatusError] = useState("");

  // ==========================================
  // LOAD QUESTIONS FROM SUPABASE
  // Table: fill_blanks_dropdown
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadQuestions() {
      setLoadingQuestions(true);
      setQuestionError("");

      try {
        const data = await getQuestionsByType(QUESTION_TYPE);

        if (cancelled) return;

        const formattedQuestions = (data || [])
          .map(prepareQuestion)
          .filter(Boolean);

        setQuestions(formattedQuestions);
      } catch (error) {
        console.error("Error loading Dropdown questions:", error);

        if (!cancelled) {
          setQuestionError(
            error?.message || "Could not load questions from Supabase.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingQuestions(false);
        }
      }
    }

    loadQuestions();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // LOAD STUDENT ATTEMPT HISTORY
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadAttempted() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (cancelled) return;

        if (authError || !authData?.user) {
          setAttemptedQuestionIds(null);
          setFilterStatusError("Sign in to filter by attempt status.");
          return;
        }

        const { data, error } = await supabase
          .from("pte_reading_attempts")
          .select("question_id")
          .eq("user_id", authData.user.id)
          .eq("question_type", QUESTION_TYPE)
          .limit(10000);

        if (cancelled) return;

        if (error) throw error;

        const attemptedIds = [
          ...new Set((data || []).map((row) => String(row.question_id))),
        ];

        setAttemptedQuestionIds(attemptedIds);
        setFilterStatusError("");
      } catch (error) {
        console.error("Error loading attempt history:", error);

        if (!cancelled) {
          setAttemptedQuestionIds(null);
          setFilterStatusError(
            "Attempt status is temporarily unavailable. You can still filter by category and difficulty.",
          );
        }
      }
    }

    loadAttempted();

    return () => {
      cancelled = true;
    };
  }, [attemptRefreshKey]);

  // ==========================================
  // CATEGORY COUNTS
  // Counts reflect Supabase questions only.
  // ==========================================

  const categoryCounts = useMemo(() => {
    const counts = { [ALL_CATEGORIES]: questions.length };

    categories.forEach((category) => {
      counts[category] = questions.filter(
        (question) => question.category === category,
      ).length;
    });

    return counts;
  }, [questions]);

  // ==========================================
  // FILTER QUESTIONS
  // Category, title, ID and difficulty.
  // ==========================================

  const filteredQuestions = useMemo(() => {
    const byCategory =
      selectedCategory === ALL_CATEGORIES
        ? questions
        : questions.filter(
            (question) => question.category === selectedCategory,
          );

    // A subcategory tag limits both navigation and the progress count.
    const bySubcategory =
      selectedSubcategory === "All"
        ? byCategory
        : byCategory.filter((item) => item.subcategory === selectedSubcategory);

    const term = search.trim().toLowerCase();

    if (!term) return bySubcategory;

    return bySubcategory.filter((question) => {
      return (
        question.title.toLowerCase().includes(term) ||
        String(question.id).includes(term) ||
        question.difficulty.toLowerCase().includes(term)
      );
    });
  }, [questions, selectedCategory, selectedSubcategory, search]);

  // ==========================================
  // CURRENT QUESTION
  // ==========================================

  const total = filteredQuestions.length;

  const safeIndex = total === 0 ? 0 : Math.min(currentIndex, total - 1);

  const question = filteredQuestions[safeIndex];

  const questionAnswers = question ? answers[question.id] || {} : {};

  const isChecked = question ? Boolean(checkedMap[question.id]) : false;

  const correctList = question ? question.correctAnswers || [] : [];

  // ==========================================
  // SCORE CALCULATION
  // ==========================================

  const score = useMemo(() => {
    if (!question || !isChecked) return null;

    let right = 0;

    correctList.forEach((answer, index) => {
      if (questionAnswers[index] === answer) {
        right += 1;
      }
    });

    return {
      right,
      total: correctList.length,
    };
  }, [question, isChecked, questionAnswers, correctList]);

  // ==========================================
  // CHANGE CATEGORY
  // ==========================================

  function changeCategory(category) {
    setSelectedCategory(category || ALL_CATEGORIES);
    setSelectedSubcategory("All");
    setCurrentIndex(0);
    setSearch("");
    setAttemptError("");
  }

  // ==========================================
  // CHANGE SUBCATEGORY TAG
  // ==========================================

  function changeSubcategory(subcategory) {
    setSelectedSubcategory(subcategory);
    setCurrentIndex(0);
    setSearch("");
    setAttemptError("");
  }

  // ==========================================
  // SELECT QUESTION FROM FILTER
  // ==========================================

  function selectFilteredQuestion(item) {
    if (!item) return;

    const categoryQuestions = questions.filter(
      (question) => question.category === item.category,
    );

    const targetIndex = categoryQuestions.findIndex(
      (question) => String(question.id) === String(item.id),
    );

    if (targetIndex < 0) return;

    setSelectedCategory(item.category);
    // Jumping to a question must not leave a different tag filtering it out.
    setSelectedSubcategory("All");
    setSearch("");
    setCurrentIndex(targetIndex);
    setAttemptError("");
  }

  // ==========================================
  // QUESTION NAVIGATION
  // ==========================================

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;

    setCurrentIndex(index);
    setAttemptError("");
  }

  // ==========================================
  // UPDATE STUDENT ANSWER
  // ==========================================

  function updateBlank(blankIndex, value) {
    if (!question || isChecked || savingAttempt) {
      return;
    }

    setAnswers((previous) => ({
      ...previous,

      [question.id]: {
        ...(previous[question.id] || {}),
        [blankIndex]: value,
      },
    }));
  }

  // ==========================================
  // CHECK ANSWER AND SAVE ATTEMPT
  // Every submission creates a new row.
  // ==========================================

  async function handleCheck() {
    if (!question || isChecked || savingAttempt) {
      return;
    }

    setSavingAttempt(true);
    setAttemptError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData?.user) {
        throw new Error("Please sign in to save your score.");
      }

      if (correctList.length === 0) {
        throw new Error("This question has no answer key.");
      }

      const scoreRight = correctList.reduce((count, answer, index) => {
        return count + (questionAnswers[index] === answer ? 1 : 0);
      }, 0);

      // Insert a new attempt.
      // Do not overwrite previous results.

      const { error: insertError } = await supabase
        .from("pte_reading_attempts")
        .insert({
          user_id: authData.user.id,
          question_type: QUESTION_TYPE,
          question_id: String(question.id),
          question_title: question.title,
          score_right: scoreRight,
          score_total: correctList.length,
        });

      if (insertError) {
        throw insertError;
      }

      // Lock answers after successful save.

      setCheckedMap((previous) => ({
        ...previous,
        [question.id]: true,
      }));

      // Refresh attempted-question status.

      setAttemptRefreshKey((previous) => previous + 1);
    } catch (error) {
      console.error("Error saving Dropdown attempt:", error);

      setAttemptError(
        error?.message || "Could not save your attempt. Try again.",
      );
    } finally {
      setSavingAttempt(false);
    }
  }

  // ==========================================
  // RESET CURRENT ANSWERS
  // Previous attempts stay in Supabase.
  // ==========================================

  function handleReset() {
    if (!question || savingAttempt) return;

    setAttemptError("");

    setAnswers((previous) => ({
      ...previous,
      [question.id]: {},
    }));

    setCheckedMap((previous) => ({
      ...previous,
      [question.id]: false,
    }));
  }

  // ==========================================
  // RENDER PRACTICE PAGE
  // ==========================================

  return (
    <PracticeShared
      readingEnhanced
      // DESIGN: Shared Reading layout and tabs.
      studentScore={isChecked ? score : null}
      discussionQuestionType={QUESTION_TYPE}
      attemptRefreshKey={attemptRefreshKey}
      studyGuideText="Read the whole passage first. Use grammar and meaning to choose the best word for each blank, then review your answers before checking."
      // Page heading
      title="Fill in the Blanks"
      type="Dropdown"
      description="Find the word that makes each sentence fit."
      icon="fa-solid fa-filter"
      // Shared categories
      categories={[
        ALL_CATEGORIES,
        ...categories.filter((category) => category !== ALL_CATEGORIES),
      ]}
      selectedCategory={selectedCategory}
      categoryCounts={categoryCounts}
      onCategoryChange={changeCategory}
      // Clickable #subcategory tags with real question counts.
      selectedSubcategory={selectedSubcategory}
      onSubcategoryChange={changeSubcategory}
      // Question filter
      filterQuestions={questions}
      attemptedQuestionIds={attemptedQuestionIds}
      filterStatusError={filterStatusError}
      onSelectFilteredQuestion={selectFilteredQuestion}
      search={search}
      onSearchChange={(value) => {
        setSearch(value);
        setCurrentIndex(0);
      }}
      // Current question
      question={question}
      questionNumber={total > 0 ? safeIndex + 1 : 0}
      totalQuestions={total}
      // Question details
      details={
        question
          ? [
              {
                icon: "fa-regular fa-clock",
                text: question.time,
              },
              {
                icon: "fa-solid fa-layer-group",
                text: `${question.blanks} BLANKS`,
              },
              {
                icon: "fa-solid fa-tag",
                text: question.category,
              },
            ]
          : []
      }
      // Actions
      onBack={onBack}
      onReset={handleReset}
      resetDisabled={savingAttempt || !question}
      onCheck={handleCheck}
      checkDisabled={isChecked || savingAttempt || !question}
      checkLabel={
        savingAttempt ? "Saving..." : isChecked ? "Checked" : "Check Answer"
      }
      // Navigation
      onPrevious={() => goToQuestion(safeIndex - 1)}
      onNext={() => goToQuestion(safeIndex + 1)}
      previousDisabled={safeIndex === 0 || total === 0}
      nextDisabled={safeIndex === total - 1 || total === 0}
    >
      {/* =====================================
          QUESTION LOADING STATUS
          ===================================== */}

      {loadingQuestions && (
        <p className="score_text" role="status">
          Loading questions from Supabase...
        </p>
      )}

      {/* =====================================
          DATABASE ERROR
          ===================================== */}

      {!loadingQuestions && questionError && (
        <p className="score_text" role="alert" style={{ color: "#b91c1c" }}>
          {questionError}
        </p>
      )}

      {/* =====================================
          EMPTY DATABASE / CATEGORY
          ===================================== */}

      {!loadingQuestions && !questionError && !question && (
        <div className="question_content">
          <p>
            {questions.length === 0
              ? "No Dropdown questions are available in the database yet."
              : selectedCategory
                ? "No questions found for this category, subcategory or search."
                : "Select a category to start practising."}
          </p>
        </div>
      )}

      {/* =====================================
          CURRENT QUESTION CONTENT
          ===================================== */}

      {question && (
        <>
          {/* =================================
              SOFT FADE ON QUESTION CHANGE
              The question ID changes on Next/Previous,
              so React replays this animation once.
              ================================= */}
          <div
            key={question.id}
            className="question_content question_soft_fade"
          >
            <p>
              {(() => {
                let blankCounter = -1;

                return question.segments.map((segment, index) => {
                  if (segment.type === "text") {
                    return <span key={index}>{segment.value}</span>;
                  }

                  if (segment.type !== "blank") {
                    return null;
                  }

                  blankCounter += 1;

                  const blankIndex = blankCounter;

                  const userValue = questionAnswers[blankIndex] || "";

                  const correctAnswer = correctList[blankIndex] || "";

                  const isCorrect = userValue === correctAnswer;

                  return (
                    <BlankSelect
                      key={`${question.id}-blank-${blankIndex}`}
                      options={segment.options}
                      value={userValue}
                      onChange={(value) => updateBlank(blankIndex, value)}
                      checked={isChecked}
                      isCorrect={isCorrect}
                      correctAnswer={correctAnswer}
                    />
                  );
                });
              })()}
            </p>
          </div>

          {/* =================================
              SAVE ATTEMPT ERROR
              ================================= */}

          {attemptError && (
            <p className="score_text" role="alert" style={{ color: "#b91c1c" }}>
              {attemptError}
            </p>
          )}

          {/* =================================
              STUDENT SCORE
              ================================= */}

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

export default FillInTheBlanksDropdown;
