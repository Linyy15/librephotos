/**
 * The main timeline's Filter popover (issue #2130, 1.6.0.25): toggling a switch
 * hands the new filter up and keeps the panel open, a media type or a sort hands
 * it up and closes, the button shows how many filters are active, and the footer
 * offers Reset / Save as default only when the view differs from the default.
 * Closing from the outside (a click elsewhere, Escape) goes through the same
 * panel, which used to stay open until the button was pressed again.
 *
 * Since 1.6.0.34 the day view's direction row is the day order (newest or
 * oldest first), which the view options used to carry.
 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { SHOW_EVERYTHING, type TimelineFilter } from "./timelineFilter";
import { TimelineFilterPopover } from "./TimelineFilterPopover";
import { DEFAULT_TIMELINE_SORT, type TimelineSort } from "./timelineSort";

type PopoverProps = React.ComponentProps<typeof TimelineFilterPopover>;

const onChange = vi.fn<PopoverProps["onChange"]>();
const onSortChange = vi.fn<PopoverProps["onSortChange"]>();
const onOrderChange = vi.fn<PopoverProps["onOrderChange"]>();
const onReset = vi.fn<PopoverProps["onReset"]>();
const onSaveDefault = vi.fn<PopoverProps["onSaveDefault"]>();

beforeAll(async () => {
  // jsdom has no matchMedia, MantineProvider needs it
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
  // jsdom has no ResizeObserver, SegmentedControl needs it
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  document.body.innerHTML = "";
  onChange.mockReset();
  onSortChange.mockReset();
  onOrderChange.mockReset();
  onReset.mockReset();
  onSaveDefault.mockReset();
});

async function renderPopover(
  current: TimelineFilter,
  saved: TimelineFilter = SHOW_EVERYTHING,
  ready = true,
  saving = false,
  sort: TimelineSort = DEFAULT_TIMELINE_SORT,
  order: PopoverProps["order"] = "newest"
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MantineProvider env="test">
        <TimelineFilterPopover
          current={current}
          saved={saved}
          onChange={onChange}
          sort={sort}
          onSortChange={onSortChange}
          order={order}
          onOrderChange={onOrderChange}
          onReset={onReset}
          onSaveDefault={onSaveDefault}
          ready={ready}
          saving={saving}
        />
      </MantineProvider>
    );
  });
  return container;
}

function buttonByText(text: string): HTMLButtonElement {
  const button = Array.from(document.body.querySelectorAll("button")).find(
    candidate => candidate.textContent?.trim() === text
  );
  if (!button) throw new Error(`no button "${text}"`);
  return button;
}

// The Filter button is the first button on the page; `aria-expanded` is the
// panel's own state, which needs no transition to settle.
function filterButton(): HTMLButtonElement {
  const button = document.body.querySelector("button");
  if (!button) throw new Error("no filter button");
  return button;
}

function panelOpened(): boolean {
  return filterButton().getAttribute("aria-expanded") === "true";
}

async function open() {
  await act(async () => {
    filterButton().click();
  });
}

function switchLabelled(text: string): HTMLInputElement {
  const label = Array.from(document.body.querySelectorAll("label")).find(candidate =>
    candidate.textContent?.includes(text)
  );
  const input = label?.closest(".mantine-Switch-root")?.querySelector("input");
  if (!input) throw new Error(`no switch "${text}"`);
  return input;
}

// The radio of a SegmentedControl, by its value: the option's label is a child
// of the same label element, and the value is what the control reports.
function segmentedOption(value: string): HTMLInputElement {
  const input = Array.from(document.body.querySelectorAll<HTMLInputElement>("input[type=radio]")).find(
    candidate => candidate.value === value
  );
  if (!input) throw new Error(`no segmented option "${value}"`);
  return input;
}

describe("TimelineFilterPopover", () => {
  it("shows no badge while nothing filters, and the count once something does", async () => {
    const plain = await renderPopover(SHOW_EVERYTHING);
    expect(defined(plain.querySelector("button")).textContent).toBe("Filter");

    document.body.innerHTML = "";
    const filtered = await renderPopover({ ...SHOW_EVERYTHING, hide_screenshots: true, media: "photos" });
    expect(defined(filtered.querySelector("button")).textContent).toBe("Filter2");
  });

  it("hands the toggled filter up and stays open", async () => {
    await renderPopover(SHOW_EVERYTHING);
    await open();
    await act(async () => {
      switchLabelled("Screenshots").click();
    });
    expect(onChange).toHaveBeenCalledWith({ ...SHOW_EVERYTHING, hide_screenshots: true });
    expect(panelOpened()).toBe(true);

    await act(async () => {
      switchLabelled("Favorites").click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...SHOW_EVERYTHING, favorites: true });
  });

  it("closes when a media type is picked", async () => {
    await renderPopover(SHOW_EVERYTHING);
    await open();
    await act(async () => {
      segmentedOption("photos").click();
    });
    expect(onChange).toHaveBeenCalledWith({ ...SHOW_EVERYTHING, media: "photos" });
    expect(panelOpened()).toBe(false);
  });

  it("sorts by size, largest first, and closes", async () => {
    await renderPopover(SHOW_EVERYTHING);
    await open();
    expect(document.body.textContent).toContain("File size");
    await act(async () => {
      segmentedOption("size").click();
    });
    expect(onSortChange).toHaveBeenCalledWith({ key: "size", descending: true });
    expect(panelOpened()).toBe(false);
  });

  it("offers the other direction once a sort is picked, and flips it", async () => {
    await renderPopover(SHOW_EVERYTHING, SHOW_EVERYTHING, true, false, { key: "length", descending: true });
    await open();
    expect(document.body.textContent).toContain("Longest first");
    await act(async () => {
      segmentedOption("asc").click();
    });
    expect(onSortChange).toHaveBeenCalledWith({ key: "length", descending: false });
    expect(panelOpened()).toBe(false);
  });

  it("shows the day order in the day view, hands it up and closes", async () => {
    await renderPopover(SHOW_EVERYTHING, SHOW_EVERYTHING, true, false, DEFAULT_TIMELINE_SORT, "oldest");
    await open();
    expect(document.body.textContent).toContain("Oldest first");
    expect(document.body.textContent).not.toContain("Largest first");
    await act(async () => {
      segmentedOption("newest").click();
    });
    expect(onOrderChange).toHaveBeenCalledWith("newest");
    expect(panelOpened()).toBe(false);
  });

  it("has no direction to pick in the day view", async () => {
    await renderPopover(SHOW_EVERYTHING);
    await open();
    expect(document.body.textContent).not.toContain("Largest first");
    expect(document.body.textContent).not.toContain("Smallest first");
  });

  it("closes on a click outside the panel", async () => {
    await renderPopover(SHOW_EVERYTHING);
    await open();
    expect(panelOpened()).toBe(true);

    await act(async () => {
      document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(panelOpened()).toBe(false);
  });

  it("closes when the filter button is pressed again", async () => {
    await renderPopover(SHOW_EVERYTHING);
    await open();
    await act(async () => {
      filterButton().click();
    });
    expect(panelOpened()).toBe(false);
  });

  it("only says so on the default view, with nothing to reset or save", async () => {
    const saved = { ...SHOW_EVERYTHING, hide_screenshots: true };
    await renderPopover(saved, saved);
    await open();
    expect(document.body.textContent).toContain("This is your default view");
    expect(document.body.textContent).not.toContain("Reset to default");
    expect(document.body.textContent).not.toContain("Save as default");
  });

  it("offers reset and save when the view differs from the default", async () => {
    const saved = { ...SHOW_EVERYTHING, hide_screenshots: true };
    await renderPopover({ ...saved, hide_documents: true }, saved);
    await open();
    expect(document.body.textContent).toContain("Your default: no screenshots");

    await act(async () => {
      buttonByText("Save as default").click();
    });
    expect(onSaveDefault).toHaveBeenCalledTimes(1);

    await act(async () => {
      buttonByText("Reset to default").click();
    });
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("names the media type control and waits for the saved default", async () => {
    await renderPopover(SHOW_EVERYTHING, SHOW_EVERYTHING, false);
    expect(defined(document.body.querySelector("button")).disabled).toBe(true);

    document.body.innerHTML = "";
    await renderPopover(SHOW_EVERYTHING);
    await open();
    expect(document.body.querySelector('[aria-label="Media type"]')).not.toBeNull();
    expect(document.body.querySelector('[aria-label="Sort by"]')).not.toBeNull();
  });

  it("shrinks to an icon with a count on a phone", async () => {
    const wide = window.matchMedia;
    // Every media query matches: the phone layout
    window.matchMedia = (query: string): MediaQueryList => ({ ...wide(query), matches: true });
    try {
      await renderPopover({ ...SHOW_EVERYTHING, hide_documents: true });
      const button = defined(document.body.querySelector("button"));
      expect(button.getAttribute("aria-label")).toBe("Filter, 1 filter active");
      expect(button.textContent).toBe("");
      // The filters open in a bottom sheet, headed and closable, as the search page's.
      await act(async () => {
        button.click();
      });
      const sheet = defined(document.body.querySelector('[role="dialog"]'));
      expect(sheet.textContent).toContain("Filter timeline");
      expect(switchLabelled("Documents").checked).toBe(true);
    } finally {
      window.matchMedia = wide;
    }
  });

  it("freezes the controls while the default saves", async () => {
    await renderPopover({ ...SHOW_EVERYTHING, hide_documents: true }, SHOW_EVERYTHING, true, true);
    await open();
    expect(switchLabelled("Screenshots").disabled).toBe(true);
    expect(switchLabelled("Favorites").disabled).toBe(true);
    const photos = Array.from(document.body.querySelectorAll<HTMLInputElement>("input[type=radio]")).find(
      input => input.value === "photos"
    );
    expect(defined(photos).disabled).toBe(true);
  });
});
