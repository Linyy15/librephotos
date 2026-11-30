/**
 * Files out of a drop or a folder picker, subfolders included (1.6.0.78).
 *
 * A phone or a card reader usually hands over a folder ("DCIM/2024/…"), and dropping one used
 * to upload nothing: react-dropzone only sees the entries it is given, and a directory is not a
 * file. These walk the entry tree the browser exposes, so a whole folder arrives as its files.
 */

/** The browser's entry API, as much of it as a drop needs. */
type FileSystemEntryLike = {
  isFile: boolean;
  isDirectory: boolean;
  fullPath?: string;
  file?: (onSuccess: (file: File) => void, onFailure: (error: unknown) => void) => void;
  createReader?: () => {
    readEntries: (onSuccess: (entries: FileSystemEntryLike[]) => void, onFailure: (error: unknown) => void) => void;
  };
};

type DataTransferItemLike = {
  webkitGetAsEntry?: () => FileSystemEntryLike | null;
  getAsFile?: () => File | null;
};

/** One entry as a promise; a browser without the entry API falls back to ``getAsFile``. */
function entryFile(entry: FileSystemEntryLike): Promise<File[]> {
  return new Promise(resolve => {
    if (!entry.isFile || !entry.file) {
      resolve([]);
      return;
    }
    entry.file(
      file => resolve([file]),
      () => resolve([])
    );
  });
}

/** A directory's children; ``readEntries`` hands them over in batches until it returns none. */
async function readAll(entry: FileSystemEntryLike): Promise<FileSystemEntryLike[]> {
  const reader = entry.createReader?.();
  if (!reader) return [];
  const collected: FileSystemEntryLike[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntryLike[]>(resolve => {
      reader.readEntries(
        entries => resolve(entries),
        () => resolve([])
      );
    });
    if (batch.length === 0) return collected;
    collected.push(...batch);
  }
}

/** Every file under ``entry``, subfolders included. */
export async function filesUnder(entry: FileSystemEntryLike): Promise<File[]> {
  if (entry.isFile) return entryFile(entry);
  if (!entry.isDirectory) return [];
  const children = await readAll(entry);
  const nested = await Promise.all(children.map(child => filesUnder(child)));
  return nested.flat();
}

/**
 * The files of a drop: a plain file, or everything under a dropped folder.
 *
 * A browser that gives no entries (older Safari) still gives the files through ``getAsFile``,
 * and a folder there is silently empty, which is the old behaviour.
 */
export async function filesFromDataTransfer(dataTransfer: {
  items?: ArrayLike<DataTransferItemLike>;
  files?: ArrayLike<File>;
}): Promise<File[]> {
  const items = Array.from(dataTransfer.items ?? []);
  const withEntries = items.filter(item => typeof item.webkitGetAsEntry === "function");
  if (withEntries.length === 0) {
    return Array.from(dataTransfer.files ?? []);
  }
  const collected = await Promise.all(
    withEntries.map(async item => {
      const entry = item.webkitGetAsEntry?.();
      if (!entry) {
        const file = item.getAsFile?.() ?? null;
        return file ? [file] : [];
      }
      return filesUnder(entry);
    })
  );
  return collected.flat();
}

/** The files of a ``<input type="file" webkitdirectory>``, which already expands folders. */
export function filesFromInput(input: { files?: ArrayLike<File> | null }): File[] {
  return Array.from(input.files ?? []);
}

/** The drop's dataTransfer, when the event has one (react-dropzone types it as a plain event). */
function transferOf(event: object): { items?: ArrayLike<DataTransferItemLike>; files?: ArrayLike<File> } | null {
  if (!("dataTransfer" in event)) return null;
  const transfer: unknown = (event as { dataTransfer?: unknown }).dataTransfer;
  if (transfer === null || typeof transfer !== "object") return null;
  return transfer as { items?: ArrayLike<DataTransferItemLike>; files?: ArrayLike<File> };
}

/**
 * The files a drop brings: everything under a dropped folder when the browser exposes entries,
 * and the files react-dropzone already collected when it does not (1.6.0.78).
 */
export async function filesOfDrop(event: object, fallback: readonly File[]): Promise<File[]> {
  const transfer = transferOf(event);
  if (transfer === null) return [...fallback];
  const readable = Array.from(transfer.items ?? []).some(item => typeof item.webkitGetAsEntry === "function");
  if (!readable) return [...fallback];
  const walked = await filesFromDataTransfer(transfer);
  return walked.length > 0 ? walked : [...fallback];
}
