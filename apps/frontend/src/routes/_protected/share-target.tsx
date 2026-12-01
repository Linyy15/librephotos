/**
 * Where a phone's share sheet lands (1.6.0.42, chosen destination from 1.6.0.44).
 *
 * The sheet can only POST, so `sw.js` keeps the shared files in a cache and
 * redirects here with a GET. This page takes them back out, lets the user pick
 * the album they go into (or none for the library) and add more from the
 * gallery before starting, then hands them to the ordinary upload queue.
 */
import { Button, Group, Progress, Select, Stack, Text, TextInput } from "@mantine/core";
import { createFileRoute, Link } from "@tanstack/react-router";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetchUserAlbumsQuery } from "../../api_client/albums/hooks";
import { ContentCard } from "../../components/common/surfaces/ContentCard";
import { PageBody } from "../../components/PageBody";
import { PageHeader } from "../../components/PageHeader";
import { UPLOAD_ACCEPT } from "../../components/upload/uploadAccept";
import type { UploadAlbumTarget } from "../../components/upload/useUploadQueue";
import { useUploadQueue } from "../../components/upload/useUploadQueue";

const SHARE_CACHE = "share-target-v1";
const SHARE_REQUEST = "/share-target/files";

export const Route = createFileRoute("/_protected/share-target")({
  component: ShareTargetPage,
});

/** The little JSON the worker leaves: `{ count }`. */
function isCount(value: unknown): value is { count: number } {
  return typeof value === "object" && value !== null && typeof (value as { count?: unknown }).count === "number";
}

/** What the worker left for us: how many files, and each one as a File. */
async function takeSharedFiles(): Promise<File[]> {
  if (!("caches" in window)) {
    return [];
  }
  const cache = await caches.open(SHARE_CACHE);
  const countAnswer = await cache.match(SHARE_REQUEST);
  if (!countAnswer) {
    return [];
  }
  const answerBody: unknown = await countAnswer.json();
  const count = isCount(answerBody) ? answerBody.count : 0;
  const files: File[] = [];
  for (let index = 0; index < count; index += 1) {
    const answer = await cache.match(`${SHARE_REQUEST}/${index}`);
    if (!answer) {
      continue;
    }
    const blob = await answer.blob();
    const type = answer.headers.get("Content-Type") ?? "application/octet-stream";
    const extension = type.split("/")[1]?.split(";")[0] ?? "bin";
    files.push(new File([blob], `shared-${index + 1}.${extension}`, { type }));
  }
  // The files are consumed once: a reload does not upload them again.
  await cache.delete(SHARE_REQUEST);
  for (let index = 0; index < count; index += 1) {
    await cache.delete(`${SHARE_REQUEST}/${index}`);
  }
  return files;
}

function ShareTargetPage() {
  const { t } = useTranslation();
  const queue = useUploadQueue();
  const albums = useFetchUserAlbumsQuery();
  const [files, setFiles] = useState<File[] | null>(null);
  const [albumId, setAlbumId] = useState<string | null>(null);
  const [folder, setFolder] = useState("");
  const picker = useRef<HTMLInputElement | null>(null);

  // Once: take the files the share sheet left, and wait for the user to say where.
  useEffect(() => {
    let cancelled = false;
    void takeSharedFiles().then(shared => {
      if (!cancelled) {
        setFiles(shared);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const albumOptions = (albums.data ?? []).map(album => ({ value: String(album.id), label: album.title }));
  const album: UploadAlbumTarget | undefined =
    albumId === null
      ? undefined
      : albumOptions
          .filter(option => option.value === albumId)
          .map(option => ({ id: Number(option.value), title: option.label }))[0];

  const start = () => {
    if (files && files.length > 0) {
      queue.start(files, album, folder.trim() || undefined);
    }
  };

  const addFromGallery = (chosen: FileList | null) => {
    if (!chosen || chosen.length === 0) return;
    setFiles(previous => [...(previous ?? []), ...Array.from(chosen)]);
  };

  const done = queue.items.filter(item => item.status === "done").length;
  const failed = queue.items.filter(item => item.status === "error").length;
  const total = queue.items.length;
  const uploading = queue.isUploading || total > 0;

  return (
    <>
      <PageHeader title={t("shareTarget.title")} subtitle={t("shareTarget.subtitle")} />
      <PageBody>
        <Stack gap="md">
          <ContentCard padding="md">
            {files === null ? (
              <Text size="sm" c="dimmed">
                {t("shareTarget.reading")}
              </Text>
            ) : files.length === 0 && !uploading ? (
              <>
                <Text size="sm" c="dimmed">
                  {t("shareTarget.nothing")}
                </Text>
                <Group mt="md">
                  <Button onClick={() => picker.current?.click()}>{t("shareTarget.choose")}</Button>
                </Group>
              </>
            ) : uploading ? (
              <>
                <Text size="sm">
                  {failed > 0
                    ? t("shareTarget.uploadedSome", { done, total, failed })
                    : t("shareTarget.uploaded", { done, total })}
                </Text>
                <Progress
                  mt="sm"
                  value={total > 0 ? ((done + failed) / total) * 100 : 0}
                  size="sm"
                  color={failed > 0 ? "orange" : undefined}
                />
              </>
            ) : (
              <>
                <Text size="sm">{t("shareTarget.ready", { count: files.length })}</Text>
                <Select
                  mt="sm"
                  label={t("shareTarget.album")}
                  description={t("shareTarget.albumhint")}
                  placeholder={t("shareTarget.noalbum")}
                  data={albumOptions}
                  value={albumId}
                  onChange={setAlbumId}
                  clearable
                  searchable
                  comboboxProps={{ withinPortal: false }}
                />
                <TextInput
                  mt="sm"
                  label={t("shareTarget.folder")}
                  description={t("shareTarget.folderhint")}
                  placeholder={t("shareTarget.folderexample")}
                  value={folder}
                  onChange={event => setFolder(event.currentTarget.value)}
                />
                <Group mt="md">
                  <Button onClick={start}>{t("shareTarget.upload")}</Button>
                  <Button variant="default" onClick={() => picker.current?.click()}>
                    {t("shareTarget.choose")}
                  </Button>
                </Group>
              </>
            )}
            <Group mt="md">
              <Button component={Link} to="/" variant="subtle" size="sm">
                {t("shareTarget.tolibrary")}
              </Button>
            </Group>
          </ContentCard>
        </Stack>
        {/* The native picker: on a phone this opens the gallery, not a file browser. */}
        <input
          ref={picker}
          type="file"
          accept={Object.keys(UPLOAD_ACCEPT).join(",")}
          multiple
          hidden
          onChange={event => addFromGallery(event.currentTarget.files)}
        />
      </PageBody>
    </>
  );
}
