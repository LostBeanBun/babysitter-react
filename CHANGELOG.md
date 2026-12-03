# 更新日志

版本号唯一来源为 `package.json`（两端仓库保持同值），每次改动都必须升版并在此登记。
规则：`major` 不兼容变更 · `minor` 新功能 · `patch` 修复与内部调整。

## [1.16.37] - 2026-12-03

### 变更

- 月报拆出 `MonthlyReportBody`：月度汇总、上月日均对比、照护小结、成长速度与打印入口
- `MonthlyCard` 只保留月份范围、报表数据与照护洞察计算，模板与样式相应收敛
- 月报正文样式随组件迁移，打印规则按卡片模块拆分保留
- 新增两端组件测试：正文各区块渲染、照护空态、成长速度缺省、打印调用

### 修复

- React 端月报卡片引用了样式模块中不存在的 `monthly-card` 类，导致 DOM 上出现 `undefined` 类名

## [1.16.36] - 2026-12-03

### 变更

- 成长曲线的体重 / 身高 / 头围配置收敛到共享 `growthChartOption`（`services/chartOptions.ts`），两端逐字节同源
- 三份重复的坐标轴、图例、tooltip、WHO 参考线与用户测量线配置合并为一处
- React 端月龄换算改用共享 `addMonths`，与 Vue 端保持一致
- 共享测试补充 6 项：系列构成与配色、坐标轴单位、参考线月龄过滤、tooltip 百分位与空值

## [1.16.35] - 2026-12-03

### 变更

- 成长曲线拆出 `GrowthMetricChart`：单项指标的曲线卡、空态卡与 WHO 说明按钮
- 体重 / 身高 / 头围三块重复模板收敛为同一组件，`GrowthCurveCharts` 只负责数据与配置
- 新增两端组件测试：有数据渲染与说明按钮、无数据空态、全无数据由父级兜底

### 修复

- 成长曲线平板两列布局的卡片间距规则改用 `:deep()` 穿透子组件，两列间距恢复一致

## [1.16.34] - 2026-12-03

### 变更

- 提醒设置卡拆出 `NotifyStatusRow`：通知权限文案、色调圆点与状态行样式
- 已授权 / 未决定 / 已拒绝 / iOS 未安装 / 不支持五种映射收进组件
- `ReminderCard` 仅保留通知状态读取与提醒配置，模板与样式相应收敛
- 新增两端组件测试：五种状态文案与色调、状态切换更新

### 修复

- 通知状态行 `warn` 色调引用了未定义变量，改用现有 `--accent-yellow`，未授权状态恢复橙色提示

## [1.16.33] - 2026-12-03

### 变更

- 总览卡拆出 `ReportActions`：儿保报告导出 / 分享按钮及报告数据组装
- 报告指标、成长百分位、宝宝月龄与文件名计算随组件迁移，`SummaryCard` 仅保留区间小结与指标汇总
- 新增两端组件测试：导出 / 分享按钮渲染、导出数据标题与 6 项指标

## [1.16.32] - 2026-12-03

### 变更

- 数据管理卡的「首页备份提醒」改用公共 `ReminderToggle`，与设置页提醒开关保持一致
- 删除卡片内重复的开关行模板与样式，`DataManageCard` 模板与样式相应收敛

## [1.16.31] - 2026-12-03

### 变更

- 悬浮计时球拆出 `FloatingBall`：图标、类别、开始时间、位置与呼吸波纹
- 拖拽手势原样抛给 `FloatingTimer`，活动球与离场幽灵共用同一渲染
- 悬浮球样式与 reduce 兜底随组件迁移，父级只保留拖拽与定位逻辑

### 修复

- React 端拖拽结束后立即刷新渲染，避免 `dragging` 类滞留到下一次计时 tick

## [1.16.30] - 2026-12-03

### 变更

- 设置页提醒开关行拆出 `ReminderToggle`：标题、说明、开关状态与切换事件
- 五类提醒与免打扰时段复用同一组件，`ReminderCard` 仅保留配置状态与参数展开
- 开关补充 `reduce` 下的静态样式（过渡关闭、尺寸与状态色不变）
- 新增两端组件测试：标题说明、开关类名与 aria-checked、点击事件

## [1.16.29] - 2026-12-03

### 变更

- 月报月份切换拆出 `MonthSwitcher`：上一月 / 月份标签 / 下一月（当月禁用）/ 回到本月
- `MonthlyCard` 仅保留数据计算、汇总与打印，模板与样式相应收敛
- 新增两端组件测试：当月禁用与隐藏回到本月、前后切换事件、回到本月事件

## [1.16.28] - 2026-12-03

### 变更

- 时间轴单条拆出 `TimelineItem`：图标、标题、时间、详情与删除按钮，扁平 / 分组两种样式共用
- `TimelineList` 仅保留分组、渐进挂载与空态，模板与样式相应收敛
- 对齐 React 时间轴条目间距为 12px（与 Vue 一致）
- 新增两端组件测试：内容与时间回退、两种图标样式、状态类、编辑 / 删除事件

## [1.16.27] - 2026-12-03

### 变更

- 今日照护卡拆出 `CareRow`：图标 / 类别 / 主数值 / 提示 / 补充信息与整行点击
- 喂养、睡眠、尿布三行复用同一组件，进行中 / 超间隔色调由 props 控制
- `CarePlanCard` 保留数据计算、交接摘要与空态，模板与样式相应收敛
- 新增两端组件测试：内容渲染、meta 条件展示、live / attention 色调、点击事件

## [1.16.26] - 2026-12-03

### 变更

- 今日页奶睡一键弹窗拆成 `SleepFeedModal`：类型 / 奶量联动、开始与结束时间校验、备注
- 弹窗内部完成喂养 + 小睡组合写入、计时重置与表单复位，`DashboardView` 只保留打开状态
- 新增两端组件测试：瓶喂字段联动、非法奶量提示、提交写入与取消关闭

## [1.16.25] - 2026-12-03

### 变更

- 成长曲线拆出 `GrowthConclusionCard`：按最新测量渲染体重 / 身高 / 头围的数值、百分位与区间文案
- 成长曲线拆出 `WhoInfoModal`：WHO P3–P97 五档说明与参考范围提示
- `GrowthCurveCharts` 仅保留图表配置与数据计算，模板与样式相应收敛
- 新增两端组件测试：结论卡空态 / 数值与区间色调、WHO 弹窗五档内容与 Escape 关闭

## [1.16.24] - 2026-12-03

### 变更

- 记录页删除确认弹窗拆成独立组件 `RecordDeleteModal`：记录预览（图标 / 标题 / 详情 / 时间）、取消与确认
- `LogView` 移除确认弹窗模板与相关样式，删除逻辑仍由页面执行
- 新增 `RecordDeleteModal` 组件测试：空 entry、预览字段、自定义时间标签、取消 / 确认事件

## [1.16.23] - 2026-12-03

### 变更

- 记录页筛选栏拆成独立组件 `LogFilterBar`：类型下拉、单日筛选面板、日期标签与清除
- `LogView` 移除筛选栏模板 / 样式与日期面板状态，仅保留筛选值用于过滤与空态文案
- 新增 `LogFilterBar` 组件测试：类型选项、切换事件、今天 / 月日标签、日期选择与清除

## [1.16.22] - 2026-12-03

### 变更

- 统计页「月报」拆成独立卡片组件 `MonthlyCard`：自然月汇总、上月日均对比、照护洞察、成长速度与打印
- `StatsView` 移除月报计算、模板与样式，仅保留 `monthOffset` 以维持切换 tab 后的月份状态
- 新增 `MonthlyCard` 组件测试：月份切换与本月禁用、汇总指标、环比色调、照护洞察、成长速度、打印与空态

## [1.16.21] - 2026-12-03

### 变更

- 统计页「趋势」拆成独立卡片组件 `TrendCard`：5 张趋势图配置、成长曲线与数据说明
- `StatsView` 移除趋势图配置、轴标签格式与对应模板 / 样式
- 新增 `TrendCard` 组件测试：5 张图标题与区间副标题、ECharts 配置含数据、成长曲线参数、数据说明

## [1.16.20] - 2026-12-03

### 修复

- 恢复月报页指标网格与打印按钮样式：拆分 `SummaryCard` 时误将 `StatsView` 中月报仍在复用的 `.summary-*` / `.report-btn` 样式一并移走，导致月报指标卡失去背景、内边距与三列布局
- `SummaryCard` 测试中导出 / 分享 mock 补齐参数类型，消除 lint 未使用参数报错

## [1.16.19] - 2026-12-03

### 变更

- 统计页「总览」拆成独立卡片组件 `SummaryCard`：区间小结、10 项指标汇总与儿保报告导出 / 分享
- `StatsView` 移除报告导出、区间小结、汇总指标计算与对应模板 / 样式
- 新增 `SummaryCard` 组件测试：指标与区间副标题、区间小结色调、「全部」隐藏小结、导出参数与分享提示

## [1.16.18] - 2026-12-03

### 变更

- 统计页「对比」拆成独立卡片组件 `CompareCard`：当前周期与上一周期的指标数值、变化百分比色调与上一周期文案
- `StatsView` 移除对比格式化函数与对应模板 / 样式
- 新增 `CompareCard` 组件测试：区间副标题、按指标格式化、升/降/持平色调、上一周期文案

## [1.16.17] - 2026-12-02

### 变更

- 冒烟脚本新增提醒调度回归点：注入长延时唤醒记录，校验提醒循环出现 5 分钟级单次唤醒，而不是固定 60 秒轮询

## [1.16.16] - 2026-12-01

### 变更

- 提醒循环改为精确调度：按最近一次提醒到期时间设定唤醒，替代固定 60 秒轮询；记录、提醒配置、稍后提醒变化时立即重算，页面回到前台 / 跨标签页改动也会补检
- 新增 `nextReminderCheckAt`：按配置与最近记录计算下一次检查时刻（含免打扰、节流、稍后提醒、睡眠固定时间与疫苗跨天）
- 新增 `onRemindersChanged` 订阅：保存提醒配置或设置稍后提醒时通知循环重排
- 新增精确调度单测：兜底时刻、间隔到期、稍后提醒、免打扰结束、睡眠跨天、疫苗跨天与配置变更通知

## [1.16.15] - 2026-12-01

### 变更

- 设置页「宝宝管理」拆成独立卡片组件 `BabyListCard`：列表、切换当前宝宝与新增 / 编辑 / 删除入口
- `SettingsView` 只保留页面标题与各卡片组合，Vue 从 1219 行降至约 60 行、React 从 928 行降至约 50 行
- 新增 `BabyListCard` 组件测试：列表与当前标记、切换宝宝、删除二次确认

## [1.16.14] - 2026-12-01

### 变更

- 设置页「提醒设置」拆成独立卡片组件 `ReminderCard`：提醒开关、参数、免打扰时段、通知权限状态与月龄推荐
- 新增 `ReminderCard` 组件测试：作用域提示、开关写入当前宝宝配置、权限被拒色调

## [1.16.13] - 2026-12-01

### 变更

- 设置页「数据管理」拆成独立卡片组件 `DataManageCard`：记录计数、JSON 备份/恢复、CSV 导入导出与清空数据
- 新增 `DataManageCard` 组件测试：计数渲染、无宝宝禁用导出、清空二次确认与重置当前宝宝

## [1.16.12] - 2026-12-01

### 变更

- 设置页「分享给朋友」与「关于」拆成独立卡片组件（`ShareCard` / `AboutCard`），分享降级复制统一走 `copyText` 工具
- 新增 `ShareCard` 组件测试：系统分享成功、取消、降级复制与失败兜底

## [1.16.11] - 2026-12-01

### 变更

- 新增共享分钟级时钟 `useNow`：Dashboard / Stats 同时订阅时只维护一个 60 秒定时器，最后一个订阅者卸载时自动清理
- 新增 `useNow` 单测：共享定时器、按 tick 更新、卸载清理

## [1.16.10] - 2026-12-01

### 变更

- 拆分设置页：`BabyEditModal`（宝宝新增/编辑回填与校验）与 `ConfirmModal`（删除宝宝 / 恢复备份 / 清空数据通用确认）抽成独立组件，`SettingsView` 模板与脚本相应收敛
- React 端补齐弹窗内头像选择网格与操作按钮并排样式，与 Vue 端保持一致
- 新增 `BabyEditModal` 组件测试：名称/出生日期/性别必填、编辑回填、新增与编辑保存载荷

## [1.16.9] - 2026-11-30

### 变更

- `createRecordStore` 去掉手写的最小表结构接口，改用 Dexie 的 `Table<T, number>`；行类型由 `tableName` 经 `TableRowMap` 推导，10 个记录 store 不再显式传泛型
- `db/tables.ts` 新增共享的 `TableRowMap`；React `useRecordsLive` 改为复用该类型，删除本地重复定义

## [1.16.8] - 2026-11-30

### 变更

- 补 10 个记录表单的提交流程测试（必填/字段校验、编辑回填、保存与开始计时分支）：`Diaper` / `Feeding` / `Pumping` / `Sleep` / `Growth` / `SolidFood` / `Medication` / `Vaccination` / `Temperature` / `Milestone`
- 覆盖瓶喂奶量必填与 amount=0、亲喂/吸奶/睡眠的计时启动、睡眠编辑区间完整性、成长三项至少填一项、体温 35–43 范围等边界

## [1.16.7] - 2026-11-27

### 变更

- 补 hooks/组件测试：`useDeleteUndo`（3 秒撤销窗口、到期删除、重复确认幂等、多记录独立）、`useRecordModal`（新增/编辑/删除确认分发、10 种记录落表、悬浮球显隐、提示文案）、`RecordFormModal`（按 kind 渲染对应表单、编辑载荷透传、标题与事件透传）
- 新增极简测试渲染工具 `src/test/render.tsx`（react-dom/client + act，不引入 @testing-library 等额外依赖）；vitest 纳入 `*.spec.tsx`

## [1.16.6] - 2026-11-27

### 修复

- 冒烟脚本「异常卡 → 查看统计」改用 `waitForURL`（15s 上限）替代固定 800ms：CI 冷启动时 Next 首次按需编译 `/stats` 可能超过 1s，此前会偶发失败

## [1.16.5] - 2026-11-27

### 变更

- CI 新增 `smoke` job（P0.3）：`checks` 通过后用 playwright-core 安装 Chromium、起 dev server 跑 `npm run smoke`，四页浅/深色、统计图表、儿保报告、`reduce` 兜底与 console 巡检随每次推送自动执行
- 冒烟失败时 CI 整体失败，GitHub Pages 部署（`workflow_run` 仅 `success` 时构建）自动跳过；截图与 `results.json` 作为 artifact 保留 7 天

## [1.16.4] - 2026-11-27

### 变更

- 双端共享层收敛（P0.2）：新增 `@/i18n/service`（`serviceT` / `serviceLocale`）统一 vue-i18n 与 i18next 访问，services / utils 不再各自适配框架 API
- `stats` 统一为对象参数签名（`RecordDatasets` + `sumDays` + `earliestRecordStart`）；React 端「全部」区间改用服务层钳制，与 Vue 端行为一致
- `timeline` / `csvLabels` / `exportCsv` / `importCsv` / `backup` / `utils/format` / `db` 两端逐字节一致；React 端补齐 `startOfMonth` / `endOfMonth` / `parseDateOnly` / `addMonths` / `durationParts` 与 `KIND_META` / `RECORD_KINDS`
- 合并两端导出测试：保留 React 端的往返 / 解析用例，补回 Vue 端 amount=0 用例
- `services-parity` 清单扩至 45 个共享文件，`allowed` 清零

## [1.16.3] - 2026-11-26

### 新增

- 新增 `npm run services:parity`（已挂入 `npm run lint`）：逐字节校验双端共享代码清单 `scripts/services-parity.json`，`identical` 漂移立即失败；`allowed` 差异必须写明原因，收敛后登记过期也会失败，`src/services/*.ts` 新增文件必须显式分类

## [1.16.2] - 2026-11-25

### 修复

- GitHub Pages 部署修复：deploy 工作流曾被手动禁用且 Pages 未启用 workflow 构建类型，导致 CI 通过后从不部署；已在仓库侧启用并验证 workflow_run 链路
- GitHub Pages 项目页资源 404：`next.config` 支持 `NEXT_PUBLIC_BASE_PATH` 注入 basePath，deploy 构建时注入 `/babysitter-react`（此前部署出的页面白屏）；修正产物目录 `out`（1.16.1 同步时误用 Vue 端的 `dist`）

### 变更

- StatsView 趋势图 `useMemo` 依赖修复：`yFormatter` 提为模块级纯函数、`trendArgs` 缓存，消除 react-hooks/exhaustive-deps 警告

## [1.16.1] - 2026-11-25

### 修复

- 夏令时（DST）时区下统计丢数据：补齐与 Vue 端对齐的回归用例（`stats.dst.spec.ts`，America/New_York 回拨 / 拨快 / 跨切换日睡眠分摊 4 例）；本端逐日建桶此前已按日历日进位，本轮补测试防回归

### 新增

- CI 工作流（`.github/workflows/ci.yml`）：push / PR 跑 typecheck、lint、测试（UTC / America/New_York / Asia/Shanghai 三时区矩阵）；部署改为 CI 通过后自动触发

### 变更

- 趋势图配置（奶量 / 睡眠 / 尿布 / 吸奶 / 体温）抽至两端共用的 `services/chartOptions.ts` 纯函数 builder（补 5 例单测），`StatsView` 改用 builder
- 睡眠跨天分摊按起止日直接定位桶区间，避免 O(睡眠数 × 天数) 全量扫描
- 数据导入导出按职责拆分 `exportCsv.ts` / `importCsv.ts` / `csvLabels.ts`（`services/export.ts` 保持统一入口，引用方与既有 48 例单测不变）

## [1.16.0] - 2026-11-11

### 新增

- 提醒配置改为**按宝宝独立保存**（`babysitter.reminders.<babyId>`）：切换宝宝后各自一套开关与间隔，设置页新增作用域提示；旧版全局配置在升级后首次读取时迁移给当前宝宝，其余宝宝使用默认值
- 通知点击**直达记录页**：喂养 / 睡眠 / 用药 / 尿布通知直接打开对应记录表单，疫苗通知打开「疫苗」筛选；Service Worker 按 `data.url` 导航（相对 `registration.scope` 解析，兼容子路径部署），已停在目标页时不重复导航
- 首页新增「值得留意」卡：近 3 个完整自然日与前 7 个完整自然日的**日均对比**（喂养 / 尿布 / 睡眠，变化 ≥30% 才提示），近 24 小时体温 ≥37.5℃ 取最高读数；无提示时整卡隐藏，文案注明不构成医疗建议
- 新增两端同一份 `services/anomalies.ts` 与 13 例单测；`reminderScheduler.spec.ts` 补「按宝宝隔离」「通知落地页」用例，`notification.spec.ts` / `serviceWorker.spec.ts` 补 `data.url` 与导航用例

### 变更

- 「已通知」节流标记与「稍后 15 分钟」同样按宝宝隔离，避免多个宝宝共用同一份节流状态导致漏提醒

## [1.15.0] - 2026-11-10

### 新增

- 统计页新增「月报」tab：按自然月汇总奶量 / 喂养 / 睡眠 / 尿布 / 吸奶 / 成长记录，支持上月 / 下月切换与「回到本月」
- 月报环比按**日均**计算（上月取完整自然月），月份天数不同也能公平比较，并标注上月日均值
- 新增「照护洞察」：日均睡眠、平均入睡时间、0–6 点夜间醒来次数、平均喂养间隔、日均奶量与尿布频率 / 尿湿占比
- 新增「成长速度」：最近两次测量的体重 g/周、身高与头围 cm/月，以及 WHO 百分位变化
- 月报支持「打印 / 保存 PDF」（`window.print()` + `@media print`，打印时隐藏 TabBar、页头与切换控件）
- 新增两端同一份 `services/monthlyReport.ts`（月报 / 照护洞察 / 成长速度）与 10 例单测

## [1.14.1] - 2026-11-08

### 新增

- 设置页新增「通知状态」行：按浏览器权限显示已开启 / 待授权 / 已被拒绝 / 不支持，iOS 未「添加到主屏幕」时提示安装路径；返回页面时自动刷新
- 开启提醒时若权限被拒绝 / 浏览器不支持 / iOS 未安装，弹出对应 Toast（此前失败无任何反馈）
- `notification.ts` 新增 `NotifyStatus` / `getNotifyStatus()` / `isIosNonStandalone()` / `requestNotifyPermission()`（两端同一份），补 11 例单测覆盖 iOS 独立模式、iPadOS 桌面版 UA、权限询问
- 新增 SW `notificationclick` 单测（6 例，两端同一份）：聚焦同源窗口、非首页导航回首页、`#/` 视为首页、无窗口新开、子路径 scope 解析、navigate 被拒时仍聚焦

### 修复

- 提醒首次检查竞态：Vue 端挂载时各记录 store 尚未从 IndexedDB 载入，首检读到空数据导致首条通知要等 60 秒后的下一轮；现在数据就绪后补检一次
- 同一 tag 的系统通知增加 15 分钟冷却，避免每分钟重复弹出同一条提醒（与「稍后 15 分钟」对齐；两端一致）

## [1.14.0] - 2026-11-06

### 新增

- 移动端提醒推送（两端同一份 `services/notification.ts`）：优先 `ServiceWorkerRegistration.showNotification()`（移动端 Chrome / Android WebView 不允许 `new Notification()`），无可用 SW 时回退构造函数，失败静默处理，不影响记录与页面内提醒条
- 通知点击统一由 Service Worker `notificationclick` 处理：聚焦同源窗口并回到首页，无窗口时新开；目标地址按 `registration.scope` 解析，兼容子路径部署
- Vue 新增 `public/push-sw.js` 并由 `vite-plugin-pwa` 的 `workbox.importScripts` 注入；React 在 `public/sw.js` 内置相同处理
- 新增两端同一份 `notification.spec.ts`（6 例）：未授权 / 不支持、SW 优先、无 SW 回退、`showNotification` 失败回退、SW 与构造函数均不可用时不抛错

### 变更

- 两端 `useReminderLoop` 改用 `canNotify()` + `showReminderNotification()`；React 删除不再需要的 `usePathname` / `useRouter` / `routerRef` / `pathnameRef`

## [1.13.5] - 2026-11-05

### 变更

- React PWA 更新策略对齐 Vue（prompt）：`public/sw.js` 不再在 install 阶段直接 `skipWaiting()`，改为收到页面 `{ type: 'SKIP_WAITING' }` 消息后才激活
- React 注册 Service Worker 时监听 `updatefound`：新版本安装完成后弹常驻 Toast「发现新版本，点击刷新即可更新」+「刷新」，用户确认后才激活新 SW 并刷新页面，避免静默更新打断正在填写的表单；打开页面时若已有等待中的新版本同样提示
- 首次安装成功提示「已可离线使用」，与 Vue 版 `registerSW({ onNeedRefresh, onOfflineReady })` 行为一致
- 修正 1.13.4 条目重复：删除升版脚本留下的空 `1.13.4` 占位段

## [1.13.4] - 2026-11-04

### 变更

- React 新增 `components/common/FormField` / `TextField` / `ChoiceGrid`（对齐 Vue 同名组件）：表单的 label + 内联错误、输入框（含 `°C` 等单位后缀与右侧附加按钮）、图标选项网格统一由公共组件渲染，输入时自动清除字段错误
- React 10 个表单全部改用上述组件（纸尿裤 / 喂养 / 吸奶 / 睡眠 / 成长 / 用药 / 辅食 / 疫苗 / 体温 / 里程碑）：各表单内重复的 `form-field` 包裹与 `type-grid` / `method-grid` / `status-grid` 样式删除，选中态、禁用态、疫苗「计划库」按钮位置与 Vue 一致
- 删除 React `TemperatureForm.module.css`（样式已并入 `TextField` / `ChoiceGrid`）

## [1.13.3] - 2026-11-04

### 变更

- 新增两端同一份 `services/timedRecord.ts`（`planTimedSubmit()`）：把带开始/结束时间表单的「计时中 / 编辑 / 新建」分支判定与校验顺序抽成纯函数，Vue `useTimedRecord` 与 React 新增的 `hooks/useTimedRecord` 共用，保证两端分支逐字一致
- React 新增 `hooks/useRecordForm.ts`（对齐 Vue 同名 composable）：7 个单时间点表单（纸尿裤 / 成长 / 辅食 / 用药 / 疫苗 / 体温 / 里程碑）的 `clearAll → validate → update/add → onSaved` 流程不再各自复制
- React `FeedingForm` / `PumpingForm` / `SleepForm` 改用 `useTimedRecord`，表单组件只保留字段构建与落库回调，三个文件合计净减约 100 行；行为不变（含瓶喂不启动计时、睡眠编辑必须有完整区间）
- 新增两端同一份 `services/timedRecord.spec.ts`（14 例）：覆盖开始时间非法、计时中结束、编辑区间校验、新建区间 / 启动计时、字段错误优先等分支
- React 10 个表单合计净减约 130 行（不含新增的两个 hook），行为不变
- 冒烟补「开始计时 → 悬浮球 → 结束记录」链路（56 → 59）：今日页快捷吸奶开始计时 → 悬浮球出现 → 点击悬浮球在记录页结束 → 时间轴写入 30 分钟时长 → 悬浮球消失

## [1.13.2] - 2026-11-03

### 变更

- 冒烟脚本补齐「新增 → 删除 → 撤销」UI 级链路（52 → 56）：今日页快捷记录新增体温 → 记录页出现该条目 → 删除并确认 → 3 秒撤销窗口内「撤销」恢复 → 再次删除并等待窗口结束确认真实删除。此前 P11 改过的删除分发与撤销窗口只有单测覆盖，没有真实浏览器回归

## [1.13.1] - 2026-11-02

### 变更

- 记录弹窗与删除逻辑抽成公共层：Vue 端 `RecordFormModal.vue` / `useRecordModal` 已是共用实现，React 端补齐同一结构——新增 `hooks/useRecordModal.ts`（新增/编辑状态、删除确认、3 秒撤销、悬浮球联动）与 `components/common/RecordFormModal.tsx`（按 kind 渲染 10 个表单），`DashboardView` / `LogView` 不再各自维护一份弹窗与删除分发逻辑
- 新增两端同一份 `services/recordForm.ts`（`buildRecordEditPayload()`）：编辑回填直接透传原始记录，id 以时间轴条目为准，避免逐字段挑选时漏字段；`RecordFormModal` 两端共用该 helper
- 疫苗提醒直接编辑改为按 id 从当前记录取最新数据构造时间轴条目（React 端对齐 Vue），记录已被删除时回退为新增

### 修复

- React 端编辑成长记录会丢失头围：此前编辑回填逐字段挑选时漏了 `headCircumference`，保存后头围被清空；改为透传原始记录后不再丢失

### 单测

- 两端新增 `services/recordForm.spec.ts`（同一份，4 例）：无编辑条目返回 `undefined`、成长记录完整透传（头围回归）、id 以条目为准、未设置的可选字段不凭空补值
- 冒烟脚本新增 1 项（49 → 50）：写入含头围的成长记录后从记录页打开编辑弹窗，校验标题为「编辑记录」且头围输入框回填 `39.5`

## [1.13.0] - 2026-11-02

### 新增

- 儿保报告新增「分享图片」：支持 Web Share API 的浏览器（手机 Safari / Chrome）把 PNG 交给系统分享面板，可直接发微信或存相册；不支持分享文件、或分享过程报错时自动回退为下载，用户主动取消（`AbortError`）既不提示也不回退
- 分享按钮仅在 `navigator.canShare({ files })` 为真时渲染：不支持分享文件的浏览器只显示导出按钮；Chromium 桌面（Windows / ChromeOS）本身支持 Web Share，因此桌面也可能出现两个按钮
- `services/report.ts` 拆出 `buildReportBlob()` / `downloadBlob()`，`exportReportPng()` 行为与输出不变；新增 `services/reportShare.ts`（`canShareFiles()` / `canShareReportPng()` / `shareOrDownloadReport()`），导出与分享共用同一份报告内容
- 新增 i18n key：`stats.shareReport`（分享儿保报告图片）与 `stats.report.shared`（✓ 已分享儿保报告图片），两端文案同步

### 单测

- 两端新增 `services/reportShare.spec.ts`（同一份，12 例）：无 `canShare` 环境返回 false、`canShare` 抛错不向上抛、不支持分享直接下载、分享时传 PNG File 与标题文案、未传 title/text 不带多余字段、用户取消返回 `cancelled` 且不回退下载、分享报错回退下载、默认实现读 `navigator.canShare` / `navigator.share`
- 冒烟脚本新增 1 项（48 → 49）：分享按钮按 Web Share 能力渲染（页面内实际计算 `navigator.canShare`，与按钮数量比对，不写死环境）

## [1.12.9] - 2026-11-02

### 变更

- 冒烟脚本新增备份导入回归（两端 `e2e/smoke.mjs` 同一份，检查项 44 → 48）：此前只覆盖 `backup.spec.ts` 的解析层，文件选择 → 确认弹窗 → 覆盖写库这条最高风险路径没有 UI 级回归
- 新增检查：合法备份（1 个宝宝 + 1 条 137ml 喂养）上传后确认恢复 → 成功提示文案；重载后记录页出现「导入宝宝」「137 ml」，证明数据真正落库
- 新增检查：非本应用 JSON（`meta.app = 'other'`）被拒绝并提示「这不是宝宝日记的备份文件」，且重载后原有数据未被改动

## [1.12.8] - 2026-11-02

### 修复

- Vue 端 `useTheme` 读取 localStorage 时校验取值：损坏值（如 `purple`）回退 `system`，此前会直接把非法值当成 `themeMode`，导致设置页无选中项且系统主题变化不再生效（React 端 `readSavedMode()` 已是此行为，本次对齐）

### 单测

- 新增 Vue `composables/useTheme.spec.ts`（6 例，对齐 React `stores/theme.spec.ts`）：`setTheme('dark')` 写 localStorage / `data-theme` / meta theme-color、`light` 覆盖系统深色、损坏值回退 system、system 跟随 `matchMedia` 变化、toggle 双向切换并持久化、`initTheme` 仅 system 模式响应系统变化
- 新增 Vue `composables/useToast.spec.ts`（7 例，对齐 React `stores/toast.spec.ts` 的覆盖点）：默认 3000ms、到期自动移除、自定义时长、`duration:0` 常驻、`dismissToast` 幂等、`actionLabel`/`onAction` 透传与自增 id、移除一项不影响其他
- 新增 Vue `i18n/index.spec.ts`（2 例，对齐 React 同名用例）：单花括号 `{n}` 插值、多变量文案不含未替换占位符

## [1.12.7] - 2026-11-02

### 变更

- React 端新增 `utils/age.ts`（与 Vue 端同一份）：`ageInMonths()` / `AGE_BUCKET_BOUNDS` / `bucketIndexByMonths()`；月龄计算从 `constants/whoGrowth.ts` 移出，`GrowthCurveCharts` / `StatsView` / `carePlan` / `dailyGuides` / `feedingGuide` 统一从 `@/utils/age` 引用
- React 端删除两处重复的月龄分桶：`services/carePlan.ts` 的私有 `bucketIndexByMonths()`、`utils/dailyGuides.ts` 的 `guideIndex()`；`utils/feedingGuide.ts` 的 if 阶梯改为 `INTERVAL_HOURS[bucketIndexByMonths(months)]`，与 Vue 端实现一致

### 单测

- React 端复用 Vue 的 `utils/age.spec.ts`（8 例，两端同一份）：同日 0 月龄、30.44 天 1 月龄、半年分数月龄、未来出生为负、非法日期 NaN；分桶 0/1/3/6/9/12 边界 12 组、负数与 NaN 兜底到第 0 段、分段数 = 边界数 + 1
- 原先 `whoGrowth.spec.ts` 里的 5 例 `ageInMonths` 用例随之迁移，避免同一函数两处测试

## [1.12.6] - 2026-11-02

### 变更

- React 端新增 `services/chartOptions.ts`，与 Vue 端同名同签名：`ChartThemeColors` / `trendTooltip()` / `trendAxes()` / `areaLineSeries()`；`StatsView.tsx` 的 5 张趋势图（奶量 / 睡眠 / 尿布 / 吸奶 / 体温）不再各自重复 `grid` + `xAxis` + `yAxis`，改为 `...trendAxes({ theme, xLabels, yFormatter })`，两条渐变折线改用 `areaLineSeries()`
- 冒烟脚本 `e2e/smoke.mjs` 在统计「趋势」截图前多等 1200ms，等 ECharts 入场动画（默认 1000ms）结束，使图表截图可逐字节比对（此前同一份代码连跑两次截图也不同）

### 单测

- React 端复用 Vue 的 `services/chartOptions.spec.ts`（6 例，两端同一份）：tooltip 日期/系列值/全空返回空串、轴线主题色与 `yFormatter` 注入、无 formatter 不注入、渐变面积折线的类型/数据/色标/`symbolSize` 覆盖
- 回归证据：改造前后冒烟导出的 `light-stats.png` / `dark-stats.png` 字节完全一致，5 张图表渲染未变

## [1.12.5] - 2026-10-31

### 变更

- React 端把时间轴条目构建从 `components/timeline/TimelineList.tsx` 的内联 `useMemo` 抽到 `services/timeline.ts`，与 Vue 端结构对齐：`buildTimelineEntries(data, t)` 接收翻译函数（组件传 `useTranslation` 的 `t`，语言切换后随 `t` 变化重算）
- React 端 `KIND_COLORS` 随服务迁移并导出，组件只做 `export type { TimelineEntry, TimelineKind }` 转发，`LogView` 的引用不受影响

### 单测

- 新增 React `services/timeline.spec.ts`（11 例，与 Vue 端同一套用例）：空数据、多表合并按时间倒序且 raw 保持引用、10 种类型 kindColor、喂养图标/奶量/时长/亲喂侧别、尿布附加颜色量、吸奶侧别、睡眠区间与进行中、生长三项与日期标签、疫苗 done/planned 配色、里程碑备注兜底

## [1.12.4] - 2026-10-31

### 变更

- `services/report.ts` 抽出纯函数 `buildReportLayout()`：指标卡片网格、生长行基线、徽标文案与配色、免责声明 / 页脚基线、画布高度全部由它决定，`drawReport()` 只按布局绘制
- 新增 `wrapTextBy()`（measure 由调用方注入），让中文折行逻辑可以脱离 canvas 单测；`wrapText()` 内部改为调用它
- 导出 `REPORT_WIDTH` / `REPORT_COLORS` / `GROWTH_BADGE_OFFSET` 供单测断言

### 单测

- 新增 `services/report.spec.ts`（两端同一份，14 例）：画布尺寸与生长行高度、3 列卡片网格换行、空指标不塌陷、7 项占 3 行、徽标 `P{n}` / `—`、tone 配色、无记录占位与首行对齐、免责声明与页脚基线、分隔线偏移、折行不丢字
- 回归证据：改造前后冒烟导出的 `report.png` 字节完全一致，绘制结果未变

## [1.12.3] - 2026-10-31

### 修复

- React 端出生日期无法解析（空串 / 非法日期）时，推荐喂奶间隔与每日参考值会落到「12 月+」段（5 小时 / 大月龄文案）；现与 Vue 端一致按新生儿段兜底（2.5 小时 / `guides.*0`）

### 单测

- Vue 端补齐 `constants/whoGrowth.spec.ts`、`utils/age.spec.ts`、`utils/feedingGuide.spec.ts`、`utils/dailyGuides.spec.ts`（35 例）：WHO 数据表逐月递增与百分位单调、月龄分桶边界、推荐间隔分段、平均间隔、每日参考值分段、非法日期兜底
- React 端补 WHO 数据表单调性、`ageInMonths` 非法日期、显式 `at` 三组用例（+4 例），并把「非法出生日期」用例改为断言新生儿兜底
- 单测总数：Vue 198 → 233，React 249 → 253

## [1.12.2] - 2026-10-31

### 变更

- 冒烟脚本补统计页三个 tab 的完整巡检：先切「趋势」记录图表 canvas，再切「对比」校验指标行与「上一周期」副标题，并新增 `e2e/.artifacts/<app>/<theme>-stats-compare.png` 截图
- 冒烟新增儿保报告 PNG 导出断言：校验下载文件名、PNG 签名、IHDR 尺寸（1440×N）与文件体积

### 修复

- 冒烟 tab 点击在路由懒加载 / hydration 完成前会被吞（1.12.1 Vue 首跑「深色统计图表已渲染」偶发失败）：改为 `waitFor` 可见 + 点击后轮询 `aria-selected="true"`，最多重试 3 次

## [1.12.1] - 2026-10-31

### 变更

- 删除 React 端无调用方的 `getComparisonRange()`（对比区间计算早已由视图内的 `RANGE_PRESETS` + `compareRanges` 完成），同步移除对应单测
- 双端 i18n 差异登记表清空：`stats.previous` 随死代码一并删除，`i18n:parity` 现在报告「key 完全一致」

### 单测

- 新增 `utils/interval.spec.ts`（两端同一份，12 例）：`overlapMs` 覆盖完全重叠 / 跨零点只计窗口内部分 / 窗口外 / 覆盖整个窗口 / 未结束按 now 截断 / 异常数据；`endOf` 覆盖 endTime 优先 / duration 还原 / duration=0 / 进行中按 now，以及与 `overlapMs` 组合的跨零点场景

## [1.12.0] - 2026-10-31

### 新增

- React 端 CSV 导出补齐「宝宝信息行」：头像 emoji / 头像色 / 性别 / 出生日期 / 出生身高体重随文件导出，导入时回填宝宝资料（已有值不覆盖）
- CSV 新增「头像」「头像色」两列（记录行留空占位），单宝宝 12 列 / 多宝宝 13 列，两端完全一致

### 变更

- CSV 标签跨端统一：`brown` 褐色→棕色、`medium` 中等→适中、`forehead` 额头→额温；React 保留旧标签别名，旧文件仍可导入

### 修复

- React 端 CSV 导入不再把单宝宝文件落成「默认宝宝」，宝宝资料与记录挂到还原出的真实宝宝
- i18n 差异登记表删除 vue 端 `exportCsv.avatar` / `avatarColor` 两条（两端 key 已对齐）

### 单测

- `export.spec.ts` 补宝宝信息行导出 / 导入 5 例 + 旧标签兼容 1 例（两端同一批用例）

## [1.11.0] - 2026-10-31

### 新增

- **「首页备份提醒」开关**（设置 → 数据管理）：关闭后永久不再提示，可随时重新打开（重新打开会清掉静默期）
- 备份提醒条关闭后**持久静默 1 天**（localStorage `babysitter.backupSnoozeUntil`），刷新页面不再立刻重现；成功导出备份后自动解除静默
- 关闭提醒条时给出 toast 说明（1 天后再提醒 / 可在设置页永久关闭）

### 修复

- 备份提醒的关闭状态原先只存在内存里，刷新页面立刻重现；现改为持久化静默（喂奶 / 睡眠 / 尿布 / 疫苗仍为会话级，因为基于实时间隔）

### 单测

- `backup.spec.ts` 补 4 例：静默期内不提醒、静默到期恢复提醒、开关关闭永不提醒、静默写入 / 备份解除 / 开关往返（两端同一份）

## [1.10.0] - 2026-10-29

### 变更

- **统计页默认时间范围改为「近 7 天」**：只看今天样本太少，趋势图、对比与小结默认更有参考价值；仍可手动切回「今天」或近 14 天 / 近 30 天 / 本月 / 全部
- **小结卡片跟随时间范围**：原「近 7 天小结」固定对比最近 7 天与前 7 天，现在跟随所选范围，与紧邻的上一等长周期对比、按区间自身天数计算日均，标题同步显示当前范围（如「近30天小结」「今天小结」）；「全部」范围没有可比的上期，不展示该卡片
- 服务层 `buildWeeklyInsight(ds, now)` 泛化为 `buildRangeInsight(ds, start, end, now)`（返回类型改名 `RangeInsight`），日均改用区间 `dayCount`；单测补 30 天区间日均与单日（今天 vs 昨天）对比用例
- 小结条目文案里的「前 7 天」统一改为「上一周期」（en 同步为 `the previous period`），避免切换范围后文案与实际区间不符

### 文档

- `BUSINESS.md` 统计章节「近 7 天小结」改为「区间小结（跟随时间范围）」

## [1.9.4] - 2026-10-29

### 修复

- **睡眠时长跨零点漏算**：统计页（趋势图、区间汇总、对比、近 7 天小结）与今日照护卡「今日睡眠」原先把整段睡眠按 `startTime` 归到一天，导致 22:00 睡到次日 06:00 只计入开始日 8 小时、次日 0 点后的时长完全丢失（今日统计直接少算）；现改为按「与每日窗口的重叠时长」分摊，跨天记录按天拆分，区间汇总逐日累加
- **进行中的睡眠计入今日**：未填结束时间的睡眠原先不计入任何一天（`endTime ?? startTime` 时长为 0），现在按当前时刻截断，跨零点睡到此刻也能正确计入今日已睡时长；仅有 `duration` 的历史 / CSV 导入记录仍按 `startTime + duration` 还原结束时刻
- 今日边界统一为「次日 0 点（不含）」：照护卡筛选由 `<= todayEnd` 改为 `< todayEnd`，避免 23:59:59.999 之后的边界重复计数

### 变更

- 新增 `src/utils/interval.ts`（`overlapMs` / `endOf`）承载重叠时长与结束时刻推导，`stats.ts` 与 `todayStats.ts` 共用；`buildDailySeries` / `aggregateRange` 增加 `now` 参数，`computeTodayStats` 入参新增必填 `now`，`StatsView` 与近 7 天小结传入真实当前时刻
- 已复核无需改动：交接摘要（`handoff.ts` 本就按 `todayStart` / `now` 裁剪，进行中睡眠另用 `activeSleepStart` 累加）、时间线（显示单条记录自身时长）、CSV 导出（按记录自身时长）

## [1.9.3] - 2026-10-28

### 变更

- **双端文案统一**：设置页 10 处中英文案对齐到 React 端（JSON 备份说明、备份过期提示、自动备份失败、恢复确认 / 成功 / 失败 / 版本过新、免打扰说明），并删除 React 端未被引用的 `log.deleteConfirm` 死键
- **新增 `npm run i18n:parity`**（已挂进 `npm run lint`）：逐字比对两端 `zh-CN` / `en-US` 文案与 key 集合，并校验两端版本号一致；兄弟仓库缺失时自动跳过；确实无法同步的结构性差异登记在 `scripts/i18n-parity.allow.json` 并写明原因（登记过期会直接失败）
- **新增 `npm run smoke`**：临时冒烟脚本固化为仓库内 `e2e/smoke.mjs`，自动种入固定数据并巡检照护卡三行布局（标题在图标下方 / 水平居中 / 不裁切）、提醒横幅点击直达表单、今日 / 记录 / 统计 / 设置四页浅色与深色文案、统计图表渲染、`prefers-reduced-motion: reduce` 布局与动画压缩、全程 console / pageerror；截图与 `results.json` 写入 `e2e/.artifacts/<app>/`
- 文档与工程：`AGENTS.md` 补「冒烟统一用 `e2e/smoke.mjs`」与文案校验约定，`.gitignore` 忽略 `e2e/.artifacts/`，新增 `playwright-core` 开发依赖（复用本机 Chrome，不下载浏览器）

### 已知差异

- React 端 CSV 导出暂不含宝宝信息行（头像 emoji / 主题色，Vue 端已有），已在 `i18n-parity.allow.json` 登记，留待后续版本对齐

## [1.9.2] - 2026-10-28

### 变更

- **今日照护卡标题移到图标下方**：喂养 / 睡眠 / 换尿布三行改为「图标在上、标题在下」的左列布局（左列 48px，图标与标题整体水平居中，标题 11px / 600 / 次要色），数值与参考信息仍在中间列，右侧箭头位置不变；浅色、深色、`prefers-reduced-motion: reduce` 与英文界面均已核对（两端一致）

## [1.9.1] - 2026-10-26

### 变更

- **BUSINESS.md 文档同步**（停更于 2026-09-07 的内容对齐现状）：仪表盘改为提醒横幅 ×5 + 今日照护卡 + 快捷记录 ×7（喂养 / 睡眠 / 换尿布并入照护行）；睡眠不再区分小睡 / 夜间；时间线疫苗筛选列出全部计划与记录可编辑；统计补儿保报告 / 近 7 天小结 / 生长结论；提醒系统补免打扰时段、稍后 15 分钟与页面内提醒条直达表单；数据导入改为增量合并去重并补 JSON 备份 / 恢复；设置页与 PWA 快捷入口同步；月龄参考表补清醒窗口列（两端一致）

### 修复

- （无）

## [1.9.0] - 2026-10-26

### 新增

- **提醒点击直达表单**：喂奶 / 睡眠 / 尿布 / 疫苗提醒条整条可点击（含按压反馈与 cursor: pointer，备份条除外），点击直达首页「添加记录」弹窗并预选对应记录类型，无需再手动展开表单
- **睡眠提醒条**（新增）：睡眠提醒开启时，到达设定就寝时间（前 1 小时窗口内）或距上次睡眠超过设定间隔，且没有进行中睡眠时显示，蓝色配色；支持「稍后 15 分钟」与关闭，与系统通知的触发条件一致
- **尿布提醒条**（新增）：距上次换尿布超过提醒设置间隔（默认 3 小时，与今日照护警示阈值共用）时显示，绿色配色（新增 `--accent-green-soft` token）；同样支持稍后 / 关闭与点击直达
- 中英文案新增 `睡眠提醒` / `尿布提醒` 标题 key，副文案复用系统通知现有文案（两端一致）

### 修复

- （无）

## [1.8.0] - 2026-10-26

### 新增

- **CSV 增量导入去重**：CSV 导入不再清空现有数据，改为增量合并——宝宝按名字匹配（已存在复用现有 id），记录按「宝宝 + 时间戳」（用药 / 疫苗含名称与剂次、里程碑含类型）去重，只补充库里缺失的记录；重复导入同一文件全部跳过、不写入；导入成功提示改为按表列示新增条数并标注跳过的重复条数，两端一致
- 单测：`importAllCsv` 新增「不清空现有数据 / 重复导入全跳过 / 已存在宝宝复用 id / 同时间戳按名称区分用药疫苗」四类用例（两端一致）

### 修复

- （无）

## [1.7.0] - 2026-10-26

### 新增

- **今日照护阈值警示**：喂养距上次超过月龄参考间隔、清醒时长超出月龄清醒窗口上限、换尿布距上次超过提醒设置的间隔（默认 3 小时）时，对应数值行变为警示色（danger 红）；正在喂 / 正在睡的「进行中」主题色优先级更高，不叠加警示色；换尿布阈值直接复用设置页提醒间隔，用户改动即时生效（两端一致）
- 单测：`buildCarePlan` 新增清醒超窗（overAwake）、换尿布超间隔（diaper.overdue）、自定义间隔与无记录不标记三类用例（两端一致）

### 修复

- （无）

## [1.6.2] - 2026-10-26

### 变更

- **今日照护文字层级优化**：类别名（喂养 / 睡眠 / 换尿布）加粗放大（11px 弱灰 → 13px 加粗正文色），核心数值（距上次多久 / 进行中时长）放大到 16px 加粗，今日汇总提示提升到 12px，参考类说明保持 11px 弱灰，行内三档层级更分明；正在喂 / 正在睡改为主题色数值，提示实时进行状态（两端一致）

## [1.6.1] - 2026-10-24

### 变更

- **今日照护改为「距上次多久」**：喂养行去掉下次参考提示，喂养 / 睡眠 / 换尿布三行都展示距上次记录已过去多久（正在喂 / 正在睡时展示进行时长）；今日汇总与每日参考保留（两端一致）
- **交接摘要睡眠按当日统计**：睡眠总量改为今日累计（跨零点只计今日部分，正在睡也计入今日），不再随 24 小时窗口滑动，并在文案中标注「今日睡眠」（两端一致）
- **快捷记录精简**：今日页快捷记录移除喂养 / 纸尿裤 / 睡眠三项，改由今日照护对应行进入，其余记录类型顺序不变（两端一致）

### 移除

- 记录页关键词搜索：移除搜索框、清空按钮、无结果文案与相关样式；类型筛选与日期筛选保留（两端一致）

### 新增

- 单测：交接摘要新增「昨日睡眠不计入今日、跨零点只计今日部分」用例（两端一致）

## [1.6.0] - 2026-10-24

### 变更

- **今日照护合并今日汇总**：今日页移除「今日奶量 / 今日睡眠 / 今日换尿布」三张统计卡，把今日奶量、喂养次数、上次喂养时间、吸奶次数、母乳库存、每日奶量参考、今日睡眠时长、上次睡眠时间、清醒窗口、睡眠参考、今日尿布次数、上次换尿布时间、尿布参考合并进今日照护卡的喂养 / 睡眠 / 换尿布三行；点击行仍可直接新增对应记录（两端一致）
- **移除今日待办**：今日照护卡不再展示疫苗 / 用药待办行；交接摘要仍保留疫苗与用药信息（两端一致）

### 移除

- 今日概览三张统计卡及其未再使用的样式 / 文案；今日照护卡待办行的相关计算与文案（两端一致）

### 新增

- React 端补齐 `services/todayStats.ts` 与单测（6），与 Vue 端共用同一套今日汇总规则

## [1.5.0] - 2026-10-24

### 新增

- **今日照护卡**：今日页概览下方新增照护卡，按上次喂养结束时间与月龄推荐间隔给出下次喂养参考；按最近一次睡眠结束时间显示已清醒时长与月龄清醒窗口；汇总 14 天内待种疫苗 / 今日用药待办；识别正在进行的喂养 / 睡眠计时，避免显示过期参考（两端一致）
- **交接摘要**：照护卡右上角可生成最近 24 小时交接摘要，包含喂养、睡眠、尿布、吸奶、用药、体温、待办与下一次参考；支持复制文本与系统分享（不支持分享时自动降级复制），并提供空态文案（两端一致）
- 单测：两端新增照护卡规则（7）与交接摘要（6），覆盖喂养间隔、清醒窗口、疫苗 / 用药待办、24 小时窗口裁剪、正在睡去重与分享文本

## [1.4.2] - 2026-10-23

### 移除

- **快捷记录频率排序**：今日页快捷记录固定按设计稿顺序展示，点击后不再累计使用次数或自动置前；同步删除 `quickOrder` 工具与单测、`babysitter.quickUsage` 读写逻辑（两端一致）

### 修复

- 修正 1.4.1 更新日志重复条目：合并 `version:bump` 误留的空模板

## [1.4.1] - 2026-10-23

### 移除

- **重复上次**：移除今日概览的「重复上次」参数预填入口，避免与快捷记录重复；同步清理表单 `prefill` 传参、相关样式与文案（两端一致）

## [1.4.0] - 2026-10-23

### 新增

- **数据安全网**：设置页支持 JSON 全量备份 / 恢复（恢复前自动备份当前数据、文件校验失败不改动现有数据），启动时申请持久化存储；超过 7 天未备份时首页显示提醒条，可一键备份
- **重复上次**：今日概览新增「重复上次」入口，复用最近一次喂养 / 尿布 / 吸奶的类型、侧别、奶量、备注等参数，时间取当前
- **提醒增强**：新增免打扰时段（支持跨零点），时段内不发系统通知、页面内提醒条保留；首页喂奶提醒新增「稍后 15 分钟」，设置页新增按月龄推荐喂奶间隔
- **儿保报告**：统计总览页可导出 Canvas 绘制的 PNG 报告（区间指标 + 最新生长数据与 WHO 百分位），不引入额外依赖
- **近 7 天小结**：统计总览页对比最近 7 天与前 7 天的每日均值，用阈值区分「增加 / 减少 / 基本持平」
- **记录搜索**：记录页支持按标题 / 详情（含备注）关键词过滤，并提供无结果空态
- **生长结论**：成长曲线下方新增结论卡，把最新体重 / 身高 / 头围的百分位翻译成偏低 / 正常 / 偏高区间
- **PWA 快捷入口**：manifest 增加喂奶 / 睡眠 / 尿布 / 统计快捷方式；今日页快捷记录按使用频率自动置前
- 单测：两端新增备份（10）、近 7 天小结（5）、快捷排序（4）、免打扰与稍后提醒（7）

## [1.3.1] - 2026-10-22

### 变更

- 提醒设置的间隔 / 时间输入框缩小：`88×44` → `72×40`（紧凑档，圆角 `var(--radius-xs)`）；输入本体低于 44px 热区，改为包裹 `<label>` 结构撑到 `min-height: 44px`（点击标签文字即聚焦输入），`UI-STYLE.md` 4.3 登记「行内参数紧凑输入」规则，两端同结构同尺寸

### 修复

- 间隔输入缺边界校验：可输入负数 / 任意大值，清空时被静默转成 `0` 击穿用药、尿布的 `min=1`（负值与 0 会让提醒常触发）。现改为失焦时钳制到 `[min, 24]`——空值 / 非法值回退 `min`、越界钳到 24 并回显；输入期间只改本地草稿，不再中途写父级
- 提醒配置载入清洗：`loadReminders` 对存量越界 `intervalHours`（负数 / 超 24 / 击穿 min）统一钳回 `[min, 24]`，修复旧版或手改 localStorage 数据导致的异常提醒
- 时间输入畸形值（粘贴产生）失焦时回退原值；空串仍合法（关闭固定时间提醒）
- React 端提醒参数提交改为单一 `onCommit` 回调（写状态与持久化合并），消除分两步回调时存到旧值的竞态；Vue 端保持既有同步双事件契约不变

### 新增

- `clampIntervalHours` / `INTERVAL_MIN_HOURS` / `INTERVAL_MAX_HOURS`（两端同源于 `reminderScheduler.ts`），边界单测两端各 +5（空值、负数、超限、边界值、载入清洗）

## [1.3.0] - 2026-10-21

### 新增

- `docs/UI-STYLE.md`：全项目 UI 风格规范（设计基调、token 体系、行为模式、组件规范、暗色 / i18n / 响应式），作为后续样式改动的唯一规范来源
- 设计 token 补全：字号阶梯（`--fs-13/-14/-16/-18/-24/-display`）、间距阶梯（`--space-1~6`）、页面 gutter `--page-gutter`、圆角 `--radius-2xs`、按压三档（`--tap-scale` / `-item` / `-strong`）、动效时长五档（`--dur-press/fast/base/slow/enter`）、z-index 阶梯（`--z-base` ~ `--z-toast`）

### 统一

- z-index 全部改走 token 阶梯；Toast 从 100 提升到 300（`--z-toast`），修复弹窗内保存 / 校验提示被弹窗遮挡不可见的既有缺陷
- 全项目 `font-size` 裸像素值 token 化（Vue 128 处 / React 138 处），字号统一收敛到 HIG 阶梯
- 按压缩放统一到三档 token（Vue 14 处 / React 14 处），消除 7 种并存的 `scale` 值
- 表单选项块选中态统一为「1.5px 主题主色边框 + `--primary-soft` 底 + `--primary-dark` 文字」：消除 FeedingForm 侧边按钮硬编码旧橙底 `rgba(232,144,108,.08)`、MilestoneForm 内描边、TemperatureForm 缺文字色、VaccinationForm 文字色用 primary 等 5 种变体，两端一致
- 焦点样式统一为两套机制：按钮 / 可选项走全局 `:focus-visible`（2.5px 主题主色 outline），表单输入走 `.form-input:focus` 的 `box-shadow: var(--focus-ring)`；接线此前零引用的死 token `--focus-ring`，并删除 ReminderBanner `.rb-chip:focus-visible` 自定义的 `--accent-blue` 2px 偏离（回归全局统一焦点）
- 动效时长归档到五档 token（Vue 105 行 / React 116 行）：`0.06/0.08→--dur-press`、`0.12/0.15→--dur-fast`、`0.18/0.2/0.25→--dur-base`、`0.28/0.3→--dur-slow`、`0.35/0.4→--dur-enter`；`999999s`（禁用态保持 hack）与关键帧特效时长（`tl-saved-flash 1.8s`、`tl-deleting-pulse 1.4s`、`sk-shimmer 1.2s`、`pulse-ring-soft 2.4s` 等循环 / 入场动画）按规范保留原值
- 页头与内容水平对齐：新增 `--page-gutter` token（`:root` 16px，`≤400px→10px`、`≥700px→32px` 在 `:root` 上重定义），`.page` 与 `PageHeader` 统一引用，消除此前页头 20px / 内容 16px（基线差 4px）、页头 20px / 内容 10px（小屏差 10px）的错位；实测 393 / 500 / 800px 三档页头标题与内容卡片左缘差值均为 0
- 规范核实并记录：暗色模式经今日 / 统计 / 设置三页核验无硬编码缺陷，指标语义色（奶量紫、睡眠蓝、尿布靛等固定色身份）在 `UI-STYLE.md` 登记为「受控例外」（集中常量表 + 两主题可读性已核验 + 不得用于随主题变化的 UI 层）；空态按「页级 / 卡内」两档分别统一，不再跨档强行一致
- 图表主色收敛（规范 4.6）：`CHART_COLORS.feedAmount` `#E8906C` → `#ff6b35`（`--primary` 主色浅态），删除零引用死字段 `primary`；奶量趋势图面积渐变同步 `rgba(255, 107, 53, ·)`，两端一致
- 图表色唯一来源落定：系列色 = `CHART_COLORS` 常量，轴线 / 网格 / tooltip / who 色 = `useChartTheme`（两端逐行同源）；CSS 侧 9 个零消费 `--chart-*` token 删除，规范 4.6 同步改写
- 死 token 清理（规范 2.1「要么接入要么删除」）：精确扫描（整词匹配排除前缀误判）确认两端各 22 个零消费 token 并删除——`--bg-soft`、`--fill-press`、`--shadow-sm`、`--safe-left/-right`、`--fs-2xl/-3xl`、`--ease-in-out`、`--accent-purple` / `--accent-pink` / `--accent-green-soft` 及其 `-soft` 变体、`--chart-*`×9；`--z-raised: 10` 无使用者，按实际需求改为 `--z-base: 1` 并接入时间轴日期标签的局部堆叠
- 裸值接线：`--radius-pill`（两端各 13 处 `999px`）、`--radius-2xs`（两端各 3 处 `4px`）、`--space-1~6`（Vue 68 行 / React 74 行间距裸值 token 化）与 `.page` calc 内留白；不在 8pt 阶梯上的既有微调值（2/3/5/6/9/10/11/13/14/18px）与负值 margin 在规范 2.1 登记为受控例外原值保留，新增间距一律取阶梯值
- 规范回写三处镜像：2.2 字号表删除无使用者的 Title 1 / Large Title 行；2.6 z 阶梯改 `--z-base`；3.7 选项选中态措辞与两端实际内联覆盖机制（选项色 + `22` 软底）对齐；两端 `UI-STYLE.md` 逐字节同源

## [1.2.6] - 2026-10-21

### 修复

- 删除按钮的按压高亮只落在 44px 按钮本身：`:active` / `:focus-visible` 的红色高亮经 `:has()` 扩展到整条记录（红底 + 1.5px 红色内描边），按住 × 时按钮与记录同时高亮，与松手后的 `tl-deleting` 待确认态同款；深浅色与 `prefers-reduced-motion: reduce` 下均为静态样式

## [1.2.5] - 2026-10-21

### 修复

- 点击记录/删除按钮时选中高亮不跟随：高亮由既有的 `modalState.editing` / `confirmDelete` 派生——点行或点 × 都会把该条记录标为选中（弹窗同时打开），「记录对应弹窗」关闭 1s 后自动取消，期间点选另一条立即转移，`aria-current` 同步标记

## [1.2.4] - 2026-10-20

### 修复

- 记录列表点按后缺少「当前记录」标识：之前的配色只在按压瞬间出现，松手即消失。现点击条目会在该行保留选中态（`--primary-soft` 底色 + 1.5px 主题色内描边，类似 focus 环），直到点选另一条；`aria-current` 同步标记，深浅色与 `prefers-reduced-motion: reduce` 下均为静态样式

## [1.2.3] - 2026-10-20

### 修复

- 开启「减少动态效果」时，记录保存后的轻闪高亮完全看不到：该提示只由 `animation` 实现，全局 reduce 规则把动画压到 `0.01ms` 后直接跳到透明的末帧。现改为 1.8s 计时状态 + `reduce` 下的静态底色兜底（`--primary-glow` + 内描边），深浅色均可见，计时结束自动移除，不会常亮

## [1.2.2] - 2026-10-20

### 修复

- 记录列表点按条目时没有按压高亮：液态玻璃改版把条目底色放进了 `@media (hover: hover)`，触屏（iOS 报 `hover: none`）不生效，而全局又关闭了系统 tap 高亮。现由 `:active` 提供底色 + 1px 内描边 + 轻微缩放，深/浅色与 `prefers-reduced-motion: reduce` 下均为静态样式（不依赖动画）

### 其他

- `AGENTS.md` 新增「回归核查」章节：提交只含本次目标改动、改公共样式/组件前先 grep 引用点、提交前按受影响页面人工冒烟、动画提示必须有静态兜底、样式类改动需留截图或 DOM 计算值证据

## [1.2.1] - 2026-10-20

### 修复

- iOS 端底部 Tab Bar 按 iOS 26 App Store 悬浮胶囊规范重做尺寸与位置：胶囊高度 58 → 62pt，离屏幕底边由「安全区 + 14px」（约 48pt）下移到约 21pt（无安全区机型 10px）；宽度改为接近满宽（左右各留 16px，最大 480px）居中，圆角随高度取胶囊半径；新增底部全宽模糊渐隐遮罩遮住从胶囊两侧穿出的内容轮廓（不拦截点击）；页面底部留白与 Toast 位置同步下移，移除窄屏（≤ 340px）栏高压缩

## [1.2.0] - 2026-10-20

### 变更

- 睡眠不再区分「小睡 / 夜间睡眠」：移除表单与「奶睡一键」里的睡眠类型选择，时间线统一显示「睡眠」标题与 😴 图标；新记录与编辑保存统一写入小睡类型，历史夜间记录照常显示，导入旧文件时「夜间睡眠」也归一化为小睡
- 移除统计内部未被界面使用的「小睡次数 / 夜间睡眠次数」字段

### 修复

- 悬浮球在系统开启「减少动态效果」时完全静止（Windows 关闭动画效果 / Chrome 报 `prefers-reduced-motion: reduce`）：全局兜底把 CSS 动画压成 `0.01ms` 且只跑一次，波纹直接落到结束态 `opacity: 0` 而彻底不可见，球出现也是瞬移。现为悬浮球保留纯透明度的淡入淡出与 2.4s 呼吸波纹（无位移、无缩放，仍契合减少动态偏好），既恢复动效又继续提示「计时进行中」

## [1.1.2] - 2026-10-19

### 修复

- 悬浮球在系统开启「减少动态效果」时完全静止（Windows 关闭动画效果 / Chrome 报 `prefers-reduced-motion: reduce`）：全局兜底把 CSS 动画压成 `0.01ms` 且只跑一次，波纹直接落到结束态 `opacity: 0` 而彻底不可见，球出现也是瞬移。现为悬浮球保留纯透明度的淡入淡出与 2.4s 呼吸波纹（无位移、无缩放，仍契合减少动态偏好），既恢复动效又继续提示「计时进行中」

## [1.1.1] - 2026-10-18

### 新增

- 新增 `npm run version:tag`：按语义化级别自动给功能级更新（minor / major）打 `vX.Y.Z` 发布标签并推送，patch 级默认不打（`--force` 可覆盖）；`bump` 会提示本次是否需要打标签

### 修复

- 修复悬浮球入场动画消失：`<Transition>` 位于 `v-for` 每条记录内，每次挂载都算首次渲染，Vue 会跳过未声明 `appear` 的入场过渡；补上 `appear` 后重新播放入场缩放动画（与 React 版一致）

## [1.1.0] - 2026-10-16

### 新增

- 设置页「关于」的版本号改为由 `package.json` 构建时注入（不再硬编码在语言包里），并新增 `npm run version:check` / `npm run version:bump` 版本工具
- 疫苗计划可逐条选择修改保存：记录页「疫苗」筛选列出全部待接种计划，每条可点开编辑；仪表盘提醒条新增「全部 N 条」入口

### 变更

- 移除「加入日历」功能（ICS 下载 / Google 日历链接 / 批量分享）

### 修复

- 提醒条只展示最近 3 条计划（且逾期超 14 天的会掉出），导致这些计划无处选中修改

## [1.0.0] - 2026-10-16

### 基线

- 纳入版本管理时的既有功能：喂养（亲喂/瓶喂/配方奶）、纸尿裤、吸奶、睡眠、成长、辅食、用药、疫苗、体温、里程碑记录
- 趋势统计与周期对比、数据导出（JSON / CSV）与导入、多宝宝支持
- 喂奶与疫苗提醒、多语言（中/英）、本地优先 PWA
