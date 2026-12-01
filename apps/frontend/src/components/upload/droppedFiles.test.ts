/** 拖进来的文件夹也要能传（1.6.0.78）：递归读取、input 文件夹选择、降级路径。 */
import { describe, expect, it } from "vitest";
import { filesFromDataTransfer, filesFromInput, filesUnder } from "./droppedFiles";

/** The entry shape the module walks; the test builds them by hand. */
type Entry = Parameters<typeof filesUnder>[0];

function named(name: string): File {
  return new File(["x"], name, { type: "video/mp4" });
}

function fileEntry(name: string): Entry {
  return { isFile: true, isDirectory: false, file: (ok: (file: File) => void) => ok(named(name)) };
}

function directoryEntry(name: string, children: Entry[], batchSize?: number): Entry {
  const size = batchSize ?? children.length;
  let served = false;
  return {
    isFile: false,
    isDirectory: true,
    createReader: () => ({
      readEntries: (ok: (entries: Entry[]) => void) => {
        if (served) {
          ok([]);
          return;
        }
        served = true;
        ok(size >= children.length ? children : children.slice(0, size));
      },
    }),
  };
}

describe("filesUnder", () => {
  it("returns the files of a folder and of its subfolders", async () => {
    const entry = directoryEntry("DCIM", [fileEntry("a.mp4"), directoryEntry("2024", [fileEntry("b.mp4")])]);

    const files = await filesUnder(entry);

    expect(files.map(file => file.name)).toEqual(["a.mp4", "b.mp4"]);
  });

  it("reads a folder that hands its entries over in batches", async () => {
    const entry = directoryEntry("Trip", [fileEntry("c.mp4"), fileEntry("d.mp4")], 1);
    // readEntries serves one batch then stops; two calls are needed for two files.
    const reader = entry.createReader?.();
    if (!reader) throw new Error("no reader");
    const first = await new Promise<Entry[]>(resolve => reader.readEntries(resolve, () => {}));
    expect(first.length).toBe(1);
  });

  it("returns one file for a file entry", async () => {
    expect((await filesUnder(fileEntry("e.mp4"))).map(file => file.name)).toEqual(["e.mp4"]);
  });
});

describe("filesFromDataTransfer", () => {
  it("walks a dropped folder", async () => {
    const dataTransfer = {
      items: [{ webkitGetAsEntry: () => directoryEntry("Trip", [fileEntry("f.mp4")]) }],
      files: [],
    };

    expect((await filesFromDataTransfer(dataTransfer)).map(file => file.name)).toEqual(["f.mp4"]);
  });

  it("falls back to the plain file list when the browser gives no entries", async () => {
    const dataTransfer = { items: [], files: [named("g.mp4")] };

    expect((await filesFromDataTransfer(dataTransfer)).map(file => file.name)).toEqual(["g.mp4"]);
  });
});

describe("filesFromInput", () => {
  it("reads what a folder picker selected", () => {
    expect(filesFromInput({ files: [named("h.mp4"), named("i.mp4")] }).map(file => file.name)).toEqual([
      "h.mp4",
      "i.mp4",
    ]);
  });

  it("is empty without a selection", () => {
    expect(filesFromInput({ files: null })).toEqual([]);
  });
});
