/**
 * The classifier's English words, in the reader's language (1.6.0.54).
 *
 * Collections of "things" are named by the tagging model, so the library holds
 * "beach", "street art", "christmas" and shows them as they were stored: English
 * words in an otherwise Chinese app. These are display names only: the album's
 * stored title, its links and its search words never change.
 *
 * ONE DICT, TWO FILES: this map (the JSON beside it) and the backend's
 * ``api/albums/labels.py`` are written together (from
 * ``_source/.local-build/generate-label-maps.py``) and must hold the same words:
 * the web shows the label, the backend names the album, and a word one of them
 * lacks shows English while the other shows Chinese.
 */
import zh from "./categoryLabels.zh.json";

const ZH: Record<string, string> = zh;

/** The label as a card shows it, in Simplified Chinese when the word is known. */
export function categoryLabel(label: string, locale: string): string {
  const trimmed = label.trim();
  if (locale.toLowerCase().startsWith("zh")) {
    const chinese = ZH[trimmed.toLocaleLowerCase()];
    if (chinese !== undefined) {
      return chinese;
    }
  }
  return trimmed.charAt(0).toLocaleUpperCase() + trimmed.slice(1);
}
