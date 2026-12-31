import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Header from "../components/Header";
import StudentSidebar from "./layout/StudentSidebar";
import StudentHome from "./home/StudentHome";
import MockExamHome from "./mock/MockExamHome";
import OnlineClass from "./classes/OnlineClass";

import { supabase } from "../admin/supabaseClient";
import { getMySubscription } from "../admin/plans/subscriptionStore";

import "./StudentDashboard.css";

// ========================================
// DEFAULT FREE PLAN
// ========================================

const FREE_ACCESS = {
  name: "Free",
  code: "free",
  groupClasses: false,
  privateLessons: 0,
};

// ========================================
// PTE PRACTICE SKILLS
// Reusable information for all skill cards.
// ========================================

const PRACTICE_SKILLS = [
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

// ========================================
// MAIN STUDENT DASHBOARD COMPONENT
// ========================================

function StudentDashboard({
  onLogout,
  onStartPractice,
  practiceContent = null,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const isPracticeRoute = location.pathname.startsWith("/student/practice/");

  // Shared breadcrumb uses the current practice skill from the URL.
  const currentSkill = PRACTICE_SKILLS.find(
    (skill) => skill.id === location.pathname.split("/")[3],
  );

  // ========================================
  // DASHBOARD PAGE STATE
  // ========================================

  const [activePage, setActivePage] = useState("dashboard");
  const displayedPage = location.state?.studentPage || activePage;

  // ========================================
  // STUDENT SUBSCRIPTION STATE
  // ========================================

  const [access, setAccess] = useState(FREE_ACCESS);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [planError, setPlanError] = useState("");

  // ========================================
  // LOAD STUDENT SUBSCRIPTION
  // Existing Supabase subscription logic.
  // ========================================

  useEffect(() => {
    let cancelled = false;
    let requestId = 0;

    async function loadSubscription() {
      const currentRequest = ++requestId;

      setLoadingPlan(true);
      setPlanError("");

      try {
        const subscription = await getMySubscription();

        if (cancelled || currentRequest !== requestId) {
          return;
        }

        const plan = subscription?.subscription_plans;

        if (!plan) {
          setAccess(FREE_ACCESS);
          return;
        }

        setAccess({
          name: plan.name || "Free",

          code: plan.code || "free",

          groupClasses: plan.group_classes_included === true,

          privateLessons: Number(plan.private_lessons_per_period ?? 0),
        });
      } catch (error) {
        if (!cancelled && currentRequest === requestId) {
          console.error("Subscription error:", error);

          setPlanError("Could not verify your subscription.");

          setAccess(FREE_ACCESS);
        }
      } finally {
        if (!cancelled && currentRequest === requestId) {
          setLoadingPlan(false);
        }
      }
    }

    loadSubscription();

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      // Defer the Supabase query until the
      // authentication callback has completed.

      setTimeout(() => {
        if (!cancelled) {
          loadSubscription();
        }
      }, 0);
    });

    return () => {
      cancelled = true;
      requestId++;

      listener.subscription.unsubscribe();
    };
  }, []);

  // ========================================
  // ACCESS PERMISSIONS
  // ========================================

  const canAccessGroupClasses =
    !loadingPlan && !planError && access.groupClasses;

  const canBookPrivateLessons =
    !loadingPlan && !planError && access.privateLessons > 0;

  // ========================================
  // SIDEBAR NAVIGATION
  // ========================================

  function handleNavigate(page) {
    setActivePage(page);

    if (isPracticeRoute || location.state?.studentPage) {
      navigate("/student/dashboard", { state: { studentPage: page } });
    }
  }

  // ========================================
  // OPEN PRACTICE SKILL
  // Preserve existing practice navigation.
  // ========================================

  function handleStartPractice(skill = "reading") {
    const allowedSkills = ["reading", "writing", "speaking", "listening"];

    if (!allowedSkills.includes(skill)) {
      console.warn("Unknown practice skill:", skill);
      return;
    }

    if (typeof onStartPractice === "function") {
      onStartPractice(skill);
    } else {
      navigate(`/student/practice/${skill}`);
    }
  }

  // ========================================
  // RENDER PTE PRACTICE HOMEPAGE
  // New design with question banks,
  // colourful skill cards and benefits.
  // ========================================

  function renderPracticeHome() {
    return (
      <section className="pte-practice-home">
        {/* =================================
            HERO SECTION
        ================================= */}

        <div className="pte-practice-hero">
          <div>
            <span className="pte-practice-eyebrow">PTE PRACTICE CENTRE</span>

            <h1>
              PTE <span>Practice</span>
            </h1>

            <p>
              Complete your PTE preparation with exam-style questions and
              teacher-designed practice sets across all four English skills —
              Reading, Writing, Speaking and Listening.
            </p>
          </div>

          {/* Decorative hero illustration */}

          <div className="pte-hero-art" aria-hidden="true">
            <i className="fa-solid fa-laptop"></i>

            <i className="fa-solid fa-headphones"></i>
          </div>
        </div>

        {/* =================================
            TWO QUESTION BANKS
            Each bank uses the same layout.
        ================================= */}

        <div className="pte-bank-grid">
          {QUESTION_BANKS.map((bank) => (
            <article key={bank.id} className="pte-bank-card">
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
                <h3>What's Included?</h3>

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

                {/* Four skills included in both banks */}

                <div className="pte-bank-skills">
                  {PRACTICE_SKILLS.map((skill) => (
                    <span key={skill.id}>
                      <i className={skill.icon} aria-hidden="true"></i>

                      {skill.name}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* =================================
            PRACTICE SKILL SECTION HEADING
        ================================= */}

        <div className="pte-skill-heading">
          <h2>Choose a Skill to Practise</h2>

          <p>
            Build your confidence and improve your performance in every PTE
            skill.
          </p>
        </div>

        {/* =================================
            READING, WRITING, SPEAKING
            AND LISTENING PRACTICE CARDS
        ================================= */}

        <div className="pte-skill-grid">
          {PRACTICE_SKILLS.map((skill) => (
            <article
              key={skill.id}
              className={`pte-skill-card pte-${skill.id}`}
            >
              {/* Skill icon and heading */}

              <div className="pte-skill-top">
                <div className="pte-skill-icon">
                  <i className={skill.icon} aria-hidden="true"></i>
                </div>

                <h3>{skill.title}</h3>
              </div>

              {/* Short skill description */}

              <span className="pte-skill-tag">{skill.tag}</span>

              {/* Detailed description */}

              <p>{skill.description}</p>

              {/* Existing skill navigation */}

              <button
                type="button"
                onClick={() => handleStartPractice(skill.id)}
                aria-label={`Start ${skill.name} practice`}
              >
                <i className="fa-solid fa-circle-play" aria-hidden="true"></i>
                Practice Now
                <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
              </button>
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

  // ========================================
  // RENDER STUDENT PAGES
  // ========================================

  function renderPage() {
    // Display the selected practice page
    // inside the student dashboard layout.

    if (isPracticeRoute) {
      return <div className="student-practice-content">{practiceContent}</div>;
    }

    switch (displayedPage) {
      // ====================================
      // PRACTICE TESTS
      // New PTE Practice homepage.
      // ====================================

      case "practice":
        return renderPracticeHome();

      // ====================================
      // MOCK EXAMS
      // ====================================

      case "mock":
        return <MockExamHome />;

      // ====================================
      // ONLINE CLASSES
      // ====================================

      case "classes":
        return (
          <OnlineClass
            loadingAccess={loadingPlan}
            canAccessGroupClasses={canAccessGroupClasses}
            canBookPrivateLessons={canBookPrivateLessons}
            privateLessons={access.privateLessons}
            onViewPlans={() => handleNavigate("plans")}
          />
        );

      // ====================================
      // SUBSCRIPTION PLANS
      // ====================================

      case "plans":
        return (
          <section className="student-section">
            <h1>Subscription Plans</h1>

            <p>Choose a plan that includes the classes you need.</p>

            <p>
              Online plan upgrades are not yet available. Contact PTE Academy to
              request an upgrade.
            </p>

            <button type="button" onClick={() => handleNavigate("classes")}>
              Back to Online Classes
            </button>
          </section>
        );

      // ====================================
      // STUDENT HOME
      // ====================================

      default:
        return (
          <StudentHome
            onNavigate={handleNavigate}
            onStartPractice={(skill) => {
              if (skill) {
                handleStartPractice(skill);
              } else {
                handleNavigate("practice");
              }
            }}
          />
        );
    }
  }

  // ========================================
  // MAIN STUDENT DASHBOARD LAYOUT
  // ========================================

  return (
    <div className="student-dashboard-wrapper">
      {/* FULL WIDTH WEBSITE HEADER */}

      <header className="student-top-header">
        <Header />
      </header>

      {/* SIDEBAR AND MAIN CONTENT BELOW HEADER */}

      <div className="student-layout">
        <StudentSidebar
          activePage={isPracticeRoute ? "practice" : displayedPage}
          onNavigate={handleNavigate}
          onLogout={onLogout}
          studentName="Student"
          packageName={loadingPlan ? "Checking Plan..." : access.name}
        />

        {/* MAIN STUDENT CONTENT */}

        <main className="student-main">
          {/* SUBSCRIPTION ERROR MESSAGE */}

          {planError && (
            <p role="alert" style={{ color: "#b91c1c" }}>
              {planError} Class access is temporarily locked.
            </p>
          )}

          {/* DISPLAY SELECTED DASHBOARD PAGE */}

          {/* Shared practice breadcrumb — available on every skill page. */}
          {(isPracticeRoute || displayedPage === "practice") && (
            <nav
              className="student-practice-breadcrumb"
              aria-label="Breadcrumb"
            >
              {isPracticeRoute ? (
                <button
                  type="button"
                  onClick={() => handleNavigate("practice")}
                >
                  Practice Tests
                </button>
              ) : (
                <span aria-current="page">Practice Tests</span>
              )}
              {isPracticeRoute && currentSkill && (
                <>
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => handleStartPractice(currentSkill.id)}
                  >
                    {currentSkill.name}
                  </button>
                </>
              )}
            </nav>
          )}
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default StudentDashboard;
