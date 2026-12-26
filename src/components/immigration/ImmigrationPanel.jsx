import { useState } from "react";
import EnglishExamSelector, {
  ENGLISH_EXAMS,
} from "./EnglishExamSelector";
import "./Immigration.css";

const TABS = [
  { id: "exams", name: "English Exam Scores", icon: "graduation-cap" },
  { id: "visas", name: "Visa Requirements", icon: "passport" },
  { id: "news", name: "Immigration Updates", icon: "newspaper" },
];

const VISAS = [
  { id: "189", name: "Skilled Independent", category: "Skilled" },
  { id: "190", name: "Skilled Nominated", category: "Skilled" },
  { id: "491", name: "Skilled Work Regional", category: "Skilled" },
  { id: "500", name: "Student Visa", category: "Student" },
  { id: "485", name: "Temporary Graduate", category: "Graduate" },
  { id: "482", name: "Skills in Demand", category: "Employment" },
  { id: "186", name: "Employer Nomination Scheme", category: "Employment" },
  { id: "494", name: "Skilled Employer Sponsored Regional", category: "Employment" },
  { id: "820", name: "Partner Visa", category: "Family" },
  { id: "801", name: "Partner Visa Permanent", category: "Family" },
  { id: "309", name: "Partner Visa Offshore", category: "Family" },
  { id: "100", name: "Partner Migrant Visa", category: "Family" },
  { id: "600", name: "Visitor Visa", category: "Visitor" },
  { id: "417", name: "Working Holiday", category: "Working Holiday" },
  { id: "462", name: "Work and Holiday", category: "Working Holiday" },
];

const OFFICIAL_URL =
  "https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language";

const VISA_URL =
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing";

export default function ImmigrationPanel({ children }) {
  const [tab, setTab] = useState("exams");
  const [exam, setExam] = useState("pte");
  const [search, setSearch] = useState("");

  const selectedExam = ENGLISH_EXAMS.find(
    (item) => item.id === exam
  );

  const filteredVisas = VISAS.filter((visa) =>
    `${visa.id} ${visa.name} ${visa.category}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <div className="imm-hub">
      <div className="imm-control-panel">
        <div className="imm-heading">
          <span className="imm-eyebrow">
            AUSTRALIAN IMMIGRATION INFORMATION
          </span>

          <h2>
            English Language Requirements
            <span> for Australian Visas</span>
          </h2>

          <p>
            Compare English exams, explore visa subclasses
            and discover immigration policy updates.
          </p>

          <div className="imm-status">
            <i className="fa-solid fa-circle-info" />
            Live monitoring not connected yet
          </div>
        </div>

        <div className="imm-tabs">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              className={`imm-tab ${
                tab === item.id ? "active" : ""
              }`}
              onClick={() => setTab(item.id)}
            >
              <i className={`fa-solid fa-${item.icon}`} />
              {item.name}
            </button>
          ))}
        </div>

        {tab === "exams" && (
          <>
            <h3>Select your English exam</h3>

            <EnglishExamSelector
              selected={exam}
              onSelect={setExam}
            />

            {exam !== "pte" && (
              <div className="imm-empty">
                <i className="fa-solid fa-graduation-cap" />
                <h3>{selectedExam?.name}</h3>
                <p>
                  Score requirements are awaiting official
                  verification and database integration.
                </p>
                <a
                  href={OFFICIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Check official English requirements
                </a>
              </div>
            )}
          </>
        )}

        {tab === "visas" && (
          <div className="imm-visa-section">
            <h3>Explore Australian visas</h3>

            <p className="imm-description">
              Initial visa directory. Individual English
              requirements will be added after verification.
            </p>

            <input
              className="imm-search"
              type="search"
              aria-label="Search Australian visas"
              placeholder="Search visa name or subclass..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            <div className="imm-visa-grid">
              {filteredVisas.map((visa) => (
                <article
                  key={visa.id}
                  className="imm-visa-card"
                >
                  <span className="imm-visa-number">
                    Subclass {visa.id}
                  </span>
                  <h4>{visa.name}</h4>
                  <p>{visa.category}</p>
                  <small>
                    English requirements pending verification
                  </small>
                </article>
              ))}
            </div>

            {filteredVisas.length === 0 && (
              <p>No matching visas found.</p>
            )}

            <a
              className="imm-source-link"
              href={VISA_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              View official Australian visa directory
            </a>
          </div>
        )}

        {tab === "news" && (
          <div className="imm-empty">
            <i className="fa-solid fa-newspaper" />
            <h3>Immigration Update Centre</h3>
            <p>
              Verified immigration updates will appear here
              after the monitoring and approval system
              is connected.
            </p>

            <div className="imm-news-categories">
              {[
                "English test requirements",
                "Migration legislation",
                "Visa eligibility",
                "Visa application fees",
                "Occupation lists",
                "State nomination",
              ].map((category) => (
                <span key={category}>{category}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {tab === "exams" && exam === "pte" && children}
    </div>
  );
}