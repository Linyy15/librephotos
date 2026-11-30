import { accessKeys, endpoints } from "@librephotos/api-client";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api";

/** Where this install answers (1.6.0.63): the LAN and tunnel addresses, and the scheme. */
export const useAccessInfoQuery = () =>
  useQuery({
    queryKey: accessKeys.info(),
    queryFn: () => endpoints.fetchAccessInfo(apiClient),
    staleTime: 60_000,
  });
