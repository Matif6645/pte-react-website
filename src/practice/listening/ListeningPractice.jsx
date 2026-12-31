import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../admin/supabaseClient";
import CategorySelect from "../../components/shared/CategorySelect";
import "../shared/PracticeShared.css";
import "./ListeningPractice.css";

// UI identifiers are preserved for the existing navigation callback.
const TYPES = [
  [
    "sst",
    "listening-sst",
    "Summarize Spoken Text",
    "SST",
    "fa-file-lines",
    "#7653e3",
    "#eee7ff",
  ],
  [
    "mcma",
    "listening-mcq-multiple",
    "Multiple Choice, Multiple Answers",
    "MCMA",
    "fa-list-check",
    "#2563eb",
    "#e2efff",
  ],
  [
    "fib",
    "listening-fib",
    "Fill in the Blanks",
    "FIB",
    "fa-spell-check",
    "#059669",
    "#dff6eb",
  ],
  [
    "hcs",
    "listening-hcs",
    "Highlight Correct Summary",
    "HCS",
    "fa-file-circle-check",
    "#c66b00",
    "#fff0d5",
  ],
  [
    "mcsa",
    "listening-mcq-single",
    "Multiple Choice, Single Answer",
    "MCSA",
    "fa-list-ul",
    "#c21878",
    "#fce4f3",
  ],
  [
    "smw",
    "listening-smw",
    "Select Missing Word",
    "SMW",
    "fa-wave-square",
    "#087fa5",
    "#e0f5fc",
  ],
  [
    "hiw",
    "listening-hiw",
    "Highlight Incorrect Words",
    "HIW",
    "fa-text-slash",
    "#dc354e",
    "#ffe6e9",
  ],
  [
    "wfd",
    "listening-wfd",
    "Write From Dictation",
    "WFD",
    "fa-keyboard",
    "#6940cf",
    "#eee7ff",
  ],
];
const LEVELS = ["Easy", "Medium", "Hard"];
const format = (n) => (Number.isFinite(n) ? n.toLocaleString() : "—");
function Icon({ name }) {
  return <i className={`fa-solid ${name}`} aria-hidden="true" />;
}

export default function ListeningPractice({
  statsByType = {},
  onSelect,
  onStartPractice,
}) {
  const [statistics, setStatistics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState({});
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");

  // One metadata-only RPC, matching Reading's approach. No answer payloads.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const { data, error: rpcError } = await supabase.rpc(
          "listening_category_statistics",
        );
        if (rpcError) throw rpcError;
        if (!Array.isArray(data))
          throw new Error("Invalid statistics response.");
        if (!cancelled) setStatistics(data);
      } catch (e) {
        if (!cancelled) {
          setStatistics([]);
          setError(e.message || "Unable to load listening statistics.");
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

  // Preserve actual database category values and aggregate counts independently.
  const cards = useMemo(
    () =>
      TYPES.map(([id, type, title, short, icon, accent, tint]) => {
        const counts = new Map();
        let total = 0;
        for (const row of statistics) {
          if (row.question_type !== type) continue;
          const count = Number(row.question_count);
          if (!Number.isSafeInteger(count) || count < 0) continue;
          total += count;
          if (
            typeof row.category === "string" &&
            row.category.trim() &&
            row.category.toLowerCase() !== "all"
          ) {
            counts.set(row.category, (counts.get(row.category) || 0) + count);
          }
        }
        const categories = [...counts]
          .map(([value, count]) => ({ value, label: value, count }))
          .sort((a, b) => a.label.localeCompare(b.label));
        return {
          id,
          type,
          title,
          short,
          icon,
          accent,
          tint,
          total: loading || error ? null : total,
          categories,
          ready: !loading && !error && total > 0,
        };
      }),
    [statistics, loading, error],
  );

  const sum = (field) =>
    TYPES.every(([id]) => Number.isFinite(statsByType[id]?.[field]))
      ? TYPES.reduce((n, [id]) => n + statsByType[id][field], 0)
      : null;
  const total =
    loading || error ? null : cards.reduce((n, c) => n + c.total, 0);
  const real = sum("real"),
    completed = sum("completed");
  const overall =
    total > 0 && completed !== null
      ? `${Math.max(0, Math.min(100, Math.round((completed / total) * 100)))}%`
      : null;
  const tabs = [
    ["all", "All Questions (8)", "fa-layer-group"],
    ["recent", "Recently Added", "fa-clock"],
    ["repeated", "Most Repeated", "fa-repeat"],
    ["favourites", "Favourites", "fa-star"],
  ];
  const visible =
    filter === "all"
      ? cards
      : cards
          .filter((c) => statsByType[c.id]?.[filter] > 0)
          .sort(
            (a, b) => statsByType[b.id][filter] - statsByType[a.id][filter],
          );

  function start(card, category) {
    // New callback follows Reading's signature. Legacy callback keeps its
    // original first two arguments and receives category as a third argument.
    if (onStartPractice) onStartPractice(card.type, category);
    else if (onSelect) onSelect(card.id, filter, category);
    else setNotice("Listening navigation is not connected yet.");
  }

  return (
    <section className="lp-page">
      <header className="lp-hero">
        <div className="lp-brand-icon">
          <Icon name="fa-file-lines" />
          <span>
            <Icon name="fa-repeat" />
          </span>
        </div>
        <div className="lp-hero-copy">
          <h1>Real Exam Questions Bank</h1>
          <h2>
            <Icon name="fa-headphones" /> Listening Practice
          </h2>
          <p>Practise PTE listening questions and build your confidence.</p>
        </div>
        <div className="lp-hero-art" aria-hidden="true">
          <Icon name="fa-headphones" />
          <div className="lp-art-paper">
            <Icon name="fa-file-lines" />
            <span>
              <Icon name="fa-repeat" />
            </span>
          </div>
        </div>
      </header>
      <section className="lp-features" aria-label="Listening practice features">
        {[
          [
            "fa-headphones",
            "Practise All Listening Question Types",
            "Explore question categories and build confidence.",
          ],
          [
            "fa-gauge-high",
            "Improve Speed & Accuracy",
            "Practise listening and answer recognition.",
          ],
          [
            "fa-lightbulb",
            "Smart Learning Tips",
            "Review grammar, spelling and vocabulary feedback.",
          ],
          [
            "fa-volume-high",
            "Audio Practice",
            "Listen to recordings and practise comprehension.",
          ],
        ].map(([icon, title, description]) => (
          <article key={title}>
            <Icon name={icon} />
            <div>
              <h4>{title}</h4>
              <p>{description}</p>
            </div>
          </article>
        ))}
      </section>
      <div className="lp-stats">
        {[
          ["fa-layer-group", 8, "Question Types"],
          ["fa-file-lines", total, "Total Questions"],
          ["fa-repeat", real, "Real Exam Questions"],
          ["fa-chart-simple", overall, "Your Progress"],
        ].map(([icon, value, label]) => (
          <div className="lp-stat" key={label}>
            <Icon name={icon} />
            <div>
              <strong>
                {typeof value === "string" ? value : format(value)}
              </strong>
              <span>{label}</span>
            </div>
          </div>
        ))}
      </div>
      <nav className="lp-tabs" aria-label="Listening question filters">
        {tabs.map(([id, label, icon]) => (
          <button
            type="button"
            key={id}
            disabled={
              id !== "all" &&
              !TYPES.every(([key]) => Number.isFinite(statsByType[key]?.[id]))
            }
            aria-pressed={filter === id}
            className={filter === id ? "lp-active" : ""}
            onClick={() => {
              setFilter(id);
              setNotice("");
            }}
          >
            <Icon name={icon} />
            {label}
          </button>
        ))}
      </nav>
      {loading && (
        <p className="lp-notice" role="status">
          Loading question sets...
        </p>
      )}
      {error && (
        <div className="lp-notice" role="alert">
          Unable to load question sets: {error}{" "}
          <button type="button" onClick={() => setReload((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}
      {notice && (
        <p className="lp-notice" role="status">
          {notice}
        </p>
      )}
      <div className="lp-grid">
        {visible.map((card) => {
          const options = [
            {
              value: "all",
              label: "All Categories",
              count: card.total ?? 0,
              icon: "fa-solid fa-layer-group",
            },
            ...card.categories,
          ];
          const category = options.some(
            (o) => o.value === selectedCategories[card.id],
          )
            ? selectedCategories[card.id]
            : "all";
          return (
            <article
              className="lp-card"
              key={card.id}
              style={{ "--lp-accent": card.accent, "--lp-tint": card.tint }}
            >
              <div className="lp-card-top">
                <div className="lp-question-icon">
                  <Icon name={card.icon} />
                </div>
                <div>
                  <h3>{card.title}</h3>
                  <span className="lp-short">{card.short}</span>
                </div>
              </div>
              <div className="lp-difficulties" aria-label="Difficulty levels">
                {LEVELS.map((level) => (
                  <span
                    key={level}
                    className={`lp-difficulty ${level.toLowerCase()}`}
                  >
                    <Icon name="fa-signal" />
                    {level}
                  </span>
                ))}
              </div>
              <div className="lp-count">
                <Icon name="fa-layer-group" />
                <strong>{format(card.total)}</strong> Total Questions
              </div>
              <div className="lp-count">
                <Icon name="fa-folder" />
                <strong>
                  {format(card.total === null ? null : card.categories.length)}
                </strong>{" "}
                Categories
              </div>
              <div className="lp-card-actions">
                <div className="card_dropdown_wrap">
                  <CategorySelect
                    value={category}
                    onChange={(value) =>
                      setSelectedCategories((prev) => ({
                        ...prev,
                        [card.id]: value,
                      }))
                    }
                    categories={options}
                    placeholder="All Categories"
                    ariaLabel={`Select a category for ${card.title}`}
                    disabled={!card.ready}
                  />
                </div>
                <button
                  className="lp-practice"
                  type="button"
                  disabled={!card.ready}
                  onClick={() => start(card, category)}
                >
                  Practice Now <Icon name="fa-arrow-right" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!visible.length && (
        <p className="lp-notice">No matching question types.</p>
      )}
    </section>
  );
}
