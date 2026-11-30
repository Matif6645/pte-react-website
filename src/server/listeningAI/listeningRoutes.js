import { createClient } from "@supabase/supabase-js";
import masterListeningAI from "./masterListeningAI.js";
import { normalizeQuestionType } from "./taskRouter.js";

// ==========================================
// MASTER LISTENING AI
// EXPRESS API ROUTES
// ==========================================

// ==========================================
// SUPABASE SERVER CONNECTION
// Service role key must remain on the server.
// ==========================================

let supabaseAdmin = null;

function getSupabaseAdmin() {
  if (!supabaseAdmin) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      throw new Error("Supabase server configuration is missing.");
    }

    supabaseAdmin = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return supabaseAdmin;
}

// ==========================================
// REGISTER LISTENING API ROUTES
// ==========================================

export function registerListeningRoutes(app) {
  // ========================================
  // 1. ENGINE STATUS
  // GET /api/listening/status
  // ========================================

  app.get("/api/listening/status", async (req, res) => {
    try {
      const status = await masterListeningAI.getEngineStatus();

      // Do not expose internal model paths or errors
      // to the frontend.
      return res.json({
        ...status,
        whisper: {
          available: status.whisper?.available ?? false,
          model: status.whisper?.model ?? null,
          processing: status.whisper?.processing ?? null,
        },
      });
    } catch (error) {
      console.error("Listening engine status error:", error);

      return res.status(500).json({
        error: "Unable to check listening engine.",
      });
    }
  });

  // ========================================
  // 2. SUPPORTED QUESTION TYPES
  // GET /api/listening/question-types
  // ========================================

  app.get("/api/listening/question-types", (req, res) => {
    return res.json({
      engine: masterListeningAI.name,
      version: masterListeningAI.version,

      questionTypes: masterListeningAI.getSupportedQuestionTypes(),
    });
  });

  // ========================================
  // 3. LOCAL EVALUATION TEST ENDPOINT
  // POST /api/listening/test-evaluate
  //
  // Development testing only.
  // Production answers will come from Supabase.
  // ========================================

  app.post("/api/listening/test-evaluate", async (req, res) => {
    // Explicitly enable local development tests
    if (
      process.env.ENABLE_LISTENING_TEST_API !== "true" ||
      process.env.NODE_ENV === "production"
    ) {
      return res.status(404).json({
        error: "Endpoint unavailable.",
      });
    }

    // Restrict test requests to localhost
    const remoteAddress = req.socket.remoteAddress;

    const localAddresses = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];

    if (!localAddresses.includes(remoteAddress)) {
      return res.status(403).json({
        error: "Local testing only.",
      });
    }

    try {
      const { questionType, questionId = null, data } = req.body || {};

      // Validate question type
      const type = normalizeQuestionType(questionType);

      if (type !== "listening-wfd" && type !== "listening-fib") {
        return res.status(400).json({
          error: "Only WFD and FIB are currently supported.",
        });
      }

      // Validate evaluation data
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({
          error: "Evaluation data is required.",
        });
      }

      // ====================================
      // WFD VALIDATION
      // ====================================

      if (type === "listening-wfd") {
        if (
          typeof data.correctSentence !== "string" ||
          !data.correctSentence.trim() ||
          data.correctSentence.length > 1000
        ) {
          return res.status(400).json({
            error: "A valid correct sentence is required.",
          });
        }

        if (
          typeof data.studentSentence !== "string" ||
          data.studentSentence.length > 1000
        ) {
          return res.status(400).json({
            error: "A valid student sentence is required.",
          });
        }
      }

      // ====================================
      // FIB VALIDATION
      // ====================================

      if (type === "listening-fib") {
        if (
          !Array.isArray(data.correctAnswers) ||
          data.correctAnswers.length === 0 ||
          data.correctAnswers.length > 50 ||
          data.correctAnswers.some(
            (answer) =>
              typeof answer !== "string" ||
              !answer.trim() ||
              answer.length > 100,
          )
        ) {
          return res.status(400).json({
            error: "Valid correct answers are required.",
          });
        }

        if (
          !Array.isArray(data.studentAnswers) ||
          data.studentAnswers.length > data.correctAnswers.length ||
          data.studentAnswers.some(
            (answer) => typeof answer !== "string" || answer.length > 100,
          )
        ) {
          return res.status(400).json({
            error: "Valid student answers are required.",
          });
        }
      }

      // ====================================
      // EXECUTE MASTER LISTENING AI
      // ====================================

      const result = await masterListeningAI.evaluateStudentAnswer({
        questionType: type,
        questionId,
        data,
      });

      // Return evaluation to client
      return res.json({
        success: true,
        ...result,

        scoringMethod: "local",
        tokenUsage: 0,
      });
    } catch (error) {
      console.error("Master Listening AI evaluation error:", error);

      return res.status(500).json({
        success: false,
        error: "Listening evaluation failed.",
      });
    }
  });

  // ========================================
  // 4. AUTHENTICATED STUDENT EVALUATION
  // POST /api/listening/evaluate
  //
  // Correct answers are retrieved directly
  // from the dedicated Supabase table.
  //
  // Currently supports WFD.
  // Other question types will be added later.
  // ========================================

  app.post("/api/listening/evaluate", async (req, res) => {
    try {
      // Prevent caching of student evaluation results
      res.set("Cache-Control", "no-store");

      // ====================================
      // 4.1 AUTHENTICATE STUDENT
      // ====================================

      const authorization = req.headers.authorization || "";

      const token = authorization.match(/^Bearer\s+(\S+)$/i)?.[1];

      if (!token) {
        return res.status(401).json({
          success: false,
          error: "Please log in first.",
        });
      }

      const supabase = getSupabaseAdmin();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser(token);

      if (authError || !user) {
        return res.status(401).json({
          success: false,
          error: "Invalid or expired session.",
        });
      }

      // ====================================
      // 4.2 VALIDATE STUDENT REQUEST
      // ====================================

      const { questionType, questionId, studentSentence } = req.body || {};

      const type = normalizeQuestionType(questionType);

      // WFD is the first database-connected evaluator
      if (type !== "listening-wfd") {
        return res.status(400).json({
          success: false,
          error: "Only WFD is currently supported.",
        });
      }

      // Validate database question ID
      if (!Number.isSafeInteger(questionId) || questionId <= 0) {
        return res.status(400).json({
          success: false,
          error: "A valid question ID is required.",
        });
      }

      // Validate student answer
      // Empty answers are allowed and receive zero marks.
      if (
        typeof studentSentence !== "string" ||
        studentSentence.length > 1000
      ) {
        return res.status(400).json({
          success: false,
          error: "A valid student sentence is required.",
        });
      }

      // ====================================
      // 4.3 RETRIEVE QUESTION FROM SUPABASE
      //
      // UPDATED:
      // Use the dedicated WFD table containing
      // all 1,377 Write From Dictation questions.
      //
      // The question ID must match the ID
      // from listening_write_from_dictation.
      // ====================================

      const { data: question, error: questionError } = await supabase
        .from("listening_write_from_dictation")
        .select("id, title, correct_answer")
        .eq("id", questionId)
        .maybeSingle();

      // Handle database errors
      if (questionError) {
        throw questionError;
      }

      // Handle missing questions
      if (!question) {
        return res.status(404).json({
          success: false,
          error: "WFD question not found.",
        });
      }

      // ====================================
      // 4.4 RETRIEVE ORIGINAL CORRECT SENTENCE
      //
      // UPDATED:
      // The dedicated WFD table stores answers
      // in the correct_answer database column.
      //
      // Never trust a correct answer supplied
      // by the frontend.
      // ====================================

      const correctSentence = question.correct_answer;

      // Validate the stored correct sentence
      if (
        typeof correctSentence !== "string" ||
        !correctSentence.trim() ||
        correctSentence.length > 1000
      ) {
        return res.status(422).json({
          success: false,
          error: "Question answer is not configured correctly.",
        });
      }

      // ====================================
      // 4.5 EXECUTE MASTER LISTENING AI
      //
      // Local evaluation:
      // - Correct words
      // - Incorrect words
      // - Missing words
      // - Extra words
      // - Accuracy
      // - Score
      //
      // No OpenAI API calls.
      // ====================================

      const result = await masterListeningAI.evaluateStudentAnswer({
        questionType: type,
        questionId: question.id,

        data: {
          correctSentence,
          studentSentence,
        },
      });

      // ====================================
      // 4.6 RETURN STUDENT EVALUATION
      // ====================================

      return res.json({
        success: true,
        ...result,

        questionTitle: question.title,

        scoringMethod: "local",
        tokenUsage: 0,
      });
    } catch (error) {
      console.error("Student listening evaluation error:", error);

      return res.status(500).json({
        success: false,
        error: "Unable to evaluate student answer.",
      });
    }
  });
}
