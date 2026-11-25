import type { LargeFile } from "@librephotos/api-client";
import {
  Anchor,
  Button,
  Center,
  Group,
  SegmentedControl,
  Stack,
  Switch,
  Table,
  Text,
  useMantineTheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLargeFilesQuery, type LargeFileOrder } from "../../api_client/largeFiles/hooks";
import { EmptyState } from "../common/EmptyState";
import { ErrorState } from "../common/ErrorState";
import { MediaThumbnail } from "../common/MediaThumbnail";
import { PageLoader } from "../common/PageLoader";
import { PageHeader } from "../PageHeader";
import classes from "./LargeFilesPage.module.css";

function formatSize(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

function formatLength(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "—";
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  return `${hours ? `${hours}:` : ""}${String(minutes).padStart(hours ? 2 : 1, "0")}:${String(rest).padStart(2, "0")}`;
}

/**
 * The time the row shows: the capture time when the file carried one, else the
 * file's own modification time, else when it was imported, with the source
 * named so a fallback does not pass for a capture date (1.6.0.24).
 */
function formatTime(row: LargeFile, labels: { modified: string; added: string }): string {
  if (!row.time) return "—";
  const date = row.time.slice(0, 10);
  if (row.time_source === "exif") return date;
  const label = row.time_source === "modified" ? labels.modified : labels.added;
  return `${date} (${label})`;
}

/** The largest files view: the library by size, length or date, one page at a time. */
export function LargeFilesPage() {
  const { t } = useTranslation();
  const theme = useMantineTheme();
  const timeLabels = { modified: t("largefiles.modifiedTime"), added: t("largefiles.addedTime") };
  const [order, setOrder] = useState<LargeFileOrder>("size");
  const [desc, setDesc] = useState(true);
  const [videosOnly, setVideosOnly] = useState(false);
  const query = useLargeFilesQuery(order, desc, videosOnly);
  const rows: LargeFile[] = (query.data?.pages ?? []).flatMap(page => page.results);
  // The header keeps its actions on the title's row, so on a phone the three
  // filters move under the title and wrap instead of overflowing it.
  const isPhone = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`, undefined, {
    getInitialValueInEffect: false,
  });
  const controls = (
    <Group gap="xs" wrap={isPhone ? "wrap" : "nowrap"}>
      <SegmentedControl
        size="xs"
        value={order}
        onChange={value => setOrder(value as LargeFileOrder)}
        data={[
          { value: "size", label: t("largefiles.bySize") },
          { value: "video_length", label: t("largefiles.byLength") },
          { value: "exif_timestamp", label: t("largefiles.byDate") },
        ]}
      />
      <Button variant="default" size="xs" onClick={() => setDesc(!desc)}>
        {desc ? t("largefiles.descending") : t("largefiles.ascending")}
      </Button>
      <Switch
        size="xs"
        checked={videosOnly}
        onChange={event => setVideosOnly(event.currentTarget.checked)}
        label={t("largefiles.videosOnly")}
      />
    </Group>
  );

  return (
    <Stack gap="md">
      <PageHeader
        title={t("largefiles.title")}
        subtitle={t("largefiles.subtitle")}
        actions={isPhone ? undefined : controls}
        below={isPhone ? controls : undefined}
      />

      {query.isPending ? (
        <PageLoader />
      ) : query.isError ? (
        <ErrorState failure={{ onRetry: () => void query.refetch(), retrying: query.isFetching }} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("largefiles.empty")} description={t("largefiles.emptyDescription")} />
      ) : (
        <>
          {isPhone ? (
            // A five-column table does not fit a phone: one row per file, the
            // meta line carrying the three columns. Bounded by the page size.
            <Stack gap={0}>
              {rows.map(row => (
                <Group key={row.id} wrap="nowrap" gap="sm" py={8} className={classes.row}>
                  <MediaThumbnail imageHash={row.image_hash} size={40} video={row.video} />
                  <div className={classes.rowText}>
                    <Anchor href={`/photo/${row.id}`} size="sm" truncate="end">
                      {row.name || row.image_hash}
                    </Anchor>
                    <Text size="xs" c="dimmed" truncate="end">
                      {[
                        formatSize(row.size),
                        row.video ? formatLength(row.video_length) : null,
                        row.time ? formatTime(row, timeLabels) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </div>
                </Group>
              ))}
            </Stack>
          ) : (
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th />
                  <Table.Th>{t("largefiles.name")}</Table.Th>
                  <Table.Th>{t("largefiles.size")}</Table.Th>
                  <Table.Th>{t("largefiles.length")}</Table.Th>
                  <Table.Th>{t("largefiles.taken")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows.map(row => (
                  <Table.Tr key={row.id}>
                    <Table.Td>
                      <MediaThumbnail imageHash={row.image_hash} size={40} video={row.video} />
                    </Table.Td>
                    <Table.Td>
                      <Anchor href={`/photo/${row.id}`} size="sm">
                        {row.name || row.image_hash}
                      </Anchor>
                    </Table.Td>
                    <Table.Td>{formatSize(row.size)}</Table.Td>
                    <Table.Td>{row.video ? formatLength(row.video_length) : "—"}</Table.Td>
                    <Table.Td>{formatTime(row, timeLabels)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
          {query.hasNextPage && (
            <Center>
              <Button variant="light" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
                {t("largefiles.more")}
              </Button>
            </Center>
          )}
        </>
      )}
    </Stack>
  );
}
