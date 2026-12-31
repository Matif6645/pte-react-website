import { useEffect, useMemo, useRef, useState } from "react";
import { getMergedQuestions } from "../../admin/practiceQuestions";
import { supabase } from "../../admin/supabaseClient";
import PracticeShared from "../shared/PracticeShared.jsx";

import "../reading/MultipleChoiceMultipleAnswer.css";
import "../reading/MultipleChoiceSingleAnswer.css";
import "./ListeningMcqMultiple.css";
import "./ListeningMcqSingle.css";

function ListeningMcqSingle({
  onBack,
  initialCategory,
  questions: questionsProp,
  title = "Multiple Choice",
  type = "Single",
  description = "Listen to the recording and choose the one option that best answers the question.",
}) {
  const audioRef = useRef(null);
  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory || "",
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedSubcategory, setSelectedSubcategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedMap, setSelectedMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioSource, setAudioSource] = useState(null);
  const [audioError, setAudioError] = useState("");
  const [audioLoading, setAudioLoading] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [transcriptQuestion, setTranscriptQuestion] = useState(null);
  // Load real questions only; never fall back to demo questions.
  const [questions, setQuestions] = useState(() =>
    Array.isArray(questionsProp) ? questionsProp : [],
  );
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(!Array.isArray(questionsProp));

  useEffect(() => {
    setLoadError("");
    if (Array.isArray(questionsProp)) {
      setQuestions(questionsProp);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getMergedQuestions("listening-mcq-single", [])
      .then((merged) => {
        if (!cancelled) setQuestions(Array.isArray(merged) ? merged : []);
      })
      .catch(() => {
        if (!cancelled) {
          setQuestions([]);
          setLoadError("Unable to load listening questions.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [questionsProp]);

  // Derive categories and counts from the loaded question bank.
  const categories = useMemo(
    () => [
      "all",
      ...new Set(
        questions.map((q) => q.category).filter((cat) => cat && cat !== "all"),
      ),
    ],
    [questions],
  );

  useEffect(() => {
    setSelectedCategory((current) =>
      categories.includes(current)
        ? current
        : categories.includes(initialCategory)
          ? initialCategory
          : "all",
    );
  }, [categories, initialCategory]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    categories.forEach((cat) => {
      counts[cat] =
        cat === "all"
          ? questions.length
          : questions.filter((q) => q.category === cat).length;
    });
    return counts;
  }, [questions, categories]);

  const filteredQuestions = useMemo(() => {
    const byCategory = questions.filter((q) => {
      const categoryMatches =
        selectedCategory === "all" || q.category === selectedCategory;
      const subcategory = String(
        q.subcategory || q.payload?.subcategory || "",
      ).trim();
      const subcategoryMatches =
        !selectedSubcategory ||
        selectedSubcategory.toLowerCase() === "all" ||
        subcategory === selectedSubcategory;
      return categoryMatches && subcategoryMatches;
    });
    const term = search.trim().toLowerCase();
    if (!term) return byCategory;

    return byCategory.filter(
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

  const total = filteredQuestions.length;
  const safeIndex = total === 0 ? 0 : Math.min(currentIndex, total - 1);
  const question = filteredQuestions[safeIndex];
  const isChecked = question ? Boolean(checkedMap[question.id]) : false;
  const selected = question ? selectedMap[question.id] || "" : "";
  const isCorrect = question && selected === question.correctAnswer;

  // Resolve a temporary URL only for the current question.
  const audioPath = question?.audioPath || question?.payload?.audioPath || "";
  const legacyUrl = question?.audioUrl || "";
  const questionId = question?.id;
  const sourceKey = JSON.stringify([questionId, audioPath, legacyUrl]);
  const signedUrl = audioSource?.key === sourceKey ? audioSource.url : "";
  const transcript =
    question?.transcript ||
    question?.payload?.transcript ||
    (Array.isArray(question?.passage)
      ? question.passage.join("\n")
      : question?.passage) ||
    "";
  const showTranscript = transcriptQuestion === questionId;

  useEffect(() => {
    let cancelled = false;
    audioRef.current?.pause();
    setAudioSource(null);
    setAudioError("");
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setTranscriptQuestion(null);
    setAudioLoading(Boolean(audioPath));
    async function loadAudio() {
      try {
        let url = legacyUrl;
        if (audioPath) {
          const { data, error } = await supabase.storage
            .from("pte-audio")
            .createSignedUrl(audioPath, 3600);
          if (error) throw error;
          url = data?.signedUrl;
        }
        if (!cancelled) setAudioSource({ key: sourceKey, url: url || "" });
      } catch (error) {
        console.error("Listening audio:", error);
        if (!cancelled)
          setAudioError(
            "Unable to load audio. Check storage permissions and sign in again.",
          );
      } finally {
        if (!cancelled) setAudioLoading(false);
      }
    }
    if (questionId != null) loadAudio();
    return () => {
      cancelled = true;
    };
  }, [questionId, audioPath, legacyUrl, sourceKey]);

  // Playback speed changes locally, without another AI request.
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, signedUrl]);

  function formatAudioTime(seconds) {
    const safe = Number.isFinite(seconds)
      ? Math.max(0, Math.floor(seconds))
      : 0;
    const mins = String(Math.floor(safe / 60)).padStart(2, "0");
    const secs = String(safe % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function changeCategory(category) {
    setSelectedCategory(category);
    setSelectedSubcategory("All");
    setCurrentIndex(0);
    setSearch("");
  }

  // Shared subcategory controls and direct question navigation.
  function changeSubcategory(value) {
    setSelectedSubcategory(value || "All");
    setCurrentIndex(0);
  }

  function selectFilteredQuestion(item) {
    const category = item.category || "all";
    const nextQuestions =
      category === "all"
        ? questions
        : questions.filter((q) => q.category === category);
    const index = nextQuestions.findIndex(
      (q) => String(q.id) === String(item.id),
    );
    if (index < 0) return;
    setSelectedCategory(category);
    setSelectedSubcategory("All");
    setSearch("");
    setCurrentIndex(index);
  }

  function goToQuestion(index) {
    if (index < 0 || index >= total) return;
    setCurrentIndex(index);
  }

  function selectOption(optionId) {
    if (!question || isChecked) return;
    setSelectedMap((prev) => ({ ...prev, [question.id]: optionId }));
  }

  function handleCheck() {
    if (!question || !selected) return;
    setCheckedMap((prev) => ({ ...prev, [question.id]: true }));
  }

  function handleReset() {
    if (!question) return;
    setSelectedMap((prev) => ({ ...prev, [question.id]: "" }));
    setCheckedMap((prev) => ({ ...prev, [question.id]: false }));
  }

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        await audio.play();
        if (audioRef.current === audio) setIsPlaying(true);
      } catch (error) {
        if (audioRef.current !== audio) return;
        console.error("Audio playback:", error);
        setAudioError(
          "Playback failed. Reopen the question to refresh its audio link.",
        );
        setIsPlaying(false);
      }
      return;
    }

    audio.pause();
    setIsPlaying(false);
  }

  function optionClass(optionId) {
    const isSelected = selected === optionId;
    if (!isChecked) {
      return isSelected ? "mcq_option selected_option" : "mcq_option";
    }

    if (optionId === question.correctAnswer) return "mcq_option option_correct";
    if (isSelected && optionId !== question.correctAnswer) {
      return "mcq_option option_wrong";
    }
    return "mcq_option";
  }

  return (
    <PracticeShared
      masterLayout={true}
      skill="listening"
      stableContent={true}
      headingImage={null}
      headingLabel="LISTENING PRACTICE"
      backLabel="All Listening Exercises"
      discussionQuestionType="listening-mcq-single"
      filterQuestions={questions}
      onSelectFilteredQuestion={selectFilteredQuestion}
      selectedSubcategory={selectedSubcategory}
      onSubcategoryChange={changeSubcategory}
      studyGuideText="Read the question before listening. Focus on the speaker’s main idea and supporting details, then eliminate options that are not supported by the recording."
      title={title}
      type={type}
      description={description}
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
      questionNumber={safeIndex + 1}
      totalQuestions={total}
      details={
        question
          ? [
              { icon: "fa-regular fa-clock", text: question.time },
              { icon: "fa-solid fa-circle-dot", text: "SINGLE ANSWER" },
              { icon: "fa-solid fa-tag", text: question.category },
            ]
          : []
      }
      onBack={onBack}
      onReset={handleReset}
      onCheck={handleCheck}
      checkDisabled={isChecked || !selected}
      checkLabel={isChecked ? "Checked" : "Check Answer"}
      onPrevious={() => goToQuestion(safeIndex - 1)}
      onNext={() => goToQuestion(safeIndex + 1)}
      previousDisabled={safeIndex === 0 || total === 0}
      nextDisabled={safeIndex === total - 1 || total === 0}
    >
      <div className="listening_single_content">
        {!question && (
          <p role="status">
            {loading
              ? "Loading listening questions..."
              : loadError || "No questions available."}
          </p>
        )}
        {question && (
          <>
            <div className="listening_audio_player">
              <audio
                ref={audioRef}
                key={sourceKey}
                src={signedUrl || undefined}
                preload="metadata"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={() => {
                  if (signedUrl)
                    setAudioError(
                      "Audio could not be played. Reopen the question to retry.",
                    );
                }}
                onLoadedMetadata={(e) =>
                  setDuration(
                    Number.isFinite(e.currentTarget.duration)
                      ? e.currentTarget.duration
                      : 0,
                  )
                }
                onTimeUpdate={(e) =>
                  setCurrentTime(e.currentTarget.currentTime || 0)
                }
                onEnded={() => setIsPlaying(false)}
              />

              <button
                type="button"
                className="listening_play_btn"
                onClick={togglePlay}
                disabled={!signedUrl || audioLoading}
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
              >
                <i
                  className={`fa-solid ${isPlaying ? "fa-pause" : "fa-play"}`}
                ></i>
              </button>

              <div className="listening_audio_track">
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  step="0.1"
                  aria-label="Audio position"
                  disabled={!duration}
                  value={currentTime}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (audioRef.current) audioRef.current.currentTime = next;
                    setCurrentTime(next);
                  }}
                />
                <div className="listening_audio_time">
                  <span>{formatAudioTime(currentTime)}</span>
                  <span>{formatAudioTime(duration)}</span>
                </div>
              </div>
            </div>

            {audioLoading && <p role="status">Loading audio...</p>}
            {audioError && (
              <p role="alert" className="mcl_audio_error">
                {audioError}
              </p>
            )}
            {!audioLoading && !audioError && !signedUrl && (
              <p role="status">Audio unavailable.</p>
            )}
            <div className="mcl_audio_controls">
              <label className="mcl_speed_label">
                Playback speed
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  {[0.7, 0.85, 1, 1.25, 1.5].map((rate) => (
                    <option key={rate} value={rate}>
                      {rate === 1 ? "1.0x" : `${rate}x`}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="mcl_transcript_btn"
                aria-expanded={showTranscript}
                disabled={!transcript}
                onClick={() =>
                  setTranscriptQuestion(showTranscript ? null : questionId)
                }
              >
                <i className="fa-regular fa-file-lines" aria-hidden="true" />
                {showTranscript ? "Hide Transcript" : "View Transcript"}
              </button>
            </div>
            {showTranscript && (
              <section className="mcl_transcript">
                <h3>Audio Transcript</h3>
                <p>{transcript}</p>
              </section>
            )}

            <p className="mcq_question_text">{question.questionText}</p>

            <div className="mcq_options_list">
              {question.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={optionClass(opt.id)}
                  onClick={() => selectOption(opt.id)}
                  disabled={isChecked}
                >
                  <span className="mcq_radio">
                    {selected === opt.id ? (
                      <span className="mcq_radio_dot"></span>
                    ) : null}
                  </span>
                  <span className="mcq_option_label">{opt.id}.</span>
                  <span className="mcq_option_text">{opt.text}</span>
                </button>
              ))}
            </div>

            {isChecked && question.explanation && (
              <section className="mcl_transcript">
                <h3>Answer Explanation</h3>
                <p>{question.explanation}</p>
              </section>
            )}
            {isChecked && (
              <p className="score_text">
                {isCorrect
                  ? `Correct! Answer: ${question.correctAnswer}`
                  : `Wrong. Correct answer: ${question.correctAnswer}`}
              </p>
            )}
          </>
        )}
      </div>
    </PracticeShared>
  );
}

export default ListeningMcqSingle;
