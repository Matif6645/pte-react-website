import { useEffect, useMemo, useRef, useState } from "react";
import { getQuestionsByType, CATEGORIES } from "../../admin/questionStore";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";
import SmartTranscript from "../../components/shared/SmartTranscript/SmartTranscript.jsx";

import "../reading/MultipleChoiceMultipleAnswer.css";
import "../reading/MultipleChoiceSingleAnswer.css";
import "./ListeningMcqMultiple.css";
import "./ListeningMcqSingle.css";
import "./SelectMissingWord.css";

// ==========================================
// SMW — DATABASE ONLY. No sample questions or demo audio.
// Use the existing questionStore converter directly so payload audio paths,
// transcripts and answer options are preserved without an additional mapper.
// ==========================================
const BUCKET = "pte-audio";
const fmt = (seconds) => {
  const n = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};

function mapQuestion(row) {
  const options = ["A", "B", "C", "D"].map((id) => ({
    id,
    text: String(row[`option${id}`] || "").trim(),
  }));
  const correctAnswer = String(row.correctAnswer || "")
    .trim()
    .toUpperCase();
  if (
    options.some((option) => !option.text) ||
    !options.some((option) => option.id === correctAnswer)
  ) {
    console.warn("Invalid SMW question", row.id);
    return null;
  }
  return {
    ...row,
    id: `admin-${row.id}`,
    dbId: row.id,
    options,
    correctAnswer,
  };
}

function SelectMissingWord({ onBack, initialCategory }) {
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

  // Load only the dedicated SMW question bank.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const rows = await getQuestionsByType("listening-smw");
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
          console.info("SMW database questions:", mapped.length);
        }
      } catch (error) {
        if (!cancelled) {
          setQuestions([]);
          setLoadError(error.message || "Unable to load SMW questions.");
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
  const sel = q ? picked[q.id] || "" : "";
  const questionId = q?.id;
  const rawUrl = String(q?.audioUrl || "").trim();
  const audioPath = String(
    q?.audioPath ||
      q?.audio_path ||
      (!/^https?:\/\//i.test(rawUrl) ? rawUrl : ""),
  ).trim();
  const sourceKey = JSON.stringify([questionId, audioPath, rawUrl, audioRetry]);
  const audioSrc = audioSource?.key === sourceKey ? audioSource.url : "";
  const transcript = q?.transcript || "";
  const missingAnswer =
    q?.missingAnswer ||
    q?.options.find((option) => option.id === q.correctAnswer)?.text ||
    "";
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
    setPicked((p) => ({ ...p, [q.id]: "" }));
    setChecked((p) => ({ ...p, [q.id]: false }));
    setTranscriptQuestion(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying(false);
    setT(0);
  }
  function optClass(id) {
    if (!done) return sel === id ? "mcq_option selected_option" : "mcq_option";
    if (id === q.correctAnswer) return "mcq_option option_correct";
    if (sel === id) return "mcq_option option_wrong";
    return "mcq_option";
  }
  if (loading || loadError || !questions.length)
    return (
      <div className="smw_status" role={loadError ? "alert" : "status"}>
        <h3>
          {loading
            ? "Loading Select Missing Word..."
            : loadError || "No SMW questions available"}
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

  // Preserve shared practice navigation and original single-answer scoring.
  return (
    <PracticeShared
      masterLayout={true}
      skill="listening"
      stableContent={true}
      headingImage={null}
      headingLabel="LISTENING PRACTICE"
      backLabel="All Listening Exercises"
      title="Select Missing Word"
      description="Listen to the recording. The final word or phrase is replaced by a beep — choose the option that completes it."
      icon="fa-solid fa-headphones"
      discussionQuestionType="listening-smw"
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
              { icon: "fa-solid fa-circle-dot", text: "SINGLE ANSWER" },
              { icon: "fa-solid fa-tag", text: q.category },
            ]
          : []
      }
      onBack={onBack}
      onReset={resetQuestion}
      onCheck={() => {
        if (q && sel && !done) setChecked((p) => ({ ...p, [q.id]: true }));
      }}
      checkDisabled={!q || done || !sel}
      checkLabel={done ? "Checked" : "Check Answer"}
      onPrevious={() => safe > 0 && setIdx(safe - 1)}
      onNext={() => safe < total - 1 && setIdx(safe + 1)}
      previousDisabled={safe === 0}
      nextDisabled={safe >= total - 1}
    >
      <div className="listening_single_content listening_smw_content">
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
              <div className="smw_audio_error" role="alert">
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
              <div>
                <SmartTranscript
                  key={questionId}
                  transcript={transcript}
                  analysis={q.smartTranscript}
                  title={q.title}
                />
                <section
                  className="smw_clues"
                  aria-label="Missing answer analysis"
                >
                  <h3>
                    Missing answer: <mark>{missingAnswer}</mark>
                  </h3>
                  <p>
                    <strong>Recording ending:</strong>{" "}
                    {q.spokenTranscript || ""} <strong>[BEEP]</strong>
                  </p>
                  {q.smartTranscript?.contextualClue && (
                    <p>
                      <strong>Contextual clue:</strong>{" "}
                      {q.smartTranscript.contextualClue}
                    </p>
                  )}
                  {q.smartTranscript?.grammaticalClue && (
                    <p>
                      <strong>Grammatical clue:</strong>{" "}
                      {q.smartTranscript.grammaticalClue}
                    </p>
                  )}
                </section>
              </div>
            )}
            <p className="mcq_question_text">
              {q.questionText ||
                "Select the word or phrase that best completes the recording."}
            </p>
            <div className="mcq_options_list">
              {q.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={optClass(opt.id)}
                  disabled={done}
                  aria-pressed={sel === opt.id}
                  onClick={() =>
                    !done && setPicked((p) => ({ ...p, [q.id]: opt.id }))
                  }
                >
                  <span className="mcq_radio">
                    {sel === opt.id && <span className="mcq_radio_dot" />}
                  </span>
                  <span className="mcq_option_label">{opt.id}.</span>
                  <span className="mcq_option_text">{opt.text}</span>
                </button>
              ))}
            </div>
            {done && (
              <div aria-live="polite">
                <p className="score_text">
                  {sel === q.correctAnswer
                    ? `Correct! Answer: ${q.correctAnswer}`
                    : `Wrong. Correct answer: ${q.correctAnswer}`}
                </p>
                {missingAnswer && (
                  <p className="smw_missing_answer">
                    Correct ending: {missingAnswer}
                  </p>
                )}
                {q.explanation && (
                  <p className="smw_explanation">{q.explanation}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </PracticeShared>
  );
}
export default SelectMissingWord;
