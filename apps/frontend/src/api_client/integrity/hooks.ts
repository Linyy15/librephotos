import { endpoints, integrityKeys } from "@librephotos/api-client";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api";

/** The library's integrity report (1.6.0.41): counts of what is missing, and the first photos. */
export const useIntegrityReportQuery = () =>
  useQuery({
    queryKey: integrityKeys.report(),
    queryFn: () => endpoints.fetchIntegrityReport(apiClient),
    staleTime: 60_000,
  });
