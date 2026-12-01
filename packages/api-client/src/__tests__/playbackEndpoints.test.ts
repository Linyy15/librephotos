/**
 * A video's stored position (1.6.0.33): read it when the player opens, report
 * it while it plays. The endpoints themselves are plain; the debouncing and
 * the pause/close reports live in the player hook that calls them
 * (`usePhotoPlayback` in the web app), so mobile can drive them its own way.
 */
import { describe, expect, it } from "vitest";
import * as endpoints from "../endpoints";
import { defined } from "./defined";
import { fakeServer } from "./harness";

const API = "https://demo.example.com/api";
const position = {
  position_seconds: 754.5,
  duration_seconds: 2710,
  updated_at: "2026-11-27T04:00:00Z",
};

describe("a video's stored position", () => {
  it("reads the position of the video that opens", async () => {
    const { client, requests } = fakeServer(position);
    const read = await endpoints.fetchPhotoPlayback(client, "p1");

    expect(read.position_seconds).toBe(754.5);
    expect(defined(requests[0]).url).toBe(`${API}/photos/p1/playback/`);
  });

  it("reports a position to the same route", async () => {
    const { client, requests } = fakeServer(position);
    const saved = await endpoints.savePhotoPlayback(client, "p1", {
      position_seconds: 800,
      duration_seconds: 2710,
    });

    expect(saved.position_seconds).toBe(754.5);
    expect(defined(requests[0]).method).toBe("PUT");
    expect(defined(requests[0]).body).toEqual({
      position_seconds: 800,
      duration_seconds: 2710,
    });
  });

  it("parses a video never played yet: no position, no timestamp", async () => {
    const { client } = fakeServer({
      position_seconds: 0,
      duration_seconds: 0,
      updated_at: null,
    });
    const read = await endpoints.fetchPhotoPlayback(client, "p1");
    expect(read.updated_at).toBeNull();
  });
});
