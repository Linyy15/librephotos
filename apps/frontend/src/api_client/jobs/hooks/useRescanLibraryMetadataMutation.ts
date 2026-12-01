import { endpoints } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "../../api";

/**
 * Read every file of the library again, for the metadata an earlier read could not get (1.6.0.58).
 * The mutation's success is toasted by the caller: it names how many files are being read.
 */
export const useRescanLibraryMetadataMutation = () =>
  useMutation({
    mutationFn: () => endpoints.rescanLibraryMetadata(apiClient),
  });
