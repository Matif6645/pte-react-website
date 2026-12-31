import { useEffect, useMemo, useRef, useState } from "react";
import { getQuestionsByType, CATEGORIES } from "../../admin/questionStore";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";
import SmartTranscript from "../../components/shared/SmartTranscript/SmartTranscript.jsx";

import "../reading/MultipleChoiceMultipleAnswer.css";
import "../reading/MultipleChoiceSingleAnswer.css";
import "./ListeningMcqMultiple.css";
import "./ListeningMcqSingle.css";
import "./HighlightIncorrectWords.css";

// ==========================================
// HIW — DATABASE ONLY. No sample questions or demo audio.
// Use the existing questionStore converter directly so payload audio paths,
// transcripts and word positions are preserved without an additional mapper.
// ==========================================
const BUCKET = "pte-audio";
const fmt = (seconds) => {
  const n = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};

// The SQL import uses zero-based non-whitespace token positions.
function mapQuestion(row) {
  const displayed = String(row.transcript || row.displayedTranscript || "");
  const spoken = String(row.spokenTranscript || "");
  const tokens = displayed.match(/\S+/g) || [];
  const original = spoken.match(/\S+/g) || [];
  const indices = row.incorrectWords;
  const valid =
    Array.isArray(indices) &&
    indices.length > 0 &&
    indices.every((i) => Number.isInteger(i) && i >= 0 && i < tokens.length) &&
    new Set(indices).size === indices.length;
  if (
    !valid ||
    tokens.length !== original.length ||
    tokens.some((word, i) => (word !== original[i]) !== indices.includes(i))
  ) {
    console.warn("Invalid HIW word alignment", row.id);
    return null;
  }
  const wrong = new Set(indices);
  return {
    ...row,
    id: `admin-${row.id}`,
    dbId: row.id,
    spokenTranscript: spoken,
    words: tokens.map((text, id) => ({
      id,
      text,
      isWrong: wrong.has(id),
      correct: original[id],
    })),
  };
}

function HighlightIncorrectWords({ onBack, initialCategory }) {
  const audioRef = useRef(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [cat, setCat] = useState(initialCategory || "all");
  const [idx, setIdx] = useState(0);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState({});
  const [checked, setChecked] = useState({});
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [audioSource, setAudioSource] = useState(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [audioRetry, setAudioRetry] = useState(0);
  const [transcriptQuestion, setTranscriptQuestion] = useState(null);

  // Load only the dedicated HIW question bank.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const rows = await getQuestionsByType("listening-hiw");
        const mapped = rows
          .map(mapQuestion)
          .filter(Boolean)
          .sort((a, b) => Number(a.dbId) - Number(b.dbId));
        if (!cancelled) {
          setQuestions(mapped);
          setCat((previous) =>
            mapped.some((q) => q.category === previous) ? previous : "all",
          );
          setIdx(0);
          console.info("HIW database questions:", mapped.length);
        }
      } catch (error) {
        if (!cancelled) {
          setQuestions([]);
          setLoadError(error.message || "Unable to load HIW questions.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  // Categories come from the database. All Categories is the default.
  const categories = useMemo(
    () => [
      "all",
      ...new Set([
        ...CATEGORIES.filter((c) => questions.some((q) => q.category === c)),
        ...questions.map((q) => q.category).filter((c) => c && c !== "all"),
      ]),
    ],
    [questions],
  );
  const counts = useMemo(() => {
    const result = { all: questions.length };
    questions.forEach((q) => {
      if (q.category && q.category !== "all")
        result[q.category] = (result[q.category] || 0) + 1;
    });
    return result;
  }, [questions]);
  const list = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter(
      (q) =>
        (cat === "all" || q.category === cat) &&
        (!term ||
          String(q.title).toLowerCase().includes(term) ||
          String(q.sourceId ?? q.dbId).includes(term) ||
          String(q.id).includes(term)),
    );
  }, [questions, cat, search]);
  const total = list.length;
  const safe = total ? Math.max(0, Math.min(idx, total - 1)) : 0;
  const q = list[safe];
  const done = q ? Boolean(checked[q.id]) : false;
  const selectedIds = q ? picked[q.id] || [] : [];
  const score =
    q && done
      ? (() => {
          const right = q.words.filter(
            (w) => w.isWrong && selectedIds.includes(w.id),
          ).length;
          const wrong = q.words.filter(
            (w) => !w.isWrong && selectedIds.includes(w.id),
          ).length;
          const total = q.words.filter((w) => w.isWrong).length;
          return {
            right,
            wrong,
            total,
            missed: total - right,
            points: Math.max(0, right - wrong),
          };
        })()
      : null;
  const questionId = q?.id;
  const rawUrl = String(q?.audioUrl || "").trim();
  const audioPath = String(
    q?.audioPath ||
      q?.audio_path ||
      (!/^https?:\/\//i.test(rawUrl) ? rawUrl : ""),
  ).trim();
  const sourceKey = JSON.stringify([questionId, audioPath, rawUrl, audioRetry]);
  const audioSrc = audioSource?.key === sourceKey ? audioSource.url : "";
  const transcript = q?.spokenTranscript || "";
  const showTranscript = done && transcriptQuestion === questionId;

  // ==========================================
  // PRIVATE SUPABASE AUDIO — signed URLs, valid for 60 minutes.
  // Never use the storage object path as a browser audio URL.
  // ==========================================
  useEffect(() => {
    let cancelled = false;
    audioRef.current?.pause();
    setPlaying(false);
    setT(0);
    setDur(0);
    setAudioSource(null);
    setAudioError("");
    setAudioLoading(false);
    setTranscriptQuestion(null);
    if (!questionId) return;
    async function loadAudio() {
      setAudioLoading(true);
      try {
        let url = rawUrl;
        if (audioPath) {
          const { data, error } = await supabase.storage
            .from(BUCKET)
            .createSignedUrl(audioPath, 3600);
          if (error) throw error;
          url = data?.signedUrl || "";
        }
        if (!/^https?:\/\//i.test(url))
          throw new Error("No valid audio recording found.");
        if (!cancelled) setAudioSource({ key: sourceKey, url });
      } catch (error) {
        if (!cancelled)
          setAudioError(error.message || "Unable to load recording.");
      } finally {
        if (!cancelled) setAudioLoading(false);
      }
    }
    loadAudio();
    return () => {
      cancelled = true;
    };
  }, [questionId, audioPath, rawUrl, sourceKey]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, audioSrc, sourceKey]);
  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio || !audioSrc || audioLoading || audioError) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
    } catch (error) {
      if (audioRef.current === audio && error.name !== "AbortError") {
        setPlaying(false);
        setAudioError("Unable to play recording. Please retry.");
      }
    }
  }
  function resetQuestion() {
    if (!q) return;
    setPicked((p) => ({ ...p, [q.id]: [] }));
    setChecked((p) => ({ ...p, [q.id]: false }));
    setTranscriptQuestion(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying(false);
    setT(0);
  }
  function toggleWord(id) {
    if (!q || done) return;
    setPicked((prev) => {
      const ids = prev[q.id] || [];
      return {
        ...prev,
        [q.id]: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
      };
    });
  }

  function wordClass(word) {
    const selected = selectedIds.includes(word.id);
    if (!done) return selected ? "hiw_word selected" : "hiw_word";
    if (word.isWrong) return selected ? "hiw_word correct" : "hiw_word missed";
    return selected ? "hiw_word wrong" : "hiw_word";
  }
  if (loading || loadError || !questions.length)
    return (
      <div className="hiw_status" role={loadError ? "alert" : "status"}>
        <h3>
          {loading
            ? "Loading Highlight Incorrect Words..."
            : loadError || "No HIW questions available"}
        </h3>
        {!loading && (
          <>
            <button type="button" onClick={() => setReload((n) => n + 1)}>
              Retry
            </button>
            <button type="button" onClick={onBack}>
              Back
            </button>
          </>
        )}
      </div>
    );

  // Preserve shared practice navigation and position-based partial-credit scoring.
  return (
    <PracticeShared
      masterLayout={true}
      skill="listening"
      stableContent={true}
      headingImage={null}
      headingLabel="LISTENING PRACTICE"
      backLabel="All Listening Exercises"
      title="Highlight Incorrect Words"
      description="Listen to the recording and select the words that differ from what you hear."
      icon="fa-solid fa-headphones"
      discussionQuestionType="listening-hiw"
      categories={categories}
      selectedCategory={cat}
      categoryCounts={counts}
      onCategoryChange={(c) => {
        setCat(String(c).toLowerCase() === "all" ? "all" : c);
        setIdx(0);
        setSearch("");
      }}
      search={search}
      onSearchChange={(v) => {
        setSearch(v);
        setIdx(0);
      }}
      filterQuestions={questions}
      attemptedQuestionIds={Object.keys(checked).filter((id) => checked[id])}
      onSelectFilteredQuestion={(item) => {
        const id = typeof item === "object" ? item?.id : item;
        const index = questions.findIndex((x) => String(x.id) === String(id));
        if (index >= 0) {
          setCat("all");
          setSearch("");
          setIdx(index);
        }
      }}
      question={q}
      questionNumber={total ? safe + 1 : 0}
      totalQuestions={total}
      details={
        q
          ? [
              { icon: "fa-regular fa-clock", text: q.time },
              { icon: "fa-solid fa-hand-pointer", text: "CLICK WORDS" },
              { icon: "fa-solid fa-tag", text: q.category },
            ]
          : []
      }
      onBack={onBack}
      onReset={resetQuestion}
      onCheck={() => {
        if (q && !done) setChecked((p) => ({ ...p, [q.id]: true }));
      }}
      checkDisabled={!q || done}
      checkLabel={done ? "Checked" : "Check Answer"}
      onPrevious={() => safe > 0 && setIdx(safe - 1)}
      onNext={() => safe < total - 1 && setIdx(safe + 1)}
      previousDisabled={safe === 0}
      nextDisabled={safe >= total - 1}
    >
      <div className="listening_single_content listening_hiw_content">
        {!q && <p role="status">No matching questions found.</p>}
        {q && (
          <>
            {/* Reuse the working MCQ Single audio player styles. */}
            <div className="listening_audio_player">
              <audio
                ref={audioRef}
                key={sourceKey}
                src={audioSrc || undefined}
                preload="metadata"
                onLoadedMetadata={(e) => {
                  setDur(
                    Number.isFinite(e.currentTarget.duration)
                      ? e.currentTarget.duration
                      : 0,
                  );
                  e.currentTarget.playbackRate = speed;
                }}
                onTimeUpdate={(e) => setT(e.currentTarget.currentTime || 0)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onError={() => {
                  if (audioSrc) {
                    setPlaying(false);
                    setAudioError("Audio could not be loaded. Please retry.");
                  }
                }}
              />
              <button
                type="button"
                className="listening_play_btn"
                onClick={togglePlay}
                disabled={!audioSrc || audioLoading || Boolean(audioError)}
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
              <div className="listening_audio_track">
                <input
                  type="range"
                  min="0"
                  max={dur || 0}
                  step="0.1"
                  value={Math.min(t, dur || 0)}
                  disabled={!dur || audioLoading || Boolean(audioError)}
                  aria-label="Audio position"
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
            {audioLoading && <p role="status">Loading recording...</p>}
            {audioError && (
              <div className="hiw_audio_error" role="alert">
                <p>{audioError}</p>
                <button
                  type="button"
                  onClick={() => setAudioRetry((n) => n + 1)}
                >
                  Retry Audio
                </button>
              </div>
            )}
            <div className="mcl_audio_controls">
              <label className="mcl_speed_label">
                Playback speed{" "}
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  {[0.7, 0.85, 1, 1.25, 1.5].map((rate) => (
                    <option key={rate} value={rate}>
                      {rate === 1 ? "1.0" : rate}x
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="mcl_transcript_btn"
                disabled={!done || !transcript}
                aria-expanded={showTranscript}
                onClick={() =>
                  setTranscriptQuestion(showTranscript ? null : questionId)
                }
              >
                <i
                  className={
                    done
                      ? "fa-solid fa-wand-magic-sparkles"
                      : "fa-solid fa-lock"
                  }
                />{" "}
                {showTranscript
                  ? "Hide Smart Transcript"
                  : "AI Smart Transcript"}
              </button>
            </div>
            {showTranscript && (
              <SmartTranscript
                key={questionId}
                transcript={transcript}
                analysis={q.smartTranscript}
                title={q.title}
              />
            )}
            <p className="mcq_question_text">
              {q.questionText ||
                "Select the words that differ from the recording."}
            </p>
            <div className="hiw_transcript" aria-label="Select incorrect words">
              {q.words.map((word) => (
                <span key={word.id} className="hiw_word_wrap">
                  <button
                    type="button"
                    className={wordClass(word)}
                    disabled={done}
                    aria-pressed={selectedIds.includes(word.id)}
                    onClick={() => toggleWord(word.id)}
                  >
                    {word.text}
                  </button>{" "}
                </span>
              ))}
            </div>
            {!done && (
              <p className="hiw_selection_count">
                Selected: {selectedIds.length}
              </p>
            )}
            {done && score && (
              <section className="hiw_analysis" aria-live="polite">
                <h3>Answer Analysis</h3>
                <div className="hiw_metrics">
                  <div>
                    <strong>
                      {score.points}/{score.total}
                    </strong>
                    <span>Practice score</span>
                  </div>
                  <div>
                    <strong>{score.right}</strong>
                    <span>Correct selections</span>
                  </div>
                  <div>
                    <strong>{score.wrong}</strong>
                    <span>Wrong selections</span>
                  </div>
                  <div>
                    <strong>{score.missed}</strong>
                    <span>Missed words</span>
                  </div>
                </div>
                <p>
                  One point for each correct selection, minus one for each wrong
                  selection. Minimum score: zero.
                </p>
                <h4>Displayed words vs. spoken words</h4>
                <div className="hiw_comparison">
                  {q.words
                    .filter((w) => w.isWrong || selectedIds.includes(w.id))
                    .map((w) => (
                      <div key={w.id} className="hiw_comparison_row">
                        <span className={w.isWrong ? "hiw_difference" : ""}>
                          {w.text}
                        </span>
                        <span aria-hidden="true">→</span>
                        <strong>{w.correct}</strong>
                        <span>
                          {w.isWrong
                            ? selectedIds.includes(w.id)
                              ? "Correct selection"
                              : "Missed"
                            : "Wrong selection"}
                        </span>
                      </div>
                    ))}
                </div>
                <p>
                  <strong>Study tip:</strong>{" "}
                  {score.wrong > 0
                    ? "Select a word only when the recording differs from the written text."
                    : score.missed > 0
                      ? "Replay the recording and compare the missed words with what you hear."
                      : "Practise recognising similar-sounding words at normal playback speed."}
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </PracticeShared>
  );
}
export default HighlightIncorrectWords;
