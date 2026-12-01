import { endpoints } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "../../api";

/** "What would this threshold find?": a count, nothing saved (1.6.0.52). */
export const usePreviewDuplicatesMutation = () =>
  useMutation({
    mutationFn: (visualThreshold: number) => endpoints.previewDuplicateGroups(apiClient, visualThreshold),
  });
