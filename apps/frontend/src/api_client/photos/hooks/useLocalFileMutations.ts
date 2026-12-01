import { endpoints } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "../../api";

/** Show the photo's file in the server desktop's file manager (1.6.0.51). */
export const useRevealPhotoFileMutation = () =>
  useMutation({
    mutationFn: (photoId: string) => endpoints.revealPhotoFile(apiClient, photoId),
  });

/** Open the photo's file with the desktop's default program (1.6.0.51). */
export const useOpenPhotoFileMutation = () =>
  useMutation({
    mutationFn: (photoId: string) => endpoints.openPhotoFileExternally(apiClient, photoId),
  });
