export const ENGLISH_EXAMS = [
  { id: "pte", name: "PTE Academic" },
  { id: "ielts", name: "IELTS" },
  { id: "toefl", name: "TOEFL iBT" },
  { id: "oet", name: "OET" },
  { id: "cambridge", name: "Cambridge C1 Advanced" },
  { id: "celpip", name: "CELPIP General" },
  { id: "languagecert", name: "LANGUAGECERT Academic" },
  { id: "met", name: "Michigan English Test" },
];

export default function EnglishExamSelector({
  selected,
  onSelect,
}) {
  return (
    <div className="imm-exam-selector">
      {ENGLISH_EXAMS.map((exam) => (
        <button
          key={exam.id}
          type="button"
          aria-pressed={selected === exam.id}
          className={`imm-exam-button ${
            selected === exam.id ? "active" : ""
          }`}
          onClick={() => onSelect(exam.id)}
        >
          {exam.name}
        </button>
      ))}
    </div>
  );
}