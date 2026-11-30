import { useEffect, useMemo, useState } from "react";
import { getReadingStatistics } from "../../admin/questionStore.js";
import CategorySelect from "../shared/CategorySelect";

import "../PracticeShared.css";
import "./ReadingHome.css";

import reorderIcon from "../../assets/reorder-icon.png";
import dropdownIcon from "../../assets/fillindropdown.png";
import dragDropIcon from "../../assets/fillindragdrop.png";
import multipleAnswerIcon from "../../assets/multiplechoosemultipleanswer.png";
import singleAnswerIcon from "../../assets/multiplechoisesingleanswer.png";

// All five cards use one shared structure. Change content here, not in JSX.
const practiceTypes = [
  {
    id: "fill-blanks-dropdown",
    shortCode: "FIB-RW",
    title: "Fill in the Blanks (Dropdown)",
    description:
      "Complete the passage by selecting the correct word from a drop-down list.",
    image: dropdownIcon,
    iconClass: "icon_purple",
  },
  {
    id: "reorder-paragraphs",
    shortCode: "RO",
    title: "Reorder Paragraphs",
    description: "Arrange the sentences in the most logical order.",
    image: reorderIcon,
    iconClass: "icon_blue",
  },
  {
    id: "mcq-multiple",
    shortCode: "MCMA",
    title: "Multiple Choice (Multiple Answers)",
    description: "Select all the correct answers from the options.",
    image: multipleAnswerIcon,
    iconClass: "icon_green",
  },
  {
    id: "fill-blanks-drag",
    shortCode: "FIB-R",
    title: "Fill in the Blanks (Drag and Drop)",
    description: "Drag the correct words into the blanks in the passage.",
    image: dragDropIcon,
    iconClass: "icon_orange",
  },
  {
    id: "mcq-single",
    shortCode: "MCSA",
    title: "Multiple Choice (Single Answer)",
    description: "Choose the one correct answer from the options.",
    image: singleAnswerIcon,
    iconClass: "icon_pink",
  },
];

const difficultyLevels = ["Easy", "Medium", "Hard"];

function ReadingHome({ onStartPractice }) {
  // ==========================================
  // CATEGORY SELECTION - INDEPENDENT PER CARD
  // All Categories is selected by default for every card.
  // ==========================================
  const [selectedCategories, setSelectedCategories] = useState({});

  // ==========================================
  // LOAD LIGHTWEIGHT READING STATISTICS
  // One RPC request; no passages or answer payloads downloaded.
  // ==========================================
  const [statistics, setStatistics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadStatistics() {
      setLoading(true);
      setErrors({});
      try {
        const rows = await getReadingStatistics();
        if (!cancelled) setStatistics(rows);
      } catch (error) {
        if (!cancelled)
          setErrors({
            reading: error.message || "Unable to load question sets.",
          });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadStatistics();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  // ==========================================
  // QUESTION TOTALS AND CATEGORY COUNTS
  // Preserve the category values used by the practice routes.
  // ==========================================
  const cards = useMemo(
    () =>
      practiceTypes.map((item) => {
        const categoryOptions = statistics
          .filter((row) => row.question_type === item.id)
          .map((row) => ({
            value: row.category,
            label: row.category,
            count: Number(row.question_count),
          }))
          .sort((a, b) => a.label.localeCompare(b.label));
        const failed = Boolean(errors.reading);
        return {
          ...item,
          totalQuestions:
            loading || failed
              ? null
              : categoryOptions.reduce((sum, option) => sum + option.count, 0),
          categoriesCount: loading || failed ? null : categoryOptions.length,
          categoryOptions,
          ready: !loading && !failed && categoryOptions.length > 0,
        };
      }),
    [statistics, loading, errors],
  );

  function selectCategory(cardId, value) {
    setSelectedCategories((previous) => ({ ...previous, [cardId]: value }));
  }

  // Aggregate counts from the existing lightweight statistics request.
  const totalQuestions =
    loading || errors.reading
      ? null
      : cards.reduce((sum, card) => sum + (card.totalQuestions ?? 0), 0);

  return (
    <div className="reading_home reading_bank_home">
      {/* ==========================================
          READING HOME HERO SECTION — LISTENING STYLE
      ========================================== */}
      <nav className="reading_bank_breadcrumb" aria-label="Breadcrumb">
        <span>Practice Tests</span>
        <i className="fa-solid fa-angle-right" aria-hidden="true" />
        <span>Reading</span>
      </nav>
      <header className="reading_bank_hero">
        <div className="reading_bank_hero_badge" aria-hidden="true">
          <i className="fa-regular fa-file-lines" />
          <span>
            <i className="fa-solid fa-repeat" />
          </span>
        </div>
        <div className="reading_bank_hero_copy">
          <h2>Real Exam Questions Bank</h2>
          <h3>
            <i className="fa-solid fa-book-open" aria-hidden="true" /> Reading
            Practice
          </h3>
          <p>Practise PTE reading questions and build your confidence.</p>
        </div>
        <div className="reading_bank_hero_art" aria-hidden="true">
          <i className="fa-solid fa-book-open" />
          <span>
            <i className="fa-regular fa-file-lines" />
            <b>
              <i className="fa-solid fa-repeat" />
            </b>
          </span>
        </div>
      </header>

      {/* Reading feature cards — informational, no navigation changes. */}
      <section
        className="reading_bank_features"
        aria-label="Reading practice features"
      >
        {[
          [
            "fa-solid fa-book-open",
            "Practise All PTE Reading Question Types",
            "Explore practice categories and build confidence.",
          ],
          [
            "fa-solid fa-gauge-high",
            "Improve Speed & Accuracy",
            "Practise with timed questions to improve your skills.",
          ],
          [
            "fa-regular fa-lightbulb",
            "Smart Learning Tips",
            "Grammar, vocabulary and illustrated guides.",
          ],
          [
            "fa-solid fa-circle-play",
            "Video Tutorials",
            "Learn effective strategies through video lessons.",
          ],
        ].map(([icon, title, description]) => (
          <article className="reading_bank_feature" key={title}>
            <div className="reading_bank_feature_icon">
              <i className={icon} aria-hidden="true" />
            </div>
            <div className="reading_bank_feature_copy">
              <h4>{title}</h4>
              <p>{description}</p>
            </div>
          </article>
        ))}
      </section>

      {/* Summary strip: only show counts supported by the current RPC. */}
      <section className="reading_bank_summary" aria-label="Reading statistics">
        {[
          ["fa-solid fa-layer-group", practiceTypes.length, "Question Types"],
          [
            "fa-regular fa-file-lines",
            totalQuestions ?? "—",
            "Total Questions",
          ],
          ["fa-solid fa-repeat", "—", "Real Exam Questions"],
          ["fa-solid fa-chart-simple", "—", "Your Progress"],
        ].map(([icon, value, label]) => (
          <div className="reading_bank_summary_item" key={label}>
            <i className={icon} aria-hidden="true" />
            <div>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          </div>
        ))}
      </section>

      {/* The other Listening-style tabs need additional question metadata. */}
      <div className="reading_bank_tabs" aria-label="Question views">
        <button
          type="button"
          className="reading_bank_tab active"
          aria-pressed="true"
        >
          <i className="fa-solid fa-layer-group" aria-hidden="true" /> All
          Questions ({practiceTypes.length})
        </button>
        {[
          ["fa-regular fa-clock", "Recently Added"],
          ["fa-solid fa-repeat", "Most Repeated"],
          ["fa-regular fa-star", "Favourites"],
        ].map(([icon, label]) => (
          <button
            type="button"
            className="reading_bank_tab"
            key={label}
            disabled
            title="Not available yet"
          >
            <i className={icon} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {/* ==========================================
          READING PRACTICE CARDS
      ========================================== */}

      {loading && <p role="status">Loading question sets...</p>}
      {Object.keys(errors).length > 0 && (
        <div role="alert">
          Unable to load:{" "}
          {Object.entries(errors)
            .map(([id, message]) => `${id}: ${message}`)
            .join("; ")}{" "}
          <button type="button" onClick={() => setReload((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}
      <div className="practice_cards_grid">
        {cards.map((item) => {
          // All Categories is a virtual option, not a database category.
          // Keep actual category values unchanged for the practice route.
          const allCategoryOptions = [
            {
              value: "all",
              label: "All Categories",
              count: item.totalQuestions ?? 0,
              icon: "fa-solid fa-layer-group",
            },
            ...item.categoryOptions,
          ];

          const selectedCategory = allCategoryOptions.some(
            (option) => option.value === selectedCategories[item.id],
          )
            ? selectedCategories[item.id]
            : "all";

          return (
            <article
              key={item.id}
              className={`practice_card card_${item.iconClass}`}
            >
              {/* ==========================================
                  CARD HEADER
              ========================================== */}

              <div className="practice_card_header">
                <div className={`practice_card_icon ${item.iconClass}`}>
                  <img
                    src={item.image}
                    alt=""
                    className="practice_card_icon_image"
                  />
                </div>

                <div className="practice_card_heading">
                  <h3 className="practice_card_title">{item.title}</h3>
                  <span className="reading_type_code">{item.shortCode}</span>

                  {/* Description retained for assistive technology and compact cards. */}
                  <p className="reading_bank_sr_only">{item.description}</p>
                </div>
              </div>

              <div
                className="practice_card_difficulties"
                aria-label="Difficulty levels"
              >
                {difficultyLevels.map((level) => (
                  <span
                    key={level}
                    className={`practice_difficulty_tag ${level.toLowerCase()}`}
                  >
                    <i className="fa-solid fa-signal" aria-hidden="true" />
                    {level}
                  </span>
                ))}
              </div>

              <hr className="practice_card_divider" />

              {/* ==========================================
                  QUESTION STATISTICS
              ========================================== */}

              <div className="practice_card_stats">
                <div className="stat_item">
                  <i
                    className="fa-solid fa-layer-group stat_icon"
                    aria-hidden="true"
                  />

                  <div>
                    <p className="stat_label">Total Questions</p>

                    <p className="stat_value">{item.totalQuestions ?? "—"}</p>
                  </div>
                </div>

                <div className="stat_item stat_right">
                  <i
                    className="fa-regular fa-folder stat_icon"
                    aria-hidden="true"
                  />

                  <div>
                    <p className="stat_label">Categories</p>

                    <p className="stat_value">{item.categoriesCount ?? "—"}</p>
                  </div>
                </div>
              </div>

              {/* ==========================================
                  CATEGORY SELECTION AND START BUTTON
              ========================================== */}

              <div className="practice_card_actions">
                <div className="card_dropdown_wrap">
                  {/* ==========================================
                      REUSABLE CATEGORY DROPDOWN
                      Uses live database category list/counts.
                  ========================================== */}
                  <CategorySelect
                    value={selectedCategory}
                    onChange={(value) => selectCategory(item.id, value)}
                    categories={allCategoryOptions}
                    placeholder="All Categories"
                    ariaLabel={`Select a category for ${item.title}`}
                    disabled={!item.ready}
                  />
                </div>

                {/* ==========================================
                    START PRACTICE BUTTON
                ========================================== */}

                <button
                  type="button"
                  className="start_practice_btn"
                  disabled={!item.ready}
                  onClick={() => {
                    if (item.ready) {
                      onStartPractice?.(item.id, selectedCategory);
                    }
                  }}
                >
                  Practice Now <span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default ReadingHome;
