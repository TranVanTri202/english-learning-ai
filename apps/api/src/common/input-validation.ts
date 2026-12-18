import { BadRequestException } from "@nestjs/common";

const VIETNAMESE_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const KEYBOARD_MASH_RE =
  /(asdf|qwer|zxcv|hjkl|yuio|fghj|vbnm|tyui|dfgh|cvbn|jklm|sdfg|wert|xcvb)/i;

export function isPlausibleTopicPrompt(raw: string): boolean {
  const s = raw.trim();
  if (s.length < 2 || s.length > 240) return false;
  const letters = s.match(/\p{L}/gu) ?? [];
  if (letters.length < 2) return false;
  if (/(.)\1{3,}/i.test(s)) return false;
  if (KEYBOARD_MASH_RE.test(s)) return false;
  if (!VIETNAMESE_DIACRITIC_RE.test(s)) {
    const tokens = s.split(/\s+/).filter((t) => /[a-zA-Z]{2,}/.test(t));
    if (tokens.length === 0) return false;
    const hasReadableToken = tokens.some((tok) => {
      const alpha = tok.replace(/[^a-zA-Z]/g, "");
      if (alpha.length <= 3) return true;
      return /[aeiouy]/i.test(alpha) && !/[bcdfghjklmnpqrstvwxz]{5,}/i.test(alpha);
    });
    if (!hasReadableToken) return false;
  }
  return true;
}

export function assertValidTopicPrompt(raw: string, customMessage?: string): string {
  const trimmed = raw.trim();
  if (!isPlausibleTopicPrompt(trimmed)) {
    throw new BadRequestException(
      customMessage ??
        "Nội dung chủ đề chưa rõ nghĩa. Vui lòng nhập chủ đề cụ thể (bằng tiếng Việt hoặc tiếng Anh).",
    );
  }
  return trimmed;
}
