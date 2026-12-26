import { useState } from "react";
import VisaRequirements from "../../components/immigration/VisaRequirements";
import ImmigrationNews from "../../components/immigration/ImmigrationNews";
import "./PTEVisaRequirements.css";

// Official Department of Home Affairs requirements for PTE Academic tests
// taken on or after 7 August 2025. Each score is a component minimum;
// no overall score is prescribed for these four English levels.
// Sources were checked on 24 December 2026.
const ENGLISH_URL =
  "https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language";

const POINTS_URL =
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491/points-table";

const SKILLS = [
  { key: "speaking", label: "Speaking", icon: "microphone", color: "#8240db" },
  { key: "writing", label: "Writing", icon: "pen", color: "#d21658" },
  { key: "reading", label: "Reading", icon: "book-open", color: "#a96b00" },
  { key: "listening", label: "Listening", icon: "headphones", color: "#135cba" },
];

const LEVELS = [
  {
    id: "superior",
    name: "Superior English",
    icon: "award",
    speaking: 88, writing: 85, reading: 70, listening: 69,
    points: "20 points",
    url: ENGLISH_URL + "/superior-english",
  },
  {
    id: "proficient",
    name: "Proficient English",
    icon: "star",
    speaking: 76, writing: 69, reading: 59, listening: 58,
    points: "10 points",
    url: ENGLISH_URL + "/proficient-english",
  },
  {
    id: "competent",
    name: "Competent English",
    icon: "check-circle",
    speaking: 54, writing: 51, reading: 48, listening: 47,
    points: "0 points",
    url: ENGLISH_URL + "/competent-english",
  },
  {
    id: "vocational",
    name: "Vocational English",
    icon: "briefcase",
    speaking: 24, writing: 29, reading: 36, listening: 33,
    points: "Not applicable",
    url: ENGLISH_URL + "/vocational-english",
  },
];

function Icon({ name }) {
  return <i className={`fa-solid fa-${name}`} aria-hidden="true" />;
}

function LevelLink({ level }) {
  return (
    <a className="pte-vr__level" href={level.url} target="_blank" rel="noopener noreferrer">
      <span className="pte-vr__level-icon"><Icon name={level.icon} /></span>
      <span>{level.name}</span>
    </a>
  );
}

function Points({ level }) {
  return <span className="pte-vr__points">{level.points}</span>;
}

const EXAMS = [
  ["pte", "PTE Academic"],
  ["ielts", "IELTS"],
  ["toefl", "TOEFL iBT"],
  ["oet", "OET"],
  ["cambridge", "Cambridge C1 Advanced"],
  ["celpip", "CELPIP General"],
  ["languagecert", "LANGUAGECERT Academic"],
  ["met", "Michigan English Test"],
];

const TABS = [
  ["scores", "English Exams", "graduation-cap"],
  ["visas", "Visa Requirements", "passport"],
  ["news", "Immigration News", "newspaper"],
];

export default function PTEVisaRequirements({
  officialUrl = ENGLISH_URL,
}) {
  const [activeTab, setActiveTab] = useState("scores");
  const [selectedExam, setSelectedExam] = useState("pte");

  const isPTE = selectedExam === "pte";

  const examName = EXAMS.find(
    ([id]) => id === selectedExam
  )?.[1];

  const displayLevels = isPTE
    ? LEVELS
    : LEVELS.map((level) => ({
        ...level,
        speaking: "—",
        writing: "—",
        reading: "—",
        listening: "—",
      }));
  return (
    <section
      className="pte-v3__section pte-v3__container pte-v3__visa-section pte-vr"
      id="visa"
      aria-labelledby="pte-v3-visa-title"
    >
      <div className="pte-vr__panel">
        <header className="pte-vr__header">
          <span className="pte-vr__brand-icon" aria-hidden="true"><Icon name="passport" /></span>
          <div className="pte-vr__intro">
            <h2 id="pte-v3-visa-title">English Language Requirements <span>for Australian visas</span></h2>
            <p>
              Compare English examination scores, visa requirements
              and Australian immigration updates.
            </p>
          </div>
          {activeTab === "scores" && (
            <div className="pte-vr__effective">
              <Icon name="calendar-days" />
              <div>
                <span>
                  {isPTE ? "Tests taken from" : "Score information"}
                </span>
                <strong>
                  {isPTE ? "7 August 2025" : "Pending verification"}
                </strong>
              </div>
            </div>
          )}
        </header>

        <div
          className="pte-vr__main-tabs"
          role="group"
          aria-label="Immigration information"
        >
          {TABS.map(([id, name, icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              className={`pte-vr__main-tab ${
                activeTab === id ? "is-active" : ""
              }`}
              onClick={() => setActiveTab(id)}
            >
              <Icon name={icon} />
              {name}
            </button>
          ))}
        </div>

        {activeTab === "visas" && <VisaRequirements />}

        {activeTab === "news" && <ImmigrationNews />}

        {activeTab === "scores" && (
          <>
            <div className="pte-vr__exam-selector">
              <div className="pte-vr__field-label">
                <Icon name="graduation-cap" />
                Select your English examination
              </div>

              <div
                className="pte-vr__exam-options"
                role="group"
                aria-label="English examination"
              >
                {EXAMS.map(([id, name]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selectedExam === id}
                    className={`pte-vr__exam-button ${
                      selectedExam === id ? "is-active" : ""
                    }`}
                    onClick={() => setSelectedExam(id)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="pte-vr__exam-caption"
              aria-live="polite"
            >
              <strong>{examName}</strong>
              <span>
                {isPTE
                  ? "Component minimum scores"
                  : "Awaiting verified scores"}
              </span>
            </div>

        <div className="pte-vr__desktop">
          <table aria-label={`${examName} component minimum scores and skilled migration English points`}>
            <thead>
              <tr>
                <th rowSpan={2} scope="col">English level</th>
                <th colSpan={4} scope="colgroup">Minimum score in each test component</th>
                <th rowSpan={2} scope="col">Skilled migration<br />English points</th>
              </tr>
              <tr>
                {SKILLS.map((skill) => (
                  <th key={skill.key} scope="col"><Icon name={skill.icon} /> {skill.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayLevels.map((level) => (
                <tr className={`pte-vr__row pte-vr--${level.id}`} key={level.id}>
                  <th scope="row"><LevelLink level={level} /></th>
                  {SKILLS.map((skill) => <td key={skill.key}>{level[skill.key]}</td>)}
                  <td><Points level={level} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pte-vr__mobile">
          {displayLevels.map((level) => (
            <article key={level.id} className={`pte-vr__mobile-card pte-vr--${level.id}`}>
              <div className="pte-vr__mobile-top">
                <LevelLink level={level} /><Points level={level} />
              </div>
              <dl className="pte-vr__mobile-scores">
                {SKILLS.map((skill) => (
                  <div key={skill.key}>
                    <dt><Icon name={skill.icon} /> {skill.label}</dt>
                    <dd>{level[skill.key]}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>

        <div className="pte-vr__important">
          <Icon name="circle-info" />
          <div>
            <strong>Important</strong>
            <p>
              {isPTE
                ? "Meet the minimum in all four skills. Home Affairs does not specify an overall PTE minimum for these four English levels. Points apply only to eligible points-tested skilled visas; Vocational English is not a points-table category."
                : "Scores for this examination are awaiting verification. A dash means the score has not been populated. Points relate to eligible points-tested skilled visas and are not confirmation of exam acceptance."}
            </p>
            <p>Visa-specific requirements and test validity periods can differ.</p>
          </div>
          <div className="pte-vr__skill-icons" aria-hidden="true">
            {SKILLS.map((skill) => (
              <span style={{ backgroundColor: skill.color }} key={skill.key}><Icon name={skill.icon} /></span>
            ))}
          </div>
        </div>

                  </>
        )}

        <div className="pte-vr__source">
          <span className="pte-vr__source-icon"><Icon name="shield-halved" /></span>
          <div className="pte-vr__source-text">
            <strong>Official source: Department of Home Affairs</strong>
            <p>Check the requirements for your visa before applying.</p>
            <a href={POINTS_URL} target="_blank" rel="noopener noreferrer">Skilled visa points table</a>
          </div>
          <a className="pte-vr__official" href={officialUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="arrow-up-right-from-square" /> View official requirements
          </a>
        </div>
      </div>
    </section>
  );
}