import { Button } from "@mantine/core";
import { IconUsers } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useTrainFacesMutation } from "../../api_client/faces";

/**
 * The button under an empty People row (1.6.0.46): clustering only runs after a
 * scan or when someone asks, so a library with faces and no people looks broken
 * until this is pressed. Same job as Settings > Faces > Train faces.
 */
export function TrainFacesButton() {
  const { t } = useTranslation();
  const { mutate: trainFaces, isPending } = useTrainFacesMutation();
  return (
    <Button
      variant="light"
      size="xs"
      leftSection={<IconUsers size={14} />}
      loading={isPending}
      onClick={() => trainFaces()}
    >
      {t("emptystate.people.start")}
    </Button>
  );
}
