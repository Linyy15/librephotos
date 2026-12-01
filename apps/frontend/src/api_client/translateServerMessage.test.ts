/**
 * translateServerMessage turns a backend error into Chinese only under zh_Hans,
 * by the machine `code` first and the exact message second. Every other locale
 * keeps the server's bytes, so English assertions and upstream behaviour are unchanged.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../i18n";
import { translateServerMessage } from "./translateServerMessage";

beforeEach(() => {
  // The unit test's i18n only has English loaded; add the merged Simplified
  // Chinese bundle so t() resolves the servererrors keys.
  return i18n.changeLanguage("zh_Hans");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("translateServerMessage", () => {
  it("keeps the server's text in English", async () => {
    await i18n.changeLanguage("en");
    expect(translateServerMessage("vault_passphrase_wrong", "The passphrase is wrong.")).toBe(
      "The passphrase is wrong."
    );
  });

  it("keeps the server's text in another locale", () => {
    vi.spyOn(i18n, "resolvedLanguage", "get").mockReturnValue("de");
    expect(translateServerMessage("vault_passphrase_wrong", "The passphrase is wrong.")).toBe(
      "The passphrase is wrong."
    );
  });

  it("translates by serverCode in zh_Hans", () => {
    vi.spyOn(i18n, "resolvedLanguage", "get").mockReturnValue("zh_Hans");
    expect(translateServerMessage("scan_running", "A scan is already running.")).toBe("扫描已在运行。");
  });

  it("translates by exact message when there is no code", () => {
    vi.spyOn(i18n, "resolvedLanguage", "get").mockReturnValue("zh_Hans");
    expect(translateServerMessage(null, "Scan directory does not exist")).toBe("扫描目录不存在。");
  });

  it("passes an unknown message through", () => {
    vi.spyOn(i18n, "resolvedLanguage", "get").mockReturnValue("zh_Hans");
    expect(translateServerMessage("brand_new_code", "A brand new failure")).toBe("A brand new failure");
  });

  it("passes null through", () => {
    vi.spyOn(i18n, "resolvedLanguage", "get").mockReturnValue("zh_Hans");
    expect(translateServerMessage(null, null)).toBeNull();
  });
});
