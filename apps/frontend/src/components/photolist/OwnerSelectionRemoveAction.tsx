import type { PigPhoto } from "@librephotos/api-client";
import React from "react";
import { useTranslation } from "react-i18next";
import { useRemovePhotoFromUserAlbumMutation } from "../../api_client/albums/hooks";
import { RemoveFromAlbumAction } from "./RemoveFromAlbumAction";

type Props = Readonly<{
  albumID: string;
  title: string;
  selectedItems: PigPhoto[];
  albumLocked: boolean;
  selectAllMode: boolean;
  onDone: () => void;
}>;

export function OwnerSelectionRemoveAction({
  albumID,
  title,
  selectedItems,
  albumLocked,
  selectAllMode,
  onDone,
}: Props) {
  const { t } = useTranslation();
  const remove = useRemovePhotoFromUserAlbumMutation();
  const photos = selectedItems.filter(item => !item.isTemp).map(item => item.image_hash);
  let reason: string | undefined;
  if (albumLocked) reason = t("useralbum.lockedCannotRemove");
  else if (selectAllMode) reason = t("selectionactions.removephotosselectall");
  else if (photos.length === 0) reason = t("selectionactions.selectphotosfirst");

  return (
    <RemoveFromAlbumAction
      title={title}
      count={photos.length}
      reason={reason}
      loading={remove.isPending}
      onRemove={close => {
        remove.mutate(
          { id: albumID, title, photos },
          {
            onSuccess: () => {
              close();
              onDone();
            },
          }
        );
      }}
    />
  );
}
