import type { ParseKeys } from "i18next";
import i18n from "../i18n";
import { SERVER_ERROR_KEYS } from "./servererror_keys.generated";

const KEYS = SERVER_ERROR_KEYS as Partial<Record<string, ParseKeys>>;

/**
 * Translate a backend error's human message for the Simplified-Chinese build.
 *
 * The backend raises user-visible rejections with a machine `code` (and a hard
 * coded English message); a few plain `PermissionDenied("...")` calls carry no
 * code. Either way the English text is what the API client stores in
 * `serverMessage` and what the toasts show verbatim. This maps the code (or the
 * exact message, as a fallback) to an i18n key and returns the translated line.
 *
 * It only acts when the resolved language is `zh_Hans`: every other locale,
 * including the English the tests run under, keeps the server's own bytes, so
 * nothing outside the Chinese build changes shape.
 */
export function translateServerMessage(serverCode: string | null, serverMessage: string | null): string | null {
  if (i18n.resolvedLanguage !== "zh_Hans") return serverMessage;
  const key = (serverCode && KEYS[serverCode]) || (serverMessage && KEYS[serverMessage]);
  if (!key) return serverMessage;
  const translated = i18n.t(key);
  // i18next returns the key itself when a translation is missing; never show that.
  return translated === key ? serverMessage : String(translated);
}
