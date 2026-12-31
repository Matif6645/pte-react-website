import { useEffect, useMemo, useRef, useState } from "react";
import { getMergedQuestions } from "../../admin/practiceQuestions";
import { supabase } from "../../admin/supabaseClient.js";
import { scoreListening, scoreSSTPreview } from "../../admin/aiScore.js";
import { addSubmission, updateSubmission } from "../../admin/submissonStore.js";

import PracticeShared from "../shared/PracticeShared.jsx";
import AiEvaluationResultSST from "./AiEvaluationResultSST";
import AIEnglishTeacher from "./AIEnglishTeacher.jsx";

import "../reading/MultipleChoiceMultipleAnswer.css";
import "../reading/MultipleChoiceSingleAnswer.css";
import "./ListeningMcqMultiple.css";

// ==========================================
// HELPERS
// ==========================================

const ALL = "All Categories";

const fmt = (s) => {
  const n = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0;

  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(
    n % 60,
  ).padStart(2, "0")}`;
};

function wordCount(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

function SummarizeSpokenText({ onBack, initialCategory }) {
  const audioRef = useRef(null);

  const [questions, setQuestions] = useState([]);
  const [cat, setCat] = useState(initialCategory || ALL);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [audioState, setAudioState] = useState({});
  const [idx, setIdx] = useState(0);
  const [search, setSearch] = useState("");

  const [typedMap, setTypedMap] = useState({});
  const [submittedMap, setSubmittedMap] = useState({});

  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);

  const [results, setResults] = useState({});
  const [teacherResults, setTeacherResults] = useState({});
  const [aiLoading, setAiLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // ==========================================
  // LOAD QUESTIONS FROM SUPABASE
  // NO HARDCODED QUESTIONS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const merged = await getMergedQuestions("listening-sst", []);

        const normalized = merged
          .map((row) => ({
            ...row.payload,
            ...row,

            audioUrl:
              row.audio_url || row.audioUrl || row.payload?.audioUrl || "",

            questionText:
              row.question_text ||
              row.questionText ||
              row.payload?.questionText ||
              "",

            transcript: row.transcript || row.payload?.transcript || "",

            category: row.category || row.payload?.category || "Uncategorized",
          }))
          .filter((row) => row.audioUrl && row.transcript);

        if (!cancelled) {
          setQuestions(normalized);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || "Could not load questions.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // DYNAMIC CATEGORIES
  // ==========================================

  const categories = useMemo(
    () => [ALL, ...new Set(questions.map((q) => q.category))],
    [questions],
  );

  const selectedCategory = categories.includes(cat) ? cat : ALL;

  const counts = useMemo(() => {
    const c = {
      [ALL]: questions.length,
    };

    questions.forEach((q) => {
      c[q.category] = (c[q.category] || 0) + 1;
    });

    return c;
  }, [questions]);

  // ==========================================
  // FILTER AND SEARCH QUESTIONS
  // ==========================================

  const list = useMemo(() => {
    const term = search.trim().toLowerCase();

    return questions.filter(
      (q) =>
        (selectedCategory === ALL || q.category === selectedCategory) &&
        (!term ||
          String(q.title || "")
            .toLowerCase()
            .includes(term) ||
          String(q.id).includes(term)),
    );
  }, [questions, selectedCategory, search]);

  const total = list.length;

  const safe = total ? Math.min(idx, total - 1) : 0;

  const q = list[safe];

  const submitted = q ? !!submittedMap[q.id] : false;

  const typed = q ? typedMap[q.id] || "" : "";

  const count = wordCount(typed);

  const aiResult = q ? results[q.id] : null;

  const aiError = q ? errors[q.id] : "";

  // ==========================================
  // SUPABASE AUDIO STORAGE
  // ==========================================

  const audioPath = q?.audioUrl;

  const audioSrc = audioState.path === audioPath ? audioState.url : undefined;

  const audioError = audioState.path === audioPath ? audioState.error : "";

  useEffect(() => {
    let cancelled = false;

    const a = audioRef.current;

    if (a) {
      a.pause();
    }

    setPlaying(false);
    setT(0);
    setDur(0);
    setAudioState({});

    async function resolveAudio() {
      if (!audioPath) return;

      try {
        let url = audioPath;

        // Generate a signed URL for private audio files
        if (!/^https?:\/\//i.test(audioPath)) {
          const { data, error } = await supabase.storage
            .from("pte-audio")
            .createSignedUrl(audioPath, 3600);

          if (error) throw error;

          url = data.signedUrl;
        }

        if (!cancelled) {
          setAudioState({
            path: audioPath,
            url,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setAudioState({
            path: audioPath,
            error: err.message || "Audio unavailable",
          });
        }
      }
    }

    resolveAudio();

    return () => {
      cancelled = true;
    };
  }, [q?.id, audioPath]);

  // ==========================================
  // AUDIO PLAY AND PAUSE
  // ==========================================

  async function togglePlay() {
    const a = audioRef.current;

    if (!a || !audioSrc) return;

    if (a.paused) {
      try {
        await a.play();
        setPlaying(true);
      } catch (err) {
        setPlaying(false);

        setAudioState((p) => ({
          ...p,
          error: err.message || "Playback failed",
        }));
      }

      return;
    }

    a.pause();
    setPlaying(false);
  }

  // ==========================================
  // AI SCORING
  // ==========================================

  async function handleSubmit() {
    if (!q || !typed.trim() || submitted || aiLoading) {
      return;
    }

    setAiLoading(true);
    setTeacherResults(p => ({ ...p, [q.id]: null }));

    setErrors((p) => ({
      ...p,
      [q.id]: "",
    }));

    setResults((p) => ({
      ...p,
      [q.id]: null,
    }));

    try {
      const item = addSubmission({
        type: "listening-sst",
        questionId: q.id,
        questionTitle: q.title,
        difficulty: q.difficulty,
        category: q.category,
        prompt: q.questionText,
        answerText: typed.trim(),
        wordCount: count,
      });

      const data = await scoreListening({
        type: "listening-sst",
        question: q.questionText,
        correctAnswer: q.transcript || "",
        studentAnswer: typed.trim(),
      });

      setResults((p) => ({
        ...p,
        [q.id]: data,
      }));

      updateSubmission(item.id, {
        status: "ai-scored",
        score: data.score,
        feedback: data.feedback,
        mistakes: data.mistakes,
      });

      setSubmittedMap((p) => ({
        ...p,
        [q.id]: true,
      }));

      // Experimental AI teacher.
      // Existing student scoring remains unchanged.

      if (
        import.meta.env.DEV &&
        ["localhost", "127.0.0.1", "[::1]"].includes(
          window.location.hostname
        )
      ) {

        const answer = typed.trim();

        setTeacherResults(p => ({
          ...p,
          [q.id]: {
            loading: true,
            answer,
          },
        }));

        try {

          const rawPoints = q.keyPoints ?? q.key_points;

          const keyPoints = Array.isArray(rawPoints)
            ? rawPoints.filter(
                p =>
                  typeof p === "string" &&
                  p.trim() &&
                  p.length <= 500
              ).slice(0, 30)
            : [];

          const preview = await scoreSSTPreview({
            studentAnswer: answer,
            correctAnswer: q.transcript,
            keyPoints,
          });

          setTeacherResults(p => ({
            ...p,
            [q.id]: {
              data: preview,
              answer,
            },
          }));

        } catch {

          setTeacherResults(p => ({
            ...p,
            [q.id]: {
              error: "Local teacher feedback is unavailable. Your existing score is unchanged.",
              answer,
            },
          }));

        }
      }

    } catch (err) {
      setErrors((p) => ({
        ...p,
        [q.id]: err.message || "AI scoring failed",
      }));
    } finally {
      setAiLoading(false);
    }
  }

  // ==========================================
  // RENDER COMPONENT
  // ==========================================

  return (
    <PracticeShared
      headingLabel="LISTENING PRACTICE"
      backLabel="Back"
      title="Summarize Spoken Text"
      description="Listen to the recording and write a short summary (about 50–70 words). After submit, AI will score your answer."
      icon="fa-solid fa-headphones"
      categories={categories}
      selectedCategory={selectedCategory}
      categoryCounts={counts}
      onCategoryChange={(c) => {
        setCat(c);
        setIdx(0);
        setSearch("");
      }}
      search={search}
      onSearchChange={(v) => {
        setSearch(v);
        setIdx(0);
      }}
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
                icon: "fa-solid fa-align-left",
                text: "50–70 WORDS",
              },
              {
                icon: "fa-solid fa-tag",
                text: q.category,
              },
            ]
          : []
      }
      onBack={onBack}
      onReset={() => {
        if (!q || aiLoading) return;
        setTeacherResults(p => ({ ...p, [q.id]: null }));

        setTypedMap((p) => ({
          ...p,
          [q.id]: "",
        }));

        setSubmittedMap((p) => {
          const next = { ...p };

          delete next[q.id];

          return next;
        });

        setResults((p) => ({
          ...p,
          [q.id]: null,
        }));

        setErrors((p) => ({
          ...p,
          [q.id]: "",
        }));

        setAiLoading(false);
      }}
      resetDisabled={!q || aiLoading}
      onCheck={handleSubmit}
      checkDisabled={submitted || !typed.trim() || aiLoading}
      checkLabel={aiLoading ? "Scoring..." : submitted ? "Submitted" : "Submit"}
      onPrevious={() => safe > 0 && setIdx(safe - 1)}
      onNext={() => safe < total - 1 && setIdx(safe + 1)}
      previousDisabled={!safe}
      nextDisabled={safe >= total - 1}
    >
      {/* LOADING STATE */}

      {loading && <p>Loading SST questions...</p>}

      {/* DATABASE ERROR */}

      {loadError && <p role="alert">{loadError}</p>}

      {/* NO QUESTIONS */}

      {!loading && !loadError && !q && <p>No matching SST questions.</p>}

      {/* QUESTION CONTENT */}

      {q && (
        <>
          {/* AUDIO PLAYER */}

          <div className="listening_audio_player">
            <audio
              ref={audioRef}
              src={audioSrc}
              key={q.id}
              preload="metadata"
              onError={() => {
                if (audioSrc) {
                  setAudioState((p) => ({
                    ...p,
                    error: "Unable to play recording.",
                  }));
                }
              }}
              onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => setT(e.currentTarget.currentTime || 0)}
              onEnded={() => setPlaying(false)}
            />

            <button
              type="button"
              className="listening_play_btn"
              onClick={togglePlay}
              disabled={!audioSrc}
            >
              <i className={`fa-solid ${playing ? "fa-pause" : "fa-play"}`} />
            </button>

            <div className="listening_audio_track">
              <input
                type="range"
                min="0"
                max={dur || 0}
                step="0.1"
                value={t}
                onChange={(e) => {
                  const n = Number(e.target.value);

                  if (audioRef.current) {
                    audioRef.current.currentTime = n;
                  }

                  setT(n);
                }}
              />

              <div className="listening_audio_time">
                <span>{fmt(t)}</span>
                <span>{fmt(dur)}</span>
              </div>
            </div>
          </div>

          {/* AUDIO ERROR */}

          {audioError && <p role="alert">{audioError}</p>}

          {!audioSrc && !audioError && <p>Loading recording...</p>}

          {/* QUESTION INSTRUCTIONS */}

          <p className="mcq_question_text">{q.questionText}</p>

          {/* STUDENT ANSWER */}

          <label className="sst_label" htmlFor={`sst-input-${q.id}`}>
            Write your summary
          </label>

          <textarea
            id={`sst-input-${q.id}`}
            className="sst_textarea"
            rows={7}
            placeholder="Type your summary here..."
            value={typed}
            disabled={submitted || aiLoading}
            onChange={(e) =>
              setTypedMap((p) => ({
                ...p,
                [q.id]: e.target.value,
              }))
            }
          />

          {/* WORD COUNTER */}

          <p className="sst_word_count">Word Count: {count}</p>

          {/* AI EVALUATION LOADING */}

          {aiLoading && (
            <p className="sst_submit_ok">AI is evaluating your answer...</p>
          )}

          {/* AI EVALUATION ERROR */}

          {aiError && <p className="sst_error">AI error: {aiError}</p>}

          {/* AI EVALUATION RESULT */}

          {aiResult && <AiEvaluationResultSST result={aiResult} />}

          {teacherResults[q.id] && (
            <AIEnglishTeacher
              key={q.id}
              state={teacherResults[q.id]}
              studentAnswer={typed}
            />
          )}
        </>
      )}
    </PracticeShared>
  );
}

export default SummarizeSpokenText;
