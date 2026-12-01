/**
 * Naming the people the clustering found (1.6.0.50).
 *
 * Twenty clusters means twenty trips into a person page, each with a rename
 * dialog. This page asks once per person: their face, a name box, Enter to save
 * and move on, Skip to leave them for later. Saving uses the same rename call as
 * the person page, so everything that shows names updates.
 */
import { Button, Group, Image, Progress, Stack, Text, TextInput } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { createFileRoute, Link } from "@tanstack/react-router";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetchPeopleAlbumsQuery, useRenamePersonAlbumMutation } from "../../../api_client/albums/hooks";
import { unnamedPeople } from "../../../components/album/unnamedPeople";
import { EmptyState } from "../../../components/common/EmptyState";
import { ErrorState } from "../../../components/common/ErrorState";
import { ContentCard } from "../../../components/common/surfaces/ContentCard";
import { useListFailure } from "../../../components/common/useListFailure";
import { faceImageUrl } from "../../../components/facedashboard/personCover";
import { PageBody } from "../../../components/PageBody";
import { PageHeader } from "../../../components/PageHeader";
import { usePersonLabel } from "../../../util/personLabel";
import { makeNamePersonSchema } from "./-namePeople.schema";

export const Route = createFileRoute("/_protected/album/name-people")({
  component: NamePeoplePage,
});

function NamePeoplePage() {
  const { t } = useTranslation();
  const label = usePersonLabel();
  const people = useFetchPeopleAlbumsQuery();
  const failure = useListFailure(people);
  const rename = useRenamePersonAlbumMutation();
  const queue = useMemo(() => unnamedPeople(people.data ?? []), [people.data]);
  const [position, setPosition] = useState(0);
  const form = useForm({
    initialValues: { name: "" },
    validate: schemaResolver(makeNamePersonSchema(t), { sync: true }),
  });

  if (people.isLoading) {
    return <PageHeader title={t("namepeople.title")} />;
  }
  if (failure) {
    return <ErrorState failure={failure} />;
  }

  const current = queue[position];
  const save = (values: { name: string }) => {
    if (!current) return;
    rename.mutate(
      { id: current.id, personName: current.name, newPersonName: values.name.trim() },
      {
        onSuccess: () => {
          form.reset();
          setPosition(previous => previous + 1);
        },
      }
    );
  };

  return (
    <>
      <PageHeader title={t("namepeople.title")} subtitle={t("namepeople.subtitle")} />
      <PageBody>
        {current === undefined ? (
          <EmptyState
            icon={<Text size="xl">{t("namepeople.doneicon")}</Text>}
            title={t("namepeople.done")}
            description={t("namepeople.donedescription")}
          />
        ) : (
          <ContentCard padding="md" maw={520}>
            <Stack gap="sm">
              <Group justify="space-between">
                <Text size="sm" c="dimmed">
                  {t("namepeople.progress", { position: position + 1, total: queue.length })}
                </Text>
                <Text size="sm" c="dimmed">
                  {t("namepeople.faces", { count: current.face_count })}
                </Text>
              </Group>
              <Progress value={((position + 1) / queue.length) * 100} size="xs" />
              <Image
                src={faceImageUrl(current.face_url || current.face_photo_url)}
                alt={label(current.name)}
                h={240}
                fit="cover"
                radius="md"
                fallbackSrc="/unknown_user.jpg"
              />
              <form onSubmit={form.onSubmit(save)}>
                <TextInput
                  label={t("namepeople.name")}
                  description={label(current.name)}
                  placeholder={t("namepeople.placeholder")}
                  {...form.getInputProps("name")}
                  data-autofocus
                />
              </form>
              <Group>
                <Button onClick={() => form.onSubmit(save)()} loading={rename.isPending}>
                  {t("namepeople.save")}
                </Button>
                <Button variant="default" onClick={() => setPosition(previous => previous + 1)}>
                  {t("namepeople.skip")}
                </Button>
                <Button component={Link} to="/album/persons" variant="subtle" size="sm">
                  {t("namepeople.back")}
                </Button>
              </Group>
            </Stack>
          </ContentCard>
        )}
      </PageBody>
    </>
  );
}
