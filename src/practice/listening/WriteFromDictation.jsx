import { useEffect, useMemo, useRef, useState } from "react";

import { getMergedQuestions } from "../../admin/practiceQuestions";
import { supabase } from "../../admin/supabaseClient";
import { CATEGORIES } from "../../admin/questionStore";

import PracticeShared from "../shared/PracticeShared.jsx";
import AnswerAnalysis from "../../components/answerAnalysis/AnswerAnalysis.jsx";
import { analyzeQuestion } from "../../utils/answerAnalysis/answerAnalyzer.js";

// ==========================================
// EXISTING SHARED CSS
// ==========================================

import "../reading/MultipleChoiceMultipleAnswer.css";
import "../reading/MultipleChoiceSingleAnswer.css";
import "./ListeningMcqMultiple.css";
import "./ListeningMcqSingle.css";
import "./WriteFromDictation.css";

// ==========================================
// WRITE FROM DICTATION
// Database-only question bank.
// Supports all 1,377 imported questions.
// ==========================================

const CATS = ["all", ...CATEGORIES];

const AUDIO_BUCKET = "pte-audio";

// ==========================================
// AUDIO TIME FORMATTER
// ==========================================

function fmt(seconds) {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;

  const mins = String(Math.floor(safe / 60)).padStart(2, "0");

  const secs = String(safe % 60).padStart(2, "0");

  return `${mins}:${secs}`;
}

// ==========================================
// WORD TOKENIZER
// Removes punctuation for word-based scoring.
// ==========================================

function tokenize(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, ""))
    .filter(Boolean);
}

// ==========================================
// MASTER LISTENING AI API
// Local development fallback; configure VITE_API_URL for deployment.
// ==========================================
const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

// ==========================================
// MAIN COMPONENT
// ==========================================

function WriteFromDictation({ onBack, initialCategory }) {
  const audioRef = useRef(null);

  // ========================================
  // DATABASE QUESTION STATE
  // ========================================

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ========================================
  // CATEGORY AND SEARCH STATE
  // ========================================

  const [cat, setCat] = useState(
    CATEGORIES.includes(initialCategory) ? initialCategory : "all",
  );

  const [idx, setIdx] = useState(0);
  const [search, setSearch] = useState("");

  // Reuse the shared subcategory filter.
  const [selectedSubcategory, setSelectedSubcategory] = useState("All");

  // ========================================
  // STUDENT ANSWER STATE
  // ========================================

  const [typedMap, setTypedMap] = useState({});
  const [checked, setChecked] = useState({});
  const [results, setResults] = useState({});
  const [evaluationErrors, setEvaluationErrors] = useState({});
  const [pending, setPending] = useState({});
  const pendingRef = useRef(new Set());

  // ========================================
  // AUDIO PLAYER STATE
  // ========================================

  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);

  const [audioSource, setAudioSource] = useState(null);

  const [audioLoading, setAudioLoading] = useState(false);

  const [audioError, setAudioError] = useState("");

  const [audioRetry, setAudioRetry] = useState(0);

  // ========================================
  // PLAYBACK SPEED AND TRANSCRIPT
  // Matches Multiple Choice Single.
  // ========================================

  const [speed, setSpeed] = useState(1);

  const [transcriptQuestion, setTranscriptQuestion] = useState(null);

  // ========================================
  // LOAD ALL DATABASE QUESTIONS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function loadQuestions() {
      setLoading(true);
      setLoadError("");

      try {
        const merged = await getMergedQuestions("listening-wfd", []);

        if (cancelled) return;

        const validQuestions = Array.isArray(merged) ? merged : [];

        // Sort using original source question IDs.

        const sortedQuestions = [...validQuestions].sort((a, b) => {
          const aId = Number(a.sourceId);
          const bId = Number(b.sourceId);

          if (
            a.sourceId != null &&
            b.sourceId != null &&
            Number.isFinite(aId) &&
            Number.isFinite(bId)
          ) {
            return aId - bId;
          }

          return String(a.title || "").localeCompare(String(b.title || ""));
        });

        setQuestions(sortedQuestions);
        setIdx(0);

        console.info("WFD questions loaded:", sortedQuestions.length);
      } catch (error) {
        if (cancelled) return;

        console.error("WFD loading error:", error);

        setQuestions([]);

        setLoadError(error.message || "Unable to load WFD questions.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadQuestions();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // ========================================
  // DYNAMIC CATEGORY COUNTS
  // ========================================

  const counts = useMemo(() => {
    const categoryCounts = {
      all: questions.length,
    };

    CATEGORIES.forEach((category) => {
      categoryCounts[category] = 0;
    });

    questions.forEach((question) => {
      const category = question.category;

      if (categoryCounts[category] !== undefined && category !== "all") {
        categoryCounts[category] += 1;
      }
    });

    return categoryCounts;
  }, [questions]);

  // ========================================
  // FILTER QUESTIONS
  // ========================================

  const list = useMemo(() => {
    const term = search.trim().toLowerCase();

    return questions.filter((question) => {
      const matchesCategory = cat === "all" || question.category === cat;

      const subcategory = String(
        question.subcategory || question.payload?.subcategory || "",
      ).trim();
      const matchesSubcategory =
        selectedSubcategory.toLowerCase() === "all" ||
        subcategory === selectedSubcategory;

      const matchesSearch =
        !term ||
        String(question.title || "")
          .toLowerCase()
          .includes(term) ||
        String(question.sourceId ?? "").includes(term) ||
        String(question.id || "")
          .toLowerCase()
          .includes(term) ||
        String(question.difficulty || "")
          .toLowerCase()
          .includes(term);

      return matchesCategory && matchesSubcategory && matchesSearch;
    });
  }, [questions, cat, selectedSubcategory, search]);

  // ========================================
  // CURRENT QUESTION
  // ========================================

  const total = list.length;

  const safe = total ? Math.max(0, Math.min(idx, total - 1)) : 0;

  const q = list[safe];

  const done = q ? Boolean(checked[q.id]) : false;

  const typed = q ? typedMap[q.id] || "" : "";

  const wordCount = tokenize(typed).length;

  // ========================================
  // CALCULATE STUDENT RESULT
  // ========================================

  const result = q ? results[q.id] || null : null;
  const evaluating = q ? Boolean(pending[q.id]) : false;
  const evaluationError = q ? evaluationErrors[q.id] || "" : "";

  // ========================================
  // ATTEMPTED QUESTIONS
  // Current session only.
  // ========================================

  const attemptedQuestionIds = useMemo(() => {
    return Object.keys(checked).filter((id) => checked[id]);
  }, [checked]);

  // ========================================
  // AUDIO SOURCE AND TRANSCRIPT
  // ========================================

  const currentQuestionId = q?.id;

  const currentAudioPath =
    q?.audioPath ||
    q?.payload?.audioPath ||
    q?.payload?.audio_path ||
    q?.audio_path ||
    "";

  const currentAudioUrl = q?.audioUrl || "";

  // Prevent the previous recording from being
  // displayed when switching questions.

  const sourceKey = JSON.stringify([
    currentQuestionId,
    currentAudioPath,
    currentAudioUrl,
    audioRetry,
  ]);

  const audioSrc = audioSource?.key === sourceKey ? audioSource.url : "";

  const transcript = result?.correctSentence || "";

  // Transcript is only available after checking.

  const showTranscript = done && transcriptQuestion === currentQuestionId;

  // ========================================
  // LOAD PRIVATE SUPABASE AUDIO
  //
  // Bucket: pte-audio
  // Folder: listening/WFD/
  // Signed URL validity: 60 minutes.
  // ========================================

  useEffect(() => {
    let cancelled = false;

    audioRef.current?.pause();

    setPlaying(false);
    setT(0);
    setDur(0);
    setAudioSource(null);
    setAudioError("");
    setTranscriptQuestion(null);
    setAudioLoading(false);

    if (!currentQuestionId) return;

    async function loadAudio() {
      setAudioLoading(true);

      try {
        let url = currentAudioUrl;

        // Use the exact database storage path.

        if (currentAudioPath) {
          const { data, error } = await supabase.storage
            .from(AUDIO_BUCKET)
            .createSignedUrl(currentAudioPath, 3600);

          if (error) throw error;

          url = data?.signedUrl || "";
        }

        if (!url) {
          throw new Error("No audio recording found.");
        }

        if (!cancelled) {
          setAudioSource({
            key: sourceKey,
            url,
          });
        }
      } catch (error) {
        if (cancelled) return;

        console.error("WFD audio loading error:", currentAudioPath, error);

        setAudioError(error.message || "Unable to load audio recording.");
      } finally {
        if (!cancelled) {
          setAudioLoading(false);
        }
      }
    }

    loadAudio();

    return () => {
      cancelled = true;
    };
  }, [currentQuestionId, currentAudioPath, currentAudioUrl, sourceKey]);

  // ========================================
  // PLAYBACK SPEED
  // Changes locally without additional API cost.
  // ========================================

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed, audioSrc, sourceKey]);

  // ========================================
  // PLAY / PAUSE
  // ========================================

  async function togglePlay() {
    const audio = audioRef.current;

    if (!audio || !audioSrc || audioLoading) {
      return;
    }

    if (audio.paused) {
      try {
        if (audio.ended) {
          audio.currentTime = 0;
        }

        await audio.play();

        if (audioRef.current === audio) {
          setPlaying(true);
        }
      } catch (error) {
        if (audioRef.current !== audio) return;

        console.error("WFD playback error:", error);

        setPlaying(false);

        if (error.name !== "AbortError") {
          setAudioError("Unable to play audio. Please retry.");
        }
      }

      return;
    }

    audio.pause();
    setPlaying(false);
  }

  // ========================================
  // RESET CURRENT QUESTION
  // ========================================

  function resetQuestion() {
    if (!q || pendingRef.current.has(q.id)) return;
    setResults((previous) => ({ ...previous, [q.id]: null }));
    setEvaluationErrors((previous) => ({ ...previous, [q.id]: "" }));

    setTypedMap((previous) => ({
      ...previous,
      [q.id]: "",
    }));

    setChecked((previous) => ({
      ...previous,
      [q.id]: false,
    }));

    setTranscriptQuestion(null);

    const audio = audioRef.current;

    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }

    setPlaying(false);
    setT(0);
  }

  // ========================================
  // CHECK STUDENT ANSWER
  // ========================================

  async function checkAnswer() {
    if (!q || done || !typed.trim() || pendingRef.current.has(q.id)) return;
    const key = q.id;
    pendingRef.current.add(key);
    setPending((previous) => ({ ...previous, [key]: true }));
    setEvaluationErrors((previous) => ({ ...previous, [key]: "" }));
    try {
      // Use the database primary key, never the original PDF number.
      const questionId = Number(q.dbId ?? q.databaseId ?? q.id);
      if (!Number.isSafeInteger(questionId) || questionId <= 0) {
        throw new Error(
          "Invalid database question ID. Check question mapping.",
        );
      }
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      const token = data.session?.access_token;
      if (!token) throw new Error("Please log in first.");
      const response = await fetch(`${API_BASE}/api/listening/evaluate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questionType: "listening-wfd",
          questionId,
          studentSentence: typed,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || `Evaluation failed (${response.status}).`,
        );
      }
      if (!Array.isArray(result.results) || !Array.isArray(result.extraWords)) {
        throw new Error("Invalid evaluation response.");
      }
      // ========================================
      // UNIVERSAL EDUCATIONAL ANALYSIS
      // The authenticated server score remains authoritative.
      // Only analyze the reference returned after submission.
      // A diagnostic failure must not invalidate the score.
      // ========================================
      let universalAnalysis = null;
      try {
        if (
          typeof result.correctSentence === "string" &&
          result.correctSentence.trim()
        ) {
          const analysis = await analyzeQuestion({
            questionType: "listening-wfd",
            studentAnswer: typed,
            correctAnswer: result.correctSentence,
            useLanguageTool: false,
          });
          if (analysis?.isValid) universalAnalysis = analysis;
        }
      } catch (analysisError) {
        console.warn("WFD educational analysis unavailable:", analysisError);
      }

      // Store diagnostics with the same question result so reset
      // and navigation continue to work independently per question.
      setResults((previous) => ({
        ...previous,
        [key]: { ...result, universalAnalysis },
      }));
      setChecked((previous) => ({ ...previous, [key]: true }));
    } catch (error) {
      setEvaluationErrors((previous) => ({
        ...previous,
        [key]: error.message || "Unable to evaluate answer.",
      }));
    } finally {
      pendingRef.current.delete(key);
      setPending((previous) => ({ ...previous, [key]: false }));
    }
  }

  // ========================================
  // CATEGORY CHANGE
  // ========================================

  function changeCategory(category) {
    setCat(String(category).toLowerCase() === "all" ? "all" : category);
    setSelectedSubcategory("All");

    setIdx(0);
    setSearch("");
  }

  // ========================================
  // SHARED QUESTION FILTER NAVIGATION
  // ========================================

  function changeSubcategory(value) {
    setSelectedSubcategory(value || "All");
    setIdx(0);
  }

  function selectFilteredQuestion(item) {
    const selectedId = typeof item === "object" ? item?.id : item;

    const selectedQuestion = questions.find(
      (question) => String(question.id) === String(selectedId),
    );

    if (!selectedQuestion) return;

    const category = selectedQuestion.category || "all";

    const nextQuestions =
      category === "all"
        ? questions
        : questions.filter((question) => question.category === category);

    const selectedIndex = nextQuestions.findIndex(
      (question) => String(question.id) === String(selectedId),
    );

    if (selectedIndex < 0) return;

    setCat(category);
    setSelectedSubcategory("All");
    setSearch("");
    setIdx(selectedIndex);
  }

  // ========================================
  // QUESTION NAVIGATION
  // ========================================

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;

    setIdx(index);
  }

  // ========================================
  // LOADING AND DATABASE ERRORS
  // ========================================

  if (loading || loadError) {
    return (
      <div className="listening_wfd_status">
        {loading ? (
          <>
            <i className="fa-solid fa-spinner fa-spin" />

            <h3>Loading Write from Dictation</h3>

            <p>Retrieving questions from the question bank...</p>
          </>
        ) : (
          <>
            <i className="fa-solid fa-circle-exclamation" />

            <h3>Unable to load questions</h3>

            <p>{loadError}</p>

            <button
              type="button"
              onClick={() => setReloadKey((previous) => previous + 1)}
            >
              Retry
            </button>

            <button type="button" onClick={onBack}>
              Back
            </button>
          </>
        )}
      </div>
    );
  }

  // ========================================
  // EMPTY QUESTION BANK
  // ========================================

  if (questions.length === 0) {
    return (
      <div className="listening_wfd_status">
        <h3>No WFD questions available</h3>

        <p>Please check the question bank and database permissions.</p>

        <button type="button" onClick={onBack}>
          Back
        </button>
      </div>
    );
  }

  // ========================================
  // MAIN SHARED PRACTICE LAYOUT
  // ========================================

  return (
    <PracticeShared
      masterLayout={true}
      skill="listening"
      stableContent={true}
      headingImage={null}
      headingLabel="LISTENING PRACTICE"
      backLabel="All Listening Exercises"
      title="Write from Dictation"
      description="Listen to the sentence and type exactly what you hear."
      icon="fa-solid fa-headphones"
      // Shared question discussion

      discussionQuestionType="listening-wfd"
      studyGuideText="Listen carefully to the entire sentence. Focus on word endings, spelling and grammatical structure. Type the sentence exactly as you hear it, then check your answer."
      // Category controls

      categories={CATS}
      selectedCategory={cat}
      categoryCounts={counts}
      onCategoryChange={changeCategory}
      // Existing shared subcategory controls
      selectedSubcategory={selectedSubcategory}
      onSubcategoryChange={changeSubcategory}
      // Search controls

      search={search}
      onSearchChange={(value) => {
        setSearch(value);
        setIdx(0);
      }}
      // Shared question filter

      filterQuestions={questions}
      attemptedQuestionIds={attemptedQuestionIds}
      onSelectFilteredQuestion={selectFilteredQuestion}
      // Current question

      question={q}
      questionNumber={total ? safe + 1 : 0}
      totalQuestions={total}
      details={
        q
          ? [
              {
                icon: "fa-regular fa-clock",
                text: q.time,
              },
              {
                icon: "fa-solid fa-keyboard",
                text: "TYPE ANSWER",
              },
              {
                icon: "fa-solid fa-tag",
                text: q.category,
              },
            ]
          : []
      }
      // Practice actions

      onBack={onBack}
      onReset={resetQuestion}
      onCheck={checkAnswer}
      checkDisabled={!q || done || evaluating || !typed.trim()}
      checkLabel={
        evaluating ? "Checking..." : done ? "Checked" : "Check Answer"
      }
      // Navigation

      onPrevious={() => goToQuestion(safe - 1)}
      onNext={() => goToQuestion(safe + 1)}
      previousDisabled={safe === 0 || total === 0}
      nextDisabled={safe >= total - 1 || total === 0}
    >
      {/* =====================================
          IMPORTANT: SHARED CSS WRAPPER

          listening_single_content reuses
          the working MCQ Single audio styles.

          listening_wfd_content applies only
          the WFD-specific answer styles.
      ====================================== */}

      <div className="listening_single_content listening_wfd_content">
        {!q && <p role="status">No matching questions found.</p>}

        {q && (
          <>
            {/* ===============================
                AUDIO PLAYER
                Same design as MCQ Single.
            =============================== */}

            <div className="listening_audio_player">
              <audio
                ref={audioRef}
                key={sourceKey}
                src={audioSrc || undefined}
                preload="metadata"
                onLoadedMetadata={(event) => {
                  const duration = event.currentTarget.duration;

                  setDur(Number.isFinite(duration) ? duration : 0);

                  event.currentTarget.playbackRate = speed;
                }}
                onTimeUpdate={(event) =>
                  setT(event.currentTarget.currentTime || 0)
                }
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onError={() => {
                  if (!audioSrc) return;

                  setPlaying(false);

                  setAudioError("Audio could not be loaded. Please retry.");
                }}
              />

              {/* Play / Pause button */}

              <button
                type="button"
                className="listening_play_btn"
                onClick={togglePlay}
                disabled={audioLoading || !audioSrc || Boolean(audioError)}
                aria-label={playing ? "Pause recording" : "Play recording"}
              >
                <i
                  className={
                    audioLoading
                      ? "fa-solid fa-spinner fa-spin"
                      : `fa-solid ${playing ? "fa-pause" : "fa-play"}`
                  }
                />
              </button>

              {/* Audio progress bar */}

              <div className="listening_audio_track">
                <input
                  type="range"
                  min="0"
                  max={dur || 0}
                  step="0.1"
                  value={Math.min(t, dur || 0)}
                  disabled={!dur || audioLoading || Boolean(audioError)}
                  aria-label="Audio position"
                  onChange={(event) => {
                    const value = Number(event.target.value);

                    if (audioRef.current) {
                      audioRef.current.currentTime = value;
                    }

                    setT(value);
                  }}
                />

                <div className="listening_audio_time">
                  <span>{fmt(t)}</span>
                  <span>{fmt(dur)}</span>
                </div>
              </div>
            </div>

            {/* ===============================
                AUDIO LOADING AND ERRORS
            =============================== */}

            {audioLoading && <p role="status">Loading audio...</p>}

            {audioError && (
              <div className="wfd_audio_error">
                <p role="alert">{audioError}</p>

                <button
                  type="button"
                  onClick={() => setAudioRetry((previous) => previous + 1)}
                >
                  <i className="fa-solid fa-rotate-right" />
                  Retry Audio
                </button>
              </div>
            )}

            {/* ===============================
                PLAYBACK SPEED
                Reuses MCQ Single CSS.
            =============================== */}

            <div className="mcl_audio_controls">
              <label className="mcl_speed_label">
                Playback speed
                <select
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                >
                  {[0.7, 0.85, 1, 1.25, 1.5].map((rate) => (
                    <option key={rate} value={rate}>
                      {rate === 1 ? "1.0x" : `${rate}x`}
                    </option>
                  ))}
                </select>
              </label>

              {/* Transcript is locked until checked */}

              <button
                type="button"
                className="mcl_transcript_btn"
                aria-expanded={showTranscript}
                disabled={!done || !transcript}
                title={
                  done
                    ? "View audio transcript"
                    : "Check your answer to unlock the transcript"
                }
                onClick={() =>
                  setTranscriptQuestion(
                    showTranscript ? null : currentQuestionId,
                  )
                }
              >
                <i
                  className={
                    done ? "fa-regular fa-file-lines" : "fa-solid fa-lock"
                  }
                />

                {showTranscript ? "Hide Transcript" : "View Transcript"}
              </button>
            </div>

            {/* ===============================
                AUDIO TRANSCRIPT
            =============================== */}

            {showTranscript && (
              <section className="mcl_transcript">
                <h3>Audio Transcript</h3>
                <p>{transcript}</p>
              </section>
            )}

            {/* ===============================
                STUDENT ANSWER INPUT
            =============================== */}

            <div className="wfd_answer_area">
              <label className="wfd_label" htmlFor={`wfd-input-${q.id}`}>
                Type what you hear
              </label>

              <textarea
                id={`wfd-input-${q.id}`}
                className="wfd_textarea"
                rows={4}
                placeholder="Type the sentence here..."
                value={typed}
                disabled={done || evaluating}
                maxLength={1000}
                spellCheck={false}
                autoCorrect="off"
                autoComplete="off"
                autoCapitalize="off"
                onChange={(event) =>
                  setTypedMap((previous) => ({
                    ...previous,
                    [q.id]: event.target.value,
                  }))
                }
              />

              <p className="wfd_word_count">Word Count: {wordCount}</p>
            </div>

            {/* ===============================
                STUDENT ANSWER RESULT
            =============================== */}

            {evaluationError && (
              <div className="wfd_audio_error" role="alert">
                {evaluationError}
              </div>
            )}
            {evaluating && <p role="status">Evaluating your answer...</p>}
            {done && result && (
              <div className="wfd_result_box" aria-live="polite">
                <p className="score_text">
                  Score: {result.score}/{result.maxScore} words correct ·
                  Accuracy: {result.accuracy}%
                </p>
                {/* Enhanced feedback uses local analysis; the server score above is unchanged. */}
                {result.universalAnalysis ? (
                  <AnswerAnalysis
                    key={q.id}
                    analysis={result.universalAnalysis}
                    score={{ correct: result.score, total: result.maxScore }}
                    questionType="listening-wfd"
                  />
                ) : (
                  <>
                    <p role="status">
                      Detailed language analysis is unavailable. Your original
                      feedback is shown below.
                    </p>
                    <p className="wfd_result_title">Word-by-word feedback</p>
                    <div className="wfd_words">
                      {result.results.map((word) => (
                        <span
                          key={word.wordNumber}
                          className={`wfd_word ${word.status === "matched" ? "correct" : word.status === "missing" ? "missed" : "wrong"}`}
                          title={word.feedback}
                          style={
                            word.status === "substituted"
                              ? { textDecoration: "none" }
                              : undefined
                          }
                        >
                          {word.status === "substituted"
                            ? `${word.studentWord} → ${word.correctWord}`
                            : word.correctWord}
                          {word.status === "missing" ? " (missing)" : ""}
                        </span>
                      ))}
                    </div>
                    {result.extraWords.length > 0 && (
                      <>
                        <p className="wfd_result_title">Extra words</p>
                        <div className="wfd_words">
                          {result.extraWords.map((word, index) => (
                            <span key={index} className="wfd_word wrong">
                              {word.studentWord}
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                    <p>
                      Correct: {result.correct} · Incorrect: {result.incorrect}{" "}
                      · Missing: {result.missing} · Extra: {result.extra}
                    </p>
                    <p className="wfd_correct_answer">
                      Correct sentence:{" "}
                      <strong>{result.correctSentence}</strong>
                    </p>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </PracticeShared>
  );
}

export default WriteFromDictation;
