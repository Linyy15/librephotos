import { Button, Stack } from "@mantine/core";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLockVaultMutation, useVaultStatusQuery } from "../../api_client/vault/hooks";
import { PageLoader } from "../common/PageLoader";
import { PageHeader } from "../PageHeader";
import { VaultBrowser } from "./VaultBrowser";
import { VaultUnlockPanel } from "./VaultUnlockPanel";

/**
 * The private space page. The grant lives in this component's state only, so
 * leaving the page or reloading it locks the space again; "Lock" also tells the
 * server to drop the grant.
 *
 * The page's title is the header's, once: the panels under it say what the
 * space is doing (set a passphrase, unlock, the albums), never repeat it.
 */
export function VaultPage() {
  const { t } = useTranslation();
  const [grant, setGrant] = useState("");
  const status = useVaultStatusQuery(grant, true);
  const lock = useLockVaultMutation();
  const unlocked = Boolean(grant) && status.data?.unlocked === true;

  const lockNow = () => {
    lock.mutate(undefined, { onSettled: () => setGrant("") });
  };

  return (
    <Stack gap="md">
      <PageHeader
        title={t("vault.title")}
        actions={
          unlocked ? (
            <Button variant="default" onClick={lockNow}>
              {t("vault.lock")}
            </Button>
          ) : undefined
        }
      />
      {status.isLoading ? (
        <PageLoader />
      ) : unlocked ? (
        <VaultBrowser grant={grant} onLock={lockNow} />
      ) : (
        <VaultUnlockPanel hasPassphrase={status.data?.has_passphrase ?? false} onUnlocked={setGrant} />
      )}
    </Stack>
  );
}
