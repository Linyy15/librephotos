import { Alert, Button, Group, Text } from "@mantine/core";
import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useScanPhotosMutation } from "../../api_client/jobs/hooks/useScanPhotosMutation";
import { useOwnLibraryFoldersPolling } from "../../api_client/user/hooks/useOwnLibraryFoldersPolling";
import classes from "./LibraryOfflineBanner.module.css";

/**
 * Says a folder of the library cannot be read right now — a removable disk that is unplugged, a
 * network share that dropped — and offers to scan again once it is back (#123).
 *
 * The scan already leaves such a folder out and does not flag its photos missing
 * (api/directory_watcher/missing_guard.py), so nothing was lost; what was missing is the user
 * being told. The folders are checked every 15 s, so plugging the disk back in clears this
 * without a reload. Nothing shows while every folder can be read.
 */
export function LibraryOfflineBanner(): React.JSX.Element | null {
  const { t } = useTranslation();
  const { data } = useOwnLibraryFoldersPolling();
  const scan = useScanPhotosMutation();
  const offline = (data?.folders ?? []).filter(folder => !folder.available);
  if (offline.length === 0) {
    return null;
  }
  return (
    <Alert
      variant="light"
      color="red"
      className={classes.banner}
      icon={<IconAlertTriangle size={20} />}
      title={t("library.offline.title")}
      data-testid="library-offline-banner"
    >
      <Group justify="space-between" gap="sm" wrap="wrap">
        <Text size="sm">
          {t("library.offline.text", {
            // The folder the user picked, not the server's full path: the last part says enough.
            folders: offline.map(folder => folder.path).join(", "),
            count: offline.length,
          })}
        </Text>
        <Button
          size="xs"
          variant="light"
          color="red"
          leftSection={<IconRefresh size={14} />}
          loading={scan.isPending}
          onClick={() => scan.mutate()}
        >
          {t("library.offline.rescan")}
        </Button>
      </Group>
    </Alert>
  );
}
