/**
 * The search words worth offering again (1.6.0.43).
 *
 * A phone's search box is small and a library's words repeat ("beach", a town, a
 * camera): keeping the last few turns a blank search page into a shortcut list.
 * Newest first, no duplicates, at most eight, stored per browser.
 */
import { useCallback } from "react";
import { z } from "zod";
import { STORAGE_KEYS, useStoredState } from "../../util/storage";

const RecentSearches = z.array(z.string().min(1)).max(8);
const EMPTY: string[] = [];

/** How many queries are kept; older ones drop off the end. */
export const MAX_RECENT_SEARCHES = 8;

export function useRecentSearches() {
  const [searches, setSearches] = useStoredState(STORAGE_KEYS.recentSearches, RecentSearches, EMPTY);

  /** Put `query` first, dropping an earlier copy and anything past the limit. */
  const remember = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) {
        return;
      }
      setSearches(previous => {
        const without = previous.filter(item => item !== trimmed);
        return [trimmed, ...without].slice(0, MAX_RECENT_SEARCHES);
      });
    },
    [setSearches]
  );

  const forget = useCallback(
    (query: string) => {
      setSearches(previous => previous.filter(item => item !== query));
    },
    [setSearches]
  );

  const clear = useCallback(() => {
    setSearches(() => EMPTY);
  }, [setSearches]);

  return { searches, remember, forget, clear };
}
