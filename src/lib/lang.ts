import type { Lang, LocalizedText } from '@/lib/types';

export function pickText(text: LocalizedText, lang: Lang): string {
  return text[lang] || text.en;
}
