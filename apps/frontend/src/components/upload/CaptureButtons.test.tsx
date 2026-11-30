/** 拍照/录像按钮（1.6.0.79）：选中相机拍的文件后交给上传队列。 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { CaptureButtons } from "./CaptureButtons";

beforeAll(async () => {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  await i18n.changeLanguage("en");
});

async function render(onFiles: (files: File[]) => void): Promise<HTMLElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => {
    createRoot(container).render(
      <MantineProvider env="test">
        <CaptureButtons onFiles={onFiles} />
      </MantineProvider>
    );
  });
  return container;
}

describe("the camera buttons", () => {
  it("offers a photo and a video, both opening the camera on a phone", async () => {
    const container = await render(() => {});

    expect(container.textContent).toContain("Take a photo");
    expect(container.textContent).toContain("Record a video");
    const photo = container.querySelector('[data-testid="capture-photo-input"]');
    const video = container.querySelector('[data-testid="capture-video-input"]');
    if (!photo || !video) throw new Error("no camera input");
    expect(photo.getAttribute("capture")).toBe("environment");
    expect(video.getAttribute("accept")).toBe("video/*");
  });

  it("hands a taken file to the upload", async () => {
    const onFiles = vi.fn<(files: File[]) => void>();
    const container = await render(onFiles);
    const photo = container.querySelector('[data-testid="capture-photo-input"]');
    if (!(photo instanceof HTMLInputElement)) throw new Error("no input");
    const file = new File(["x"], "IMG_0001.jpg", { type: "image/jpeg" });
    Object.defineProperty(photo, "files", { value: [file], configurable: true });

    await act(async () => {
      photo.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(onFiles).toHaveBeenCalledWith([file]);
  });
});
