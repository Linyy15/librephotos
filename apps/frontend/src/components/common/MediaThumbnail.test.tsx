/**
 * A video's square thumbnail is an mp4 clip, which an <img> shows broken: the selection's share dialog
 * and date preview showed every selected video as a broken image (#2707).
 */
import React, { act } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defined } from "../../util/defined.test-utils";
import { renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { MediaThumbnail } from "./MediaThumbnail";

vi.mock("../../api_client/urls", () => ({ serverAddress: "", shareAddress: "" }));

beforeAll(setUpMantineDom);

afterEach(() => {
  document.body.innerHTML = "";
});

describe("MediaThumbnail", () => {
  it("draws a photo as an image of its small square thumbnail", async () => {
    const { container } = await renderInMantine(<MediaThumbnail imageHash="abc" size={28} />);
    expect(container.querySelector("video")).toBeNull();
    expect(defined(container.querySelector("img")).getAttribute("src")).toBe("/media/square_thumbnails/abc");
  });

  it("draws a video's still poster as an image", async () => {
    // A video whose library made a poster (#2026) answers the square thumbnail with a WebP; a
    // <video> pointed at it draws nothing at all, which is how every video tile came up blank.
    const { container } = await renderInMantine(<MediaThumbnail imageHash="abc" size={40} cover />);
    expect(container.querySelector("video")).toBeNull();
    expect(defined(container.querySelector("img")).getAttribute("src")).toBe("/media/square_thumbnails/abc");
  });

  it("falls back to a paused <video> when the image cannot be drawn", async () => {
    const { container } = await renderInMantine(<MediaThumbnail imageHash="abc" size={40} cover alt="Beach" />);
    const image = defined(container.querySelector("img"));
    await act(async () => {
      image.dispatchEvent(new Event("error"));
    });
    const video = defined(container.querySelector("video"));
    expect(video.getAttribute("src")).toBe("/media/square_thumbnails/abc#t=0.001");
    expect(video.muted).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute("aria-label")).toBe("Beach");
  });

  it("stays decorative when the caller gave no name", async () => {
    const { container } = await renderInMantine(<MediaThumbnail imageHash="abc" size={40} />);
    const image = defined(container.querySelector("img"));
    await act(async () => {
      image.dispatchEvent(new Event("error"));
    });
    expect(defined(container.querySelector("video")).getAttribute("aria-hidden")).toBe("true");
  });
});
