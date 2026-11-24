import { merge } from "lodash-es";
import legacy from "./localChineseLegacy.json";

const overlay = {
  mediafilter: { title: "媒体类型", photos: "仅照片", videos: "仅视频" },
  selectionactions: {
    removefromalbum: "仅移出相册…",
    removephotostitle_one: "从「{{title}}」移出 {{count}} 项？",
    removephotostitle_other: "从「{{title}}」移出 {{count}} 项？",
    removefromalbumdescription:
      "只移出这个相册中的所选项目，并移除它们在本相册中的评论和点赞。原文件、图库、其他相册和回收站不变。",
    removephotosselectall: "全选模式不支持此操作，请逐项选择要移出的内容。",
    selectphotosfirst: "请先选择至少一项。",
  },
};

/** Preserve the existing Windows translations without changing the community locale files. */
export function localChinese(upstream: unknown): typeof legacy {
  const resource = typeof upstream === "object" && upstream !== null ? upstream : {};
  return merge({}, legacy, resource, overlay);
}
