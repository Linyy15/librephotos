import type { TFunction } from "i18next";
import React from "react";
import { useTranslation } from "react-i18next";
import { useRemovePhotosFromSharedAlbumMutation } from "../../api_client/albums/hooks";
import { useAuth } from "../../hooks/useAuth";
import { pickedPhotos } from "./photoListSelection";
import type { Selected } from "./photoListSelection";
import { RemoveFromAlbumAction } from "./RemoveFromAlbumAction";

type Props = Readonly<{
  selected: Selected;
  albumID: string;
  albumLocked: boolean;
  title: string;
  onDone: () => void;
}>;

/** Why a contributor cannot take the selection out of the album, or nothing when they can. */
export function contributorRemoveReason(
  t: TFunction,
  { selected, albumLocked }: Pick<Props, "selected" | "albumLocked">,
  myId: number | null
): string | undefined {
  if (selected.kind === "all") return t("collab.selectAllRemove");
  if (albumLocked) return t("useralbum.lockedCannotRemove");
  const photos = pickedPhotos(selected);
  if (photos.length === 0) return t("selectionactions.selectphotosfirst");
  if (myId === null || photos.some(item => item.owner?.id !== myId)) return t("collab.onlyYourOwn");
  return undefined;
}

/**
 * The selection action of a contributor in an album shared with them (#464): take the photos they
 * added out again. Photos others added say why they cannot go; nothing leaves anyone's library.
 */
export function ContributorSelectionActions(props: Props) {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const remove = useRemovePhotosFromSharedAlbumMutation();
  const { selected, albumID, title, onDone } = props;
  const photos = pickedPhotos(selected);
  return (
    <RemoveFromAlbumAction
      title={title}
      count={photos.length}
      reason={contributorRemoveReason(t, props, userId)}
      loading={remove.isPending}
      onRemove={close => {
        remove.mutate(
          { albumId: albumID, title, photoIds: photos.map(item => item.id) },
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
