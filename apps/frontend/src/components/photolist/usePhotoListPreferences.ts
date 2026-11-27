import { userKeys, type User } from "@librephotos/api-client";
import { useDebouncedCallback } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useUpdateUserMutation } from "../../api_client/user/hooks";
import { ScrubberStyle } from "../scrollscrubber/scrollScrubberTypes";

export type HeaderSize = "large" | "normal" | "small";

export const isHeaderSize = (value: string): value is HeaderSize =>
  value === "large" || value === "normal" || value === "small";

export const isScrubberStyle = (value: string): value is ScrubberStyle => ScrubberStyle.safeParse(value).success;

export type GridLayoutPreference = "standard" | "compact";

export const isGridLayoutPreference = (value: string): value is GridLayoutPreference =>
  value === "standard" || value === "compact";

// The display preferences of a photo list (thumbnail size, text alignment, header size, day
// layout, scroll scrubber style). The menu shows the local values at once; the profile is saved
// debounced. The photo order (#2712) is not edited here any more (1.6.0.34): the timeline's
// filter owns it, where the rest of the ordering lives.
export const usePhotoListPreferences = (userSelfDetails: User | undefined) => {
  // Silent: the debounced grid preference saves would otherwise pop an "Update user" toast.
  const updateUser = useUpdateUserMutation({ silent: true });
  const queryClient = useQueryClient();

  const imageScale = userSelfDetails?.image_scale ?? 1;
  const textAlignment = userSelfDetails?.text_alignment ?? "left";
  const headerSize = userSelfDetails?.header_size ?? "normal";
  // An older server does not send it.
  const scrubberStyle = userSelfDetails?.scrubber_style ?? "thumb";
  // 1.6.0.34; an older server does not send it, and its lists are compact.
  const gridLayout = userSelfDetails?.grid_layout ?? "compact";

  const [localImageScale, setLocalImageScale] = useState(imageScale);
  const [localTextAlignment, setLocalTextAlignment] = useState<"left" | "right">(textAlignment);
  const [localHeaderSize, setLocalHeaderSize] = useState<HeaderSize>(headerSize);
  const [localScrubberStyle, setLocalScrubberStyle] = useState<ScrubberStyle>(scrubberStyle);
  const [localGridLayout, setLocalGridLayout] = useState<GridLayoutPreference>(gridLayout);

  useEffect(() => {
    setLocalImageScale(imageScale);
    setLocalTextAlignment(textAlignment);
    setLocalHeaderSize(headerSize);
    setLocalScrubberStyle(scrubberStyle);
    setLocalGridLayout(gridLayout);
  }, [imageScale, textAlignment, headerSize, scrubberStyle, gridLayout]);

  // Only the changed preferences are sent: echoing the whole profile back sent
  // the avatar URL, which the backend rejects as "not a file" (#2153). Changes
  // made within one debounce window are merged so none of them is dropped.
  const pendingPreferences = useRef<Partial<User>>({});
  const flushPreferences = useDebouncedCallback(() => {
    const changes = pendingPreferences.current;
    pendingPreferences.current = {};
    const userId = userSelfDetails?.id;
    if (userId) {
      updateUser.mutate(
        { id: userId, ...changes },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: userKeys.selfDetails() });
          },
        }
      );
    }
  }, 500);
  const debouncedSavePreferences = (partial: Partial<User>) => {
    pendingPreferences.current = { ...pendingPreferences.current, ...partial };
    flushPreferences();
  };

  const handleThumbnailSizeChange = (value: number) => {
    setLocalImageScale(value);
    debouncedSavePreferences({ image_scale: value });
  };

  const handleTextAlignmentChange = (alignment: "left" | "right") => {
    setLocalTextAlignment(alignment);
    debouncedSavePreferences({ text_alignment: alignment });
  };

  const handleHeaderSizeChange = (size: HeaderSize) => {
    setLocalHeaderSize(size);
    debouncedSavePreferences({ header_size: size });
  };

  const handleScrubberStyleChange = (style: ScrubberStyle) => {
    setLocalScrubberStyle(style);
    debouncedSavePreferences({ scrubber_style: style });
  };

  const handleGridLayoutChange = (layout: GridLayoutPreference) => {
    setLocalGridLayout(layout);
    debouncedSavePreferences({ grid_layout: layout });
  };

  return {
    localImageScale,
    localTextAlignment,
    localHeaderSize,
    localScrubberStyle,
    localGridLayout,
    // An older server does not send it, and its lists are newest first.
    photoOrder: userSelfDetails?.photo_order ?? "newest",
    handleThumbnailSizeChange,
    handleTextAlignmentChange,
    handleHeaderSizeChange,
    handleScrubberStyleChange,
    handleGridLayoutChange,
  };
};
