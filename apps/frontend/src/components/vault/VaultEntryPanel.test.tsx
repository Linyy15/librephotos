/**
 * The private space's entry page (2026-12-02): it never drops straight into the albums, and it
 * asks for the passphrase once the three minutes are up.
 */
import React from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { VaultEntryPanel } from "./VaultEntryPanel";

vi.mock("./VaultUnlockPanel", () => ({
  VaultUnlockPanel: ({ hasPassphrase }: { hasPassphrase: boolean }) => (
    <button type="button" data-passphrase={String(hasPassphrase)}>
      unlock panel
    </button>
  ),
}));

beforeAll(async () => {
  setUpMantineDom();
  await i18n.changeLanguage("en");
});

describe("the private space's entry page", () => {
  it("offers Enter, with the minutes left, while the grant is live", async () => {
    const onEnter = vi.fn<() => void>();
    const { container } = await renderInMantine(
      <VaultEntryPanel hasPassphrase minutesLeft={2} onEnter={onEnter} onUnlocked={() => {}} unlocked />
    );

    const enter = defined(Array.from(container.querySelectorAll("button")).find(b => b.textContent === "Enter"));
    enter.click();

    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("About 2 minutes left");
  });

  it("asks for the passphrase when the grant is gone", async () => {
    const { container } = await renderInMantine(
      <VaultEntryPanel hasPassphrase minutesLeft={0} onEnter={() => {}} onUnlocked={() => {}} unlocked={false} />
    );

    expect(container.textContent).toContain("three minutes ran out");
    expect(defined(container.querySelector("[data-passphrase]")).getAttribute("data-passphrase")).toBe("true");
  });

  it("starts with setting a passphrase when there is none yet", async () => {
    const { container } = await renderInMantine(
      <VaultEntryPanel
        hasPassphrase={false}
        minutesLeft={0}
        onEnter={() => {}}
        onUnlocked={() => {}}
        unlocked={false}
      />
    );

    expect(defined(container.querySelector("[data-passphrase]")).getAttribute("data-passphrase")).toBe("false");
  });
});
