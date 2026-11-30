/**
 * 数据库备份卡（1.6.0.60）。
 *
 * 整个库的相册、人脸名字、评分、说明都在这一个 SQLite 文件里；这张卡显示最近的备份、
 * 让你随时点「立即备份」，并说明每天会自动备份一次（打开这张卡即注册每日任务）。
 */
import { Button, Group, Stack, Table, Text, TextInput } from "@mantine/core";
import { IconDatabaseExport } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  useBackupDatabaseMutation,
  useDatabaseBackupsQuery,
  useExportDatabaseBackupMutation,
} from "../../api_client/admin/hooks";
import { useCurrentUserSelfDetailsQuery } from "../../api_client/user/hooks/useCurrentUserSelfDetailsQuery";
import { notification } from "../../service/notifications";
import { formatPhotoDateTime } from "../../util/dateUtils";
import { PageLoader } from "../common/PageLoader";
import { SettingsCard } from "./SettingsCard";

/** How a backup's size reads on the card. */
function size(mb: number): string {
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.max(1, Math.round(mb))} MB`;
}

export function DatabaseBackupCard() {
  const { t } = useTranslation();
  const user = useCurrentUserSelfDetailsQuery();
  const backups = useDatabaseBackupsQuery();
  const run = useBackupDatabaseMutation();
  const exportBackup = useExportDatabaseBackupMutation();
  const [exportDir, setExportDir] = React.useState("");

  if (user.data?.is_superuser !== true) {
    return null;
  }
  if (backups.isLoading) {
    return (
      <SettingsCard>
        <PageLoader />
      </SettingsCard>
    );
  }
  const rows = backups.data?.backups ?? [];
  return (
    <SettingsCard>
      <Stack gap="sm">
        <Text fw={600}>{t("settings.databasebackup")}</Text>
        <Text size="sm" c="dimmed">
          {t("settings.databasebackupdescription")}
        </Text>
        {rows.length === 0 ? (
          <Text size="sm">{t("settings.databasebackupnone")}</Text>
        ) : (
          <Table striped withTableBorder fz="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t("settings.databasebackupwhen")}</Table.Th>
                <Table.Th>{t("settings.databasebackupsize")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map(row => (
                <Table.Tr key={row.name}>
                  <Table.Td>{formatPhotoDateTime(row.created_at)}</Table.Td>
                  <Table.Td>{size(row.size_bytes / (1024 * 1024))}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
        <Group>
          <Button
            leftSection={<IconDatabaseExport size={16} />}
            loading={run.isPending}
            onClick={() =>
              run.mutate(undefined, {
                onSuccess: answer => notification.success(answer.message || t("settings.databasebackupran")),
              })
            }
          >
            {t("settings.databasebackupbutton")}
          </Button>
        </Group>
        <Group gap="xs" align="flex-end">
          <TextInput
            label={t("databasebackup.exportlabel")}
            description={t("databasebackup.exporthint")}
            placeholder="D:\\备份"
            value={exportDir}
            onChange={event => setExportDir(event.currentTarget.value)}
            flex={1}
          />
          <Button
            variant="light"
            loading={exportBackup.isPending}
            onClick={() => exportBackup.mutate(exportDir.trim())}
          >
            {t("databasebackup.exportbutton")}
          </Button>
        </Group>
      </Stack>
    </SettingsCard>
  );
}
