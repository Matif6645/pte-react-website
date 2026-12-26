import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Header from "../components/Header";
import StudentSidebar from "./layout/StudentSidebar";
import StudentHome from "./home/StudentHome";
import MockExamHome from "./mock/MockExamHome";
import OnlineClass from "./classes/OnlineClass";

import { supabase } from "../admin/supabaseClient";
import { getMySubscription } from "../admin/plans/subscriptionStore";

import PracticeHome, { PRACTICE_SKILLS } from "./practice/PracticeHome";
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
// MAIN STUDENT DASHBOARD COMPONENT
// ========================================

function StudentDashboard({
  onLogout,
  onStartPractice,
  practiceContent = null,
  practiceQuestionName = "",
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
        return <PracticeHome onStartPractice={handleStartPractice} />;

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
                  {practiceQuestionName && (
                    <>
                      <i
                        className="fa-solid fa-chevron-right"
                        aria-hidden="true"
                      />
                      <button
  type="button"
  aria-current="page"
  title="Refresh current practice"
  onClick={() => window.location.reload()}
>
  {practiceQuestionName}
</button>
                    </>
                  )}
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


