import PTEHomepage from "./pages/homepage/PTEHomepage.jsx";
import PageLoader from "./components/shared/PageLoader";
import { lazy, Suspense, useEffect, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { supabase } from "./admin/supabaseClient";
import "./App.css";

// Each practice page downloads only when the student opens it.
const Header = lazy(() => import("./components/Header"));
const Sidebar = lazy(() => import("./components/Sidebar"));
const StudentSignup = lazy(() => import("./student/StudentSignup"));
const AdminLogin = lazy(() => import("./admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./admin/AdminDashboard"));
const StudentDashboard = lazy(() => import("./student/StudentDashboard"));
const ResetPassword = lazy(() => import("./student/ResetPassword"));

const ReadingHome = lazy(() => import("./components/Reading/ReadingHome"));
const FillInTheBlanksDropdown = lazy(
  () => import("./components/Reading/FillInTheBlanksDropdown"),
);
const ReorderParagraphs = lazy(
  () => import("./components/Reading/ReorderParagraphs"),
);
const MultipleChoiceMultipleAnswer = lazy(
  () => import("./components/Reading/MultipleChoiceMultipleAnswer"),
);
const FillInTheBlankDragDrop = lazy(
  () => import("./components/Reading/FillInTheBlankDragDrop"),
);
const MultipleChoiceSingleAnswer = lazy(
  () => import("./components/Reading/MultipleChoiceSingleAnswer"),
);

const ListeningPractice = lazy(
  () => import("./components/listening/ListeningPractice"),
);

const SummarizeSpokenText = lazy(
  () => import("./components/listening/SummarizeSpokenText"),
);
const ListeningMcqMultiple = lazy(
  () => import("./components/listening/ListeningMcqMultiple"),
);
const ListeningFillBlanks = lazy(
  () => import("./components/listening/ListeningFillBlanks"),
);
const HighlightCorrectSummary = lazy(
  () => import("./components/listening/HighlightCorrectSummary"),
);
const ListeningMcqSingle = lazy(
  () => import("./components/listening/ListeningMcqSingle"),
);
const SelectMissingWord = lazy(
  () => import("./components/listening/SelectMissingWord"),
);
const HighlightIncorrectWords = lazy(
  () => import("./components/listening/HighlightIncorrectWords"),
);
const WriteFromDictation = lazy(
  () => import("./components/listening/WriteFromDictation"),
);

const WriteEssay = lazy(() => import("./components/writing/Essay.jsx"));
const SummarizeWrittenText = lazy(
  () => import("./components/writing/SummarizeWrittenText"),
);
const ReadAloud = lazy(() => import("./components/Speaking/ReadAloud"));

const READING_IDS = {
  "fill-blanks-dropdown": "fill-blanks-dropdown",
  "reorder-paragraphs": "reorder-paragraphs",
  "mcq-multiple": "mcq-multiple",
  "fill-blanks-drag": "fill-blanks-drag",
  "mcq-single": "mcq-single",
};
const ITEM_VIEWS = {
  "Fill in the Blanks (Dropdown)": "fill-blanks-dropdown",
  "Reorder Paragraphs": "reorder-paragraphs",
  "Multiple Choice (Multiple Answers)": "mcq-multiple",
  "Fill in the Blanks (Drag and Drop)": "fill-blanks-drag",
  "Multiple Choice (Single Answer)": "mcq-single",
  "Summarize Spoken Text": "listening-sst",
  "Multiple Choice (Multiple)": "listening-mcq-multiple",
  "Fill in the Blanks": "listening-fib",
  "Highlight Correct Summary": "listening-hcs",
  "Multiple Choice (Single)": "listening-mcq-single",
  "Select Missing Word": "listening-smw",
  "Highlight Incorrect Words": "listening-hiw",
  "Write from Dictation": "listening-wfd",
  "Summarize Written Text": "summarize-written-text",
  "Write Essay": "write-essay",
  "Read Aloud": "speaking-read-aloud",
};

const VIEW_SKILLS = {
  "reading-home": "reading",
  "listening-home": "listening",
  ...Object.fromEntries(Object.values(READING_IDS).map((v) => [v, "reading"])),
  ...Object.fromEntries(
    [
      "listening-sst",
      "listening-mcq-multiple",
      "listening-fib",
      "listening-hcs",
      "listening-mcq-single",
      "listening-smw",
      "listening-hiw",
      "listening-wfd",
    ].map((v) => [v, "listening"]),
  ),
  "summarize-written-text": "writing",
  "write-essay": "writing",
  "speaking-read-aloud": "speaking",
};

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [authUser, setAuthUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [initialCategory, setInitialCategory] = useState(
    "SCIENCE & TECHNOLOGY",
  );
  const [activeItem, setActiveItem] = useState("");

  const studentPractice = location.pathname.startsWith("/student/practice/");
  const practicePrefix = studentPractice ? "/student/practice" : "/practice";

  useEffect(() => {
    let alive = true;

    async function loadUser(user) {
      if (!alive) return;
      if (!user) {
        setAuthUser(null);
        setUserRole(null);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();
        if (!alive) return;
        if (error) throw error;
        setAuthUser(user);
        setUserRole(data?.role ?? "student");
      } catch (error) {
        if (!alive) return;
        console.error("Authentication/role lookup failed:", error);
        setAuthUser(user);
        setUserRole(null); // Do not grant access if the role cannot be verified.
      } finally {
        if (alive) setAuthLoading(false);
      }
    }

    supabase.auth
      .getUser()
      .then(({ data, error }) => loadUser(error ? null : data.user))
      .catch((error) => {
        console.error("Initial authentication failed:", error);
        if (alive) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") navigate("/reset-password");
      if (event === "SIGNED_OUT") {
        setAuthUser(null);
        setUserRole(null);
        setAuthLoading(false);
        navigate("/");
      }
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate]);

  function openStudentPractice(skill = "reading") {
    const skills = ["reading", "writing", "speaking", "listening"];
    if (!skills.includes(skill)) {
      console.warn("Unknown practice skill:", skill);
      return;
    }
    navigate(`/student/practice/${skill}`);
  }

  function openReadingHome() {
    setActiveItem("");
    navigate(`${practicePrefix}/reading`);
  }

  function startPractice(practiceId, category) {
    if (category) setInitialCategory(category);
    if (READING_IDS[practiceId]) {
      navigate(`${practicePrefix}/reading/${READING_IDS[practiceId]}`);
    }
  }

  function handleSidebarItem(item) {
    setActiveItem(item);
    const view = ITEM_VIEWS[item];
    if (view) {
      navigate(`${practicePrefix}/${VIEW_SKILLS[view]}/${view}`);
      return;
    }
    const skill = String(item).toLowerCase();
    if (["reading", "listening", "speaking", "writing"].includes(skill)) {
      navigate(`${practicePrefix}/${skill}`);
    } else {
      openReadingHome();
    }
  }

  function openAdminLogin() {
    if (authUser && userRole === "admin") navigate("/admin/dashboard");
    else if (authUser && userRole === "student") navigate("/student/dashboard");
    else navigate("/login");
  }

  async function handleAdminLoginSuccess() {
    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();
      if (userError || !userData?.user)
        throw userError ?? new Error("No signed-in user");
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userData.user.id)
        .maybeSingle();
      if (roleError) throw roleError;
      const role = roleData?.role ?? "student";
      setAuthUser(userData.user);
      setUserRole(role);
      navigate(role === "admin" ? "/admin/dashboard" : "/student/dashboard");
    } catch (error) {
      console.error("Login verification failed:", error);
      navigate("/login");
    }
  }

  async function handleAdminLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Logout failed:", error.message);
      return;
    }
    setAuthUser(null);
    setUserRole(null);
    navigate("/login");
  }

  function renderPractice(view) {
    const back = () =>
      navigate(`${practicePrefix}/${VIEW_SKILLS[view] || "reading"}`);
    const common = { onBack: back, initialCategory };
    switch (view) {
      case "fill-blanks-dropdown":
        return <FillInTheBlanksDropdown {...common} />;
      case "reorder-paragraphs":
        return <ReorderParagraphs {...common} />;
      case "mcq-multiple":
        return <MultipleChoiceMultipleAnswer {...common} />;
      case "fill-blanks-drag":
        return <FillInTheBlankDragDrop {...common} />;
      case "mcq-single":
        return <MultipleChoiceSingleAnswer {...common} />;
      // Listening homepage: connect all eight cards to existing practice routes.
      case "listening-home":
        return (
          <ListeningPractice
            onSelect={(type) => {
              const views = {
                sst: "listening-sst",
                mcma: "listening-mcq-multiple",
                fib: "listening-fib",
                hcs: "listening-hcs",
                mcsa: "listening-mcq-single",
                smw: "listening-smw",
                hiw: "listening-hiw",
                wfd: "listening-wfd",
              };
              if (views[type])
                navigate(`${practicePrefix}/listening/${views[type]}`);
            }}
          />
        );
      case "listening-sst":
        return <SummarizeSpokenText onBack={back} />;
      case "listening-mcq-multiple":
        return <ListeningMcqMultiple onBack={back} />;
      case "listening-fib":
        return <ListeningFillBlanks onBack={back} />;
      case "listening-hcs":
        return <HighlightCorrectSummary onBack={back} />;
      case "listening-mcq-single":
        return <ListeningMcqSingle onBack={back} />;
      case "listening-smw":
        return <SelectMissingWord onBack={back} />;
      case "listening-hiw":
        return <HighlightIncorrectWords onBack={back} />;
      case "listening-wfd":
        return <WriteFromDictation onBack={back} />;
      case "summarize-written-text":
        return <SummarizeWrittenText {...common} />;
      case "write-essay":
        return <WriteEssay {...common} />;
      case "speaking-read-aloud":
        return <ReadAloud onBack={back} />;
      default:
        return <ReadingHome onStartPractice={startPractice} />;
    }
  }

  function PracticePage({ view = "reading-home" }) {
    return (
      <div className="desktop_grid">
        <Header
          onLoginClick={openAdminLogin}
          onSignupClick={() => navigate("/signup")}
        />
        <main className="practice_section_grid">
          <Sidebar
            activeItem={activeItem}
            onSelectItem={handleSidebarItem}
            onOpenReadingHome={openReadingHome}
          />
          {renderPractice(view)}
        </main>
      </div>
    );
  }

  function Protected({ role, children }) {
    if (authLoading)
      return <PageLoader title="Checking your account" message="Securely verifying your session..." />;
    if (!authUser || userRole !== role) return <Navigate to="/login" replace />;
    return children;
  }

  // Preserve public practice pages while providing separate student-only URLs.
  const practiceRoutes = (prefix) => (
    <Route
      path={`${prefix}/*`}
      element={
        prefix.startsWith("/student") ? (
          <Protected role="student">
            <PracticeRoute />
          </Protected>
        ) : (
          <PracticeRoute />
        )
      }
    />
  );

  function PracticeRoute() {
    // Read from the current URL, so browser Back and refresh work.
    const segments = location.pathname.split("/").filter(Boolean);
    const skillIndex = segments.indexOf("practice") + 1;
    const skill = segments[skillIndex] || "reading";
    const view = segments[skillIndex + 1] || "reading-home";
    const defaults = {
      reading: "reading-home",
      listening: "listening-home",
      writing: "summarize-written-text",
      speaking: "speaking-read-aloud",
    };
    if (!defaults[skill]) return <Navigate to="/" replace />;
    if (view !== "reading-home" && VIEW_SKILLS[view] !== skill) {
      return <Navigate to={`${practicePrefix}/${skill}`} replace />;
    }
    const selectedView = view === "reading-home" ? defaults[skill] : view;
    if (studentPractice) {
      return (
        <StudentDashboard
          onLogout={handleAdminLogout}
          onStartPractice={openStudentPractice}
          practiceContent={renderPractice(selectedView)}
          practiceQuestionName={
            Object.keys(ITEM_VIEWS).find(
              (name) => ITEM_VIEWS[name] === selectedView
            ) || ""
          }
        />
      );
    }
    return <PracticePage view={selectedView} />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<PTEHomepage />} />
        <Route
          path="/signup"
          element={
            <StudentSignup
              onBackToSite={() => navigate("/")}
              onSignupSuccess={() => navigate("/")}
            />
          }
        />
        <Route
          path="/login"
          element={
            <AdminLogin
              onLoginSuccess={handleAdminLoginSuccess}
              onBackToSite={() => navigate("/")}
            />
          }
        />
        <Route
          path="/reset-password"
          element={<ResetPassword onSuccess={() => navigate("/login")} />}
        />
        <Route
          path="/admin/dashboard"
          element={
            <Protected role="admin">
              <AdminDashboard
                onLogout={handleAdminLogout}
                onBackToSite={() => navigate("/")}
              />
            </Protected>
          }
        />
        <Route
          path="/student/dashboard"
          element={
            <Protected role="student">
              <StudentDashboard
                onLogout={handleAdminLogout}
                onStartPractice={openStudentPractice}
              />
            </Protected>
          }
        />
        {practiceRoutes("/practice")}
        {practiceRoutes("/student/practice")}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;


