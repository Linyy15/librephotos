/**
 * 漫游版式试验页（2026-12-02）：同一个批次换几种排版，供挑选。
 *
 * 这是临时页面，选完就把选中的版式做进 /roam，本页随之删除。
 */
import { createFileRoute } from "@tanstack/react-router";
import { RoamLabPage } from "../../components/roam/RoamLabPage";

export const Route = createFileRoute("/_protected/roam-lab")({
  component: RoamLabPage,
});
