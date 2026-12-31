import PTEVisaRequirements from "./PTEVisaRequirements.jsx";
import PTEModuleCarousel from "./PTEModuleCarousel.jsx";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AcademyFooter from "../../components/layout/Footer.jsx";
import demo from "./assets/PTE-Hero-Preview.mp4";
import poster from "./assets/hero-poster.webp";
import portrait from "./assets/atif-homepage.png";
import "./PTEHomepage.css";
import { useHomepageEnhancements } from "./useHomepageEnhancements.js";

// All assessment links use the existing public routes from App.jsx.
// Login and signup reuse the existing authentication pages.
const PRACTICE_ROUTES = {
  speaking: "/student/practice/speaking",
  writing: "/student/practice/writing",
  reading: "/student/practice/reading",
  listening: "/student/practice/listening",
};

const BENEFITS = [
  { icon: "laptop", title: "Exam-style questions", description: "Practise realistic PTE question types." },
  { icon: "microchip", title: "AI feedback", description: "Understand your performance and where to improve." },
  { icon: "layer-group", title: "Tailored courses", description: "Structured learning for every skill and level." },
  { icon: "clipboard-check", title: "Mock exams", description: "Prepare for the exam with timed practice." },
];

const LEARNING_STEPS = [
  {
    id: "practise",
    icon: "bullseye",
    title: "Practise with purpose",
    description:
      "Build familiarity with the exam format and work at your own pace.",
    items: [
      "Choose Speaking, Writing, Reading or Listening.",
      "Explore question types, topics and difficulty levels.",
      "Use timed practice to build speed and accuracy."
    ],
    exampleTitle: "Example practice",
    example: "Listening \u2192 Summarize Spoken Text"
  },
  {
    id: "review",
    icon: "file-circle-check",
    title: "Review your mistakes",
    description:
      "Understand what you got right, what went wrong and why.",
    items: [
      "Review your practice result and score breakdown.",
      "Get AI feedback on supported question types.",
      "Learn from grammar, spelling and vocabulary corrections where available."
    ],
    exampleTitle: "Example correction"
  },
  {
    id: "improve",
    icon: "chart-column",
    title: "Improve step by step",
    description:
      "Turn feedback into focused learning and build exam confidence.",
    items: [
      "Revisit the question types you find challenging.",
      "Apply corrections and practise similar questions.",
      "Compare your attempts and work towards your target score."
    ],
    exampleTitle: "Next practice",
    example: "Write another summary using subject\u2013verb agreement."
  }
];

// Design-stage plans, not live subscription entitlements.
const PLANS = [
  { id: "free", title: "Free", description: "Get started with essential practice.", price: 0, features: ["Limited practice questions", "Access to key question types", "Basic AI feedback", "Study resources"] },
  { id: "pro", title: "Pro", description: "More practice and deeper learning.", price: 19, features: ["More practice questions", "All question types", "Detailed AI feedback", "Module-wise practice", "Progress tracking"] },
  { id: "premium", title: "Premium", description: "A complete learning experience.", price: 39, features: ["Full question bank access", "All modules and question types", "Advanced AI feedback", "Full-length mock tests", "Priority learning support"] },
];

const VISA_URL = "https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language";

// Font Awesome is already loaded by the project's index.html.
function Icon({ name, className = "" }) {
  return <i className={`fa-solid fa-${name} ${className}`} aria-hidden="true" />;
}

function HeroDemo() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion = () => {
      if (motion.matches) player.pause();
    };
    if (!motion.matches) player.play().catch(() => setPlaying(false));
    motion.addEventListener("change", respectMotion);
    return () => motion.removeEventListener("change", respectMotion);
  }, [failed]);

  function togglePlayback() {
    const player = video.current;
    if (player.paused) player.play().catch(() => setFailed(true));
    else player.pause();
  }

  if (failed) return (
    <div className="pte-v3__hero-visual">
      <figure className="pte-v3__portrait-card">
        {/* Approved full-resolution portrait. */}
        <img className="pte-v3__portrait" src={portrait} alt="Muhammad Atif, PTE Academy" width={1023} height={1538} fetchPriority="high" />
        <figcaption><strong>Muhammad Atif</strong><span aria-hidden="true"> · </span>PTE Academy</figcaption>
      </figure>
      <aside className="pte-v3__ai-card" aria-label="Illustrative AI feedback example">
        <h2>Sample AI feedback</h2>
        <ul>{["Grammar", "Vocabulary", "Spelling"].map((label) => <li key={label}><Icon name="circle-check" />{label}</li>)}</ul>
      </aside>
    </div>
  );

  const label = playing ? "Pause writing demo" : "Play writing demo";
  return (
    <div className="pte-v3__demo">
      <video ref={video} src={demo} poster={poster} muted loop playsInline
        preload="metadata" width="860" height="692"
        aria-label="PTE Academy writing demo with Muhammad Atif. The results shows improvement is corrected to The results show improvement because results is plural."
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setFailed(true)} />
      <button type="button" onClick={togglePlayback} aria-label={label} title={label}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d={playing ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 2v16l13-8z"} />
        </svg>
      </button>
    </div>
  );
}

function Hero() {
  return (
    <section className="pte-v3__hero" aria-labelledby="pte-v3-hero-title">
      <div className="pte-v3__container pte-v3__hero-grid">
        <div className="pte-v3__hero-copy">
          <h1 id="pte-v3-hero-title">Learn smarter.<br />Achieve your <span>PTE goals.</span></h1>
          <p>Practise exam-style questions and get AI feedback that shows you where to improve.</p>
          <div className="pte-v3__hero-actions">
            <a className="pte-v3__button" href="#practice">Start practising</a>
            <a className="pte-v3__button pte-v3__button--outline" href="#courses">How it works</a>
          </div>
        </div>
        <HeroDemo />
      </div>
    </section>
  );
}

function Benefits() {
  return (
    <section className="pte-v3__benefits" aria-label="Learning features">
      <div className="pte-v3__container pte-v3__benefit-grid">
        {BENEFITS.map((item) => (
          <article className="pte-v3__benefit" key={item.title}>
            <span className="pte-v3__benefit-icon"><Icon name={item.icon} /></span>
            <div><h2>{item.title}</h2><p>{item.description}</p></div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Modules({ onAction }) {
  return <PTEModuleCarousel onAction={onAction} />;
}

function LearningPath() {
  return (
    <section
      className="pte-v3__section pte-v3__container pte-lp"
      id="courses"
      aria-labelledby="pte-v3-learning-title"
    >
      <header className="pte-lp__heading">
        <h2 id="pte-v3-learning-title">
          Learn with a <span>clear plan</span>
        </h2>

        <p>
          Prepare for PTE with a repeatable learning process:
          practise exam-style questions, understand your mistakes
          and focus on the skills that need improvement.
        </p>
      </header>

      <div className="pte-lp__grid">
        {LEARNING_STEPS.map((step, index) => (
          <div className="pte-lp__group" key={step.id}>

            {index > 0 && (
              <span
                className="pte-lp__arrow"
                aria-hidden="true"
              >
                <Icon name="chevron-right" />
              </span>
            )}

            <article className="pte-lp__card">

              <span className="pte-lp__icon">
                <Icon name={step.icon} />
              </span>

              <h3>{step.title}</h3>

              <p className="pte-lp__description">
                {step.description}
              </p>

              <ul className="pte-lp__list">
                {step.items.map((item) => (
                  <li key={item}>
                    <Icon name="circle-check" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pte-lp__example">

                <strong className="pte-lp__example-label">
                  {step.exampleTitle}
                </strong>

                {step.id === "review" ? (
                  <span>
                    The lecture{" "}
                    <del>discuss</del>{" "}
                    <strong className="pte-lp__correct">
                      discusses
                    </strong>{" "}
                    climate change.
                  </span>
                ) : (
                  <span>{step.example}</span>
                )}

              </div>

            </article>
          </div>
        ))}
      </div>
    </section>
  );
}

function VisaGuide() {
  return <PTEVisaRequirements officialUrl={VISA_URL} />;
}

function Pricing({ onAction }) {
  return (
    <section className="pte-v3__section pte-v3__container pte-v3__pricing" id="pricing" aria-labelledby="pte-v3-pricing-title">
      <div className="pte-v3__section-heading">
        <h2 id="pte-v3-pricing-title">Find the right plan</h2>
        <p>Choose a proposed plan that fits your learning goals.</p>
      </div>
      <div className="pte-v3__plan-grid">
        {PLANS.map((plan) => (
          <article className={`pte-v3__plan pte-v3__plan--${plan.id}`} key={plan.id}>
            <h3>{plan.title}</h3>
            <p className="pte-v3__plan-description">{plan.description}</p>
            <div className="pte-v3__price"><span className="pte-v3__currency">$</span><strong>{plan.price}</strong>{plan.price > 0 && <span className="pte-v3__price-period">/month</span>}</div>
            <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" />{feature}</li>)}</ul>
            <button type="button" className={`pte-v3__button ${plan.id === "premium" ? "pte-v3__button--gold" : "pte-v3__button--outline"}`} onClick={() => onAction(plan.id)} aria-haspopup="dialog" aria-label={`View proposed ${plan.title} plan`}>Start practising</button>
          </article>
        ))}
      </div>
      <p className="pte-v3__plan-note">Proposed prices and plan features are for design review. Membership payments are not yet connected.</p>
    </section>
  );
}

function PreviewDialog({ preview, onClose, onAction }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (preview && !dialog.open) dialog.showModal();
    if (!preview && dialog.open) dialog.close();
  }, [preview]);

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  return (
    <dialog className="pte-v3__dialog" ref={dialogRef} aria-labelledby="pte-v3-dialog-title" onClose={onClose}>
      {preview && (
        <>
          <button className="pte-v3__dialog-close" type="button" onClick={close} aria-label="Close"><Icon name="xmark" /></button>
          <h2 id="pte-v3-dialog-title">{preview.title}</h2>
          <p>{preview.message}</p>
          <div className="pte-v3__dialog-actions">
            <button type="button" className="pte-v3__button pte-v3__button--outline" onClick={close}>Back</button>
            <button type="button" className="pte-v3__button" onClick={() => { close(); onAction(preview.action); }}>{preview.action === "login" ? "Log in" : "Sign up"}</button>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function PTEHomepage({ role = null }) {
  const homepageRef = useRef(null);
  useHomepageEnhancements(homepageRef);
  const navigate = useNavigate();
  const [preview, setPreview] = useState(null);

  function handleAction(action) {
    if (action === "login" || action === "signup") {
      navigate(`/${action}`);
      window.scrollTo(0, 0);
      return;
    }
    if (PRACTICE_ROUTES[action]) {
      navigate(PRACTICE_ROUTES[action]);
      window.scrollTo(0, 0);
      return;
    }
    if (action === "mock") {
      setPreview({ title: "Mock tests", message: "The homepage mock test entry is not connected to a public mock test route yet. Log in to access your existing student dashboard.", action: "login" });
      return;
    }
    const plan = PLANS.find((item) => item.id === action);
    if (plan) setPreview({ title: `${plan.title} plan`, message: "This is a proposed membership plan. You can create an account to explore the existing platform. No payment or subscription will be created here.", action: "signup" });
  }

  return (
    <div className="pte-v3 pte-dashboard-home" ref={homepageRef}>
      <main>
        <Hero />
        <Benefits />
        <Modules onAction={handleAction} />
        <LearningPath />
        <VisaGuide />
        <Pricing onAction={handleAction} />
      </main>
      <div id="contact"><AcademyFooter role={role} /></div>
      <PreviewDialog preview={preview} onClose={() => setPreview(null)} onAction={handleAction} />
    </div>
  );
}


