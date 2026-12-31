import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";
import AnswerAnalysis from "../../components/answerAnalysis/AnswerAnalysis.jsx";
import EvaluationAnimation from "../../components/answerAnalysis/EvaluationAnimation.jsx";
import { analyzeAnswers } from "../../utils/answerAnalysis/answerAnalyzer.js";

import "../reading/MultipleChoiceMultipleAnswer.css";
import "../reading/MultipleChoiceSingleAnswer.css";
import "./ListeningMcqMultiple.css";
import "./ListeningFillBlanks.css";

// Database type must match the imported SQL exactly.
const QUESTION_TYPE = "listening-fib";
const INSTRUCTION =
  "Listen to the recording and type the missing words in the blanks.";

// Convert the imported passage and ordered answers to the existing UI segments.
function mapQuestion(row) {
  const p = row.payload || {};
  const parts = String(row.question_text || p.question_with_blanks || "").split(
    "____",
  );
  const answers = row.blanks || p.answers;
  if (
    !Array.isArray(answers) ||
    !answers.length ||
    parts.length !== answers.length + 1
  ) {
    throw new Error(`Invalid blanks for question ${row.id}`);
  }
  const segments = [];
  parts.forEach((value, i) => {
    if (value) segments.push({ type: "text", value });
    if (i < answers.length)
      segments.push({ type: "blank", answer: answers[i] });
  });
  return {
    ...row,
    sourceId: p.aligned_question_id ?? p.id,
    questionText: INSTRUCTION,
    segments,
    audioBucket: p.audio_bucket || "pte-audio",
    audioPath: p.audio_path || row.audio_url,
    wordTimestamps: Array.isArray(p.word_timestamps) ? p.word_timestamps : [],
    highlightSegments: buildHighlightSegments(segments, p.word_timestamps),
  };
}

// Map passage words and blanks to transcript positions without displaying answers.
function buildHighlightSegments(segments, timestamps) {
  const words = Array.isArray(timestamps) ? timestamps : [];
  const pieces = segments.flatMap((seg) =>
    seg.type === "blank"
      ? [{ ...seg, tokens: seg.answer.trim().split(/\s+/) }]
      : (seg.value.match(/\s+|\S+/g) || []).map((value) => ({
          type: "text",
          value,
          tokens: value.trim() ? [value] : [],
        })),
  );
  const clean = (value) =>
    String(value)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "");
  const tokens = pieces.flatMap((piece) => piece.tokens);
  // If passage and transcript differ, align by sequence rather than guessing offsets.
  const n = tokens.length,
    m = words.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        clean(tokens[i]) && clean(tokens[i]) === clean(words[j].word)
          ? 1 + dp[i + 1][j + 1]
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const mapping = new Map();
  let i = 0,
    j = 0;
  while (i < n && j < m) {
    if (clean(tokens[i]) && clean(tokens[i]) === clean(words[j].word)) {
      mapping.set(i++, words[j++].id);
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  let offset = 0;
  return pieces.map((piece) => ({
    ...piece,
    wordIds: piece.tokens
      .map(() => mapping.get(offset++))
      .filter((id) => id != null),
  }));
}

const fmt = (s) => {
  const n = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0;
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};

function blankAnswers(segments = []) {
  return segments.filter((s) => s.type === "blank").map((s) => s.answer || "");
}

function normalize(word) {
  return String(word || "")
    .trim()
    .toLowerCase()
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, "");
}

function ListeningFillBlanks({ onBack, initialCategory }) {
  const audioRef = useRef(null);
  const [questions, setQuestions] = useState([]);
  const [cat, setCat] = useState(initialCategory || "");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [audioState, setAudioState] = useState({
    id: null,
    url: "",
    error: "",
  });
  const [idx, setIdx] = useState(0);
  const [search, setSearch] = useState("");
  const [answersMap, setAnswersMap] = useState({});
  const [checked, setChecked] = useState({});
  const [evaluatingId, setEvaluatingId] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);

  // Load the real question bank, without demo questions.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data, error } = await supabase
          .from("listening_fill_blanks")
          .select(
            "id,type,title,category,difficulty,time,question_text,audio_url,transcript,blanks,payload",
          )
          .eq("type", QUESTION_TYPE)
          .order("id");
        if (error) throw error;
        const rows = (data || []).map(mapQuestion);
        rows.sort((a, b) => Number(a.sourceId) - Number(b.sourceId));
        if (!cancelled) setQuestions(rows);
      } catch (error) {
        if (!cancelled) setLoadError(error.message || String(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Build categories and counts from Supabase data.
  const counts = useMemo(() => {
    const c = {};
    questions.forEach((q) => {
      c[q.category] = (c[q.category] || 0) + 1;
    });
    return c;
  }, [questions]);
  const categories = useMemo(
    () =>
      Object.keys(counts).sort(
        (a, b) => counts[b] - counts[a] || a.localeCompare(b),
      ),
    [counts],
  );
  useEffect(() => {
    if (categories.length && !categories.includes(cat)) {
      setCat(
        categories.find(
          (c) =>
            c.toLowerCase() === String(initialCategory || "").toLowerCase(),
        ) || categories[0],
      );
      setIdx(0);
    }
  }, [categories, cat, initialCategory]);

  const list = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter(
      (q) =>
        q.category === cat &&
        (!term ||
          q.title.toLowerCase().includes(term) ||
          String(q.id).includes(term) ||
          String(q.sourceId).includes(term)),
    );
  }, [questions, cat, search]);

  const total = list.length;
  const safe = total ? Math.min(idx, total - 1) : 0;
  const q = list[safe];

  // Evaluation presentation delay; cancel on navigation or unmount.
  const isEvaluating = evaluatingId !== null && evaluatingId === q?.id;
  useEffect(() => {
    if (evaluatingId === null) return;
    if (evaluatingId !== q?.id) {
      setEvaluatingId(null);
      return;
    }
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(
      () => {
        setChecked((previous) => ({ ...previous, [evaluatingId]: true }));
        setEvaluatingId(null);
      },
      reducedMotion ? 0 : 1400,
    );
    return () => clearTimeout(timer);
  }, [evaluatingId, q?.id]);

  // Follow the media clock at animation-frame frequency during playback.
  useEffect(() => {
    if (!playing) return;
    let frame;
    const tick = () => {
      if (audioRef.current) setT(audioRef.current.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, q?.id]);

  const activeWordId = q?.wordTimestamps.find(
    (word) =>
      Number.isFinite(word.start) &&
      Number.isFinite(word.end) &&
      t >= word.start &&
      t < word.end,
  )?.id;
  const done = q ? !!checked[q.id] : false;
  // Keep answer arrays stable while the audio clock updates.
  const blanks = useMemo(() => (q ? blankAnswers(q.segments) : []), [q]);
  const values = useMemo(
    () => (q ? answersMap[q.id] || blanks.map(() => "") : []),
    [q, answersMap, blanks],
  );
  const filledCount = values.filter((v) => String(v).trim()).length;

  const score = useMemo(() => {
    if (!q || !done) return null;
    let correct = 0;
    blanks.forEach((ans, i) => {
      if (normalize(values[i]) === normalize(ans)) correct += 1;
    });
    return { correct, total: blanks.length };
  }, [q, done, blanks, values]);

  // ==========================================
  // DETAILED ANSWER ERROR ANALYSIS
  // Runs after Check Answer; scoring stays unchanged.
  // ==========================================
  const analysisResults = useMemo(() => {
    if (!q || !done) return [];

    const answers = blanks.map((correctAnswer, index) => ({
      studentAnswer: values[index] || "",
      correctAnswer,
    }));

    return analyzeAnswers(answers).map((result, index) => ({
      ...result,
      scoreCorrect: normalize(values[index]) === normalize(blanks[index]),
    }));
  }, [q, done, blanks, values]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.pause();
    a.currentTime = 0;
    setPlaying(false);
    setT(0);
    setDur(0);
  }, [q?.id]);

  // Request a fresh signed URL when the selected question changes.
  useEffect(() => {
    let cancelled = false;
    if (!q) return;
    const id = q.id;
    setAudioState({ id, url: "", error: "" });
    async function loadAudio() {
      try {
        if (!q.audioBucket || !q.audioPath)
          throw new Error("Missing audio storage path");
        const { data, error } = await supabase.storage
          .from(q.audioBucket)
          .createSignedUrl(q.audioPath, 3600);
        if (error) throw error;
        if (!cancelled) setAudioState({ id, url: data.signedUrl, error: "" });
      } catch (error) {
        if (!cancelled)
          setAudioState({ id, url: "", error: error.message || String(error) });
      }
    }
    loadAudio();
    return () => {
      cancelled = true;
    };
  }, [q?.id, q?.audioBucket, q?.audioPath]);
  const audioUrl = audioState.id === q?.id ? audioState.url : "";

  async function togglePlay() {
    const a = audioRef.current;
    if (!a || !audioUrl) return;
    if (a.paused) {
      try {
        await a.play();
        setPlaying(true);
      } catch (error) {
        setPlaying(false);
        setAudioState((prev) => ({
          ...prev,
          error: error.message || "Playback failed",
        }));
      }
      return;
    }
    a.pause();
    setPlaying(false);
  }

  function updateBlank(blankIndex, value) {
    if (!q || done || isEvaluating) return;
    setAnswersMap((prev) => {
      const current = prev[q.id] || blanks.map(() => "");
      const next = [...current];
      next[blankIndex] = value;
      return { ...prev, [q.id]: next };
    });
  }

  function blankClass(blankIndex) {
    if (!done) return "lfb_blank";
    const ok = normalize(values[blankIndex]) === normalize(blanks[blankIndex]);
    return ok ? "lfb_blank correct" : "lfb_blank wrong";
  }

  return (
    <PracticeShared
      headingLabel="LISTENING PRACTICE"
      backLabel="Back"
      title="Fill in the Blanks"
      description="Listen to the recording and type the missing words in the blanks."
      icon="fa-solid fa-headphones"
      categories={categories}
      selectedCategory={cat}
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
              { icon: "fa-regular fa-clock", text: q.time },
              {
                icon: "fa-solid fa-pen-to-square",
                text: `${blanks.length} BLANKS`,
              },
              { icon: "fa-solid fa-tag", text: q.category },
            ]
          : []
      }
      onBack={onBack}
      onReset={() => {
        if (!q) return;
        setEvaluatingId(null);
        setAnswersMap((p) => ({ ...p, [q.id]: blanks.map(() => "") }));
        setChecked((p) => ({ ...p, [q.id]: false }));
      }}
      onCheck={() => {
        if (q && filledCount > 0 && !done && !isEvaluating) {
          setEvaluatingId(q.id);
        }
      }}
      checkDisabled={done || filledCount === 0 || isEvaluating}
      checkLabel={
        isEvaluating ? "Analyzing..." : done ? "Checked" : "Check Answer"
      }
      onPrevious={() => safe > 0 && setIdx(safe - 1)}
      onNext={() => safe < total - 1 && setIdx(safe + 1)}
      previousDisabled={!safe}
      nextDisabled={safe >= total - 1}
    >
      {/* Reusable evaluation overlay */}
      {isEvaluating && <EvaluationAnimation />}
      {loading && <p role="status">Loading questions...</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && !q && <p>No questions found.</p>}
      {q && (
        <>
          <div className="listening_audio_player">
            <audio
              ref={audioRef}
              src={audioUrl || undefined}
              preload="metadata"
              onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => setT(e.currentTarget.currentTime || 0)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onSeeked={(e) => setT(e.currentTarget.currentTime)}
              onEnded={() => setPlaying(false)}
            />
            <button
              type="button"
              className="listening_play_btn"
              onClick={togglePlay}
              disabled={!audioUrl}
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
                  if (audioRef.current) audioRef.current.currentTime = n;
                  setT(n);
                }}
              />
              <div className="listening_audio_time">
                <span>{fmt(t)}</span>
                <span>{fmt(dur)}</span>
              </div>
            </div>
          </div>

          {audioState.id === q.id && audioState.error && (
            <p role="alert">Audio: {audioState.error}</p>
          )}
          {!audioUrl && !audioState.error && (
            <p role="status">Loading audio...</p>
          )}
          <p className="mcq_question_text">{q.questionText}</p>

          <div className="lfb_passage">
            {(() => {
              let blankIndex = 0;
              return q.highlightSegments.map((seg, i) => {
                const active = seg.wordIds.includes(activeWordId);
                if (seg.type === "text") {
                  return (
                    <span
                      key={`t-${i}`}
                      className={`lfb_text${active ? " lfb_word_active" : ""}`}
                    >
                      {seg.value}
                    </span>
                  );
                }

                const currentBlank = blankIndex;
                blankIndex += 1;
                return (
                  <span key={`b-${i}`} className="lfb_blank_wrap">
                    <input
                      type="text"
                      className={`${blankClass(currentBlank)}${active ? " lfb_blank_active" : ""}`}
                      value={values[currentBlank] || ""}
                      disabled={done || isEvaluating}
                      onChange={(e) =>
                        updateBlank(currentBlank, e.target.value)
                      }
                      aria-label={`Blank ${currentBlank + 1}`}
                    />
                    {done &&
                    normalize(values[currentBlank]) !==
                      normalize(blanks[currentBlank]) ? (
                      <span className="lfb_answer_hint">
                        (Answer: {blanks[currentBlank]})
                      </span>
                    ) : null}
                  </span>
                );
              });
            })()}
          </div>

          {done && score && (
            <p className="score_text">
              Score: {score.correct}/{score.total} blanks correct
            </p>
          )}

          {/* Educational feedback; original PTE scoring remains unchanged. */}
          {done && score && (
            <AnswerAnalysis
              key={q.id}
              results={analysisResults}
              score={score}
            />
          )}
        </>
      )}
    </PracticeShared>
  );
}

export default ListeningFillBlanks;
