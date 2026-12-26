import { useEffect, useMemo, useState } from "react";
import TeacherAvailability from "./teacherAvailability";
import LessonBooking from "./lessonBooking";
import SubscriptionPlans from "./plans/SubscriptionPlans";
import AIManagement from "./ai/AIManagement";
import {
  CATEGORIES,
  QUESTION_TYPES,
  addQuestion,
  deleteQuestion,
  getQuestions,
  updateQuestion,
} from "./questionStore";
import {
  deleteSubmission,
  getSubmissionsByType,
  updateSubmission,
} from "./submissonStore.js";
import DropdownBlanksEditor, {
  buildDropdownSegments,
  validateDropdownBlanks,
} from "./DropDownBlanksEditor.jsx";
import "./AdminDashboard.css";

const emptyForm = {
  title: "",
  difficulty: "Easy",
  category: CATEGORIES[0],
  time: "00:20",
  passage: "",
  questionText: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  optionE: "",
  correctAnswer: "A",
  correctAnswers: "A,C",
  wordBank: "",
  paragraphs: "",
  audioUrl: "",
  dropdownPassage: "",
  dropdownBlanks: {},
  sstAiResponse: "",
};

const READING_MCQ_TYPES = ["mcq-single", "mcq-multiple"];
const LISTENING_MCQ_TYPES = [
  "listening-mcq-multiple",
  "listening-mcq-single",
  "listening-hcs",
  "listening-smw",
];
const LISTENING_SINGLE_TYPES = [
  "listening-mcq-single",
  "listening-hcs",
  "listening-smw",
];

const ADMIN_GROUPS = [
  {
    id: "reading",
    label: "READING",
    icon: "fa-solid fa-book-open",
    items: [
      ["fill-blanks-dropdown", "Fill in the Blanks (Dropdown)"],
      ["reorder-paragraphs", "Reorder Paragraphs"],
      ["mcq-multiple", "Multiple Choice (Multiple Answers)"],
      ["fill-blanks-drag", "Fill in the Blanks (Drag and Drop)"],
      ["mcq-single", "Multiple Choice (Single Answer)"],
    ],
  },
  {
    id: "speaking",
    label: "SPEAKING",
    icon: "fa-solid fa-microphone",
    items: [
      ["read-aloud", "Read Aloud"],
      ["repeat-sentence", "Repeat Sentence"],
      ["describe-image", "Describe Image"],
      ["retell-lecture", "Retell Lecture"],
      ["answer-short-question", "Answer Short Question"],
    ],
  },
  {
    id: "writing",
    label: "WRITING",
    icon: "fa-solid fa-pen",
    items: [
      ["summarize-written-text", "Summarize Written Text"],
      ["write-essay", "Write Essay"],
    ],
  },
  {
    id: "listening",
    label: "LISTENING",
    icon: "fa-solid fa-headphones",
    items: [
      ["listening-sst", "Summarize Spoken Text"],
      ["listening-mcq-multiple", "Multiple Choice (Multiple)"],
      ["listening-fib", "Fill in the Blanks"],
      ["listening-hcs", "Highlight Correct Summary"],
      ["listening-mcq-single", "Multiple Choice (Single)"],
      ["listening-smw", "Select Missing Word"],
      ["listening-hiw", "Highlight Incorrect Words"],
      ["listening-wfd", "Write from Dictation"],
    ],
  },
];

function segmentsToDropdownForm(segments = [], correctAnswers = []) {
  let dropdownPassage = "";
  const dropdownBlanks = {};
  let blankIndex = 0;

  segments.forEach((seg) => {
    if (seg.type === "text") {
      dropdownPassage += seg.value || "";
      return;
    }

    if (seg.type === "blank") {
      blankIndex += 1;
      const options = [...(seg.options || [])];
      while (options.length < 3) options.push("");
      const correctText = correctAnswers[blankIndex - 1] || "";
      let correct = options.findIndex((opt) => opt === correctText);
      if (correct < 0) correct = 0;
      dropdownBlanks[blankIndex] = { options, correct };
      dropdownPassage += `[${blankIndex}]`;
    }
  });

  return { dropdownPassage, dropdownBlanks };
}

function questionToForm(question) {
  const correctAnswersValue = Array.isArray(question.correctAnswers)
    ? question.correctAnswers.join(",")
    : question.correctAnswers || "";

  const dropdownFields =
    question.type === "fill-blanks-dropdown" && Array.isArray(question.segments)
      ? segmentsToDropdownForm(question.segments, question.correctAnswers || [])
      : { dropdownPassage: "", dropdownBlanks: {} };

  return {
    ...emptyForm,
    title: question.title || "",
    difficulty: question.difficulty || "Easy",
    category: question.category || CATEGORIES[0],
    time: question.time || "00:20",
    passage: question.passage || "",
    questionText: question.questionText || "",
    optionA: question.optionA || "",
    optionB: question.optionB || "",
    optionC: question.optionC || "",
    optionD: question.optionD || "",
    optionE: question.optionE || "",
    correctAnswer: question.correctAnswer || "A",
    correctAnswers: correctAnswersValue || emptyForm.correctAnswers,
    wordBank: question.wordBank || "",
    paragraphs: question.paragraphs || "",
    audioUrl: question.audioUrl || "",
    ...dropdownFields,
    sstAiResponse:
      question.type === "listening-sst"
        ? localStorage.getItem(`pte_sst_ai_${question.id}`) || ""
        : "",
  };
}

function AdminDashboard({ onLogout, onBackToSite }) {
  const [section, setSection] = useState("home");
  const [expandedGroup, setExpandedGroup] = useState("reading");
  const [questions, setQuestions] = useState([]);
  const [essaySubmissions, setEssaySubmissions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [sstTab, setSstTab] = useState("details");
  const [showNotif, setShowNotif] = useState(false);

  const stats = useMemo(() => {
    const all = questions;
    return {
      total: all.length,
      types: QUESTION_TYPES.map((type) => ({
        ...type,
        count: all.filter((q) => q.type === type.id).length,
      })),
    };
  }, [questions]);

  const pendingEssays = useMemo(
    () => essaySubmissions.filter((item) => item.status !== "reviewed"),
    [essaySubmissions],
  );

  const activeType = QUESTION_TYPES.find((t) => t.id === section);
  const typeQuestions =
    section === "home" ? [] : questions.filter((q) => q.type === section);

  async function refresh() {
    setLoadingQuestions(true);
    try {
      setQuestions(await getQuestions());
      setEssaySubmissions(getSubmissionsByType("write-essay"));
    } catch (error) {
      console.error("Could not load questions:", error);
      setQuestions([]);
      setEssaySubmissions(getSubmissionsByType("write-essay"));
    } finally {
      setLoadingQuestions(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openWritingChecks() {
    setExpandedGroup("writing");
    setSection("write-essay");
    setShowNotif(false);
    closeForm();
  }

  function handleReviewSubmission(id) {
    const score = window.prompt("Enter score (optional):", "");
    if (score === null) return;
    const feedback = window.prompt("Enter feedback (optional):", "") || "";
    updateSubmission(id, {
      status: "reviewed",
      score: String(score).trim(),
      feedback: String(feedback).trim(),
    });
    refresh();
  }

  function handleDeleteSubmission(id) {
    const ok = window.confirm("Delete this student essay submission?");
    if (!ok) return;
    deleteSubmission(id);
    refresh();
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setSstTab("details");
    setShowForm(true);
  }

  function openEditForm(question) {
    setEditingId(question.id);
    setForm(questionToForm(question));
    setSstTab("details");
    setShowForm(true);
  }

  async function handleDelete(id) {
    const ok = window.confirm("Delete this question?");
    if (!ok) return;

    try {
      await deleteQuestion(id, section);
      if (editingId === id) closeForm();
      await refresh();
    } catch (error) {
      alert(error.message || "Delete failed.");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.title.trim()) {
      alert("Title required");
      return;
    }

    if (section === "fill-blanks-dropdown") {
      const error = validateDropdownBlanks(
        form.dropdownPassage,
        form.dropdownBlanks,
      );
      if (error) {
        alert(error);
        return;
      }
    }

    const base = {
      type: section,
      title: form.title.trim().toUpperCase(),
      difficulty: form.difficulty,
      category: form.category,
      time: form.time,
      passage: form.passage.trim(),
      questionText: form.questionText.trim(),
      optionA: form.optionA.trim(),
      optionB: form.optionB.trim(),
      optionC: form.optionC.trim(),
      optionD: form.optionD.trim(),
      optionE: form.optionE.trim(),
      correctAnswer: form.correctAnswer,
      correctAnswers: form.correctAnswers,
      wordBank: form.wordBank.trim(),
      paragraphs: form.paragraphs.trim(),
      audioUrl: form.audioUrl.trim(),
    };
    if (section === "listening-sst") {
      base.correctAnswer = "";
    }
    if (section === "fill-blanks-dropdown") {
      const { segments, correctAnswers } = buildDropdownSegments(
        form.dropdownPassage,
        form.dropdownBlanks,
      );
      base.segments = segments;
      base.correctAnswers = correctAnswers;
    }

    setSaving(true);
    try {
      let savedQuestion;

      if (editingId) {
        savedQuestion = await updateQuestion(editingId, base);
      } else {
        savedQuestion = await addQuestion(base);
      }

      // Save SST AI Response in localStorage only
      if (section === "listening-sst") {
        localStorage.setItem(
          `pte_sst_ai_${savedQuestion.id}`,
          form.sstAiResponse.trim(),
        );
      }

      closeForm();
      await refresh();
    } catch (error) {
      alert(error.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin_panel">
      <aside className="admin_sidebar admin_sidebar_v2">
        <div className="admin_sidebar_brand">
          <span className="admin_brand_icon">
            <i className="fa-solid fa-graduation-cap" />
          </span>
          <div>
            <strong>PTE Academy</strong>
            <small>ADMIN PANEL</small>
          </div>
        </div>

        <button
          type="button"
          className={`admin_dashboard_link ${section === "home" ? "active" : ""}`}
          onClick={() => {
            setSection("home");
            closeForm();
          }}
        >
          <i className="fa-solid fa-table-cells-large" /> Dashboard
        </button>

        <div className="admin_nav_caption">PRACTICE SPACE</div>

        <nav className="admin_group_nav" aria-label="Question management">
          {ADMIN_GROUPS.map((group, groupIndex) => {
            const expanded = expandedGroup === group.id;
            const selected = group.items.some(([id]) => id === section);

            return (
              <div className="admin_nav_group" key={group.id}>
                {groupIndex === 1 && (
                  <div className="admin_nav_caption admin_nav_caption_other">
                    OTHER PRACTICE
                  </div>
                )}

                <button
                  type="button"
                  className={`admin_group_toggle ${expanded ? "expanded" : ""} ${selected ? "selected" : ""}`}
                  aria-expanded={expanded}
                  aria-controls={`admin-group-${group.id}`}
                  onClick={() => setExpandedGroup(expanded ? null : group.id)}
                >
                  <span className="admin_group_icon">
                    <i className={group.icon} />
                  </span>
                  <span className="admin_group_label">{group.label}</span>
                  <i
                    className={`fa-solid fa-chevron-down admin_group_chevron ${expanded ? "rotated" : ""}`}
                  />
                </button>

                <div
                  id={`admin-group-${group.id}`}
                  className={`admin_group_content ${expanded ? "open" : ""}`}
                >
                  <div className="admin_group_content_inner">
                    {group.items.map(([id, label]) => {
                      const implemented = QUESTION_TYPES.some(
                        (type) => type.id === id,
                      );
                      return (
                        <button
                          type="button"
                          key={id}
                          disabled={!implemented}
                          title={
                            implemented
                              ? label
                              : `${label} â€” editor not yet available`
                          }
                          className={`admin_group_item ${section === id ? "active" : ""}`}
                          onClick={() => {
                            setSection(id);
                            closeForm();
                          }}
                        >
                          <span>{label}</span>
                          <i className="fa-solid fa-chevron-right" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="admin_nav_caption">ONLINE CLASSES</div>
        <nav className="admin_group_nav" aria-label="Classes management">
          <button
            type="button"
            className={`admin_dashboard_link ${section === "teacher-availability" ? "active" : ""}`}
            onClick={() => {
              setSection("teacher-availability");
              closeForm();
            }}
          >
            <i className="fa-solid fa-calendar-days" /> Teacher Availability
          </button>
          <button
            type="button"
            className={`admin_dashboard_link ${section === "lesson-bookings" ? "active" : ""}`}
            onClick={() => {
              setSection("lesson-bookings");
              closeForm();
            }}
          >
            <i className="fa-solid fa-calendar-check" /> Lesson Bookings
          </button>
          <button
            type="button"
            className={`admin_dashboard_link ${
              section === "subscription-plans" ? "active" : ""
            }`}
            onClick={() => {
              setSection("subscription-plans");
              closeForm();
            }}
          >
            <i className="fa-solid fa-credit-card" />
            Subscription Plans
          </button>
        </nav>

        <nav aria-label="Artificial Intelligence">
  <button
    type="button"
    className={`admin_dashboard_link ${
      section === "ai-management" ? "active" : ""
    }`}
    onClick={() => {
      setSection("ai-management");
      closeForm();
    }}
  >
    <i className="fa-solid fa-brain" />
    AI Management
  </button>
</nav>
<div className="admin_sidebar_footer">
          <button
            type="button"
            className="admin_side_link"
            onClick={onBackToSite}
          >
            <i className="fa-solid fa-arrow-left" /> Website
          </button>
          <button
            type="button"
            className="admin_side_logout"
            onClick={onLogout}
          >
            <i className="fa-solid fa-right-from-bracket" /> Logout
          </button>
        </div>
      </aside>

      <main className="admin_main">
        <div className="admin_topbar">
          <div className="admin_topbar_left">
            <span className="admin_topbar_title">Admin Panel</span>
            {pendingEssays.length > 0 && (
              <span className="admin_topbar_hint">
                {pendingEssays.length} essay
                {pendingEssays.length === 1 ? "" : "s"} waiting for check
              </span>
            )}
          </div>

          <div className="admin_notif_wrap">
            <button
              type="button"
              className="admin_notif_btn"
              aria-label="Notifications"
              onClick={() => setShowNotif((v) => !v)}
            >
              <i className="fa-solid fa-bell" />
              {pendingEssays.length > 0 && (
                <span className="admin_notif_badge">
                  {pendingEssays.length > 9 ? "9+" : pendingEssays.length}
                </span>
              )}
            </button>

            {showNotif && (
              <div className="admin_notif_dropdown">
                <div className="admin_notif_head">
                  <strong>Pending checks</strong>
                  <button
                    type="button"
                    className="admin_notif_close"
                    onClick={() => setShowNotif(false)}
                  >
                    Close
                  </button>
                </div>

                {pendingEssays.length === 0 ? (
                  <p className="admin_notif_empty">No pending essay checks.</p>
                ) : (
                  <ul className="admin_notif_list">
                    {pendingEssays.slice(0, 6).map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="admin_notif_item"
                          onClick={openWritingChecks}
                        >
                          <span className="admin_notif_item_title">
                            {item.questionTitle || "Essay"}
                          </span>
                          <span className="admin_status_pending">
                            Pending Checking
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  className="admin_notif_view_all"
                  onClick={openWritingChecks}
                >
                  Open Write Essay checks
                </button>
              </div>
            )}
          </div>
        </div>

        {section === "ai-management" ? (
          <AIManagement />
        ) : section === "subscription-plans" ? (
          <SubscriptionPlans />
        ) : section === "teacher-availability" ? (
          <TeacherAvailability />
        ) : section === "lesson-bookings" ? (
          <LessonBooking />
        ) : section === "home" ? (
          <section className="admin_welcome_card">
            <h1>Welcome to Admin Dashboard</h1>
            <p>Total Questions: {stats.total}</p>
            <p>
              Essay submissions pending: <strong>{pendingEssays.length}</strong>
            </p>
            {pendingEssays.length > 0 && (
              <button
                type="button"
                className="admin_add_btn"
                onClick={openWritingChecks}
              >
                Review pending essays
              </button>
            )}
          </section>
        ) : (
          <section className="admin_welcome_card">
            <div className="admin_main_header">
              <div>
                <h1>{activeType?.label || "Manage Questions"}</h1>
                <p>Total Questions: {typeQuestions.length}</p>
              </div>

              <button
                type="button"
                className="admin_add_btn"
                onClick={openAddForm}
              >
                + Add Question
              </button>
            </div>

            {showForm && (
              <form className="admin_form_card" onSubmit={handleSubmit}>
                <h2>{editingId ? "Edit Question" : "Add Question"}</h2>

                {section === "listening-sst" && (
                  <div className="admin_sst_tabs">
                    <button
                      type="button"
                      className={sstTab === "details" ? "active" : ""}
                      onClick={() => setSstTab("details")}
                    >
                      Question Details
                    </button>

                    <button
                      type="button"
                      className={sstTab === "ai" ? "active" : ""}
                      onClick={() => setSstTab("ai")}
                    >
                      <i className="fa-solid fa-wand-magic-sparkles" />
                      AI Response
                    </button>
                  </div>
                )}

                {/* Show existing Question Details */}
                {(section !== "listening-sst" || sstTab === "details") && (
                  <>
                    <label>
                      <span>Title</span>
                      <input
                        value={form.title}
                        onChange={(e) => updateField("title", e.target.value)}
                        placeholder="Question title"
                        required
                      />
                    </label>

                    <label>
                      <span>Difficulty</span>
                      <select
                        value={form.difficulty}
                        onChange={(e) =>
                          updateField("difficulty", e.target.value)
                        }
                      >
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                      </select>
                    </label>

                    <label>
                      <span>Category</span>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          updateField("category", e.target.value)
                        }
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>Time</span>
                      <input
                        value={form.time}
                        onChange={(e) => updateField("time", e.target.value)}
                        placeholder="00:20"
                      />
                    </label>

                    {(READING_MCQ_TYPES.includes(section) ||
                      LISTENING_MCQ_TYPES.includes(section)) && (
                      <>
                        {LISTENING_MCQ_TYPES.includes(section) && (
                          <label>
                            <span>Audio URL</span>
                            <input
                              value={form.audioUrl}
                              onChange={(e) =>
                                updateField("audioUrl", e.target.value)
                              }
                              placeholder="https://example.com/audio.mp3"
                            />
                          </label>
                        )}

                        {READING_MCQ_TYPES.includes(section) && (
                          <label>
                            <span>Passage (one line = one paragraph)</span>
                            <textarea
                              rows={3}
                              value={form.passage}
                              onChange={(e) =>
                                updateField("passage", e.target.value)
                              }
                              placeholder="Write passage..."
                              required
                            />
                          </label>
                        )}

                        <label>
                          <span>Question</span>
                          <input
                            value={form.questionText}
                            onChange={(e) =>
                              updateField("questionText", e.target.value)
                            }
                            placeholder="Question text"
                            required
                          />
                        </label>

                        <label>
                          <span>Option A</span>
                          <input
                            value={form.optionA}
                            onChange={(e) =>
                              updateField("optionA", e.target.value)
                            }
                            required
                          />
                        </label>
                        <label>
                          <span>Option B</span>
                          <input
                            value={form.optionB}
                            onChange={(e) =>
                              updateField("optionB", e.target.value)
                            }
                            required
                          />
                        </label>
                        <label>
                          <span>Option C</span>
                          <input
                            value={form.optionC}
                            onChange={(e) =>
                              updateField("optionC", e.target.value)
                            }
                            required
                          />
                        </label>
                        <label>
                          <span>Option D</span>
                          <input
                            value={form.optionD}
                            onChange={(e) =>
                              updateField("optionD", e.target.value)
                            }
                            required
                          />
                        </label>

                        {section === "listening-mcq-multiple" && (
                          <label>
                            <span>Option E (optional)</span>
                            <input
                              value={form.optionE}
                              onChange={(e) =>
                                updateField("optionE", e.target.value)
                              }
                            />
                          </label>
                        )}

                        {section === "mcq-single" ||
                        LISTENING_SINGLE_TYPES.includes(section) ? (
                          <label>
                            <span>Correct Answer</span>
                            <select
                              value={form.correctAnswer}
                              onChange={(e) =>
                                updateField("correctAnswer", e.target.value)
                              }
                            >
                              <option value="A">A</option>
                              <option value="B">B</option>
                              <option value="C">C</option>
                              <option value="D">D</option>
                              <option value="E">E</option>
                            </select>
                          </label>
                        ) : (
                          <label>
                            <span>Correct Answers (e.g. A,C)</span>
                            <input
                              value={form.correctAnswers}
                              onChange={(e) =>
                                updateField("correctAnswers", e.target.value)
                              }
                              placeholder="A,C"
                              required
                            />
                          </label>
                        )}
                      </>
                    )}

                    {section === "fill-blanks-dropdown" && (
                      <DropdownBlanksEditor
                        passage={form.dropdownPassage}
                        blanks={form.dropdownBlanks}
                        onPassageChange={(value) =>
                          updateField("dropdownPassage", value)
                        }
                        onBlanksChange={(value) =>
                          updateField("dropdownBlanks", value)
                        }
                      />
                    )}

                    {section === "fill-blanks-drag" && (
                      <>
                        <label>
                          <span>Passage intro</span>
                          <input
                            value={form.passage}
                            onChange={(e) =>
                              updateField("passage", e.target.value)
                            }
                            placeholder="Complete the blanks:"
                          />
                        </label>
                        <label>
                          <span>Word Bank (comma separated)</span>
                          <input
                            value={form.wordBank}
                            onChange={(e) =>
                              updateField("wordBank", e.target.value)
                            }
                            placeholder="forest, visitors, trails, desert"
                            required
                          />
                        </label>
                        <label>
                          <span>Correct Answers (comma, in blank order)</span>
                          <input
                            value={form.correctAnswers}
                            onChange={(e) =>
                              updateField("correctAnswers", e.target.value)
                            }
                            placeholder="forest, visitors, trails"
                            required
                          />
                        </label>
                      </>
                    )}

                    {section === "reorder-paragraphs" && (
                      <label>
                        <span>Paragraphs (one per line, correct order)</span>
                        <textarea
                          rows={4}
                          value={form.paragraphs}
                          onChange={(e) =>
                            updateField("paragraphs", e.target.value)
                          }
                          placeholder={"Para 1\nPara 2\nPara 3"}
                          required
                        />
                      </label>
                    )}

                    {!READING_MCQ_TYPES.includes(section) &&
                      !LISTENING_MCQ_TYPES.includes(section) &&
                      section !== "fill-blanks-dropdown" &&
                      section !== "fill-blanks-drag" &&
                      section !== "reorder-paragraphs" && (
                        <>
                          <label>
                            <span>Audio URL (optional)</span>
                            <input
                              value={form.audioUrl}
                              onChange={(e) =>
                                updateField("audioUrl", e.target.value)
                              }
                              placeholder="https://example.com/audio.mp3"
                            />
                          </label>
                          <label>
                            <span>Prompt / Question text</span>
                            <textarea
                              rows={3}
                              value={form.questionText}
                              onChange={(e) =>
                                updateField("questionText", e.target.value)
                              }
                              placeholder="Write the task prompt..."
                            />
                          </label>
                        </>
                      )}
                  </>
                )}

                {section === "listening-sst" && sstTab === "ai" && (
                  <div className="admin_sst_ai_panel">
                    <h3>AI Response</h3>

                    <label>
                      <span>Reference AI Response</span>
                      <textarea
                        rows={7}
                        value={form.sstAiResponse}
                        onChange={(e) =>
                          updateField("sstAiResponse", e.target.value)
                        }
                        placeholder="Enter the ideal summary here..."
                      />
                    </label>
                  </div>
                )}

                <div className="admin_form_actions">
                  <button
                    type="button"
                    className="admin_cancel_btn"
                    onClick={closeForm}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="admin_save_btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : editingId ? "Update" : "Save"}
                  </button>
                </div>
              </form>
            )}

            {loadingQuestions ? (
              <p className="admin_empty">Loading questions...</p>
            ) : typeQuestions.length === 0 ? (
              <p className="admin_empty">No questions added yet.</p>
            ) : (
              <div className="admin_question_table">
                {typeQuestions.map((question) => (
                  <div key={question.id} className="admin_question_row">
                    <div>
                      <h3>{question.title}</h3>
                      <p>
                        {question.difficulty} Â· {question.category} Â·{" "}
                        {question.time}
                      </p>
                    </div>
                    <div className="admin_row_actions">
                      <button
                        type="button"
                        className="admin_edit_btn"
                        onClick={() => openEditForm(question)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin_delete_btn"
                        onClick={() => handleDelete(question.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {section === "write-essay" && (
              <div className="admin_submissions_block">
                <h2>Student Essay Submissions</h2>
                <p className="admin_submissions_note">
                  Essays submitted by students appear here for manual checking.
                </p>

                {essaySubmissions.length === 0 ? (
                  <p className="admin_empty">No essay submissions yet.</p>
                ) : (
                  <div className="admin_question_table">
                    {essaySubmissions.map((item) => {
                      const isPending = item.status !== "reviewed";
                      return (
                        <div key={item.id} className="admin_submission_card">
                          <div className="admin_submission_top">
                            <div>
                              <h3>{item.questionTitle || "Essay"}</h3>
                              <p>
                                {item.difficulty || "â€”"} Â·{" "}
                                {item.category || "â€”"} Â· {item.wordCount || 0}{" "}
                                words Â·{" "}
                                <span
                                  className={
                                    isPending
                                      ? "admin_status_pending"
                                      : "admin_status_reviewed"
                                  }
                                >
                                  {isPending ? "Pending Checking" : "Checked"}
                                </span>
                              </p>
                            </div>
                            <div className="admin_row_actions">
                              {isPending && (
                                <button
                                  type="button"
                                  className="admin_edit_btn"
                                  onClick={() =>
                                    handleReviewSubmission(item.id)
                                  }
                                >
                                  Mark Checked
                                </button>
                              )}
                              <button
                                type="button"
                                className="admin_delete_btn"
                                onClick={() => handleDeleteSubmission(item.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          {item.prompt && (
                            <p className="admin_submission_meta">
                              <strong>Topic:</strong> {item.prompt}
                            </p>
                          )}
                          <p className="admin_submission_answer">
                            {item.answerText}
                          </p>
                          {(item.score || item.feedback) && (
                            <p className="admin_submission_meta">
                              {item.score ? `Score: ${item.score}` : ""}
                              {item.score && item.feedback ? " Â· " : ""}
                              {item.feedback
                                ? `Feedback: ${item.feedback}`
                                : ""}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;

