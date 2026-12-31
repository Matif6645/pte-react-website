import { useEffect, useState } from "react";
import { supabase } from "../../admin/supabaseClient";
import "./ReadingDiscussion.css";

/**
 * READING DISCUSSION AND SCORES
 * The Discussion tab is shared across ALL Reading questions and question types.
 * Student Scores and My Score remain question-specific.
 * Existing comments can be migrated to the shared discussion using the accompanying SQL.
 * Never show invented student scores or comments.
 */
// ==========================================
// SHARED READING DISCUSSION KEY
// Every Reading question uses these same database identifiers for comments.
// Do NOT use this key for score attempts: those stay question-specific.
// ==========================================
const READING_DISCUSSION_TYPE = "reading";
const READING_DISCUSSION_ID = "shared";

export default function ReadingDiscussion({
  questionId,
  questionType = "reading",
  questionTitle = "",
  attemptRefreshKey = 0,
  studentScore = null,
  studentScores = [],
  posts: suppliedPosts,
  onAskTeacher,
}) {
  // 1. TAB NAVIGATION
  const [tab, setTab] = useState("discussion");

  // ==========================================
  // MY SCORE: permanent attempt history from Supabase
  // The database stores each submission as a distinct row.
  // ==========================================
  const [attempts, setAttempts] = useState([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [attemptsError, setAttemptsError] = useState("");

  // 2. SUPABASE DISCUSSION STATE
  const [posts, setPosts] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState(null);
  // Prefer the current student's Supabase Auth display name when available.
  // Other students are "Student" until a public profile name is supplied.
  const [currentDisplayName, setCurrentDisplayName] = useState("You");

  // 2A. EDIT / DELETE STATE — only the author can manage their comment.
  const [editingId, setEditingId] = useState(null);
  const [editMessage, setEditMessage] = useState("");
  const [savingId, setSavingId] = useState(null);

  // 3. RESET THE TAB AND DRAFT WHEN THE QUESTION CHANGES
  // The shared comment feed itself does NOT depend on the question ID.
  useEffect(() => {
    setTab("discussion");
    setMessage("");
    setError("");
    setEditingId(null);
    setEditMessage("");
  }, [questionId, questionType]);

  // 4. LOAD ONE SHARED DISCUSSION FOR ALL READING QUESTIONS
  useEffect(() => {
    // Existing parent-supplied posts still work without a second data request.
    if (suppliedPosts !== undefined) {
      setPosts(suppliedPosts);
      return;
    }

    let cancelled = false;

    async function loadPosts() {
      setLoading(true);
      setError("");
      setPosts([]);

      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      if (cancelled) return;
      if (authError) {
        setError("Could not verify your session.");
        setLoading(false);
        return;
      }

      setUserId(authData.user?.id ?? null);
      const metadata = authData.user?.user_metadata || {};
      const candidateName =
        metadata.display_name || metadata.full_name || metadata.name;
      setCurrentDisplayName(
        typeof candidateName === "string" && candidateName.trim()
          ? candidateName.trim().slice(0, 60)
          : "You",
      );
      if (!authData.user) {
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("pte_question_discussions")
        .select("id, user_id, message, created_at")
        .eq("question_type", READING_DISCUSSION_TYPE)
        .eq("question_id", READING_DISCUSSION_ID)
        .order("created_at", { ascending: true })
        .limit(100);

      if (cancelled) return;
      if (fetchError)
        setError("Unable to load discussion posts. Please try again.");
      else setPosts(data ?? []);
      setLoading(false);
    }

    loadPosts();
    return () => {
      cancelled = true;
    };
  }, [suppliedPosts]);

  // ==========================================
  // 4A. LOAD ALL SAVED ATTEMPTS FOR THIS QUESTION
  // Re-fetch after a successful Check Answer submission.
  // ==========================================
  useEffect(() => {
    let cancelled = false;

    async function loadAttempts() {
      setAttempts([]);
      setAttemptsError("");
      if (questionId == null) return;
      setAttemptsLoading(true);

      const { data: userData, error: authError } =
        await supabase.auth.getUser();
      if (cancelled) return;
      if (authError || !userData.user) {
        setAttemptsError("Sign in to view your saved score history.");
        setAttemptsLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("pte_reading_attempts")
        .select(
          "id, question_id, question_title, score_right, score_total, created_at",
        )
        .eq("user_id", userData.user.id)
        .eq("question_type", questionType)
        .eq("question_id", String(questionId))
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (fetchError) {
        setAttemptsError(fetchError.message || "Unable to load your attempts.");
      } else {
        setAttempts(data ?? []);
      }
      setAttemptsLoading(false);
    }

    loadAttempts();
    return () => {
      cancelled = true;
    };
  }, [questionId, questionType, attemptRefreshKey]);

  // 5. SUBMIT A NEW DISCUSSION POST
  async function handlePost(event) {
    event.preventDefault();
    const text = message.trim();
    if (!text || !userId || sending || suppliedPosts !== undefined) return;

    setSending(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("pte_question_discussions")
      .insert({
        // Shared feed: all Reading pages read and write these same keys.
        question_type: READING_DISCUSSION_TYPE,
        question_id: READING_DISCUSSION_ID,
        user_id: userId,
        message: text,
      })
      .select("id, user_id, message, created_at")
      .single();

    if (insertError) {
      setError("Your message could not be posted. Please try again.");
    } else {
      setPosts((prev) => [...prev, data]);
      setMessage("");
    }
    setSending(false);
  }

  // 5A. BEGIN / CANCEL EDITING AN EXISTING COMMENT.
  function startEditing(post) {
    if (post.user_id !== userId || suppliedPosts !== undefined) return;
    setEditingId(post.id);
    setEditMessage(post.message);
    setError("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditMessage("");
  }

  // 5B. SAVE EDITS — the database RLS policy enforces ownership as well.
  async function saveEdit(event, post) {
    event.preventDefault();
    const text = editMessage.trim();
    if (
      !text ||
      text.length > 1000 ||
      post.user_id !== userId ||
      savingId ||
      suppliedPosts !== undefined
    )
      return;
    setSavingId(post.id);
    setError("");

    const { data, error: updateError } = await supabase
      .from("pte_question_discussions")
      .update({ message: text })
      .eq("id", post.id)
      .eq("user_id", userId)
      .select("id, user_id, message, created_at")
      .single();

    if (updateError) {
      setError("Could not update your comment. Please try again.");
    } else {
      setPosts((prev) =>
        prev.map((item) => (item.id === post.id ? { ...item, ...data } : item)),
      );
      cancelEditing();
    }
    setSavingId(null);
  }

  // 5C. DELETE — require confirmation, and enforce owner matching.
  async function deletePost(post) {
    if (post.user_id !== userId || savingId || suppliedPosts !== undefined)
      return;
    if (!window.confirm("Delete your comment permanently?")) return;

    setSavingId(post.id);
    setError("");
    const { error: deleteError, count } = await supabase
      .from("pte_question_discussions")
      .delete({ count: "exact" })
      .eq("id", post.id)
      .eq("user_id", userId);

    if (deleteError || count !== 1) {
      setError("Could not delete your comment. Please try again.");
    } else {
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      if (editingId === post.id) cancelEditing();
    }
    setSavingId(null);
  }

  // 5D. DISPLAY AUTHOR: use actual supplied names; do not invent identities.
  function getPostAuthorName(post) {
    return post.user_id === userId
      ? currentDisplayName
      : post.authorName || "Student";
  }

  return (
    <section
      className="reading_discussion"
      aria-label="Shared Reading discussion and question scores"
    >
      {/* ==========================================
          6. DISCUSSION / SCORES TAB NAVIGATION
      ========================================== */}
      <div
        className="reading_discussion_nav"
        role="tablist"
        aria-label="Question information"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "discussion"}
          onClick={() => setTab("discussion")}
        >
          <i className="fa-regular fa-comments" aria-hidden="true" /> Discussion
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "students"}
          onClick={() => setTab("students")}
        >
          <i className="fa-solid fa-chart-column" aria-hidden="true" /> Student
          Scores
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "me"}
          onClick={() => setTab("me")}
        >
          <i className="fa-solid fa-trophy" aria-hidden="true" /> My Score
        </button>
        <button
          type="button"
          className="reading_ask_teacher"
          disabled={typeof onAskTeacher !== "function"}
          title={
            typeof onAskTeacher === "function"
              ? "Ask your teacher"
              : "Teacher messaging will be available soon"
          }
          onClick={() => onAskTeacher?.(questionId)}
        >
          <i className="fa-regular fa-circle-question" aria-hidden="true" /> Ask
          Teacher
        </button>
      </div>

      {/* ==========================================
          7. ACTIVE TAB CONTENT
      ========================================== */}
      <div className="reading_discussion_panel" role="tabpanel">
        {tab === "discussion" && (
          <>
            {loading && <p>Loading discussion...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !posts.length && (
              <p>No discussions yet. Be the first to ask a question!</p>
            )}
            {!loading &&
              posts.map((post) => (
                <article className="reading_discussion_post" key={post.id}>
                  <div className="reading_discussion_post_header">
                    {/* Avatar, author and timestamp; the date comes from Supabase. */}
                    <div className="reading_discussion_identity">
                      <span
                        className="reading_discussion_avatar"
                        aria-hidden="true"
                      >
                        {getPostAuthorName(post)
                          .trim()
                          .charAt(0)
                          .toUpperCase() || "S"}
                      </span>
                      <div className="reading_discussion_author_meta">
                        <strong>{getPostAuthorName(post)}</strong>
                        {post.created_at && (
                          <time dateTime={post.created_at}>
                            {new Date(post.created_at).toLocaleString()}
                          </time>
                        )}
                      </div>
                    </div>
                    {/* Only the owner sees editing controls. Supabase RLS is the real permission check. */}
                    {post.user_id === userId && suppliedPosts === undefined && (
                      <div className="reading_discussion_post_actions">
                        <button
                          type="button"
                          onClick={() => startEditing(post)}
                          disabled={Boolean(savingId)}
                        >
                          <i className="fa-solid fa-pen" aria-hidden="true" />{" "}
                          Edit
                        </button>
                        <button
                          type="button"
                          className="reading_discussion_delete"
                          onClick={() => deletePost(post)}
                          disabled={Boolean(savingId)}
                        >
                          <i className="fa-solid fa-trash" aria-hidden="true" />{" "}
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                  {editingId === post.id ? (
                    <form
                      className="reading_discussion_edit_form"
                      onSubmit={(event) => saveEdit(event, post)}
                    >
                      <label htmlFor={`edit-discussion-${post.id}`}>
                        Edit your comment
                      </label>
                      <textarea
                        id={`edit-discussion-${post.id}`}
                        value={editMessage}
                        onChange={(event) => setEditMessage(event.target.value)}
                        maxLength={1000}
                        rows={3}
                        required
                      />
                      <div className="reading_discussion_edit_buttons">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          disabled={Boolean(savingId)}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={Boolean(savingId) || !editMessage.trim()}
                        >
                          {savingId === post.id ? "Saving..." : "Save changes"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p>{post.message}</p>
                  )}
                </article>
              ))}
            {/* Hide posting for parent-managed posts or signed-out visitors. */}
            {suppliedPosts === undefined && userId && (
              <form className="reading_discussion_form" onSubmit={handlePost}>
                <label htmlFor="reading_discussion_message">
                  Join the discussion
                </label>
                <textarea
                  id="reading_discussion_message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Ask a question or share a helpful explanation..."
                  maxLength={1000}
                  rows={3}
                  required
                />
                <button type="submit" disabled={sending || !message.trim()}>
                  {sending ? "Posting..." : "Post Comment"}
                </button>
              </form>
            )}
            {suppliedPosts === undefined && !userId && !loading && (
              <p>Sign in to read and post discussion messages.</p>
            )}
          </>
        )}
        {tab === "students" &&
          (studentScores.length ? (
            <ul className="reading_scores_list">
              {studentScores.map((entry) => (
                <li key={entry.id}>
                  <span>{entry.name || "Student"}</span>
                  <strong>
                    {entry.right} / {entry.total}
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Student scores will appear here when score sharing is connected.
            </p>
          ))}
        {/* ==========================================
            8. MY SCORE: QUESTION ID + ALL ATTEMPTS
            The most recent attempt is first; old rows are never replaced.
        ========================================== */}
        {tab === "me" && (
          <div className="reading_attempt_history">
            <div className="reading_attempt_heading">
              <div>
                <strong>
                  {questionTitle ||
                    attempts[0]?.question_title ||
                    "Reading Question"}
                </strong>
                <span>
                  Question ID: #{questionId} · {questionType}
                </span>
              </div>
              <span>
                {attempts.length} saved attempt
                {attempts.length === 1 ? "" : "s"}
              </span>
            </div>

            {attemptsLoading && <p>Loading your attempts...</p>}
            {attemptsError && <p role="alert">{attemptsError}</p>}

            {!attemptsLoading && !attemptsError && attempts.length === 0 && (
              <p>
                No saved attempts yet. Check your answer to save your first
                score.
              </p>
            )}

            {!attemptsLoading && !attemptsError && attempts.length > 0 && (
              <ol className="reading_attempt_list">
                {attempts.map((attempt, index) => (
                  <li key={attempt.id}>
                    <div>
                      <strong>
                        {index === 0
                          ? "Latest attempt"
                          : `Previous attempt ${attempts.length - index}`}
                      </strong>
                      <span>
                        {new Date(attempt.created_at).toLocaleString()}
                      </span>
                    </div>
                    <strong className="reading_attempt_score">
                      {attempt.score_right} / {attempt.score_total}
                    </strong>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
