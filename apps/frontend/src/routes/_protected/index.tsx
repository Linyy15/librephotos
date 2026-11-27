import type { PigPhoto } from "@librephotos/api-client";
import { Photoset } from "@librephotos/api-client";
import { Text } from "@mantine/core";
import { IconFilterOff as FilterOff, IconPhoto as Photo } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetchDateAlbumQuery, useFetchDateAlbumsQuery } from "../../api_client/albums/hooks";
import { useLibraryOrderQuery } from "../../api_client/libraryOrder/hooks";
import { usePhotoOrder, useSetPhotoOrderMutation } from "../../api_client/user/hooks/usePhotoOrder";
import { useListFailure } from "../../components/common/useListFailure";
import { jobTypeLabel } from "../../components/job/jobTypeLabel";
import { TimelineLibrariesNote } from "../../components/libraryShare/TimelineLibrariesNote";
import { NO_PHOTO_GROUP, type PhotoGroup } from "../../components/photolist/photoGroup";
import { PhotoListView } from "../../components/photolist/PhotoListView";
import type { EmptyStateConfig, PigVisibleGroup } from "../../components/photolist/PhotoListView";
import { withPhotoSearch } from "../../components/photolist/photoSearch";
import {
  countActiveFilters,
  describeTimelineFilter,
  SHOW_EVERYTHING,
  timelineFilterKey,
  timelineFilterToBulkQuery,
  validateTimelineSearch,
} from "../../components/photolist/timelineFilter";
import { TimelineFilterPopover } from "../../components/photolist/TimelineFilterPopover";
import { describeTimelineSort, sortOrderBy, validateSortSearch } from "../../components/photolist/timelineSort";
import { usePagedPhotoList } from "../../components/photolist/usePagedPhotoList";
import { useHasNoScanDirectory } from "../../components/photolist/useScanEmptyStateAction";
import { useTimelineFilter } from "../../components/photolist/useTimelineFilter";
import { useOptionalUploadProcessing } from "../../components/upload";
import { importCounts } from "../../components/upload/uploadProcessing";
import { useWorkerStatus } from "../../hooks/useWorkerStatus";
import { i18nResolvedLanguage } from "../../i18n";
import { getPhotosFlatFromGroupedByDate } from "../../util/util";

export const Route = createFileRoute("/_protected/")({
  component: TimestampPhotos,
  // ?media=, ?hide_screenshots=, ?hide_documents=, ?favorites= override the
  // user's saved default timeline filter key by key; none of them is the
  // default. ?sort=size|length and ?desc= leave the days for one flat grid
  // (1.6.0.25). ?photo= is the photo open in the lightbox.
  validateSearch: withPhotoSearch(search => ({ ...validateTimelineSearch(search), ...validateSortSearch(search) })),
});

// One PhotoListView for both views: the days (the default) or, sorted by size
// or length, one flat grid of the same photos. The filter button is the same
// object, so an open popover survives the switch between them.
function TimestampPhotos() {
  const { t } = useTranslation();
  const [photosFlat, setPhotosFlat] = useState<PigPhoto[]>([]);
  const { workerRunningJob } = useWorkerStatus();
  // Uploads still being imported (#2739): the photos are on their way, like a running scan's.
  const openImports = useOptionalUploadProcessing()?.openImports;
  // Only an admin can set a user's scan folder, so "Go to Library" would be a
  // dead end; point at what others shared instead.
  const hasNoScanDirectory = useHasNoScanDirectory();
  const {
    current: filter,
    saved: savedFilter,
    ready: filterReady,
    sort,
    setFilter,
    setSort,
    reset: resetFilter,
    saveAsDefault,
    saving: savingDefault,
    libraryEmpty,
    failure: filterFailure,
  } = useTimelineFilter();
  const filterActive = countActiveFilters(filter) > 0;
  const filterKey = timelineFilterKey(filter);
  const orderBy = sortOrderBy(sort);
  const sorted = orderBy !== null;

  // Waits for the saved default: fetching before it loaded would show (and
  // cache) the unfiltered library for a moment.
  const photosQuery = useFetchDateAlbumsQuery(
    // With the libraries others share with me and I show in my timeline (#2731).
    { photosetType: Photoset.NONE, timelineFilter: filter, withLibraries: true },
    { skip: !filterReady || sorted }
  );
  const { data: photosGroupedByDate, isLoading, refetch } = photosQuery;
  const listFailure = useListFailure(photosQuery);

  useEffect(() => {
    if (photosGroupedByDate && !sorted) setPhotosFlat(getPhotosFlatFromGroupedByDate(photosGroupedByDate));
  }, [photosGroupedByDate, sorted]);

  // The day page to load, with the filter it was asked under: after the
  // filter changes, a day of the old list is not requested again under the
  // new filter (it may not even be in the new list).
  const [group, setGroup] = useState<PhotoGroup & { filterKey?: string }>(NO_PHOTO_GROUP);
  useFetchDateAlbumQuery(
    {
      album_date_id: group.id,
      page: group.page,
      photosetType: Photoset.NONE,
      timelineFilter: filter,
      withLibraries: true,
    },
    { skip: !group.id || !filterReady || sorted || group.filterKey !== filterKey }
  );

  // Pig reports the date groups on screen; a group's first placeholder tile
  // names the page of that day still to load.
  const getAlbums = (visibleGroups: PigVisibleGroup<PigPhoto>[]) => {
    visibleGroups.reverse().forEach(photoGroup => {
      const firstTempObject = photoGroup.items.find(i => i.isTemp);
      if (firstTempObject) {
        const page = Math.ceil((parseInt(firstTempObject.id, 10) + 1) / 100);

        setGroup({ id: photoGroup.id, page, filterKey });
      }
    });
  };

  // The flat list's page, reset to the first whenever the view it belongs to
  // (its filter and its sort) changes: a page number of the old view names
  // other photos in the new one.
  const view = `${sort.key}:${sort.descending}:${filterKey}`;
  const [paged, setPaged] = useState({ view: "", page: 1 });
  const page = paged.view === view ? paged.page : 1;
  useEffect(() => {
    if (paged.view !== view) setPaged({ view, page: 1 });
  }, [paged.view, view]);
  const orderQuery = useLibraryOrderQuery(
    {
      orderBy: orderBy ?? "size",
      descending: sort.descending,
      filter: {
        media: filter.media,
        hideScreenshots: filter.hide_screenshots,
        hideDocuments: filter.hide_documents,
        favorite: filter.favorites,
      },
      page,
    },
    { skip: !filterReady || !sorted }
  );
  const flatList = usePagedPhotoList(orderQuery, page, next => setPaged({ view, page: next }));
  const orderFailure = useListFailure(orderQuery);
  const { refetch: refetchOrder } = orderQuery;

  // The first load of the view on screen; a later page (or the old view's data
  // while the new one arrives) keeps the grid up instead of blanking it.
  const loading = sorted
    ? !filterReady || orderQuery.data === undefined
    : isLoading || (!filterReady && !filterFailure);
  // The empty state's "Refresh" refetches whichever list the view reads.
  const refresh = useCallback(() => {
    if (sorted) void refetchOrder();
    else void refetch();
  }, [sorted, refetchOrder, refetch]);

  // Check if a scan-related job is running
  const isScanRunning =
    workerRunningJob &&
    (workerRunningJob.job_type_str?.toLowerCase().includes("scan") ||
      workerRunningJob.job_type_str?.toLowerCase().includes("photo"));

  const emptyStateConfig: EmptyStateConfig = useMemo(() => {
    if (isScanRunning && workerRunningJob) {
      return {
        icon: <Photo size={40} />,
        title: t("emptystate.scanning.titlewithjob", { job: jobTypeLabel(workerRunningJob, t) }),
        description: t("emptystate.scanning.refresh"),
        actionLabel: t("emptystate.scanning.refreshButton"),
        onAction: refresh,
        progress: {
          current: workerRunningJob.progress_current ?? 0,
          target: workerRunningJob.progress_target ?? 0,
        },
      };
    }

    if (openImports && openImports.length > 0) {
      const { ready, total } = importCounts(openImports);
      return {
        icon: <Photo size={40} />,
        title: t("emptystate.importing.title"),
        description: t("emptystate.importing.description"),
        actionLabel: t("emptystate.scanning.refreshButton"),
        onAction: refresh,
        progress: { current: ready, target: total },
      };
    }

    // An empty library says so even with a saved default; only a filter that
    // hides photos the library does have gets the "nothing matches" state.
    if (filterActive && !libraryEmpty) {
      return {
        icon: <FilterOff size={40} />,
        title: t("timelinefilter.empty.title"),
        description: t("timelinefilter.empty.description"),
        actionLabel: t("timelinefilter.empty.action"),
        onAction: () => setFilter(SHOW_EVERYTHING),
      };
    }

    if (hasNoScanDirectory) {
      return {
        icon: <Photo size={40} />,
        title: t("emptystate.photos.title"),
        description: t("emptystate.photos.noscandirectory"),
        actionLabel: t("sidemenu.sharedwithyou"),
        actionLink: "/sharing/withme/albums",
      };
    }

    return {
      icon: <Photo size={40} />,
      title: t("emptystate.photos.title"),
      description: t("emptystate.photos.description"),
      actionLabel: t("emptystate.goToLibrary"),
      actionLink: "/library",
    };
  }, [
    t,
    isScanRunning,
    workerRunningJob,
    openImports,
    refresh,
    filterActive,
    libraryEmpty,
    setFilter,
    hasNoScanDirectory,
  ]);

  // Select-all carries the filter on screen, so "select all, then delete"
  // never reaches the screenshots or documents the timeline hides.
  const photosetQuery = useMemo(() => timelineFilterToBulkQuery(filter), [filter]);

  // Under the counter: what the filter hides and how the flat list is ordered.
  const filterSummary = useMemo(() => {
    const sortedBy = describeTimelineSort(sort, t);
    const filtered = filterActive
      ? t("timelinefilter.filtered", { summary: describeTimelineFilter(filter, t, i18nResolvedLanguage()) })
      : null;
    const line = [filtered, sortedBy].filter(Boolean).join(" · ");
    return line ? (
      <Text ta="left" size="sm" c="blue">
        {line}
      </Text>
    ) : null;
  }, [filterActive, filter, sort, t]);
  // Whose libraries the timeline shows besides mine (#2731), beside the title.
  // The flat sorted view is my own photos only, so the note would be wrong there.
  const librariesNote = useMemo(() => (sorted ? null : <TimelineLibrariesNote />), [sorted]);

  // The day order belongs to the filter, where the sort lives (1.6.0.34): the
  // popover takes it from the user and saves it at once, so every date-grouped
  // list follows (#2712).
  const { order } = usePhotoOrder();
  const { mutate: setPhotoOrder } = useSetPhotoOrderMutation();

  const filterButton = useMemo(
    () => (
      <TimelineFilterPopover
        current={filter}
        saved={savedFilter}
        onChange={setFilter}
        sort={sort}
        onSortChange={setSort}
        order={order}
        onOrderChange={next => setPhotoOrder({ order: next })}
        onReset={resetFilter}
        onSaveDefault={saveAsDefault}
        saving={savingDefault}
        ready={filterReady}
      />
    ),
    [
      filter,
      savedFilter,
      setFilter,
      sort,
      setSort,
      order,
      setPhotoOrder,
      resetFilter,
      saveAsDefault,
      savingDefault,
      filterReady,
    ]
  );

  return (
    <PhotoListView
      title={t("photos.photos")}
      loading={loading}
      photoset={sorted ? flatList.photosFlat : (photosGroupedByDate ?? [])}
      idx2hash={sorted ? flatList.photosFlat : photosFlat}
      updateGroups={sorted ? undefined : getAlbums}
      updateItems={sorted ? flatList.loadVisiblePage : undefined}
      numberOfItems={sorted ? flatList.photosFlat.length : undefined}
      selectable
      // "3,062 videos", not photos, when the filter keeps only videos.
      countsVideos={filter.media === "videos"}
      // The sorted grid is the cleanup view: each tile says how big it is.
      sizeBadge={sorted}
      emptyStateConfig={emptyStateConfig}
      error={(sorted ? orderFailure : listFailure) ?? filterFailure}
      photosetQuery={photosetQuery}
      additionalSubHeader={filterSummary}
      titleBadge={librariesNote}
      headerActions={filterButton}
    />
  );
}
