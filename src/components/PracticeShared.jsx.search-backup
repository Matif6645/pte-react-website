import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./PracticeShared.css";
import dropdownIcon from "../assets/fillindropdown.png";
import PracticeDiscussion from "./shared/PracticeDiscussion.jsx";
import PracticeActions from "./shared/PracticeActions.jsx";
import QuestionFilter from "./shared/QuestionFilter.jsx";
import "./shared/PracticeTheme.css";
import CategorySelect from "./shared/CategorySelect.jsx";
import SubcategoryFilter from "./shared/SubcategoryFilter.jsx";

// ==========================================
// SHARED CATEGORY ICONS
// Font Awesome icons for all 15 PTE categories.
// ==========================================
const CATEGORY_ICONS = {
  all: "fa-solid fa-layer-group",
  "SCIENCE & TECHNOLOGY": "fa-solid fa-microchip",
  BIOLOGY: "fa-solid fa-dna",
  "MEDICAL SCIENCE": "fa-solid fa-microscope",
  "ENVIRONMENT & CLIMATE": "fa-solid fa-leaf",
  "EDUCATION & LEARNING": "fa-solid fa-graduation-cap",
  "BUSINESS & ECONOMICS": "fa-solid fa-chart-line",
  "HEALTH & MEDICINE": "fa-solid fa-heart-pulse",
  HISTORY: "fa-solid fa-landmark",
  "HISTORY & ARCHAEOLOGY": "fa-solid fa-monument",
  "ARTS & LITERATURE": "fa-solid fa-palette",
  "PSYCHOLOGY & BEHAVIOUR": "fa-solid fa-brain",
  "SOCIETY & CULTURE": "fa-solid fa-users",
  "POLITICS & LAW": "fa-solid fa-scale-balanced",
  "GEOGRAPHY & TRAVEL": "fa-solid fa-earth-asia",
  "GENERAL KNOWLEDGE": "fa-solid fa-book-open",
};

const getCategoryIcon = (category) =>
  CATEGORY_ICONS[category] || "fa-solid fa-folder-open";

function PracticeShared({
  // PAGE HEADING
  title,
  type,
  description,
  icon = "fa-solid fa-book-open",
  headerImage = null,
  headingImage = dropdownIcon,
  headingLabel = "READING PRACTICE",

  // CATEGORY AND SEARCH
  categories = [],
  selectedCategory = "",
  onCategoryChange,
  categoryCounts = {},
  // Optional controlled subcategory filter from the question page.
  selectedSubcategory,
  onSubcategoryChange,
  search = "",
  onSearchChange,

  // QUESTION FILTER
  filterQuestions = [],
  attemptedQuestionIds = null,
  filterStatusError = "",
  onSelectFilteredQuestion,

  // QUESTION INFORMATION
  question,
  questionNumber = 1,
  totalQuestions = 0,
  details = [],

  // BUTTON FUNCTIONS
  onReset,
  onCheck,
  onPrevious,
  onNext,

  // BUTTON STATES
  resetDisabled = false,
  checkDisabled = false,
  previousDisabled = false,
  nextDisabled = false,
  checkLabel = "Check Answer",

  // QUESTION-SPECIFIC CONTENT
  children,
  actions,
  navigation,

  // READING ENHANCEMENTS
  readingEnhanced = false,
  // Opt in to the existing enhanced master layout for any skill.
  masterLayout = false,
  skill,
  stableContent = false,
  studyGuideText = "Read the whole sentence, then select the word that fits its meaning and grammar.",
  scoreWeights = null,
  onReportIssue,
  reportCount = null,
  onTranslate,
  studentScore = null,
  attemptRefreshKey = 0,
  studentScores = [],
  discussionPosts,
  discussionQuestionType,
  onAskTeacher,
}) {
  // Preserve legacy Reading callers and allow new skills to opt in.
  const enhancedLayout = readingEnhanced || masterLayout;
  const inferredSkill = String(headingLabel).split(" ")[0].toLowerCase();
  const practiceSkill = skill || inferredSkill;
  const showDiscussion =
    readingEnhanced || (masterLayout && Boolean(discussionQuestionType));
  const canFilter =
    readingEnhanced || typeof onSelectFilteredQuestion === "function";
  const showSearch =
    !enhancedLayout || (masterLayout && typeof onSearchChange === "function");
  const showSubcategories =
    readingEnhanced ||
    (masterLayout && typeof onSubcategoryChange === "function");
  const displayHeadingImage =
    masterLayout && practiceSkill !== "reading" && headingImage === dropdownIcon
      ? null
      : headingImage;

  // Keep Reading question content at a consistent height, including
  // older Reading components that do not enable readingEnhanced.
  // Other skills retain their existing natural-height layout.
  const stableReadingLayout =
    stableContent ||
    readingEnhanced ||
    (headingLabel === "READING PRACTICE" &&
      /^(fill in the blanks|reorder paragraphs|multiple choice)/i.test(
        title || "",
      ));
  const questionBodyRef = useRef(null);
  // ==========================================
  // SOFT FADE ON QUESTION CHANGE
  // Restart the CSS animation without remounting answers.
  // Action buttons and navigation remain stationary.
  // ==========================================
  useLayoutEffect(() => {
    const body = questionBodyRef.current;
    if (!body || !question) return;

    body.classList.remove("practice_question_soft_fade");
    // Force a layout read so the same animation restarts each time.
    void body.offsetWidth;
    body.classList.add("practice_question_soft_fade");

    return () => body.classList.remove("practice_question_soft_fade");
  }, [
    question?.id,
    question?.title,
    questionNumber,
    selectedCategory,
    stableReadingLayout,
  ]);

  // Start each new question at the top of the internal scroll area.
  // Checking an answer does not reset the student's scroll position.
  useLayoutEffect(() => {
    if (questionBodyRef.current) questionBodyRef.current.scrollTop = 0;
  }, [question?.id, stableReadingLayout]);

  const [seconds, setSeconds] = useState(0);
  const [showStudyGuide, setShowStudyGuide] = useState(false);
  // Subcategory selection and counts are handled by the reusable shared component.

  // ==========================================
  // QUESTION FILTER STATE
  // ==========================================
  const [filterOpen, setFilterOpen] = useState(false);

  // ==========================================
  // REPORT ISSUE STATE
  // ==========================================
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Incorrect answer");
  const [reportDetails, setReportDetails] = useState("");
  const [reportPending, setReportPending] = useState(false);
  const [reportError, setReportError] = useState("");

  // ==========================================
  // QUESTION TIMER
  // ==========================================
  const timeLimits = {
    Easy: 90,
    Medium: 120,
    Hard: 150,
  };

  const difficulty = question?.difficulty || "Easy";
  const isOverTime = seconds >= (timeLimits[difficulty] ?? 120);

  useEffect(() => {
    setSeconds(0);

    if (!question) return;

    const id = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(id);
  }, [question?.id]);

  function formatTime(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  // ==========================================
  // REPORT ISSUE
  // ==========================================
  async function submitIssue(event) {
    event.preventDefault();

    if (!question || typeof onReportIssue !== "function" || reportPending) {
      return;
    }

    setReportError("");
    setReportPending(true);

    try {
      await onReportIssue({
        questionId: question.id,
        questionTitle: question.title,
        reason: reportReason,
        details: reportDetails.trim(),
      });

      setReportOpen(false);
      setReportDetails("");
    } catch (error) {
      setReportError(error?.message || "Unable to send the report.");
    } finally {
      setReportPending(false);
    }
  }

  // Navigation progress, not submitted-answer progress.
  const percentComplete =
    totalQuestions > 0
      ? Math.min(100, Math.round((questionNumber / totalQuestions) * 100))
      : 0;

  return (
    <div
      className={`reading_practice_container ${
        enhancedLayout ? "practice_step1" : ""
      }${stableReadingLayout ? " practice_stable_reading" : ""}${masterLayout ? " pte-practice-master" : ""}`}
      data-skill={practiceSkill}
    >
      {/* ==========================================
          GLOBAL TOP SECTION
      ========================================== */}
      <div className="reading_practice_top">
        {/* OPTIONAL HEADER IMAGE */}
        {headerImage && (
          <div className="practice_header_image">
            <img
              src={headerImage}
              alt={`${selectedCategory} Reading Practice`}
            />
          </div>
        )}

        {/* PAGE HEADING */}
        <div className="practice_step1_heading_row">
          <div
            className={`practice_title_block ${
              displayHeadingImage ? "with_heading_image" : ""
            }`}
          >
            {displayHeadingImage ? (
              <img
                src={displayHeadingImage}
                alt=""
                className="practice_title_image"
              />
            ) : masterLayout ? (
              <span className="pte-master-heading-icon" aria-hidden="true">
                <i className={icon} />
              </span>
            ) : null}

            <div className="practice_title_text">
              <div className="reading_heading_row">
                <h2>{headingLabel}</h2>
              </div>

              <h3 className="practice_heading">
                {title}
                {type && <span> ({type})</span>}
              </h3>

              <p className="practice_instruction">{description}</p>
            </div>
          </div>

          {/* ENHANCED HEADER ACTIONS */}
          {enhancedLayout && (
            <div className="practice_step1_heading_actions">
              <button
                type="button"
                className="practice_filter_open_btn"
                aria-haspopup="dialog"
                aria-expanded={filterOpen}
                disabled={!canFilter}
                title={
                  !canFilter
                    ? "Question selection is not connected yet"
                    : undefined
                }
                onClick={() => setFilterOpen(true)}
              >
                <i className="fa-solid fa-sliders" aria-hidden="true" />
                Question Filter
              </button>

              {scoreWeights &&
                (scoreWeights.overall || scoreWeights.reading) && (
                  <div
                    className="practice_step1_weights"
                    aria-label="Score weight"
                  >
                    <span className="practice_step1_weight_label">
                      Score Weight
                    </span>

                    {scoreWeights.overall && (
                      <span className="practice_step1_weight_chip">
                        Overall: {scoreWeights.overall}
                      </span>
                    )}

                    {scoreWeights.reading && (
                      <span className="practice_step1_weight_chip">
                        Reading: {scoreWeights.reading}
                      </span>
                    )}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* ==========================================
            CATEGORY AND SEARCH
        ========================================== */}
        <div className="category_search_container">
          <div className="category_question_container">
            <label className="category_title">
              Question Category &amp; Question Set
            </label>

            {/* CATEGORY ICONS:
                Each category receives its own
                Font Awesome icon and real count.
            */}
            <CategorySelect
              value={selectedCategory}
              onChange={onCategoryChange}
              categories={categories.map((category) => ({
                value: category,
                label: category === "all" ? "All Categories" : category,
                icon: getCategoryIcon(category),
                count: categoryCounts[category] ?? 0,
              }))}
              categoryCounts={categoryCounts}
              placeholder="Select Category & Question Set"
              ariaLabel="Select Question Category and Question Set"
              showSearch
            />
          </div>

          {/* SEARCH FOR STANDARD PRACTICE PAGES */}
          {showSearch && (
            <div className="reading-right">
              <label className="search_title" htmlFor="practice-search">
                Search Questions
              </label>

              <div className="fill_blanks_search">
                <i className="fa-solid fa-magnifying-glass" />

                <input
                  id="practice-search"
                  type="search"
                  placeholder="Search questions by title, keyword or question number..."
                  value={search}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* REPORT ISSUE BUTTON */}
          {enhancedLayout && question && (
            <button
              type="button"
              className="practice_step1_report_btn"
              disabled={typeof onReportIssue !== "function"}
              title={
                typeof onReportIssue === "function"
                  ? "Report a question problem"
                  : "Reporting will be available soon"
              }
              onClick={() => setReportOpen(true)}
            >
              <i className="fa-regular fa-flag" aria-hidden="true" />
              Report Issue
              {Number.isFinite(reportCount) ? ` (${reportCount})` : ""}
            </button>
          )}
        </div>

        {/* ==========================================
            REUSABLE SUBCATEGORY FILTER
            Data-driven counts; highest question count first.
        ========================================== */}
        {showSubcategories && (
          <SubcategoryFilter
            questions={filterQuestions}
            selectedCategory={selectedCategory}
            selectedSubcategory={selectedSubcategory}
            onSubcategoryChange={onSubcategoryChange}
          />
        )}
      </div>

      {/* ==========================================
          QUESTION PROGRESS
      ========================================== */}
      {enhancedLayout && question && (
        <div className="practice_enhanced_progress">
          <div className="question_progress">
            <div className="question_progress_header">
              <span>
                Question {questionNumber} of {totalQuestions}
              </span>
              <span>{percentComplete}% Through Set</span>
            </div>

            <div className="question_progress_track">
              <div
                className="question_progress_fill"
                style={{ width: `${percentComplete}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MAIN QUESTION CARD
      ========================================== */}
      <div className="bottom_section_reading">
        {!question ? (
          <p className="practice_instruction">
            {selectedCategory
              ? "No questions found in this category."
              : "Select a question category and question set to begin."}
          </p>
        ) : (
          <>
            {/* PROGRESS FOR STANDARD PRACTICE */}
            {!enhancedLayout && (
              <div className="question_progress">
                <div className="question_progress_header">
                  <span>
                    Question {questionNumber} of {totalQuestions}
                  </span>
                  <span>{percentComplete}% Complete</span>
                </div>

                <div className="question_progress_track">
                  <div
                    className="question_progress_fill"
                    style={{ width: `${percentComplete}%` }}
                  />
                </div>
              </div>
            )}

            {/* QUESTION TITLE AND DIFFICULTY */}
            <div className="question_title">
              <h3 title={stableReadingLayout ? question.title : undefined}>
                {question.title}
              </h3>

              <span
                className={`difficulty difficulty_${(
                  question.difficulty || "Easy"
                ).toLowerCase()}`}
              >
                {question.difficulty}
              </span>
            </div>

            {/* QUESTION DETAILS AND TIMER */}
            <div className="question_details">
              {details.map((detail, index) => {
                const isTimer = detail.icon?.includes("fa-clock");

                return (
                  <div
                    className={`question_detail ${
                      isTimer && isOverTime ? "timer_over_limit" : ""
                    }`}
                    key={`${detail.text}-${index}`}
                  >
                    <i className={detail.icon} />

                    <span className={isTimer ? "question_timer" : undefined}>
                      {isTimer ? formatTime(seconds) : detail.text}
                    </span>
                  </div>
                );
              })}
            </div>

            {!enhancedLayout && <hr className="question_divider" />}

            {/* DYNAMIC QUESTION CONTENT */}
            {/* Reading: only the passage, options and feedback scroll.
                The existing action and navigation rows stay outside. */}
            {stableReadingLayout ? (
              <div
                className="practice_question_scroll"
                ref={questionBodyRef}
                tabIndex={0}
                role="region"
                aria-label="Question content and answer feedback"
              >
                {children}
              </div>
            ) : (
              children
            )}

            {/* ==========================================
                RESET, CHECK, TRANSLATE, STUDY GUIDE
            ========================================== */}
            {actions !== undefined
              ? actions
              : (onReset || onCheck) && (
                  <PracticeActions
                    question={question}
                    onReset={onReset}
                    onCheck={onCheck}
                    resetDisabled={resetDisabled}
                    checkDisabled={checkDisabled}
                    checkLabel={checkLabel}
                    onTranslate={onTranslate}
                    onToggleStudyGuide={() =>
                      setShowStudyGuide((open) => !open)
                    }
                    showTranslation={enhancedLayout}
                    showStudyGuideButton={enhancedLayout}
                    studyGuideOpen={showStudyGuide}
                  />
                )}

            {/* ==========================================
                PREVIOUS AND NEXT NAVIGATION
            ========================================== */}
            {navigation !== undefined
              ? navigation
              : (onPrevious || onNext) && (
                  <div className="question_nav">
                    {onPrevious && (
                      <button
                        type="button"
                        className="prev_btn"
                        onClick={onPrevious}
                        disabled={previousDisabled}
                      >
                        <i className="fa-solid fa-arrow-left" />
                        Previous
                      </button>
                    )}

                    {enhancedLayout && totalQuestions > 0 && (
                      <span
                        className="practice_question_nav_position"
                        aria-label={`Question ${questionNumber} of ${totalQuestions}`}
                      >
                        Question {questionNumber} of {totalQuestions}
                      </span>
                    )}

                    {onNext && (
                      <button
                        type="button"
                        className="next_btn"
                        onClick={onNext}
                        disabled={nextDisabled}
                      >
                        Next Question
                        <i className="fa-solid fa-arrow-right" />
                      </button>
                    )}
                  </div>
                )}
          </>
        )}
      </div>

      {/* ==========================================
          STUDY GUIDE CONTENT
      ========================================== */}
      {enhancedLayout && showStudyGuide && (
        <section
          id="practice-step1-guide"
          className="practice_step1_guide"
          aria-label="Study Guide"
        >
          <strong>Study Guide</strong>
          <p>
            {masterLayout &&
            practiceSkill !== "reading" &&
            studyGuideText ===
              "Read the whole sentence, then select the word that fits its meaning and grammar."
              ? description
              : studyGuideText}
          </p>
        </section>
      )}

      {/* ==========================================
          DISCUSSION AND SCORE TABS
      ========================================== */}
      {showDiscussion && question && (
        <PracticeDiscussion
          questionId={question.id}
          questionType={discussionQuestionType || "reading"}
          questionTitle={question.title}
          attemptRefreshKey={attemptRefreshKey}
          studentScore={studentScore}
          studentScores={studentScores}
          posts={discussionPosts}
          onAskTeacher={onAskTeacher}
        />
      )}

      {/* ==========================================
          QUESTION FILTER DIALOG
      ========================================== */}
      {enhancedLayout && (
        <QuestionFilter
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          questions={filterQuestions}
          currentQuestion={question}
          attemptedQuestionIds={attemptedQuestionIds}
          filterStatusError={filterStatusError}
          onSelectQuestion={onSelectFilteredQuestion}
        />
      )}

      {/* ==========================================
          REPORT ISSUE DIALOG
      ========================================== */}
      {enhancedLayout && reportOpen && typeof onReportIssue === "function" && (
        <div className="practice_report_overlay" role="presentation">
          <section
            className="practice_report_dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-issue-title"
          >
            <h3 id="report-issue-title">Report an issue</h3>

            <p>Question: {question?.title}</p>

            <form onSubmit={submitIssue}>
              <label htmlFor="report-issue-reason">What is the problem?</label>

              <select
                id="report-issue-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
              >
                <option>Incorrect answer</option>
                <option>Typo or grammar</option>
                <option>Question is unclear</option>
                <option>Technical problem</option>
                <option>Other</option>
              </select>

              <label htmlFor="report-issue-details">
                Additional details (optional)
              </label>

              <textarea
                id="report-issue-details"
                rows={3}
                maxLength={1000}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe the issue..."
              />

              {reportError && (
                <p role="alert" className="practice_report_error">
                  {reportError}
                </p>
              )}

              <div className="practice_report_actions">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  disabled={reportPending}
                >
                  Cancel
                </button>

                <button type="submit" disabled={reportPending}>
                  {reportPending ? "Sending..." : "Send Report"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default PracticeShared;
