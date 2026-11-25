import { merge } from "lodash-es";
import legacy from "./localChineseLegacy.json";

const overlay = {
  sidemenu: { privatespace: "私密空间", largefiles: "大文件" },
  largefiles: {
    title: "大文件",
    subtitle: "按大小、时长或时间排列，而不是按天",
    bySize: "按大小",
    byLength: "按时长",
    byDate: "按时间",
    descending: "从大到小",
    ascending: "从小到大",
    videosOnly: "只看视频",
    name: "文件",
    size: "大小",
    length: "时长",
    taken: "时间",
    modifiedTime: "文件时间",
    addedTime: "入库时间",
    video: "视频",
    more: "显示更多",
    empty: "没有符合条件的文件",
    emptyDescription: "关闭筛选，或先扫描图库。",
    failed: "列表加载失败。",
  },
  vault: {
    title: "私密空间",
    passphrase: "口令",
    newPassphrase: "新口令",
    repeatPassphrase: "再次输入口令",
    currentPassphrase: "当前口令",
    passphraseTooShort: "至少需要 8 个字符。",
    passphraseMismatch: "两次输入的口令不一致。",
    setupFailed: "口令没能保存。",
    wrongPassphrase: "口令不正确。",
    problem: "未保存",
    setupExplanation: "为独立的相册和文件空间设置一个口令。它不是你的账户密码，刷新页面后需要重新输入。",
    unlockExplanation: "输入这个空间的口令。它与你的账户密码无关。",
    unlock: "解锁",
    savePassphrase: "保存口令",
    changePassphrase: "修改口令",
    notEncryption: "私密空间只是让文件不出现在图库里，并没有加密：拿到这台电脑或数据目录的人仍能读取它们。",
    lock: "锁定",
    newAlbum: "新相册",
    albumName: "相册名称",
    createAlbum: "创建相册",
    noAlbums: "还没有相册。",
    items: "内容",
    upload: "上传",
    emptyAlbum: "这个相册还是空的，上传照片或视频即可。",
    open: "打开",
    fileUnavailable: "无法读取这个文件。",
    unlockedExplanation: "这些相册不会出现在时间线、相册、搜索或共享里，没有口令就打不开。",
  },
  mediafilter: { title: "媒体类型", photos: "仅照片", videos: "仅视频" },
  sitesettings: {
    updatecheck_local:
      "本地定制版 {{current}}：官方更新检查已关闭，不会下载官方版本覆盖本地改动。新版本请手动覆盖安装。",
  },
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
