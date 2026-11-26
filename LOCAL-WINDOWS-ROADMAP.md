# LibrePhotos Windows 本地更新

起点：官方 `1.6.0`（`db70302`）。先在源码分支实现并用独立测试图库验收，最后再构建 Windows 安装成品。`1.6.0.1` 仍是当前安装版本，预览版不替换现有程序和数据目录。

节奏：每版只做一个小主题；任何一版出现问题，下一版即为修复版，后续主题顺延。第一轮（1.6.0.9 ~ 1.6.0.21）已全部交付；第二轮 2026-11-26 定稿到 1.6.0.30，装机检查点在 1.6.0.30。

## 计划中的版本（2026-11-26 晚按用户拍板重排：先修日常痛点，私密空间放最后认真做）

用户 2026-11-26 明确回应：新顺序「1 没问题、2 没问题、3 选 A」——即先做下面第 1 项，
再做 UI/手机走查，**私密空间按 A（认真重做）放在最后**，不再抢在最前面。

| 顺序 | 主题（版本号按需递增，一次一版） | 要解决的问题 | 验收 |
|---|---|---|---|
| **1（本轮）** | **筛选关闭修复 + 「大文件」并入主图库筛选**（1.6.0.25） | 用户原话「现在筛选你不再次点击他不会关闭」；「大文件我不觉得应该是一个单独的页面而是筛选中的功能」 | 见「已交付的版本」1.6.0.25 行：桌面 Popover 与手机 BottomSheet 点外/Esc/再点都关闭；筛选里可选 日期/文件大小/时长 + 方向，非日期即整库平铺网格（缩略图、灯箱、多选移入回收站）；独立 `/large-files` 页面、导航入口与词条删除，旧链接重定向；`check` 表名修正 |
| **2（下一版）** | **UI 质量 + 手机操作逻辑专项**（1.6.0.26 候选） | 用户原话「现在 ui 感觉用起来不怎么样」「通过手机使用但操作逻辑不算好」；手机底部栏 5 个 tab（图库/相册/共享/私密空间/账户）仍偏挤 | 真实手机视口（390×844）逐页无遮挡截图（先关掉测试环境弹窗）；底部栏收回到 3–4 个主入口（私密空间/回收站进二级）；点按目标、间距、层级、暗色模式逐页清单并修完 |
| **3** | **私密空间按 A 重做**（1.6.0.27 候选） | 半成品：整文件下载才显示、只能单文件上传、不能删除、无查看器、「全部」视图缺失 | 打开相册只请求缩略图；Range 流式鉴权播放（不再整文件进内存）；批量上传；条目/相册删除（确认）；灯箱查看器（上一张/下一张/删除）；「全部」视图；手机可用。文档仍须说明它是访问控制而非磁盘加密 |
| P1 | **大文件清理工作流收尾** | 平铺网格里已能多选→回收站；还缺「看得到每个文件多大」（目前大小在灯箱详情里） | 网格瓦片带大小徽标（或详情行），误删可恢复，删除不阻塞队列 |
| P1 | **备份一键化** | 升级前要手工 PowerShell 复制数据库 | 托盘「备份数据库」一键备份到 `备份\db-<版本>-<时间戳>\`；`check` 显示最近备份时间 |
| P2 | **CUDA 变体包** | 兑现 1.6.0.18 基准：装了 onnxruntime-gpu 时快 7–15 倍 | 变体包实测 openclip 走 CUDA；主包行为不变 |
| P2 | **收尾**（长测修复 + 上游 PR + 全量回归 + 装机检查点） | 收敛质量、贡献上游、留可核对的验收 | 反馈修完或**如实记为未收到**；PR 草稿就绪；后端全量测试本机绿；装机清单核对通过 |
## 未排入的候选（需要时再插，不占版本号）

- 电视 DLNA/投屏：局域网讨论已排除（只要手机+电脑浏览器）；要电视遥控器翻相册时再单独立项。

原候选「大文件视图二期」「版本治理（含上游 PR 整理）」已排入第二轮（见上表）；「局域网手工试法」已被 1.6.0.20 的内置局域网模式取代。

私密空间不是磁盘加密：拥有 Windows 文件权限或备份的人不受应用口令限制。首版私密空间不接普通照片表、公共媒体路由、共享、AI 或移动离线同步。换内核只在现有方案无法满足需求且迁移/回滚都已验证时考虑。

## 中文术语表（1.6.0.15 定稿）

- 导航「图库」：`sidemenu.photos`（导航、快捷键 g p、分享页照片页签）译「图库」，指整个库；单张照片在正文里仍叫「照片」。`sidemenu.library` 已弃用（在 unusedKeysBaseline），不撞词。
- 计数「照片和视频」：凡同时计照片与视频的文案用「照片和视频」，单数用「照片或视频」（如 `photosandvideos_one/other`、`librarySummary`、`emptyConfirmMessage`）。
- 单条按类型：只涉照片说「照片」，只涉视频说「视频」，不混用。
- 设置里保持「扫描目录」：与「图库」区分——扫描目录是文件夹路径（`scandirectory` 及设置页相关词条），图库是库里已有的照片和视频。
- 「回收站」与「已移出图库」：`photos.deleted` 在 zh_Hans 为「回收站」、覆盖层为「已移出图库」，按语境沿用，不统一。

## 已交付的版本

| 版本 | 内容 |
|---|---|
| 1.6.0.2 | 仅移出相册、照片/视频入口、视频默认暂停、中文词条覆盖层 |
| 1.6.0.3 | 私密空间（后端与页面） |
| 1.6.0.4 | 跨盘目录选择、WebGPU 打包与遗留变量清理（GPU 实测） |
| 1.6.0.5 | 大文件排序视图、文件大小记录与回填命令 |
| 1.6.0.6 | 托盘菜单与状态中文化 |
| 1.6.0.7 | 实例锁被拒后短重试与双语文案（报出具体文件路径） |
| 1.6.0.8 | 实例锁容错（临时锁降级、再失败无锁启动）；`Errno 13` 根因修复：1.6.0.2~1.6.0.7 的安装目录解压在 DSH 工作区内，产物继承 Low 完整性标签，Windows 以低完整性运行程序导致数据目录全部拒写；安装位置改到工作区外，启动器检出标签即报真因 |
| 1.6.0.9 | 磁盘状态卡原生化：后端 `GET /api/library/disk-usage/` 按扫描根目录报每卷真实容量，侧边栏存储卡直连；删除外挂 `stats_server.js`、启动器不再查找 Node（`LIBREPHOTOS_NODE`/`LIBREPHOTOS_STATS_DRIVES` 作废）；拔盘行标灰「磁盘不可用」 |
| 1.6.0.10 | 扫描器离线感知：`LibraryOfflineBanner` 在任一库目录不可读时全站顶部提示并说明照片保留、15 秒轮询插回即消失、可一键重扫；`Intl` 语言标签修复原生化（`zh_Hans` 不再直接传给 `Intl`，替换 `fix_ascii` 热补丁），新增架构守卫测试 |
| 1.6.0.11 | 安全增量补扫：扫描失败按四类计数（读不到/已消失/格式不支持/可重试）记入 `result.error_kinds`，任务页「部分失败」按类别说明；补扫只处理差异（按 `indexed_mtime_ns` 比较，1.6.0.11 前已具备） |
| 1.6.0.12 | 队列可见性：`/api/rqavailable/` 新增 `queue_waiting` 与 `queue_by_type`（ORM 队列按 job_id 反查类型），设置页忙碌提示显示积压数量；取消后自动刷新（此前已具备） |
| 1.6.0.13 | 入库即显示：缩略图行创建时写方形占位比例 `Thumbnail.PLACEHOLDER_ASPECT_RATIO`，照片立刻出现在网格；渲染后由真实比例替换，失败则停在占位但**不再隐藏**；`backfill_missing_aspect_ratios` 同时重试占位值。哈希逻辑未改动 |
| 1.6.0.14 | 深扫入队顺序原生化（`api/jobs/file_order.py`）：≥300MB 任务入队后 lock 推后、20 秒步进、上限 20 分钟（参数同 tune_queue.py），小文件自然在前；`enqueue_task_later` 承载延迟，worker 只取 lock 已过期的任务 |
| 1.6.0.15 | 中文术语定稿：导航「图库」、计数「照片和视频」、单条按类型、设置保持「扫描目录」；补齐导航「大文件/私密空间」回落英文的键；术语表写入路线图 |
| 1.6.0.16 | 词条覆盖率 100%（补齐 largefiles/vault/selectionactions 共 46 个缺失键）；报错 toast 汉化：`api_client/translateServerMessage.ts` 按 backend `serverCode`/精确消息映射 71 条，仅 zh_Hans 替换，英文与其它语言保持原文 |
| 1.6.0.17 | 中文排版观感：主题 fontFamily 前置系统中文字体（微软雅黑/PingFang/Noto CJK），全局 `text-autospace` 让中英数字混排自动留间隙、`text-spacing-trim` 修正行首标点；全 UI 走查 |
| 1.6.0.18 | GPU 基准：真实图库子集（100 张）实测 CUDA vs WebGPU vs CPU（openclip 视觉编码器）；结论见下，本版不改二进制 |
| 1.6.0.19 | GPU 落地：默认 provider 改为 `CUDA → CPU`，WebGPU 改为 `ONNX_PROVIDERS` 显式 opt-in（修正了发布包默认走 WebGPU 比 CPU 慢 8–37 倍的性能回归）；`IMAGE_BATCH_SIZE` 16→8 避开 8GB 卡 batch=16 退化区；插件保留随包 |
| 1.6.0.20 | 局域网共享：`LIBREPHOTOS_LAN=1` 绑 `0.0.0.0`；`librephotos/lan.py` 在 Django 加载前自动把本机局域网 IP 写进 `CSRF_TRUSTED_ORIGINS`（手机 POST 不再 403，是唯一缺口）；托盘显示局域网地址/复制/防火墙帮助/开机自启切换（HKCU Run key）；手机端到端为用户执行项 |
| 1.6.0.21 | 路线图里程碑 / 装机检查点：新增 `librephotos.exe check` 一键体检命令（不启服务、不加载 Django，只读 DB 文件，打印版本/数据目录/照片·用户·相册·人脸计数/磁盘余量，退出码 0/1/2）；给出装机、连续一周长测、多设备并发的验收清单。长测与多设备稳定性是用户执行项，代码已就位，诚实标记待用户执行 |
| 1.6.0.22 | 版本治理落地：新增 `local` 更新状态（`librephotos/versioning.py` 判定四段本地版号），管理页/托盘/`check` 明示「本地定制版、官方更新关闭、手动覆盖升级」，不再误显示「开发版」；顺带修 1.6.0.20 的托盘菜单顺序回归，并修复打包缺陷：`start.ps1` 改 UTF-8 带 BOM（此前无 BOM 在中文 Windows PowerShell 5.1 下语法报错、无法双击启动，1.6.0.20/21 同受影响）。本机已装机实测：局域网 IP `192.168.1.22:8000` 页面与健康检查均 200 |
| 1.6.0.23 | 手机端适配（用户指定优先）：大文件视图手机布局（筛选移标题下方换行、5 列表格改行式列表：缩略图+名称截断+大小·时长·日期元信息行），桌面 ≥768px 表格保留；真实手机视口实测（Edge 390×844、中文界面，独立测试后端 8123 + vite 5173，未碰用户实例）：登录/时间线/大文件/私密空间/设置五页横向溢出全为 0px，筛选控件在标题下方且在视口内；装机后又在真实实例复检（手机视口 0px 溢出）。顺带修 fork 预存前端规约漂移：`servererror_keys.generated.ts` 改名 `serverErrorKeys.ts`（去下划线、类型提为 `Partial<Record<string, ParseKeys>>`、去掉不安全断言）、`routeTree.gen.ts`/`App.tsx`/`api.ts` 格式化，前端 eslint/tsc/prettier/vitest 全绿 |
| 1.6.0.24 | 每个文件都有时间 + 文件大小补齐（用户反馈）：`Photo.file_modified`（迁移 0227）记录文件修改时间，扫描写入、`manage backfill_file_modified` 回填存量；大文件页按 `Coalesce(拍摄时间, 文件修改时间, 入库时间)` 排序，接口新增 `time`/`time_source`（exif/modified/added），前端注明「文件时间/入库时间」；对真实库执行 `backfill_file_sizes`（3264 条，0 缺失）与 `backfill_file_modified`（3201 条） |
| 1.6.0.25 | 「大文件」并入主图库筛选 + 筛选关闭修复（用户指定的顺序，私密空间顺延到最后） |

### 1.6.0.25 明细（2026-11-26）

**筛选关闭**（用户原话「现在筛选你不再次点击他不会关闭」）——根因不是「点外面没实现」，而是
**受控 Popover 只传了 `onClose` 没传 `onChange`**：Mantine 9 里 `opened` 一旦传入就是受控，
点外部/Esc 只走 `onChange`，`onClose` 只在 `opened` 真的变化后才触发，于是永远关不掉，只能再点按钮
（按钮自己 `toggle` 才改状态）。修的四处：

- `HeaderActionsMenu`（页头 ⋯ 的「视图选项」弹窗，用户最可能点的那个）与 `UserAlbumCard`
  （相册卡片的「共享给」弹窗）补上 `onChange`。
- 时间线筛选本身改为受控：媒体类型/排序选中后自动关闭（视图当场变了），开关类保持打开便于连调；
  同时补了 `TimelineFilterPopover.test.tsx` 的「点面板外关闭」「再点按钮关闭」用例（此前没有任何
  用例覆盖关闭行为，这也是 bug 能活下来的原因）。

**排序并入筛选**（用户原话「大文件我不觉得应该是一个单独的页面而是筛选中的功能」）：

- 时间线筛选顶部新增「排序」：日期（默认）/ 文件大小 / 时长，非日期时再给方向（最大/最小、最长/最短）。
  排序**不属于保存的默认筛选**（只进 URL `?sort=&desc=`），所以「保存为默认」不会把库锁在排序视图里。
- 选大小/时长后，主图库不再按天分组，而是**整库一个平铺网格**：缩略图、灯箱连看、多选→移入回收站，
  与时间线同一套筛选（媒体类型、隐藏截图/文档、只看收藏）和同一套选择/删除流程。
- 后端：旧 `/api/large-files/`（1.6.0.5）改名 `/api/library/ordered/` 并重写——照片集合直接取
  `api.timeline.photos.own_view`（与 `/api/days/` 同一份条件），行里补上瓦片要画的字段（宽高比、
  type、HDR、动画预览、poster）。不再有 `videos_only`（媒体类型过滤已经覆盖）。
- 删除独立页面 `LargeFilesPage` 及其测试/样式、导航「大文件」入口、`largefiles.*` 与
  `sidemenu.largefiles` 词条、前端 `largeFiles` 接口层；`/large-files` 路由保留为**重定向**到
  `/?sort=size`，旧书签不 404。
- 顺手修掉一个真 bug：时间线的照片集合没排除 `removed=True`（正在清理/墓碑）的照片，
  `visible_photo_q` 一直排除；现在 `/api/days/` 与排序视图都不再列出。
- 顺手去掉重复控件：主图库标题下的「时间线/仅照片/视频」胶囊行删除（标题下拉里本来就有这三个视图），
  媒体类型只在筛选里出现一次。
- 「每个文件多大」目前仍要点开灯箱看详情；瓦片上显示大小列为 P1 收尾项（见计划表）。

**check 命令**：`api_photo_metadata`/`auth_user`/`api_album` 三个表名在真实库里不存在，所以 5 行只印出
2 行。改为真实表名（`api_file`/`api_user`），相册按四张表求和（user/auto/thing/place），
`test_check.py` 也改成建真实表名——旧测试自建 `auth_user`/`api_album`，属于「测试自证」。
本机真实库实测：Photos 3207、Files 3267、Users 2、Albums 251、People 20。

**私密空间页**：去掉与页头重复的第二个大标题，锁定按钮移到页头动作区。

**工具链**：`scripts/typecheck.py` 从 8 个错误降到 **0**（`autostart.py` 的 winreg 在
`platform = "linux"` 下不可见→改用 importlib 运行时取模块；`tray.py` 可空回调类型；`backfill_file_modified`
的 `main_file` 空值保护），`mypy-baseline.txt` 仍为空；前端 `knip`、`prettier --check`、`eslint
--max-warnings 0`、`tsc` 全绿（顺带清掉 2 处历史 knip 未用导出、1 个超宽行的格式化欠账）。

**装机后又补的三处**（真实实例验证时发现）：

- 手机筛选按钮补 `aria-expanded`（桌面 Popover 由 Mantine 自己给，手机我手写的 `ActionIcon` 没给；
  顺手给搜索页的筛选按钮也补上）。
- 「全选」的照片集合也补 `removed=False`（`api/photos/selection.py`）：与时间线/排序视图一致，
  不会把正在清理的照片选进去。
- 计数文案：筛选只留视频时，页头计数说「3,062 个视频」而不是「3,062 张照片」
  （`PhotoListView` 新增 `countsVideos` 覆盖，时间线传 `filter.media === "videos"`）。

**`check` 的另一个坑（不是代码错）**：`--data-dir` 必须写在子命令**前面**
（`librephotos.exe --data-dir D:\librephotos\data check`）。写成 `check --data-dir ...` 时 argparse
直接报 usage 并退出 2，上一轮「未捕获到输出」就是这个原因；本次已用装好的程序实测正确输出。
`check` 报告里的破折号改成了 ASCII `-`，中文 Windows 控制台不再显示乱码。

**构建环境**：本机用户名含中文，Nuitka 无法在 `C:\Users\<中文>\AppData\Local\Nuitka` 建缓存
（`FATAL: failed to create cache directory`），链接器也会在中文 `%TEMP%` 下报 `LNK1104`。构建前必须设
`NUITKA_CACHE_DIR=D:\librephotos\_source\.local-build\nuitka-cache` 和
`TEMP/TMP=D:\librephotos\_source\.local-build\tmp`，否则两次失败都在这里。

**验证（2026-11-26 装机实测）**：后端相关测试全过（排序接口 20、`check` 7、日期视图/私密空间/跨租户、
基础设施守卫 109、托盘与迁移 267、全选 124），`typecheck` 0；前端 4683 项与各检查全绿；冒烟通过；
Edge + Playwright 在真实实例上 18/18 通过（手机 390×844 触摸视口与桌面 1280×800 各一套，见
发行说明的逐项结果），截图在 `.local-build\mobile-rig\shots\10..22`。装好的 `check` 输出：
Photos 3207 / Files 3267 / Users 2 / Albums 251 / People 20 / 661 GB 余量。安装包 SHA256
`44db3e40ebc9eab85ca6147dc13cc7205a929fca2f0c70ebd5e7f86061dd8107`。

1.6.0.8 的教训：在 DSH 工作区（`D:\librephotos`）根目录内构建或解压的文件会继承 Low 强制完整性标签（移除需管理员），从带标签的可执行文件启动的进程写不了任何中完整性目录（锁、数据库、日志全部 `[Errno 13]`）。**2026-11-26 目录整理后的现状**：D 盘只剩 `D:\librephotos` 一个项目文件夹（`_source` 源码、`app` 程序、`data` 数据、`发布`、`备份`、`_archive`）。其中 `app\`、`data\` 是从工作区外移入的，实测新建文件**不带**标签（`icacls` 无 Mandatory Label 行），因此可以解压新版本到 `app\librephotos`；**唯一禁止的是把程序解压到工作区根目录**（根目录仍带 Low 标签）。

## GPU 基准（1.6.0.18 实测）

机型：RTX 3070 8GB，驱动 610.60，Windows，ONNX Runtime 1.31.1。模型：`openclip_vitb32/visual.onnx`（扫描主负载，335 MB）。输入：真实图库的 100 张照片，224×224，ImageNet 归一化；每个 provider 独立进程、先暖机再计时。脚本与原始日志在 `.local-build\gpu_benchmark*.py`、`bench-results*.log`（未入库）。

**单图（batch=1）每图耗时，越小越好：**

| Provider | 耗时 | 相对 CPU |
|---|---|---|
| **CPU** | **27 ms** | 基准 |
| CUDA（暖机后） | 3.9 ms | 快 7× |
| CUDA（冷启动首次） | 708 ms | 慢 26×（模型编译一次性成本） |
| WebGPU | 731 ms | 慢 27× |

**批处理每图耗时（生产侧车 `IMAGE_BATCH_SIZE = 16`，最右列是真实负载）：**

| batch | 1 | 4 | 8 | 16 | 32 |
|---|---|---|---|---|---|
| CPU | 30 ms | 25 ms | 21 ms | 20 ms | 20 ms |
| CUDA | 3.9 ms | 2.6 ms | 2.1 ms | **101 ms** ⚠ | 94 ms ⚠ |
| WebGPU | 737 ms | 258 ms | 251 ms | 249 ms | 199 ms |

### 结论

1. **WebGPU 在这台机器上全程比 CPU 慢 8–37 倍**（200–740 ms vs 20–30 ms）。当前发布包只带普通 `onnxruntime` + WebGPU 插件、不带 `onnxruntime-gpu`，所以 `DEFAULT_PROVIDERS = (CUDA, WebGPU, CPU)` 实际命中 WebGPU——**发布包的 ML 推理比纯 CPU 还慢一个数量级**，这是真实的性能回归。
2. **CUDA 在 batch ≤ 8 时比 CPU 快 7–15 倍**（2–4 ms），但 8GB 卡在 batch = 16/32 出现退化（94–101 ms，比 batch=8 慢 50 倍、比 CPU 慢 5 倍；显存 6.5/8 GB，疑似回退/抖动）。生产侧车 `IMAGE_BATCH_SIZE = 16` 正好落在不稳定区，即使装了 onnxruntime-gpu 也不能无脑开。
3. **1.6.0.19 落地决策**：默认 provider 改为 `CUDA → CPU`，WebGPU 退为通过 `ONNX_PROVIDERS` 显式 opt-in。这样装了 onnxruntime-gpu 的 NVIDIA 机器走 CUDA（快），其余机器走 CPU（27 ms，比当前 WebGPU 快一个数量级）；想试 WebGPU 的用户可自行设置环境变量。同时评估把 `IMAGE_BATCH_SIZE` 降到 8 以避开 8GB 卡的退化区（需验证质量与吞吐）。
4. 本结论基于一台 8GB 卡；WebGPU 的 D3D12 后端在更高版本 ort 或 AMD/Intel 核显上表现可能不同。opt-in 默认是保守且可验证的选择，不锁死未来。

每个版本都在 `D:\librephotos\发布\` 下带着 zip、SHA256 和发行说明；冒烟测试与针对功能的端到端脚本见 `.local-build\`（未入库）。构建中间文件的清理时机与保留清单见 `D:\librephotos\本地版本说明.md`。
