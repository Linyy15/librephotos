import { createFileRoute } from "@tanstack/react-router";
import { LargeFilesPage } from "../../components/largefiles/LargeFilesPage";

// The Largest files view: the library ordered by size, video length or date,
// which the date-grouped lists cannot do.
export const Route = createFileRoute("/_protected/large-files")({
  component: LargeFilesPage,
});
