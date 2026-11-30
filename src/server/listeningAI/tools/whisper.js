import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const runCommand = promisify(execFile);

// ==========================================
// WHISPER CONFIGURATION
// ==========================================

const MODEL_PATH = path.join(
  os.homedir(),
  "KokoroTTS",
  "listening",
  "fib",
  "models",
  "ggml-small.en.bin",
);

// ==========================================
// CHECK WHISPER AVAILABILITY
// ==========================================

export async function checkWhisper() {
  await fs.access(MODEL_PATH);

  const { stdout, stderr } = await runCommand("ffmpeg", [
    "-h",
    "filter=whisper",
  ]);

  if (!(stdout + stderr).includes("Filter whisper")) {
    throw new Error("Whisper filter is unavailable.");
  }

  return {
    available: true,
    model: "Whisper Small English",
    modelPath: MODEL_PATH,
    processing: "Local CPU",
  };
}

// ==========================================
// READ EXISTING WHISPER TIMESTAMPS
// ==========================================

export async function readTimestamps(filePath) {
  const content = await fs.readFile(filePath, "utf8");

  // FFmpeg generates one JSON object per line.
  const records = content
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));

  return records.map((item, index) => ({
    id: index + 1,
    word: item.text.trim(),
    start: item.start / 1000,
    end: item.end / 1000,
    language: item.language || "en",
  }));
}

// ==========================================
// GENERATE NEW WORD TIMESTAMPS
// ==========================================

export async function generateTimestamps(audioPath, outputPath) {
  const input = path.resolve(audioPath);
  const output = path.resolve(outputPath);

  // Reuse an existing non-empty timestamp file.
  try {
    const existing = await readTimestamps(output);

    if (existing.length > 0) {
      return existing;
    }
  } catch {
    // Generate timestamps if the file is missing
    // or cannot be parsed.
  }

  await fs.access(input);
  await fs.access(MODEL_PATH);

  await fs.mkdir(path.dirname(output), {
    recursive: true,
  });

  // Use relative paths inside the FFmpeg filter
  // to avoid Windows drive-letter escaping issues.
  const tempDir = await fs.mkdtemp(
    path.join(path.dirname(MODEL_PATH), "whisper-"),
  );

  try {
    const relativeModel = "../ggml-small.en.bin";

    const filter = [
      `whisper=model=${relativeModel}`,
      "language=en",
      "queue=60",
      "use_gpu=false",
      "destination=result.json",
      "format=json",
      "max_len=1",
    ].join(":");

    await runCommand(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        input,
        "-af",
        filter,
        "-f",
        "null",
        "-",
      ],
      {
        cwd: tempDir,
        maxBuffer: 10 * 1024 * 1024,
      },
    );

    const resultPath = path.join(tempDir, "result.json");

    const words = await readTimestamps(resultPath);

    if (!words.length) {
      throw new Error("No timestamps generated.");
    }

    await fs.copyFile(resultPath, output);

    return words;
  } finally {
    await fs.rm(tempDir, {
      recursive: true,
      force: true,
    });
  }
}
