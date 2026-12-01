import { Alert, Button, Stack, Text, TextInput } from "@mantine/core";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSetVaultPassphraseMutation, useUnlockVaultMutation } from "../../api_client/vault/hooks";
import { PasswordInput } from "../form/PasswordInput";

/** Setting the space's passphrase for the first time, or unlocking it. */
export function VaultUnlockPanel({
  hasPassphrase,
  onUnlocked,
}: Readonly<{ hasPassphrase: boolean; onUnlocked: (grant: string) => void }>) {
  const { t } = useTranslation();
  const [passphrase, setPassphrase] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const unlock = useUnlockVaultMutation();
  const savePassphrase = useSetVaultPassphraseMutation({ reportsErrors: true });

  const submit = () => {
    setProblem(null);
    if (!hasPassphrase) {
      if (passphrase.length < 8) {
        setProblem(t("vault.passphraseTooShort"));
        return;
      }
      if (passphrase !== confirmation) {
        setProblem(t("vault.passphraseMismatch"));
        return;
      }
      savePassphrase.mutate(
        { passphrase },
        {
          onSuccess: () => onUnlocked(""),
          onError: () => setProblem(t("vault.setupFailed")),
        }
      );
      return;
    }
    unlock.mutate(passphrase, {
      onSuccess: data => {
        setPassphrase("");
        onUnlocked(data.token);
      },
      onError: () => setProblem(t("vault.wrongPassphrase")),
    });
  };

  return (
    <Stack gap="sm" maw={420}>
      {/* No title of its own: the page's header names the space, once. */}
      <Text size="sm" c="dimmed">
        {hasPassphrase ? t("vault.unlockExplanation") : t("vault.setupExplanation")}
      </Text>
      <PasswordInput
        label={hasPassphrase ? t("vault.passphrase") : t("vault.newPassphrase")}
        value={passphrase}
        onChange={event => setPassphrase(event.currentTarget.value)}
        autoComplete={hasPassphrase ? "current-password" : "new-password"}
      />
      {!hasPassphrase && (
        <PasswordInput
          label={t("vault.repeatPassphrase")}
          value={confirmation}
          onChange={event => setConfirmation(event.currentTarget.value)}
          autoComplete="new-password"
        />
      )}
      {problem && (
        <Alert color="red" title={t("vault.problem")}>
          {problem}
        </Alert>
      )}
      <Button onClick={submit} loading={unlock.isPending || savePassphrase.isPending}>
        {hasPassphrase ? t("vault.unlock") : t("vault.savePassphrase")}
      </Button>
      <Text size="xs" c="dimmed">
        {t("vault.notEncryption")}
      </Text>
    </Stack>
  );
}

/** The current passphrase, changed from inside an unlocked space. */
export function VaultChangePassphrase({ onChanged }: Readonly<{ onChanged: () => void }>) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const savePassphrase = useSetVaultPassphraseMutation({ reportsErrors: true });

  return (
    <Stack gap="xs">
      <TextInput
        label={t("vault.currentPassphrase")}
        value={current}
        onChange={event => setCurrent(event.currentTarget.value)}
        type="password"
      />
      <PasswordInput
        label={t("vault.newPassphrase")}
        value={next}
        onChange={event => setNext(event.currentTarget.value)}
        autoComplete="new-password"
      />
      <Button
        variant="light"
        loading={savePassphrase.isPending}
        onClick={() =>
          savePassphrase.mutate(
            { passphrase: next, current_passphrase: current },
            {
              onSuccess: () => {
                setCurrent("");
                setNext("");
                onChanged();
              },
            }
          )
        }
      >
        {t("vault.changePassphrase")}
      </Button>
    </Stack>
  );
}
