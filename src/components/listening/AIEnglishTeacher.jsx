import { useState } from "react";
import "./AiEvaluationResultSST.css";

// ==========================================
// INTERACTIVE CORRECTION PRACTICE
// ==========================================

function CorrectionPractice({ item, answer }) {

  const [typed, setTyped] = useState("");

  const [checked, setChecked] = useState(false);

  const exact = typed.trim() === item.correction;

  const left = answer.slice(
    Math.max(0, item.offset - 70),
    item.offset,
  );

  const right = answer.slice(
    item.endOffset,
    item.endOffset + 70,
  );

  return (
    <div className="pte-sst-language__suggestions">

      <h5>Practise this correction</h5>

      <p>
        {item.offset > 70 ? "..." : ""}
        {left}
        <strong> ___ </strong>
        {right}
        {item.endOffset + 70 < answer.length ? "..." : ""}
      </p>

      <input
        aria-label={"Correction for " + item.original}
        autoComplete="off"
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value);
          setChecked(false);
        }}
        placeholder="Type the correct word"
        style={{
          width: "100%",
          margin: "10px 0",
          padding: 8,
          border: "1px solid #c9b3ed",
          borderRadius: 8,
        }}
      />

      <button
        type="button"
        disabled={!typed.trim()}
        onClick={() => setChecked(true)}
      >
        Check answer
      </button>

      {checked && (
        <p
          role="status"
          style={{
            marginTop: 8,
            color: exact ? "#147c43" : "#ba2747",
          }}
        >
          {exact
            ? "Correct!"
            : "Try again. Review the correction above."}
        </p>
      )}

    </div>
  );
}

// ==========================================
// PERSONALISED AI ENGLISH TEACHER
// ==========================================

export default function AIEnglishTeacher({
  state,
  studentAnswer,
}) {

  if (!state) return null;

  const answer = String(
    state.answer ?? studentAnswer ?? ""
  ).trim();

  const data = state.data;

  const corrections = Array.isArray(
    data?.supportedCorrections
  )
    ? data.supportedCorrections.filter(
        (item) =>
          typeof item?.original === "string" &&
          item.original.length > 0 &&
          typeof item.correction === "string" &&
          item.correction.trim() &&
          Number.isInteger(item.offset) &&
          item.offset >= 0 &&
          item.endOffset ===
            item.offset + item.original.length &&
          answer.slice(
            item.offset,
            item.endOffset,
          ) === item.original
      )
    : [];

  const categories = [
    "grammar",
    "spelling",
    "vocabulary",
    "punctuation",
  ];

  return (
    <section
      className="pte-sst-language"
      aria-label="Personalised AI English Teacher"
    >

      <header className="pte-sst-language__heading">
        <h3>Personalised AI English Teacher</h3>
      </header>

      <div style={{ padding: 16 }}>

        <p>
          Experimental learning feedback.
          Your existing practice score is unchanged.
        </p>

        {state.loading && (
          <p role="status">
            Checking your grammar and spelling...
          </p>
        )}

        {state.error && (
          <p role="alert">{state.error}</p>
        )}

        {data && (
          <>
            <p>
              <strong>{corrections.length}</strong>
              {" "}supported corrections.
            </p>

            {data.status !== "provisional" && (
              <p>
                Analysis is incomplete or requires review.
              </p>
            )}

            {!!data.uncertainCorrections && (
              <p>
                {data.uncertainCorrections} suggestions
                need review and are not shown as errors.
              </p>
            )}

            {!corrections.length && (
              <p>
                No supported corrections were found.
                This does not guarantee error-free English.
              </p>
            )}

            <div className="pte-sst-language__grid">

              {categories.map((category) => {

                const items = corrections.filter(
                  (item) => item.category === category
                );

                if (!items.length) return null;

                return (
                  <article
                    key={category}
                    className={
                      "pte-sst-language__card " +
                      "pte-sst-language__card--" +
                      (
                        category === "punctuation"
                          ? "grammar"
                          : category
                      )
                    }
                  >

                    <div className="pte-sst-language__title">
                      <h4>
                        {category[0].toUpperCase() +
                          category.slice(1)}
                      </h4>
                    </div>

                    {items.map((item, i) => (

                      <div
                        key={
                          item.offset +
                          "-" +
                          item.correction +
                          "-" +
                          i
                        }
                      >

                        <div className="pte-sst-language__table">

                          <div className="pte-sst-language__table-head">
                            <span>Original</span>
                            <span>Correction</span>
                          </div>

                          <div className="pte-sst-language__table-row">

                            <span className="pte-sst-language__incorrect">
                              {item.original}
                            </span>

                            <span className="pte-sst-language__correct">
                              {item.correction}
                            </span>

                          </div>

                        </div>

                        <p
                          style={{
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          {item.explanation ||
                            "Review the suggested correction in context."}
                        </p>

                        <CorrectionPractice
                          item={item}
                          answer={answer}
                        />

                      </div>

                    ))}

                  </article>
                );
              })}

            </div>
          </>
        )}

      </div>

    </section>
  );
}
