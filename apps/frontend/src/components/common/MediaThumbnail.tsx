import { Box, Image, type MantineRadius } from "@mantine/core";
import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../../api_client/media/mediaUrl";
import { previewPlay, previewStop, previewTimeUpdate, useHoverPreview } from "../../hooks/useVideoHoverPreview";
import { convertedUrl } from "../../util/videoPlayback";
import classes from "./MediaThumbnail.module.css";

type Handlers = ReturnType<typeof useHoverPreview>["handlers"];

type Props = Readonly<{
  imageHash: string;
  size: number;
  /** A cover (the album covers' radius) rather than a list row's icon. */
  cover?: boolean;
  className?: string;
  radius?: MantineRadius;
  /** The text alternative. Empty (decorative) by default. */
  alt?: string;
  /** Fill the parent box instead of `size` pixels (a layout that decides its own dimensions). */
  fill?: boolean;
  /**
   * A video, watched by the caller: its square previews the video itself while the pointer rests on
   * it (2026-12-04). Without this a still shows and nothing previews, because a video's square
   * loads as a picture whenever the library made one.
   */
  video?: boolean;
}>;

type ClipProps = Readonly<{
  src: string;
  size: number;
  fill: boolean;
  playing: boolean;
  className?: string;
  radius: MantineRadius;
  alt: string;
  handlers: Handlers;
  onFailed: () => void;
}>;

/** A square clip: the first frame while resting, its first three seconds while previewed. */
function Clip({ src, size, fill, playing, className, radius, alt, handlers, onFailed }: ClipProps) {
  const node = useRef<HTMLVideoElement | null>(null);
  // A codec the browser cannot decode (HEVC from a phone) gets one try through the conversion.
  const [converting, setConverting] = useState(false);

  useEffect(
    () => () => {
      const element = node.current;
      if (!element) return;
      previewStop(element);
      element.removeAttribute("src");
      element.load();
    },
    []
  );

  useEffect(() => {
    const element = node.current;
    if (!element) return;
    if (playing) {
      previewPlay(element);
    } else {
      previewStop(element);
    }
  }, [playing, converting]);

  return (
    <Box
      w={fill ? "100%" : size}
      h={fill ? "100%" : size}
      bdrs={radius}
      className={clsx(classes.thumbnail, classes.clip, className)}
      {...handlers}
    >
      <video
        ref={element => {
          if (element !== null) node.current = element;
        }}
        // "#t=0.001" makes Safari paint the first frame (see components/Tile.tsx).
        src={converting ? convertedUrl(src) : `${src}#t=0.001`}
        muted
        loop
        playsInline
        preload="metadata"
        onTimeUpdate={previewTimeUpdate}
        onError={() => {
          if (!converting) {
            setConverting(true);
            return;
          }
          onFailed();
        }}
        // A <video> has no alt: the name comes from aria-label, and a decorative one is hidden.
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
      />
    </Box>
  );
}

/**
 * A photo's or video's square thumbnail, still.
 *
 * A video's squares are its clips, so its <img> fails and the square shows the clip's first frame
 * (a still poster, when the library made one, lives at `<hash>.webp` and is not what this asks
 * for). That clip previews its first three seconds when the pointer rests on it (1.7.0.12); a
 * photo, whose still loads, never previews.
 *
 * Every square thumbnail outside the photo grid and the cover tiles (components/Tile.tsx) goes
 * through here (`ban/square-thumbnail-url`), so a video shows in every dialog and list (#2707).
 */
export function MediaThumbnail({
  imageHash,
  size,
  cover = false,
  className,
  // A cover shares the album covers' radius (Mantine's md, 8px).
  radius = cover ? "md" : 4,
  alt = "",
  fill = false,
  video = false,
}: Props) {
  const [failedAsImage, setFailedAsImage] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const src = mediaUrl.squareThumbnail(imageHash);
  // A known video previews from its own stream; one the caller did not name previews the square
  // itself, which only exists when that square is a clip.
  const stream = mediaUrl.video(imageHash);
  const { previewing, handlers } = useHoverPreview((video || failedAsImage) && !previewFailed);

  if (previewing && !previewFailed) {
    return (
      <Clip
        src={video ? stream : src}
        size={size}
        fill={fill}
        playing
        className={className}
        radius={radius}
        alt={alt}
        handlers={handlers}
        onFailed={() => setPreviewFailed(true)}
      />
    );
  }

  if (failedAsImage) {
    return (
      <Clip
        src={src}
        size={size}
        fill={fill}
        playing={false}
        className={className}
        radius={radius}
        alt={alt}
        handlers={handlers}
        onFailed={() => setPreviewFailed(true)}
      />
    );
  }

  return (
    <Image
      src={src}
      w={fill ? "100%" : size}
      h={fill ? "100%" : size}
      className={clsx(classes.thumbnail, className)}
      radius={radius}
      alt={alt}
      onError={() => setFailedAsImage(true)}
      {...handlers}
    />
  );
}
