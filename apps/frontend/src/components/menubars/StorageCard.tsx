import type { LibraryDisk, StorageStats } from "@librephotos/api-client";
import { Loader, Progress, Text } from "@mantine/core";
import { IconCloud as Cloud } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useLibraryDiskUsageQuery } from "../../api_client/folders/hooks";
import { useFetchStorageStatsQuery } from "../../api_client/server";
import { useFormatLocale } from "../../hooks/useFormatLocale";
import { formatFileSize } from "../../util/fileSize";
import classes from "./SideMenuNarrow.module.css";

/**
 * The storage card at the bottom of the sidebar: one row per disk the library lives on, with the
 * real capacity of the photo disk. A disk that cannot be read now — a removable drive that is
 * unplugged — greys out with a hint instead of numbers. Before a scan directory is set, the card
 * falls back to the server's own data disk, as it read it before.
 */
export function StorageCard(): React.JSX.Element {
  const { data: usage, isLoading } = useLibraryDiskUsageQuery();
  const { data: storageStats, isLoading: statsLoading } = useFetchStorageStatsQuery();
  const disks = usage?.disks ?? [];

  return (
    <div className={classes.storage}>
      <StorageCardTitle />
      {isLoading && <Loader size="xs" />}
      {!isLoading && disks.length === 0 && <ServerStorageRow loading={statsLoading} stats={storageStats} />}
      {!isLoading && disks.map(disk => <DiskRow key={disk.path} disk={disk} />)}
    </div>
  );
}

function StorageCardTitle(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <Text size="sm" fw={500} className={classes.storage_title}>
      <Cloud size={18} stroke={1.75} aria-hidden />
      {t("storage")}
    </Text>
  );
}

/** The card's row before a scan directory is set: the disk the server's own data lives on. */
function ServerStorageRow({ loading, stats }: { loading: boolean; stats: StorageStats | undefined }) {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  if (loading) {
    return <Loader size="xs" />;
  }
  if (!stats) {
    return null;
  }
  const percent = stats.total_storage > 0 ? (stats.used_storage / stats.total_storage) * 100 : 0;
  return (
    <>
      <Progress
        size="sm"
        value={percent}
        // Warn before the disk fills up and scans or uploads start failing.
        color={percent >= 90 ? "red" : percent >= 75 ? "orange" : undefined}
        aria-label={t("storage")}
      />
      <Text size="xs" c="dimmed">
        {t("storagetooltip", {
          usedstorage: formatFileSize(stats.used_storage, locale),
          totalstorage: formatFileSize(stats.total_storage, locale),
        })}
      </Text>
    </>
  );
}

/** One disk of the library, with its real numbers while it can be read. */
function DiskRow({ disk }: { disk: LibraryDisk }) {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  const total = disk.total_storage;
  const used = disk.used_storage;
  const name = t("storagedisk", { label: disk.volume });
  if (!disk.available || total === null || used === null || total <= 0) {
    // The numbers would lie: the disk cannot be read right now.
    return (
      <div className={classes.storage_disk}>
        <Text size="xs" fw={500} c="dimmed">
          {name}
        </Text>
        <Text size="xs" c="dimmed">
          {t("storageunavailable")}
        </Text>
      </div>
    );
  }
  const percent = (used / total) * 100;
  return (
    <div className={classes.storage_disk}>
      <Text size="xs" fw={500}>
        {name}
      </Text>
      <Progress
        size="sm"
        value={percent}
        // Warn before the disk fills up and scans or uploads start failing.
        color={percent >= 90 ? "red" : percent >= 75 ? "orange" : undefined}
        aria-label={name}
      />
      <Text size="xs" c="dimmed">
        {t("storagetooltip", {
          usedstorage: formatFileSize(used, locale),
          totalstorage: formatFileSize(total, locale),
        })}
      </Text>
    </div>
  );
}
