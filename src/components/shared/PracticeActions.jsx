import "./PracticeActions.css";

// ==========================================
// SHARED PRACTICE ACTIONS
//
// This component displays buttons only.
// Individual questions remain responsible
// for checking answers and saving attempts.
// ==========================================

export default function PracticeActions({
  question,
  onReset,
  onCheck,
  onTranslate,
  onToggleStudyGuide,

  resetDisabled = false,
  checkDisabled = false,
  checkLabel = "Check Answer",

  showTranslation = true,
  showStudyGuideButton = true,
  studyGuideOpen = false,
}) {
  return (
    <div className="shared_practice_actions practice_action_row">
      {/* RESET BUTTON */}

      {typeof onReset === "function" && (
        <button
          type="button"
          className="practice_reset_btn"
          onClick={onReset}
          disabled={resetDisabled}
        >
          <i className="fa-solid fa-rotate-left" />
          Reset
        </button>
      )}

      {/* CHECK ANSWER BUTTON */}

      {typeof onCheck === "function" && (
        <button
          type="button"
          className="check_btn"
          onClick={onCheck}
          disabled={checkDisabled}
        >
          <i className="fa-solid fa-check" />
          {checkLabel}
        </button>
      )}

      {/* TRANSLATION BUTTON */}

      {showTranslation && (
        <button
          type="button"
          className="practice_translate_btn"
          disabled={typeof onTranslate !== "function"}
          title={
            typeof onTranslate === "function"
              ? "Translate this question"
              : "Translation will be available soon"
          }
          onClick={() => onTranslate?.(question)}
        >
          <i className="fa-solid fa-language" />
          Translation
        </button>
      )}

      {/* STUDY GUIDE BUTTON */}

      {showStudyGuideButton && (
        <button
          type="button"
          className="practice_step1_guide_btn"
          disabled={typeof onToggleStudyGuide !== "function"}
          aria-expanded={studyGuideOpen}
          aria-controls="practice-step1-guide"
          onClick={onToggleStudyGuide}
        >
          <i className="fa-solid fa-book-open" />
          Study Guide
        </button>
      )}
    </div>
  );
}
