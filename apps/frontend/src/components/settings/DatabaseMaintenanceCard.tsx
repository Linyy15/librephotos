import { Button, Group, Stack, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import React from "react";
import { useTranslation } from "react-i18next";
import { useMaintenanceReportQuery, useVacuumMutation } from "../../api_client/photos/hooks/useMaintenance";
import { useFormatLocale } from "../../hooks/useFormatLocale";
import { notification } from "../../service/notifications";
import { formatFileSize } from "../../util/fileSize";
import { DisabledReason } from "../common/DisabledReason";
import { ConfirmModal } from "../modals/ConfirmModal";
import { SettingsCard } from "./SettingsCard";

/**
 * The database file grows as rows are deleted, because SQLite keeps the freed pages (2026-12-03).
 * This shows how much of it is wasted and rewrites the file on request; it is refused while
 * anything is queued, so the card says that rather than letting the click fail.
 */
export function DatabaseMaintenanceCard() {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  const report = useMaintenanceReportQuery();
  const vacuum = useVacuumMutation();
  const [confirmOpen, { open: openConfirm, close: closeConfirm }] = useDisclosure(false);
  const data = report.data;
  const busy = data !== undefined && !data.queue_idle;
  const size = data === undefined ? "" : formatFileSize(data.file_bytes, locale);

  const confirm = () => {
    vacuum.mutate(undefined, {
      onSuccess: result => {
        notification.success(t("maintenance.done", { saved: formatFileSize(result.saved_bytes, locale) }));
        closeConfirm();
      },
    });
  };

  return (
    <SettingsCard>
      <Stack gap="sm">
        <Text fw={600}>{t("maintenance.title")}</Text>
        <Text size="sm" c="dimmed">
          {t("maintenance.description")}
        </Text>

        {data === undefined ? (
          <Text size="sm">{t("maintenance.loading")}</Text>
        ) : (
          <>
            <Text size="sm">{t("maintenance.size", { size, free: formatFileSize(data.free_bytes, locale) })}</Text>
            <Text size="sm" c={data.free_ratio >= 0.3 ? "orange" : "dimmed"}>
              {t("maintenance.reclaimable", { percent: Math.round(data.free_ratio * 100) })}
            </Text>
            {data.last_vacuum_at !== null && (
              <Text size="xs" c="dimmed">
                {t("maintenance.last", { when: data.last_vacuum_at })}
              </Text>
            )}
            <Group>
              <DisabledReason reason={busy ? t("maintenance.busy") : false} position="right">
                <Button variant="default" loading={vacuum.isPending} onClick={openConfirm}>
                  {t("maintenance.button")}
                </Button>
              </DisabledReason>
            </Group>
          </>
        )}
      </Stack>

      <ConfirmModal
        opened={confirmOpen}
        onClose={closeConfirm}
        onConfirm={confirm}
        title={t("maintenance.confirmTitle")}
        message={t("maintenance.confirm", { size })}
        confirmLabel={t("maintenance.button")}
      />
    </SettingsCard>
  );
}
