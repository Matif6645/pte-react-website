import "./PracticeHome.css";
import DynamicIcon from "../../components/icons/DynamicIcon.jsx";

// ========================================
// PTE PRACTICE SKILLS
// Reusable information for all skill cards.
// ========================================

export const PRACTICE_SKILLS = [
  {
    id: "reading",
    name: "Reading",
    title: "Reading Practice",
    icon: "fa-solid fa-book-open",
    tag: "Comprehension & Vocabulary",
    description:
      "Improve your reading comprehension, vocabulary, grammar and ability to identify key information in academic passages.",
  },
  {
    id: "writing",
    name: "Writing",
    title: "Writing Practice",
    icon: "fa-solid fa-file-pen",
    tag: "Grammar & Written Expression",
    description:
      "Develop clear, well-structured written responses and improve your grammar, vocabulary and academic writing skills.",
  },
  {
    id: "speaking",
    name: "Speaking",
    title: "Speaking Practice",
    icon: "fa-solid fa-microphone",
    tag: "Pronunciation & Fluency",
    description:
      "Build speaking confidence, improve your pronunciation, develop oral fluency and communicate your ideas clearly.",
  },
  {
    id: "listening",
    name: "Listening",
    title: "Listening Practice",
    icon: "fa-solid fa-headphones",
    tag: "Listening & Note-Taking",
    description:
      "Improve your understanding of spoken English, identify important information and develop effective note-taking strategies.",
  },
];

// ========================================
// QUESTION BANK INFORMATION
// Exam questions and teacher practice.
// ========================================

const QUESTION_BANKS = [
  {
    id: "exam",

    title: "PTE Exam Question Bank",

    icon: "fa-solid fa-layer-group",

    headerClass: "pte-exam-header",

    description:
      "Prepare for your PTE exam with recalled exam questions and realistic exam-style practice designed to build your confidence.",

    features: [
      "Coverage of Reading, Writing, Speaking and Listening",

      "PTE exam-style question formats",

      "Recalled and frequently repeated exam questions",

      "Questions organised by topic and difficulty",

      "Timed practice and exam preparation",

      "Performance tracking and score insights",
    ],
  },

  {
    id: "teacher",

    title: "Teacher's Practice Question Bank",

    icon: "fa-solid fa-graduation-cap",

    headerClass: "pte-teacher-header",

    description:
      "Develop your English skills through carefully designed practice questions that focus on learning, accuracy and continuous improvement.",

    features: [
      "Teacher-designed questions across all four skills",

      "Targeted practice for challenging topics",

      "Vocabulary, grammar and comprehension development",

      "Easy, Medium and Hard difficulty levels",

      "Model answers and learning strategies where available",

      "Focused exercises for continuous skill improvement",
    ],
  },
];

// ========================================
// PRACTICE BENEFITS
// Bottom feature information bar.
// ========================================

const PRACTICE_BENEFITS = [
  {
    id: "exam-preparation",
    icon: "fa-solid fa-bullseye",
    title: "Exam Preparation",
    description: "Practise exam-style questions",
  },

  {
    id: "progress",
    icon: "fa-solid fa-chart-column",
    title: "Track Your Progress",
    description: "Monitor your improvement",
  },

  {
    id: "teacher-support",
    icon: "fa-solid fa-graduation-cap",
    title: "Teacher Support",
    description: "Guidance and learning strategies",
  },

  {
    id: "target-score",
    icon: "fa-solid fa-trophy",
    title: "Target Your Score",
    description: "Build skills and confidence",
  },
];

export default function PracticeHome({ onStartPractice }) {
  return (
    <section className="pte-practice-home pte-compact-home">
      {/* =================================
            HERO SECTION
        ================================= */}

      <div className="pte-practice-hero">
        <div>
          <span className="pte-practice-eyebrow">PTE PRACTICE CENTRE</span>

          <h1>
            PTE <span>Practice</span>
          </h1>

          <p>Choose your question bank and start practising.</p>
        </div>

        {/* Decorative hero illustration */}

        <div className="pte-hero-art" aria-hidden="true">
          <i className="fa-solid fa-laptop"></i>

          <i className="fa-solid fa-headphones"></i>
        </div>
      </div>

      <h2 className="pte-bank-section-title">Question Banks</h2>
      {/* =================================
            TWO QUESTION BANKS
            Each bank uses the same layout.
        ================================= */}

      <div className="pte-bank-grid">
        {[...QUESTION_BANKS]
          .sort((a, b) => Number(a.id === "exam") - Number(b.id === "exam"))
          .map((bank) => (
            <article
              key={bank.id}
              className={`pte-bank-card pte-bank-card--${bank.id}`}
            >
              {/* Question bank header */}

              <div className={`pte-bank-header ${bank.headerClass}`}>
                <div className="pte-bank-icon">
                  <i className={bank.icon} aria-hidden="true"></i>
                </div>

                <div>
                  <h2>{bank.title}</h2>

                  <p>{bank.description}</p>
                </div>
              </div>

              {/* What's included section */}

              <div className="pte-bank-body">
                <div className="pte-bank-skill-rows">
                  {PRACTICE_SKILLS.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      className={`pte-bank-skill-row pte-${skill.id}`}
                      disabled={bank.id === "teacher"}
                      onClick={() => onStartPractice(skill.id)}
                      aria-label={`${bank.title}: ${skill.name}${bank.id === "teacher" ? " â€” Coming soon" : ""}`}
                    >
                      <span className="pte-bank-row-icon" aria-hidden="true">
                        <DynamicIcon
                          iconKey={`practice.${skill.id}`}
                          fallback={<i className={skill.icon} />}
                        />
                      </span>
                      <span className="pte-bank-row-copy">
                        <strong>{skill.name}</strong>
                        <small>{skill.tag}</small>
                      </span>
                      {bank.id === "teacher" ? (
                        <small className="pte-bank-row-status">
                          Coming soon
                        </small>
                      ) : (
                        <i
                          className="fa-solid fa-arrow-right"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ))}
                </div>
                <details className="pte-bank-details">
                  <summary>What's included?</summary>

                  <ul className="pte-feature-list">
                    {bank.features.map((feature) => (
                      <li key={feature}>
                        <i
                          className="fa-solid fa-circle-check"
                          aria-hidden="true"
                        ></i>

                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            </article>
          ))}
      </div>

      {/* =================================
            BOTTOM PRACTICE BENEFITS BAR
        ================================= */}

      <div className="pte-benefits-bar">
        {PRACTICE_BENEFITS.map((benefit) => (
          <div key={benefit.id} className="pte-benefit">
            <i className={benefit.icon} aria-hidden="true"></i>

            <div>
              <strong>{benefit.title}</strong>

              <small>{benefit.description}</small>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
