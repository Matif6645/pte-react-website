// ==========================================
// PTE SHARED WORD COUNT
// Version: 1.0.0
// ==========================================

export function countWords(text = "") {
  const cleanText = String(text ?? "").trim();

  if (!cleanText) return 0;

  const words = cleanText.match(
    /[\p{L}\p{N}]+(?:['\u2019\-][\p{L}\p{N}]+)*/gu
  );

  return words ? words.length : 0;
}