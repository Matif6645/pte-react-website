import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./PTEModuleCarousel.css";

// PTE Academic question counts and timing from the approved homepage preview.
// Pearson Score Guide: https://www.pearsonpte.com/pte-academic/score-guide
const MODULES = [
  {"title": "Speaking", "icon": "microphone", "part": "Part 1: Speaking & Writing", "time": "76\u201384 minutes \u00b7 Combined section", "tone": "#6d36d5", "tint": "#f1eaff", "edge": "#ddd0f6", "rows": [["Read Aloud", "6\u20137", "30\u201340 sec prep \u00b7 variable response"], ["Repeat Sentence", "10\u201312", "15 sec response"], ["Describe Image", "5\u20136", "25 sec prep + 40 sec response"], ["Retell Lecture", "2\u20133", "10 sec prep + 40 sec response"], ["Answer Short Question", "5\u20136", "10 sec response"], ["Summarize Group Discussion", "2\u20133", "10 sec prep + 2 min response"], ["Respond to a Situation", "2\u20133", "10 sec prep + 40 sec response"]], "id": "speaking"},
  {"title": "Writing", "icon": "pen", "part": "Part 1: Speaking & Writing", "time": "76\u201384 minutes \u00b7 Combined section", "tone": "#cc1856", "tint": "#ffedf3", "edge": "#f0cbd9", "rows": [["Summarize Written Text", "2", "10 minutes each"], ["Write Essay", "1", "20 minutes"]], "id": "writing"},
  {"title": "Reading", "icon": "book-open", "part": "Part 2: Reading", "time": "23\u201330 minutes", "tone": "#946000", "tint": "#fff5df", "edge": "#f2dfaf", "rows": [["Fill in the Blanks (Dropdown)", "5\u20136", "Shared section time"], ["Multiple Choice, Multiple Answers", "2\u20133", "Shared section time"], ["Reorder Paragraph", "2\u20133", "Shared section time"], ["Fill in the Blanks (Drag and Drop)", "4\u20135", "Shared section time"], ["Multiple Choice, Single Answer", "2\u20133", "Shared section time"]], "id": "reading"},
  {"title": "Listening", "icon": "headphones", "part": "Part 3: Listening", "time": "31\u201339 minutes", "tone": "#1261b9", "tint": "#e8f2ff", "edge": "#c6dcf5", "rows": [["Summarize Spoken Text", "1", "10 minutes"], ["Multiple Choice, Multiple Answers", "2\u20133", "Shared section time"], ["Fill in the Blanks (Type In)", "2\u20133", "Shared section time"], ["Highlight Correct Summary", "2\u20133", "Shared section time"], ["Multiple Choice, Single Answer", "2\u20133", "Shared section time"], ["Select Missing Word", "1\u20132", "Shared section time"], ["Highlight Incorrect Words", "2\u20133", "Shared section time"], ["Write from Dictation", "3\u20134", "Shared section time"]], "id": "listening"}
];

const wrap = (index) => (index + MODULES.length) % MODULES.length;

function Icon({ name }) {
  return <i className={`fa-solid fa-${name}`} aria-hidden="true" />;
}

function ModuleCard({ module, variant = "", cardRef, onAction }) {
  const outgoing = variant === "pte-mc__card--outgoing";

  return (
    <article
      ref={cardRef}
      className={`pte-mc__card ${variant}`}
      style={{
        "--module-tone": module.tone,
        "--module-tint": module.tint,
        "--module-edge": module.edge,
      }}
      aria-label={outgoing ? undefined : `${module.title} module`}
      aria-hidden={outgoing ? true : undefined}
    >
      <div className="pte-mc__part">
        <strong>{module.part}</strong>
        <span><Icon name="clock" /> {module.time}</span>
      </div>
      <div className="pte-mc__module-heading">
        <span className="pte-mc__module-icon"><Icon name={module.icon} /></span>
        <h3>{module.title}</h3>
        <span className="pte-mc__count">{module.rows.length} question types</span>
      </div>
      <div className="pte-mc__table-wrap">
        <table aria-label={`${module.title} question types and timings`}>
          <thead>
            <tr>
              <th scope="col">Question type</th>
              <th scope="col">No. of questions</th>
              <th scope="col">Time per question</th>
            </tr>
          </thead>
          <tbody>
            {module.rows.map(([name, count, timing]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{count}</td>
                <td>{timing}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pte-mc__actions">
        {outgoing ? (
          <span className="pte-mc__start">Start practising now <Icon name="arrow-right" /></span>
        ) : (
          <button
            type="button"
            className="pte-mc__start"
            onClick={() => onAction(module.id)}
            aria-label={`Start practising ${module.title}`}
          >
            Start practising now <Icon name="arrow-right" />
          </button>
        )}
      </div>
    </article>
  );
}

export default function PTEModuleCarousel({ onAction }) {
  const [slide, setSlide] = useState({
    index: 0, previous: null, direction: 1, serial: 0,
  });
  const stageRef = useRef(null);
  const outgoingHeight = useRef(null);
  const activeCardRef = useRef(null);
  const touchStart = useRef(null);
  const module = MODULES[slide.index];

  function changeSlide(target, explicitDirection) {
    const index = wrap(target);
    if (index === slide.index) return;

    // Capture the currently displayed height, including interrupted transitions.
    outgoingHeight.current = stageRef.current?.getBoundingClientRect().height ?? null;
    const distance = wrap(index - slide.index);
    const direction = explicitDirection ?? (distance <= MODULES.length / 2 ? 1 : -1);

    setSlide((old) => ({
      index,
      previous: old.index,
      direction,
      serial: old.serial + 1,
    }));
  }

  // Animate the stage height as the number of table rows changes.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const card = activeCardRef.current;
    const from = outgoingHeight.current;
    outgoingHeight.current = null;

    if (!stage || !card || from === null ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof stage.animate !== "function") return;

    const style = window.getComputedStyle(stage);
    const to = card.offsetHeight +
      parseFloat(style.paddingTop || "0") +
      parseFloat(style.paddingBottom || "0");

    if (Math.abs(from - to) < 1) return;

    const animation = stage.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: 560, easing: "cubic-bezier(.22,.8,.23,1)" }
    );
    return () => animation.cancel();
  }, [slide.serial]);

  // Remove the non-interactive outgoing card after the transition.
  useEffect(() => {
    if (slide.previous === null) return;
    const serial = slide.serial;
    const timer = window.setTimeout(() => {
      setSlide((old) => old.serial === serial ? { ...old, previous: null } : old);
    }, 590);
    return () => window.clearTimeout(timer);
  }, [slide.previous, slide.serial]);

  function handleTouchStart(event) {
    if (event.touches.length !== 1 || event.target.closest("button, a")) {
      touchStart.current = null;
      return;
    }
    const point = event.touches[0];
    touchStart.current = { x: point.clientX, y: point.clientY };
  }

  function handleTouchEnd(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !event.changedTouches.length) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const direction = dx < 0 ? 1 : -1;
    changeSlide(slide.index + direction, direction);
  }

  return (
    <section
      className="pte-v3__section pte-v3__modules pte-v3__container pte-mc"
      id="practice"
      aria-labelledby="pte-v3-module-title"
    >
      <div className="pte-mc__heading">
        <h2 id="pte-v3-module-title">Master every <span>PTE module</span></h2>
        <p>Targeted practice, clear guidance and AI feedback for all four PTE modules.</p>
      </div>

      <div className="pte-mc__shell">
        <div className="pte-mc__tabs" role="group" aria-label="Choose a PTE module">
          {MODULES.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className="pte-mc__tab"
              style={{ "--tab-tone": item.tone, "--tab-tint": item.tint }}
              aria-pressed={slide.index === index}
              onClick={() => changeSlide(index)}
            >
              <Icon name={item.icon} /> {item.title}
            </button>
          ))}
        </div>

        <div
          className="pte-mc__stage"
          ref={stageRef}
          style={{
            "--direction": slide.direction,
            "--previous-edge": MODULES[wrap(slide.index - 1)].edge,
            "--next-edge": MODULES[wrap(slide.index + 1)].edge,
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => { touchStart.current = null; }}
        >
          {slide.previous !== null && (
            <ModuleCard
              key={`outgoing-${slide.serial}`}
              module={MODULES[slide.previous]}
              variant="pte-mc__card--outgoing"
            />
          )}
          <ModuleCard
            key={`active-${slide.serial}`}
            module={module}
            cardRef={activeCardRef}
            variant={slide.previous === null ? "" : "pte-mc__card--incoming"}
            onAction={onAction}
          />
        </div>

        <div className="pte-mc__navigation">
          <button
            type="button"
            aria-label="Previous module"
            onClick={() => changeSlide(slide.index - 1, -1)}
          ><Icon name="chevron-left" /></button>
          <span className="pte-mc__position" aria-live="polite" aria-atomic="true">
            {slide.index + 1} / {MODULES.length}
            <span className="pte-mc__sr-only">, {module.title}</span>
          </span>
          <button
            type="button"
            aria-label="Next module"
            onClick={() => changeSlide(slide.index + 1, 1)}
          ><Icon name="chevron-right" /></button>
        </div>
        <p className="pte-mc__note">
          PTE Academic exam format &middot; Question counts may vary by test.
        </p>
      </div>
    </section>
  );
}
