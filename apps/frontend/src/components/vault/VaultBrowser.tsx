import type { VaultItem } from "@librephotos/api-client";
import { Alert, Button, Divider, FileButton, Group, SimpleGrid, Stack, Text, TextInput } from "@mantine/core";
import { IconLock as Lock, IconTrash as Trash, IconUpload as Upload } from "@tabler/icons-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useCreateVaultAlbumMutation,
  useDeleteVaultAlbumMutation,
  useDeleteVaultItemMutation,
  useUploadVaultItemsMutation,
  useVaultAlbumsQuery,
  useVaultItemsQuery,
} from "../../api_client/vault/hooks";
import { ConfirmPopover } from "../sharing/ConfirmPopover";
import { VaultItemTile } from "./VaultItemTile";
import { VaultChangePassphrase } from "./VaultUnlockPanel";
import { VaultViewer } from "./VaultViewer";

/**
 * The unlocked space (1.6.0.27): its albums along the top with "All" first, the
 * items as stills, a viewer that steps through them, uploads of several files
 * at once and deletes that take the bytes with them. Only the stills load for
 * the grid; the viewer streams a file from its signed address.
 */
export function VaultBrowser({ grant, onLock }: Readonly<{ grant: string; onLock: () => void }>) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  // null is the "All" view: every album's items together.
  const [selected, setSelected] = useState<number | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const albums = useVaultAlbumsQuery(grant);
  const items = useVaultItemsQuery(selected, grant);
  const createAlbum = useCreateVaultAlbumMutation(grant, { reportsErrors: true });
  const upload = useUploadVaultItemsMutation(selected ?? 0, grant, { reportsErrors: true });
  const deleteItem = useDeleteVaultItemMutation(grant, { reportsErrors: true });
  const deleteAlbum = useDeleteVaultAlbumMutation(grant, { reportsErrors: true });

  const albumList = albums.data ?? [];
  const itemList = items.data ?? [];
  const selectedAlbum = albumList.find(album => album.id === selected);
  const total = albumList.reduce((sum, album) => sum + album.item_count, 0);

  /** Delete the item on screen, then stay on the item that takes its place. */
  const deleteViewed = (item: VaultItem) => {
    deleteItem.mutate(item.id, {
      onSuccess: () => {
        const remaining = itemList.length - 1;
        setViewerIndex(remaining === 0 ? null : Math.min(viewerIndex ?? 0, remaining - 1));
      },
    });
  };

  const removeAlbum = () => {
    if (selected === null) return;
    deleteAlbum.mutate(selected, {
      onSuccess: () => {
        setSelected(null);
        setViewerIndex(null);
      },
    });
  };

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        {t("vault.unlockedExplanation")}
      </Text>

      <Group align="end" gap="xs">
        <TextInput
          label={t("vault.newAlbum")}
          value={title}
          onChange={event => setTitle(event.currentTarget.value)}
          placeholder={t("vault.albumName")}
        />
        <Button
          loading={createAlbum.isPending}
          onClick={() =>
            createAlbum.mutate(title, {
              onSuccess: album => {
                setTitle("");
                setSelected(album.id);
              },
            })
          }
        >
          {t("vault.createAlbum")}
        </Button>
      </Group>

      <Group gap="xs" wrap="wrap">
        <Button
          variant={selected === null ? "filled" : "light"}
          size="compact-md"
          leftSection={<Lock size={16} />}
          onClick={() => {
            setSelected(null);
            setViewerIndex(null);
          }}
        >
          {t("vault.all")} ({total})
        </Button>
        {albumList.map(album => (
          <Button
            key={album.id}
            variant={selected === album.id ? "filled" : "light"}
            size="compact-md"
            onClick={() => {
              setSelected(album.id);
              setViewerIndex(null);
            }}
          >
            {album.title} ({album.item_count})
          </Button>
        ))}
        {albumList.length === 0 && (
          <Text size="sm" c="dimmed">
            {t("vault.noAlbums")}
          </Text>
        )}
      </Group>

      <Divider />

      <Group justify="space-between" gap="xs" wrap="wrap">
        <Text fw={600}>{selectedAlbum ? selectedAlbum.title : t("vault.all")}</Text>
        <Group gap="xs" wrap="nowrap">
          {selected !== null ? (
            <>
              <FileButton
                onChange={files => {
                  const list = (files ?? []).filter(file => file !== null);
                  if (list.length > 0) upload.mutate(list);
                }}
                accept="image/*,video/*"
                multiple
              >
                {props => (
                  <Button {...props} leftSection={<Upload size={16} />} loading={upload.isPending}>
                    {t("vault.uploadFiles")}
                  </Button>
                )}
              </FileButton>
              <ConfirmPopover
                message={t("vault.deleteAlbumBody", { title: selectedAlbum?.title ?? "" })}
                confirmLabel={t("delete")}
                color="red"
                tooltip={t("vault.deleteAlbum")}
                onConfirm={removeAlbum}
              >
                <Button
                  variant="default"
                  color="red"
                  leftSection={<Trash size={16} />}
                  loading={deleteAlbum.isPending}
                  aria-label={t("vault.deleteAlbum")}
                >
                  {t("vault.deleteAlbum")}
                </Button>
              </ConfirmPopover>
            </>
          ) : (
            <Text size="sm" c="dimmed">
              {t("vault.pickAlbumFirst")}
            </Text>
          )}
        </Group>
      </Group>

      {upload.isSuccess ? (
        <Alert color="green" variant="light">
          {t("vault.uploadedCount", { count: upload.data })}
        </Alert>
      ) : null}

      {items.isPending ? (
        <Text size="sm" c="dimmed">
          {t("vault.loading")}
        </Text>
      ) : itemList.length === 0 ? (
        <Text size="sm" c="dimmed">
          {selected === null ? t("vault.emptySpace") : t("vault.emptyAlbum")}
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
          {itemList.map((item, index) => (
            <VaultItemTile key={item.id} item={item} onOpen={() => setViewerIndex(index)} />
          ))}
        </SimpleGrid>
      )}

      {viewerIndex !== null && itemList[viewerIndex] ? (
        <VaultViewer
          items={itemList}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onIndex={setViewerIndex}
          onDelete={deleteViewed}
          deleting={deleteItem.isPending}
        />
      ) : null}

      <Divider mt="xl" />
      <VaultChangePassphrase onChanged={onLock} />
    </Stack>
  );
}
