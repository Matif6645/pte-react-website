import "./EvaluationAnimation.css";

// ==========================================
// REUSABLE EVALUATION ANIMATION
// Can be used across all PTE question types.
// ==========================================

export default function EvaluationAnimation() {
  return (
    <div
      className="ea_overlay"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="ea_card">
        {/* Animated scanning circle */}
        <div className="ea_animation">
          <div className="ea_outer_ring" />
          <div className="ea_inner_ring" />

          <div className="ea_center_icon">
            <i className="fa-solid fa-wand-magic-sparkles" />
          </div>
        </div>

        {/* Evaluation heading */}
        <h2>Analyzing Your Answers</h2>

        <p>Preparing your detailed answer feedback.</p>

        {/* Animated progress indicator */}
        <div className="ea_progress_track">
          <div className="ea_progress_fill" />
        </div>

        {/* Supported analysis categories */}
        <div className="ea_categories">
          <div className="ea_category">
            <i className="fa-solid fa-spell-check" />
            <span>Spelling</span>
          </div>

          <div className="ea_category">
            <i className="fa-solid fa-pen-to-square" />
            <span>Grammar</span>
          </div>

          <div className="ea_category">
            <i className="fa-solid fa-book-open" />
            <span>Vocabulary</span>
          </div>
        </div>

        <div className="ea_footer">
          Preparing your results
          <span className="ea_dots">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </div>
      </div>
    </div>
  );
}
