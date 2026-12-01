import { Button, Stack, Text } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";
import { VaultUnlockPanel } from "./VaultUnlockPanel";

type Props = Readonly<{
  hasPassphrase: boolean;
  unlocked: boolean;
  /** Minutes left on the grant, when it is open. */
  minutesLeft: number;
  onEnter: () => void;
  onUnlocked: (grant: string) => void;
}>;

/**
 * The door into the private space (2026-12-02): the page never drops straight
 * into the albums. With a live grant it offers "Enter" and says how long that
 * lasts; without one it asks for the passphrase, which is the same thing after
 * three minutes of no use.
 */
export function VaultEntryPanel({ hasPassphrase, unlocked, minutesLeft, onEnter, onUnlocked }: Props) {
  const { t } = useTranslation();

  if (!hasPassphrase) {
    return <VaultUnlockPanel hasPassphrase={false} onUnlocked={onUnlocked} />;
  }
  if (!unlocked) {
    return (
      <Stack gap="xs">
        <Text size="sm" c="dimmed">
          {t("vault.enterExpired")}
        </Text>
        <VaultUnlockPanel hasPassphrase onUnlocked={onUnlocked} />
      </Stack>
    );
  }
  return (
    <Stack gap="sm">
      <Text size="sm" c="dimmed">
        {t("vault.enterHint")}
      </Text>
      <Button onClick={onEnter} w="fit-content">
        {t("vault.enterButton")}
      </Button>
      <Text size="xs" c="dimmed">
        {t("vault.sessionLeft", { minutes: minutesLeft })}
      </Text>
    </Stack>
  );
}
