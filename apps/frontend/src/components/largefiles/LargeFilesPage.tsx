import type { LargeFile } from "@librephotos/api-client";
import { Anchor, Button, Center, Group, SegmentedControl, Stack, Switch, Table } from "@mantine/core";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLargeFilesQuery, type LargeFileOrder } from "../../api_client/largeFiles/hooks";
import { EmptyState } from "../common/EmptyState";
import { ErrorState } from "../common/ErrorState";
import { MediaThumbnail } from "../common/MediaThumbnail";
import { PageLoader } from "../common/PageLoader";
import { PageHeader } from "../PageHeader";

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

/** The Largest files view: the library by size, length or date, one page at a time. */
export function LargeFilesPage() {
  const { t } = useTranslation();
  const [order, setOrder] = useState<LargeFileOrder>("size");
  const [desc, setDesc] = useState(true);
  const [videosOnly, setVideosOnly] = useState(false);
  const query = useLargeFilesQuery(order, desc, videosOnly);
  const rows: LargeFile[] = (query.data?.pages ?? []).flatMap(page => page.results);

  return (
    <Stack gap="md">
      <PageHeader
        title={t("largefiles.title")}
        subtitle={t("largefiles.subtitle")}
        actions={
          <Group gap="xs">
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
        }
      />

      {query.isPending ? (
        <PageLoader />
      ) : query.isError ? (
        <ErrorState failure={{ onRetry: () => void query.refetch(), retrying: query.isFetching }} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("largefiles.empty")} description={t("largefiles.emptyDescription")} />
      ) : (
        <>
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
                  <Table.Td>{row.exif_timestamp ? row.exif_timestamp.slice(0, 10) : "—"}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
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
