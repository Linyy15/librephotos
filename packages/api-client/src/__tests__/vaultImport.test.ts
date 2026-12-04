/**
 * Moving library photos into a private-space album, by reference (2026-12-04).
 */
import { describe, expect, it } from "vitest";
import { importVaultPhotos } from "../endpoints";
import { fakeServer } from "./harness";

const API = "https://demo.example.com/api";

describe("vault import", () => {
  it("asks for a whole selection to go into one album, with the grant", async () => {
    const { client, requests } = fakeServer({ imported: 2, skipped: ["h3"] });

    const answer = await importVaultPhotos(client, 7, ["h1", "h2", "h3"], "grant-1");

    expect(answer.imported).toBe(2);
    expect(answer.skipped).toEqual(["h3"]);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toBe(`${API}/vault/import/`);
    expect(requests[0]?.method).toBe("POST");
    expect(requests[0]?.body).toEqual({ album_id: 7, image_hashes: ["h1", "h2", "h3"] });
  });

  it("reports a photo the server could not take as skipped, not as an error", async () => {
    const { client } = fakeServer({ imported: 0, skipped: ["h1"] });

    const answer = await importVaultPhotos(client, 7, ["h1"], "grant-1");

    expect(answer).toEqual({ imported: 0, skipped: ["h1"] });
  });
});
