import { PigPhoto } from "@librephotos/api-client";
import React from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { useRemovePhotoFromUserAlbumMutation } from "../../api_client/albums/hooks";
import type { useMarkPhotosDeletedMutation, usePurgeDeletedPhotosMutation } from "../../api_client/photos/hooks";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { expectDisabledWithReason, hoverAndReadTooltip } from "../common/disabledReason.test-utils";
import { click, dialogButton, openDialog, renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { PhotoListSelectionBar } from "./PhotoListSelectionBar";

type Props = React.ComponentProps<typeof PhotoListSelectionBar>;
type RemoveFromAlbum = ReturnType<typeof useRemovePhotoFromUserAlbumMutation>["mutate"];
type MarkDeleted = ReturnType<typeof useMarkPhotosDeletedMutation>["mutate"];
type PurgeDeleted = ReturnType<typeof usePurgeDeletedPhotosMutation>["mutate"];

const hooks = vi.hoisted(() => ({
  remove: vi.fn<RemoveFromAlbum>(),
  deleted: vi.fn<MarkDeleted>(),
  purge: vi.fn<PurgeDeleted>(),
  noopMutation: () => ({ mutate: () => {}, mutateAsync: async () => {} }),
}));
vi.mock("./FileActionItems", () => ({ FileActionItems: () => null, SelectionFileItems: () => null }));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ pathname: "/album/user/867" }) }));
vi.mock("../../hooks/useAuth", () => ({ useAuth: () => ({ userId: 1 }) }));
vi.mock("../../api_client/albums/hooks", () => ({
  useRemovePhotoFromUserAlbumMutation: () => ({ mutate: hooks.remove, isPending: false }),
}));
vi.mock("../../api_client/photos/hooks", () => ({
  useMarkPhotosDeletedMutation: () => ({ mutate: hooks.deleted }),
  usePurgeDeletedPhotosMutation: () => ({ mutate: hooks.purge, isPending: false }),
  useSetFavoritePhotosMutation: hooks.noopMutation,
  useSetPhotosRatingMutation: hooks.noopMutation,
  useSetPhotosHiddenMutation: hooks.noopMutation,
  useSetPhotosArchivedMutation: hooks.noopMutation,
  useSetOutOfLibraryMutation: () => ({ mutate: () => {} }),
  useSetPhotosPublicMutation: hooks.noopMutation,
  useSetPhotosCategoryMutation: hooks.noopMutation,
}));
vi.mock("../../api_client/jobs", () => ({ useDownloadPhotosMutation: hooks.noopMutation }));
vi.mock("../../api_client/stacks", () => ({
  useCreateManualStackMutation: hooks.noopMutation,
  useMergeStacksMutation: hooks.noopMutation,
  useRemoveFromStackMutation: hooks.noopMutation,
}));
vi.mock("../modals/ModalDownloadOptions", () => ({ ModalDownloadOptions: () => null }));
vi.mock("../../api_client/user/hooks/useCurrentUserSelfDetailsQuery", () => ({
  useCurrentUserSelfDetailsQuery: () => ({ data: undefined }),
}));

const photo = PigPhoto.parse({ id: "00000000-0000-4000-8000-000000000867", image_hash: "photo-hash", aspectRatio: 1 });
const onClose = vi.fn<() => void>();

beforeAll(async () => {
  setUpMantineDom();
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  document.body.innerHTML = "";
  vi.clearAllMocks();
});

// The selection of the list under the bar: the photos picked one by one, or (after Select all)
// every photo of the server-side query but the excluded ones.
async function selectionBar(props: Partial<Props> = {}) {
  const dialog = { opened: false, open: () => {}, close: () => {} };
  const { container } = await renderInMantine(
    <PhotoListSelectionBar
      albumID="867"
      albumLocked={false}
      ownUserAlbum
      contributor={false}
      title="Trip"
      selection={{ kind: "some", items: [photo], keepOpen: true }}
      idx2hash={[photo]}
      dispatch={() => {}}
      totalCount={1}
      setAlbumCover={() => {}}
      dialogs={{ addToAlbum: dialog, tag: dialog, sharePhotos: dialog, albumShare: dialog }}
      onClose={onClose}
      closeRef={null}
      {...props}
    />
  );
  const remove = [...container.querySelectorAll("button")].find(
    button => button.textContent?.trim() === i18n.t("selectionactions.removefromalbum")
  );
  return { container, remove };
}

describe("album removal from the selection bar", () => {
  it("confirms the named album only and never calls the trash or permanent-delete mutations", async () => {
    const { remove } = await selectionBar();
    await click(defined(remove, "visible remove button"));
    expect(openDialog()?.textContent).toContain("Remove 1 item from Trip?");
    expect(openDialog()?.textContent).toContain("Files, the library, other albums, and the trash are unchanged.");
    expect(hooks.remove).not.toHaveBeenCalled();
    await click(dialogButton(i18n.t("cancel")));
    expect(hooks.remove).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await click(defined(remove, "visible remove button"));
    await click(dialogButton(i18n.t("collab.removeMine")));
    expect(hooks.remove).toHaveBeenCalledTimes(1);
    const [variables, options] = defined(hooks.remove.mock.calls[0], "album removal request");
    expect(variables).toEqual({ id: "867", title: "Trip", photos: ["photo-hash"] });
    expect(options?.onSuccess).toBeTypeOf("function");
    expect(hooks.deleted).not.toHaveBeenCalled();
    expect(hooks.purge).not.toHaveBeenCalled();
    // The selection remains if the request fails; only success ends it.
    expect(onClose).not.toHaveBeenCalled();
  });

  it("says the album is locked without disabling the other photo actions", async () => {
    const { container, remove } = await selectionBar({ albumLocked: true });
    const button = defined(remove, "locked remove button");
    expectDisabledWithReason(button, i18n.t("useralbum.lockedCannotRemove"));
    expect(await hoverAndReadTooltip(button)).toContain(i18n.t("useralbum.lockedCannotRemove"));
    for (const key of ["selectionactions.favorite", "selectionactions.download", "selectionactions.deleted"] as const) {
      const action = container.querySelector(`button[aria-label="${i18n.t(key)}"]`);
      expect(action).not.toBeNull();
      expect(action?.getAttribute("aria-disabled")).toBeNull();
    }
    await click(button);
    expect(openDialog()).toBeNull();
    expect(hooks.remove).not.toHaveBeenCalled();
  });

  it("does not remove photos for a server-side Select all query", async () => {
    const { remove } = await selectionBar({
      selection: { kind: "all", query: { favorite: true }, excluded: [] },
    });
    const button = defined(remove, "remove button for unsupported selection");
    expectDisabledWithReason(button, i18n.t("selectionactions.removephotosselectall"));
    await click(button);
    expect(openDialog()).toBeNull();
    expect(hooks.remove).not.toHaveBeenCalled();
  });

  it("shows no owner removal action without explicit album ownership", async () => {
    const { remove } = await selectionBar({ ownUserAlbum: false });
    expect(remove).toBeUndefined();
  });
});
