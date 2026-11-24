import { endpoints, vaultKeys, type VaultItem } from "@librephotos/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiClient } from "../api";
import { mutationErrorMeta, type MutationErrorOptions } from "../mutationErrors";

/**
 * The private space. The grant token from an unlock is kept in component state
 * only: it is never written to storage, so a reload locks the space again.
 */

export const useVaultStatusQuery = (grant: string, enabled: boolean) =>
  useQuery({
    queryKey: vaultKeys.status(grant),
    queryFn: () => endpoints.fetchVaultStatus(apiClient, grant || undefined),
    enabled,
    // The grant expires server-side; asking again keeps the badge honest.
    staleTime: 30_000,
  });

export const useVaultAlbumsQuery = (grant: string) =>
  useQuery({
    queryKey: vaultKeys.albums(grant),
    queryFn: () => endpoints.fetchVaultAlbums(apiClient, grant),
    enabled: grant !== "",
  });

export const useVaultAlbumItemsQuery = (albumId: number | null, grant: string) =>
  useQuery({
    queryKey: vaultKeys.items(albumId ?? 0, grant),
    queryFn: () => endpoints.fetchVaultAlbumItems(apiClient, albumId ?? 0, grant),
    enabled: albumId !== null && grant !== "",
  });

function useRefreshVault() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: vaultKeys.all });
}

export const useSetVaultPassphraseMutation = (options: MutationErrorOptions = {}) => {
  const refresh = useRefreshVault();
  return useMutation({
    meta: mutationErrorMeta(options),
    mutationFn: (data: { passphrase: string; current_passphrase?: string }) =>
      endpoints.setVaultPassphrase(apiClient, data),
    onSuccess: refresh,
  });
};

export const useUnlockVaultMutation = () =>
  useMutation({
    mutationFn: (passphrase: string) => endpoints.unlockVault(apiClient, passphrase),
  });

export const useLockVaultMutation = () => {
  const refresh = useRefreshVault();
  return useMutation({
    mutationFn: () => endpoints.lockVault(apiClient),
    onSettled: refresh,
  });
};

export const useCreateVaultAlbumMutation = (grant: string, options: MutationErrorOptions = {}) => {
  const refresh = useRefreshVault();
  return useMutation({
    meta: mutationErrorMeta(options),
    mutationFn: (title: string) => endpoints.createVaultAlbum(apiClient, title, grant),
    onSuccess: refresh,
  });
};

export const useUploadVaultItemMutation = (albumId: number, grant: string, options: MutationErrorOptions = {}) => {
  const refresh = useRefreshVault();
  return useMutation({
    meta: mutationErrorMeta(options),
    mutationFn: (file: File) => endpoints.uploadVaultItem(apiClient, albumId, file, grant),
    onSuccess: refresh,
  });
};

/**
 * One item as an object URL, fetched with the grant; the URL is revoked when
 * the tile goes or the item changes. An <img> cannot send the grant header,
 * so the bytes are fetched here.
 */
export function useVaultItemUrl(item: Pick<VaultItem, "id">, grant: string) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    setFailed(false);
    endpoints
      .fetchVaultItemBlob(apiClient, item.id, grant)
      .then(blob => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item.id, grant]);
  return { url, failed };
}

export type { VaultItem };
