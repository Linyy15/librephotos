import { merge } from "lodash-es";
import legacy from "./localChineseLegacy.json";

const overlay = {
  sidemenu: { privatespace: "私密空间" },
  photodisplay: {
    // 1.6.0.34：日期的两种排法。旧词条（order/newestFirst 等）在 legacy 里，方向行复用它们。
    dayLayout: "日期布局",
    layoutStandard: "标准",
    layoutCompact: "紧凑",
    layoutHint: "标准：每个日期独占一行；紧凑：较短的日期并排，不留空白。",
  },
  timelinefilter: {
    sortlabel: "排序",
    sort: {
      date: "按日期",
      size: "按文件大小",
      length: "按时长",
      largest: "从大到小",
      smallest: "从小到大",
      longest: "从长到短",
      shortest: "从短到长",
    },
    summary: { sortedby: "排序：{{what}}" },
  },
  duplicates: {
    dismissedMany_one: "已把 {{count}} 组标记为不是重复",
    dismissedMany_other: "已把 {{count}} 组标记为不是重复",
    autoResolve: "去重所选",
    autoResolveTitle_one: "处理这 {{count}} 组重复项？",
    autoResolveTitle_other: "处理这 {{count}} 组重复项？",
    autoResolveMessage: "每组保留最清晰的一张，其余移入回收站（清空回收站前都能恢复）。",
    autoResolved_one: "已处理 {{resolved}} 组，{{trashed}} 张照片移入回收站",
    autoResolved_other: "已处理 {{resolved}} 组，{{trashed}} 张照片移入回收站",
  },
  settings: {
    // 1.6.0.39：转码缓存
    videoplayback: "视频播放",
    videoCacheDescription:
      "浏览器解不了的视频会在播放时转码，转好的副本会留着，下次播放就能拖动。这里是这些副本占的空间。",
    videoCacheUsed: "已用 {{used}} / {{limit}}",
    videoCacheCount_one: "{{count}} 个视频",
    videoCacheCount_other: "{{count}} 个视频",
    videoCacheFree: "该磁盘剩余 {{free}}",
    videoCacheInFlight_one: "正在转码 {{count}} 个视频",
    videoCacheInFlight_other: "正在转码 {{count}} 个视频",
    videoCacheClear: "清空缓存",
    videoCacheEmpty: "现在没有可清的缓存。",
    videoCacheClearTitle: "清空转码缓存？",
    videoCacheClearMessage: "视频本身不会删；每个视频下次播放时会重新转码。",
    videoCacheCleared_one: "已清掉 {{count}} 个转码副本",
    videoCacheCleared_other: "已清掉 {{count}} 个转码副本",
    videoCacheDisabled: "这台服务器没有启用缓存：转码后的副本不会保留到下次播放。",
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

    emptyAlbum: "这个相册还是空的，上传照片或视频即可。",
    fileUnavailable: "无法读取这个文件。",
    unlockedExplanation: "这些相册不会出现在时间线、相册、搜索或共享里，没有口令就打不开。",
    all: "全部",
    video: "视频",
    uploadFiles: "上传文件",
    uploadedCount_one: "已上传 {{count}} 个文件。",
    uploadedCount_other: "已上传 {{count}} 个文件。",
    pickAlbumFirst: "先选一个相册再上传。",
    deleteAlbum: "删除相册",
    deleteAlbumBody: "删除「{{title}}」和里面的每个文件？它们也会从这台电脑上删除，无法撤销。",
    deleteItemBody: "删除这个文件？它也会从这台电脑上删除，无法撤销。",
    deleteItemHint: "方向键切换，Delete 键删除当前文件。",
    viewer: "私密空间内容",
    position: "{{index}} / {{total}}",
    previous: "上一张",
    next: "下一张",
    loading: "加载中…",
    emptySpace: "私密空间还没有内容：先建一个相册，再往里传文件。",
  },
  showhidepassword: "显示或隐藏密码",
  lightbox: { videoplayback: { resumed: "上次看到 {{time}}", continue: "从这里继续" } },
  mediafilter: { title: "媒体类型", photos: "仅照片", videos: "仅视频" },
  phototile: { filesize: "文件大小 {{size}}" },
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
