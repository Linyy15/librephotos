/**
 * The queue's depth under the busy notice (#1.6.0.12): how much waits behind the running job, so the
 * job page answers what `inspect_queue.py` used to. A server older than 1.6.0.12 sends no depth and
 * the line stays away.
 */
import React from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { JobQueueBusyNotice } from "./JobQueueBusyNotice";

vi.mock("../job/jobTypeLabel", () => ({ jobTypeLabel: () => "Scan photos" }));

beforeAll(async () => {
  setUpMantineDom();
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  document.body.innerHTML = "";
  vi.clearAllMocks();
});

describe("JobQueueBusyNotice", () => {
  it("says how many tasks wait behind the running job", async () => {
    const { container } = await renderInMantine(<JobQueueBusyNotice job={null} waiting={3} />);
    const depth = container.querySelector('[data-testid="job-queue-depth"]');
    expect(depth?.textContent).toBe("3 more tasks are waiting behind it.");
  });

  it("uses the singular for one task", async () => {
    const { container } = await renderInMantine(<JobQueueBusyNotice job={null} waiting={1} />);
    expect(container.querySelector('[data-testid="job-queue-depth"]')?.textContent).toBe(
      "1 more task is waiting behind it."
    );
  });

  it("leaves the line out when nothing waits", async () => {
    const { container } = await renderInMantine(<JobQueueBusyNotice job={null} waiting={0} />);
    expect(container.querySelector('[data-testid="job-queue-depth"]')).toBeNull();
  });

  it("leaves the line out for a server that sends no depth", async () => {
    const { container } = await renderInMantine(<JobQueueBusyNotice job={null} />);
    expect(container.querySelector('[data-testid="job-queue-depth"]')).toBeNull();
    // The busy notice itself still shows.
    expect(container.querySelector('[data-testid="job-queue-busy"]')).not.toBeNull();
  });
});
