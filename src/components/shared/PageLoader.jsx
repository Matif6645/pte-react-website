import "./PageLoader.css";

export default function PageLoader({
  title = "Loading your practice",
  message = "Preparing your learning experience...",
}) {
  return (
    <div className="pte-page-loader" role="status" aria-live="polite">
      <div className="pte-loader-content">
        <div className="pte-loader-circle">
          <div className="pte-loader-spinner" />

          <i className="fa-solid fa-graduation-cap" aria-hidden="true" />
        </div>

        <h2>{title}</h2>

        <p>{message}</p>

        <div className="pte-loader-progress" aria-hidden="true">
          <div className="pte-loader-progress-bar" />
        </div>
      </div>
    </div>
  );
}
