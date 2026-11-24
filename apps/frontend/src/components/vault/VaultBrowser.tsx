import { Button, Divider, FileButton, Group, SimpleGrid, Stack, Text, TextInput, Title } from "@mantine/core";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useCreateVaultAlbumMutation,
  useUploadVaultItemMutation,
  useVaultAlbumItemsQuery,
  useVaultAlbumsQuery,
} from "../../api_client/vault/hooks";
import { VaultItemTile } from "./VaultItemTile";
import { VaultChangePassphrase } from "./VaultUnlockPanel";

/** The unlocked space: albums, one album's items, uploads and locking. */
export function VaultBrowser({ grant, onLock }: Readonly<{ grant: string; onLock: () => void }>) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<number | null>(null);

  const albums = useVaultAlbumsQuery(grant);
  const items = useVaultAlbumItemsQuery(selected, grant);
  const createAlbum = useCreateVaultAlbumMutation(grant, { reportsErrors: true });
  const upload = useUploadVaultItemMutation(selected ?? 0, grant, { reportsErrors: true });

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Title order={2}>{t("vault.title")}</Title>
        <Group gap="xs">
          <Button variant="default" onClick={onLock}>
            {t("vault.lock")}
          </Button>
        </Group>
      </Group>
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
        {(albums.data ?? []).map(album => (
          <Button
            key={album.id}
            variant={selected === album.id ? "filled" : "light"}
            size="compact-md"
            onClick={() => setSelected(album.id)}
          >
            {album.title} ({album.item_count})
          </Button>
        ))}
        {albums.data?.length === 0 && <Text size="sm">{t("vault.noAlbums")}</Text>}
      </Group>

      {selected !== null && (
        <>
          <Divider />
          <Group justify="space-between">
            <Text fw={600}>{t("vault.items")}</Text>
            <FileButton onChange={file => file && upload.mutate(file)} accept="image/*,video/*" multiple={false}>
              {props => (
                <Button {...props} loading={upload.isPending}>
                  {t("vault.upload")}
                </Button>
              )}
            </FileButton>
          </Group>
          {items.data?.length === 0 && <Text size="sm">{t("vault.emptyAlbum")}</Text>}
          <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
            {(items.data ?? []).map(item => (
              <VaultItemTile key={item.id} item={item} grant={grant} />
            ))}
          </SimpleGrid>
        </>
      )}

      <Divider mt="xl" />
      <VaultChangePassphrase onChanged={onLock} />
    </Stack>
  );
}
