import { useEffect, useMemo, useRef, useState } from "react";
import { getMergedQuestions } from "../../admin/practiceQuestions";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";

import "./ListeningMcqMultiple.css";

function ListeningMcqMultiple({ onBack, initialCategory }) {
  const audioRef = useRef(null);

  // ==========================================
  // QUESTION AND CATEGORY STATE
  // ==========================================

  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory || "all",
  );

  const [selectedSubcategory, setSelectedSubcategory] = useState("All");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedMap, setSelectedMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});

  // No hardcoded questions
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // ==========================================
  // AUDIO PLAYER STATE
  // ==========================================

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [audioSource, setAudioSource] = useState("");
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [speed, setSpeed] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);

  // ==========================================
  // LOAD QUESTIONS FROM SUPABASE
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadQuestions() {
      setLoading(true);
      setLoadError("");

      try {
        const merged = await getMergedQuestions("listening-mcq-multiple", []);

        if (!cancelled) {
          setQuestions(Array.isArray(merged) ? merged : []);
        }
      } catch (error) {
        console.error("Question loading error:", error);

        if (!cancelled) {
          setLoadError("Unable to load questions.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadQuestions();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // GENERATE CATEGORIES FROM DATABASE
  // ==========================================

  const categories = useMemo(() => {
    return [
      "all",
      ...[...new Set(questions.map((q) => q.category).filter(Boolean))]
        .filter((category) => category.toLowerCase() !== "all")
        .sort((a, b) => a.localeCompare(b)),
    ];
  }, [questions]);

  // Select a valid category after loading questions

  useEffect(() => {
    if (!categories.length) return;

    setSelectedCategory((previous) => {
      if (categories.includes(previous)) {
        return previous;
      }

      if (categories.includes(initialCategory)) {
        return initialCategory;
      }

      return categories[0];
    });
  }, [categories, initialCategory]);

  // ==========================================
  // CATEGORY QUESTION COUNTS
  // ==========================================

  const categoryCounts = useMemo(() => {
    const counts = { all: questions.length };

    categories.forEach((category) => {
      if (category === "all") return;
      counts[category] = questions.filter(
        (q) => q.category === category,
      ).length;
    });

    return counts;
  }, [questions, categories]);

  // ==========================================
  // FILTER QUESTIONS
  // ==========================================

  const filteredQuestions = useMemo(() => {
    const byCategory =
      selectedCategory && selectedCategory !== "all"
        ? questions.filter((q) => q.category === selectedCategory)
        : questions;
    const bySubcategory =
      selectedSubcategory && selectedSubcategory.toLowerCase() !== "all"
        ? byCategory.filter(
            (q) => (q.subcategory || "") === selectedSubcategory,
          )
        : byCategory;

    const term = search.trim().toLowerCase();

    if (!term) return bySubcategory;

    return bySubcategory.filter(
      (q) =>
        String(q.title || "")
          .toLowerCase()
          .includes(term) ||
        String(q.id).includes(term) ||
        String(q.difficulty || "")
          .toLowerCase()
          .includes(term),
    );
  }, [questions, selectedCategory, selectedSubcategory, search]);

  // ==========================================
  // CURRENT QUESTION
  // ==========================================

  const total = filteredQuestions.length;

  const safeIndex = total === 0 ? 0 : Math.min(currentIndex, total - 1);

  const question = filteredQuestions[safeIndex];

  const isChecked = question ? Boolean(checkedMap[question.id]) : false;

  const selected = question ? selectedMap[question.id] || [] : [];

  // Audio path from database payload

  const audioPath = question?.audioPath || question?.payload?.audioPath || "";

  const legacyAudioUrl = question?.audioUrl || "";

  // ==========================================
  // LOAD PRIVATE SUPABASE AUDIO
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const audio = audioRef.current;

    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioSource("");
    setAudioError("");
    setAudioLoading(false);
    setShowTranscript(false);

    if (!question?.id) return;

    async function loadAudio() {
      setAudioLoading(true);

      try {
        // Generate temporary signed URL
        // for private Supabase Storage

        if (audioPath) {
          const { data, error } = await supabase.storage
            .from("pte-audio")
            .createSignedUrl(audioPath, 3600);

          if (error) throw error;

          if (!data?.signedUrl) {
            throw new Error("Signed URL is missing.");
          }

          if (!cancelled) {
            setAudioSource(data.signedUrl);
          }

          return;
        }

        // Support existing database audio URLs
        if (legacyAudioUrl) {
          if (!cancelled) {
            setAudioSource(legacyAudioUrl);
          }

          return;
        }

        throw new Error("No recording is linked to this question.");
      } catch (error) {
        console.error("Audio loading error:", error);

        if (!cancelled) {
          setAudioError(error.message || "Unable to load recording.");
        }
      } finally {
        if (!cancelled) setAudioLoading(false);
      }
    }

    loadAudio();

    return () => {
      cancelled = true;
    };
  }, [question?.id, audioPath, legacyAudioUrl]);

  // Apply the selected playback speed whenever the recording changes.
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, audioSource, question?.id]);

  // ==========================================
  // CALCULATE MULTIPLE ANSWER SCORE
  // ==========================================

  const score = useMemo(() => {
    if (!question || !isChecked) return null;

    const correct = question.correctAnswers || [];

    const rightSelected = selected.filter((id) => correct.includes(id)).length;

    const wrongSelected = selected.filter((id) => !correct.includes(id)).length;

    const missed = correct.filter((id) => !selected.includes(id)).length;

    // Partial credit with minimum score of zero
    const earned = Math.max(0, rightSelected - wrongSelected);

    const isPerfect =
      wrongSelected === 0 && missed === 0 && selected.length === correct.length;

    return {
      rightSelected,
      wrongSelected,
      missed,
      earned,
      isPerfect,
      total: correct.length,
    };
  }, [question, isChecked, selected]);

  // ==========================================
  // FORMAT AUDIO DURATION
  // ==========================================

  function formatAudioTime(seconds) {
    const safe = Number.isFinite(seconds)
      ? Math.max(0, Math.floor(seconds))
      : 0;

    const mins = String(Math.floor(safe / 60)).padStart(2, "0");

    const secs = String(safe % 60).padStart(2, "0");

    return `${mins}:${secs}`;
  }

  // ==========================================
  // CATEGORY NAVIGATION
  // ==========================================

  function changeCategory(category) {
    setSelectedCategory(category);
    setSelectedSubcategory("All");
    setCurrentIndex(0);
    setSearch("");
  }

  // ==========================================
  // QUESTION NAVIGATION
  // ==========================================

  // Shared subcategory and question filter callbacks.
  function changeSubcategory(value) {
    setSelectedSubcategory(value || "All");
    setCurrentIndex(0);
  }

  function selectFilteredQuestion(target) {
    const id = typeof target === "object" ? target?.id : target;
    const index = questions.findIndex((q) => String(q.id) === String(id));
    if (index < 0) return;
    const chosen = questions[index];
    const group = questions.filter((q) => q.category === chosen.category);
    setSelectedCategory(chosen.category || "all");
    setSelectedSubcategory("All");
    setSearch("");
    setCurrentIndex(
      chosen.category ? group.findIndex((q) => q.id === chosen.id) : index,
    );
  }

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;

    setCurrentIndex(index);
  }

  // ==========================================
  // SELECT MULTIPLE OPTIONS
  // ==========================================

  function toggleOption(optionId) {
    if (!question || isChecked) return;

    setSelectedMap((previous) => {
      const current = previous[question.id] || [];

      const exists = current.includes(optionId);

      const next = exists
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];

      return {
        ...previous,
        [question.id]: next,
      };
    });
  }

  // ==========================================
  // CHECK ANSWER
  // ==========================================

  function handleCheck() {
    if (!question || selected.length === 0) return;

    setCheckedMap((previous) => ({
      ...previous,
      [question.id]: true,
    }));
  }

  // ==========================================
  // RESET QUESTION
  // ==========================================

  function handleReset() {
    if (!question) return;

    setSelectedMap((previous) => ({
      ...previous,
      [question.id]: [],
    }));

    setCheckedMap((previous) => ({
      ...previous,
      [question.id]: false,
    }));
  }

  // ==========================================
  // PLAY OR PAUSE RECORDING
  // ==========================================

  async function togglePlay() {
    const audio = audioRef.current;

    if (!audio || !audioSource || audioLoading) return;

    if (audio.paused) {
      try {
        setAudioError("");
        await audio.play();
      } catch (error) {
        console.error("Audio playback error:", error);

        setIsPlaying(false);
        setAudioError("Unable to play this recording.");
      }

      return;
    }

    audio.pause();
  }

  // ==========================================
  // ANSWER OPTION STYLING
  // ==========================================

  function optionClass(optionId) {
    const isSelected = selected.includes(optionId);

    if (!isChecked) {
      return isSelected ? "mcq_option selected_option" : "mcq_option";
    }

    const isCorrect = (question.correctAnswers || []).includes(optionId);

    if (isCorrect && isSelected) {
      return "mcq_option option_correct";
    }

    if (!isCorrect && isSelected) {
      return "mcq_option option_wrong";
    }

    if (isCorrect && !isSelected) {
      return "mcq_option option_missed";
    }

    return "mcq_option";
  }

  // ==========================================
  // SHARED PRACTICE LAYOUT
  // ==========================================

  // PracticeShared hides its children when no question exists.
  if (loading || loadError) {
    return (
      <div className="listening_multiple_content">
        <p role={loadError ? "alert" : "status"}>
          {loadError || "Loading questions..."}
        </p>
        {onBack && (
          <button type="button" onClick={onBack}>
            Back
          </button>
        )}
      </div>
    );
  }

  return (
    <PracticeShared
      masterLayout={true}
      skill="listening"
      stableContent={true}
      headingImage={null}
      filterQuestions={questions}
      onSelectFilteredQuestion={selectFilteredQuestion}
      selectedSubcategory={selectedSubcategory}
      onSubcategoryChange={changeSubcategory}
      discussionQuestionType="listening-mcq-multiple"
      studyGuideText="Listen for the main idea and supporting details. Select only answers supported by the recording. Incorrect selections reduce your score, with a minimum of zero."
      headingLabel="LISTENING PRACTICE"
      backLabel="Back"
      title="Multiple Choice"
      type="Multiple Answers"
      description="Listen to the recording and select all options that correctly answer the question."
      icon="fa-solid fa-headphones"
      categories={categories}
      selectedCategory={selectedCategory}
      categoryCounts={categoryCounts}
      onCategoryChange={changeCategory}
      search={search}
      onSearchChange={(value) => {
        setSearch(value);
        setCurrentIndex(0);
      }}
      question={question}
      questionNumber={total > 0 ? safeIndex + 1 : 0}
      totalQuestions={total}
      details={
        question
          ? [
              {
                icon: "fa-regular fa-clock",
                text: question.time,
              },
              {
                icon: "fa-solid fa-square-check",
                text: "MULTIPLE ANSWERS",
              },
              {
                icon: "fa-solid fa-tag",
                text: question.category,
              },
            ]
          : []
      }
      onBack={onBack}
      onReset={handleReset}
      onCheck={handleCheck}
      checkDisabled={!question || isChecked || selected.length === 0}
      checkLabel={isChecked ? "Checked" : "Check Answer"}
      onPrevious={() => goToQuestion(safeIndex - 1)}
      onNext={() => goToQuestion(safeIndex + 1)}
      previousDisabled={safeIndex === 0 || total === 0}
      nextDisabled={safeIndex === total - 1 || total === 0}
    >
      {/* QUESTION LOADING STATE */}

      {loading && <p>Loading questions...</p>}

      {/* DATABASE ERROR */}

      {!loading && loadError && <p role="alert">{loadError}</p>}

      {/* EMPTY QUESTION BANK */}

      {!loading && !loadError && !question && <p>No questions available.</p>}

      {/* QUESTION CONTENT */}

      {!loading && !loadError && question && (
        <div className="listening_multiple_content">
          {/* PRIVATE SUPABASE AUDIO PLAYER */}

          <div className="listening_audio_player">
            <audio
              key={`${question.id}-${audioSource}`}
              ref={audioRef}
              src={audioSource || undefined}
              preload="metadata"
              onLoadedMetadata={(e) =>
                setDuration(e.currentTarget.duration || 0)
              }
              onTimeUpdate={(e) =>
                setCurrentTime(e.currentTarget.currentTime || 0)
              }
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onError={() => {
                if (audioSource) {
                  setIsPlaying(false);
                  setAudioError("The recording could not be loaded.");
                }
              }}
            />

            {/* PLAY AND PAUSE BUTTON */}

            <button
              type="button"
              className="listening_play_btn"
              onClick={togglePlay}
              disabled={audioLoading || !audioSource}
              aria-label={isPlaying ? "Pause audio" : "Play audio"}
            >
              <i
                className={`fa-solid ${
                  audioLoading
                    ? "fa-spinner fa-spin"
                    : isPlaying
                      ? "fa-pause"
                      : "fa-play"
                }`}
              ></i>
            </button>

            {/* AUDIO PROGRESS BAR */}

            <div className="listening_audio_track">
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.1"
                value={currentTime}
                disabled={!audioSource || !duration}
                aria-label="Audio progress"
                onChange={(e) => {
                  const next = Number(e.target.value);

                  if (audioRef.current) {
                    audioRef.current.currentTime = next;
                  }

                  setCurrentTime(next);
                }}
              />

              <div className="listening_audio_time">
                <span>{formatAudioTime(currentTime)}</span>

                <span>{formatAudioTime(duration)}</span>
              </div>
            </div>
          </div>

          {/* AUDIO LOADING MESSAGE */}

          {audioLoading && <p>Loading recording...</p>}

          {/* AUDIO ERROR MESSAGE */}

          {audioError && (
            <p role="alert" style={{ color: "#dc2626" }}>
              {audioError}
            </p>
          )}

          {/* Playback speed and transcript controls. */}
          <div className="mcl_audio_controls">
            <label className="mcl_speed_label">
              Speed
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
              disabled={!question.transcript}
              aria-expanded={showTranscript}
              onClick={() => setShowTranscript((value) => !value)}
            >
              <i className="fa-solid fa-align-left" aria-hidden="true" />
              {showTranscript ? "Hide Transcript" : "Transcript"}
            </button>
          </div>
          {showTranscript && question.transcript && (
            <div className="mcl_transcript">
              <h3>Transcript</h3>
              <p>{question.transcript}</p>
            </div>
          )}

          {/* QUESTION TEXT */}

          <p className="mcq_question_text">{question.questionText}</p>

          {/* MULTIPLE ANSWER OPTIONS */}

          <div className="mcq_options_list">
            {(question.options || [])
              .filter((opt) => String(opt.text || "").trim())
              .map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={optionClass(opt.id)}
                  onClick={() => toggleOption(opt.id)}
                  disabled={isChecked}
                  aria-pressed={selected.includes(opt.id)}
                >
                  <span className="mcq_checkbox">
                    {selected.includes(opt.id) ? (
                      <i className="fa-solid fa-check"></i>
                    ) : null}
                  </span>

                  <span className="mcq_option_label">{opt.id}.</span>

                  <span className="mcq_option_text">{opt.text}</span>
                </button>
              ))}
          </div>

          {/* SCORE RESULT */}

          {isChecked && score && (
            <>
              <p className="score_text">
                Score: {score.earned}/{score.total}
              </p>

              <p className="score_text">
                {score.isPerfect
                  ? `Perfect! Answer: ${(question.correctAnswers || []).join(
                      ", ",
                    )}`
                  : `Answer: ${(question.correctAnswers || []).join(", ")} · ${
                      score.rightSelected
                    } correct, ${score.wrongSelected} wrong, ${
                      score.missed
                    } missed`}
              </p>
              {question.explanation && (
                <div className="mcl_transcript">
                  <h3>Explanation</h3>
                  <p>{question.explanation}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </PracticeShared>
  );
}

export default ListeningMcqMultiple;
