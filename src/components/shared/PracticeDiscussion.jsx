
import ReadingDiscussion from "../../practice/reading/ReadingDiscussion.jsx";
import "./PracticeDiscussion.css";

// ==========================================
// SHARED PRACTICE DISCUSSION
//
// Reuses the existing working discussion,
// student scores and personal scores.
//
// Do not duplicate Supabase logic here.
// ==========================================

export default function PracticeDiscussion({
  questionId,
  questionType,
  questionTitle,
  attemptRefreshKey = 0,
  studentScore = null,
  studentScores = [],
  posts,
  onAskTeacher,
}) {
  // Every question must have its own ID and type.
  if (questionId == null || !questionType) {
    return null;
  }

  return (
    <div className="shared_practice_discussion">
      <ReadingDiscussion
        key={`${questionType}-${questionId}`}
        questionId={questionId}
        questionType={questionType}
        questionTitle={questionTitle}
        attemptRefreshKey={attemptRefreshKey}
        studentScore={studentScore}
        studentScores={studentScores}
        posts={posts}
        onAskTeacher={onAskTeacher}
      />
    </div>
  );
}
