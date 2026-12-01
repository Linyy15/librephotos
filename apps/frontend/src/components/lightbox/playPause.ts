import { useEffect, type RefObject } from "react";
import { useLightboxCommands, type LightboxCommands } from "./lightboxCommands";
import { useSeekShortcut } from "./useSeekShortcut";

/** Space affects the viewer only, leaving buttons, forms and nested dialogs alone. */
export function playPause(event: KeyboardEvent, type: string, content: Element | null, commands: LightboxCommands) {
  if (event.repeat || event.defaultPrevented || (type !== "video" && type !== "embedded")) return;
  const dialog = content?.closest('[role="dialog"]');
  const target = event.target;
  if (!(target instanceof Element) || !dialog || target.closest('[role="dialog"]') !== dialog) return;
  if (
    target.closest(
      'input, textarea, select, [contenteditable]:not([contenteditable="false"]), button, a[href], [role="button"], [role="slider"], [data-mantine-stop-propagation="true"]'
    )
  ) {
    return;
  }
  event.preventDefault();
  commands.emit("togglePlayback");
}

/** Native controls and the keyboard share the same play/pause state: the media element itself. */
export function useVideoShortcuts(videoRef: RefObject<HTMLVideoElement | null>, url: string, controls: boolean) {
  const seekHint = useSeekShortcut(videoRef, url);
  const commands = useLightboxCommands();
  useEffect(() => {
    if (!controls) return;
    return commands.on("togglePlayback", () => {
      const video = videoRef.current;
      if (!video) return;
      if (video.paused) void video.play().catch(() => {});
      else video.pause();
    });
  }, [commands, controls, videoRef]);
  return seekHint;
}
