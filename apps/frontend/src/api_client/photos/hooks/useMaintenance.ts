import { endpoints } from "@librephotos/api-client";
import type { MaintenanceReport } from "@librephotos/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../api";

const maintenanceKeys = {
  report: ["maintenance", "report"] as const,
};

/** What the database file wastes, and whether it may be compacted now. */
export const useMaintenanceReportQuery = () =>
  useQuery<MaintenanceReport>({
    queryKey: maintenanceKeys.report,
    queryFn: () => endpoints.fetchMaintenanceReport(apiClient),
  });

/** Rewrite the database file without its free pages. */
export const useVacuumMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => endpoints.runVacuum(apiClient),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: maintenanceKeys.report }),
  });
};
