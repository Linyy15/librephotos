/**
 * Where a phone's share sheet lands (1.6.0.42).
 *
 * The sheet can only POST, so `sw.js` keeps the shared files in a cache and
 * redirects here with a GET. This page takes them back out, hands them to the
 * ordinary upload queue, and shows how the upload is going. Nothing else: no
 * picking, no folders, because the user already picked them in the gallery.
 */
import { Button, Card, Group, Progress, Stack, Text } from "@mantine/core";
import { createFileRoute, Link } from "@tanstack/react-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageBody } from "../../components/PageBody";
import { PageHeader } from "../../components/PageHeader";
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
  for (let index = 0; index < (count ?? 0); index += 1) {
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
  for (let index = 0; index < (count ?? 0); index += 1) {
    await cache.delete(`${SHARE_REQUEST}/${index}`);
  }
  return files;
}

function ShareTargetPage() {
  const { t } = useTranslation();
  const queue = useUploadQueue();
  const [shared, setShared] = useState<number | null>(null);
  const [starting, setStarting] = useState(true);

  // Once: take the files and start uploading them.
  useEffect(() => {
    let cancelled = false;
    void takeSharedFiles().then(files => {
      if (cancelled) {
        return;
      }
      setShared(files.length);
      setStarting(false);
      if (files.length > 0) {
        queue.start(files);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one run, on mount
  }, []);

  const done = queue.items.filter(item => item.status === "done").length;
  const failed = queue.items.filter(item => item.status === "error").length;

  return (
    <>
      <PageHeader title={t("shareTarget.title")} subtitle={t("shareTarget.subtitle")} />
      <PageBody>
        <Stack gap="md">
          <Card withBorder padding="md">
            {shared === null || starting ? (
              <Text size="sm" c="dimmed">
                {t("shareTarget.reading")}
              </Text>
            ) : shared === 0 ? (
              <Text size="sm" c="dimmed">
                {t("shareTarget.nothing")}
              </Text>
            ) : (
              <>
                <Text size="sm">
                  {failed > 0
                    ? t("shareTarget.uploadedSome", { done, total: shared, failed })
                    : t("shareTarget.uploaded", { done, total: shared })}
                </Text>
                <Progress
                  mt="sm"
                  value={shared > 0 ? ((done + failed) / shared) * 100 : 0}
                  size="sm"
                  color={failed > 0 ? "orange" : undefined}
                />
              </>
            )}
            <Group mt="md">
              <Button component={Link} to="/" variant="default" size="sm">
                {t("shareTarget.tolibrary")}
              </Button>
            </Group>
          </Card>
        </Stack>
      </PageBody>
    </>
  );
}
