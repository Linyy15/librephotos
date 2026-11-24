import type { VaultItem } from "@librephotos/api-client";
import { Anchor, Card, Image, Skeleton, Text } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";
import { useVaultItemUrl } from "../../api_client/vault/hooks";
import classes from "./VaultItemTile.module.css";

/**
 * One vault item, drawn from bytes fetched with the grant. An <img> URL cannot
 * carry the grant header, so the hook fetches the blob and hands back an object
 * URL, revoked when the tile goes.
 */
export function VaultItemTile({ item, grant }: Readonly<{ item: VaultItem; grant: string }>) {
  const { t } = useTranslation();
  const { url, failed } = useVaultItemUrl(item, grant);

  return (
    <Card withBorder padding="xs">
      {url ? (
        item.media_type === "video" ? (
          // The server answers ranges, so the browser can seek this blob URL.
          <video src={url} controls preload="metadata" className={classes.video} />
        ) : (
          <Image src={url} alt={item.name} radius="sm" h={140} fit="cover" />
        )
      ) : (
        <Skeleton h={140} radius="sm" />
      )}
      <Text size="xs" mt={4} lineClamp={1} title={item.name}>
        {item.name}
      </Text>
      {failed ? (
        <Text size="xs" c="red">
          {t("vault.fileUnavailable")}
        </Text>
      ) : (
        <Anchor size="xs" onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}>
          {t("vault.open")}
        </Anchor>
      )}
    </Card>
  );
}
