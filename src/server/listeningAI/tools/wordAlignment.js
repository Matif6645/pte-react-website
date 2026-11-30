// ==========================================
// MASTER LISTENING AI
// SHARED WORD ALIGNMENT ENGINE
// ==========================================

// Normalize words for comparison
function normalize(word) {
  return String(word)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

// ==========================================
// ALIGN ORIGINAL TEXT WITH WHISPER WORDS
// ==========================================

export function alignWords(transcript, whisperWords) {
  if (typeof transcript !== "string" || !transcript.trim()) {
    throw new Error("Original transcript is missing.");
  }

  if (!Array.isArray(whisperWords) || whisperWords.length === 0) {
    throw new Error("Whisper words are missing.");
  }

  const original = transcript.trim().split(/\s+/);
  const spoken = whisperWords.map((item) => item.word);

  const n = original.length;
  const m = spoken.length;

  // ==========================================
  // CREATE ALIGNMENT MATRIX
  // ==========================================

  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

  for (let i = 0; i <= n; i++) {
    dp[i][0] = i;
  }

  for (let j = 0; j <= m; j++) {
    dp[0][j] = j;
  }

  // ==========================================
  // COMPARE WORD SEQUENCES
  // ==========================================

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const same = normalize(original[i - 1]) === normalize(spoken[j - 1]);

      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (same ? 0 : 1),
      );
    }
  }

  // ==========================================
  // RECOVER WORD ALIGNMENT
  // ==========================================

  const aligned = [];
  const extraWords = [];

  let i = n;
  let j = m;

  while (i > 0 || j > 0) {
    const same =
      i > 0 && j > 0 && normalize(original[i - 1]) === normalize(spoken[j - 1]);

    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (same ? 0 : 1)) {
      const timing = whisperWords[j - 1];

      aligned.push({
        id: i,
        word: original[i - 1],
        recognizedWord: timing.word,
        start: timing.start,
        end: timing.end,
        status: same ? "matched" : "substituted",
      });

      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      aligned.push({
        id: i,
        word: original[i - 1],
        recognizedWord: null,
        start: null,
        end: null,
        status: "missing",
      });

      i--;
    } else {
      extraWords.push({
        ...whisperWords[j - 1],
        status: "extra",
      });

      j--;
    }
  }

  aligned.reverse();
  extraWords.reverse();

  // ==========================================
  // GENERATE ALIGNMENT REPORT
  // ==========================================

  const matched = aligned.filter((item) => item.status === "matched").length;

  const substituted = aligned.filter(
    (item) => item.status === "substituted",
  ).length;

  const missing = aligned.filter((item) => item.status === "missing").length;

  return {
    totalOriginalWords: n,
    totalWhisperWords: m,
    matched,
    substituted,
    missing,
    extra: extraWords.length,

    matchRate: Number(((matched / n) * 100).toFixed(2)),

    words: aligned,
    extraWords,
  };
}
