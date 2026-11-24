import type { BulkPhotoQuery, PigPhoto } from "@librephotos/api-client";
import { ActionIcon, Box, Group, Tooltip } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { useLocation } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import type { SelectionState } from "../../api_client/photos/types";
import { ICON_SIZE, PAGE_GUTTER_PX, TOOLBAR_ACTION_SIZE } from "../../uiConstants";
import { ContributorSelectionActions } from "./ContributorSelectionActions";
import { OwnerSelectionRemoveAction } from "./OwnerSelectionRemoveAction";
import classes from "./PhotoListSelectionBar.module.css";
import { SelectionActions } from "./SelectionActions";
import type { AlbumCoverType } from "./SelectionActions";
import { SelectionBar } from "./SelectionBar";
import { TrashcanActions } from "./TrashcanActions";
import type { PhotoListDialogState } from "./usePhotoListDialogs";

type Props = Readonly<{
  selectionState: SelectionState;
  idx2hash: PigPhoto[];
  updateSelectionState: (state: Partial<SelectionState>) => void;
  photosetQuery?: BulkPhotoQuery;
  totalCount: number;
  albumID?: string;
  ownUserAlbum: boolean;
  albumLocked: boolean;
  /** Only the contributor's action (#464): remove the photos they added. */
  contributor: boolean;
  title: string;
  setAlbumCover: (actionType: AlbumCoverType) => void;
  dialogs: PhotoListDialogState;
  /** Leaves select mode, clearing the selection: the ✕. */
  onClose: () => void;
  /** The ✕, which takes focus when the Select button opens the bar. */
  closeRef: React.Ref<HTMLButtonElement>;
}>;

// The selection bar under a photo list's toolbar, while selecting (#2240): leave select mode
// (✕), the selection count, the actions on the selected photos and the trashcan actions.
export function PhotoListSelectionBar({
  selectionState,
  idx2hash,
  updateSelectionState,
  photosetQuery,
  totalCount,
  albumID,
  ownUserAlbum,
  albumLocked,
  contributor,
  title,
  setAlbumCover,
  dialogs,
  onClose,
  closeRef,
}: Props) {
  const location = useLocation();
  const { t } = useTranslation();
  const ownerRemoval = ownUserAlbum && !contributor && albumID;
  return (
    <Box className={classes.bar} mx={PAGE_GUTTER_PX} role="toolbar" aria-label={t("selectionbar.toolbar")}>
      <Group justify="space-between" gap="xs" wrap={ownerRemoval ? "wrap" : "nowrap"}>
        <Group gap="xs" wrap="nowrap" className={ownerRemoval ? `${classes.lead} ${classes.albumLead}` : classes.lead}>
          <Tooltip label={t("selectionbar.done")} position="bottom">
            <ActionIcon
              ref={closeRef}
              variant="subtle"
              color="gray"
              size={TOOLBAR_ACTION_SIZE}
              aria-label={t("selectionbar.done")}
              onClick={onClose}
            >
              <IconX size={ICON_SIZE.toolbar} />
            </ActionIcon>
          </Tooltip>
          <SelectionBar
            selectAllMode={selectionState.selectAllMode}
            selectedItems={selectionState.selectedItems}
            idx2hash={idx2hash}
            updateSelectionState={updateSelectionState}
            photosetQuery={photosetQuery}
            totalCount={totalCount}
          />
        </Group>
        <Group justify="flex-end" gap="xs" wrap="nowrap" className={classes.actions}>
          {ownerRemoval && (
            <OwnerSelectionRemoveAction
              albumID={albumID}
              title={title}
              selectedItems={selectionState.selectedItems}
              selectAllMode={selectionState.selectAllMode}
              albumLocked={albumLocked}
              onDone={onClose}
            />
          )}
          {contributor && (
            <ContributorSelectionActions
              selectedItems={selectionState.selectedItems}
              selectAllMode={selectionState.selectAllMode}
              albumID={albumID ?? ""}
              albumLocked={albumLocked}
              title={title}
              updateSelectionState={updateSelectionState}
            />
          )}
          {!contributor && !location.pathname.startsWith("/deleted") && (
            <SelectionActions
              selectedItems={selectionState.selectedItems}
              selectAllMode={selectionState.selectAllMode}
              selectAllQuery={selectionState.selectAllQuery}
              totalCount={totalCount}
              albumID={albumID}
              title={title}
              setAlbumCover={setAlbumCover}
              onSharePhotos={() => dialogs.sharePhotos.open()}
              onShareAlbum={() => dialogs.albumShare.open()}
              onAddToAlbum={() => dialogs.addToAlbum.open()}
              onAddTags={() => dialogs.tag.open()}
              updateSelectionState={updateSelectionState}
            />
          )}
          {!contributor && (
            <TrashcanActions
              selectedItems={selectionState.selectedItems}
              selectAllMode={selectionState.selectAllMode}
              selectAllQuery={selectionState.selectAllQuery}
              totalCount={totalCount}
              updateSelectionState={updateSelectionState}
            />
          )}
        </Group>
      </Group>
    </Box>
  );
}
