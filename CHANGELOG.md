# CHANGELOG

## [1.1.1] — 2026-12-31

- 精简独立技能入口，按项目和任务选择能力。支持 WorkBuddy、TRAE 和通用技能目录。
- 单包切换宿主不修改其他包的选择。诊断区分技能可发现、工具配置、实际调用与验证结果。

## [1.1.0] — 未发布

- 新增 `planning.wbs`、评审输入模板、派工核对表和贯通业务用例的样例。用 `wl-design-wbs draft` 生成草稿，用 `report` 输出 Markdown 核对表。
- `verify wbs` 和 `verify-wbs` 执行器检查功能、用例、任务、估算、依赖、人员容量和实际偏差。WBS12–14 保留业务、估算和实际资源的人工复核。

## [1.0.3] — 2026-11-06

- 接口校验的 A01、A02 和 B06 在同项失败时不再附带成功结论，独立规则的结果和同 runId 回执仍分别保留。

- 同源公开集成协议增加 MCP 接入声明与配置诊断边界；Design 明确 not-provided，不生成独立 MCP 服务。

- 默认 compact 集成统一为所选宿主薄入口：规范、技能正文、模板和样例保留 npm 包内；统一 `wlSkills` 配置、`--hosts` 与兼容 `--editor`，不根据目录扩大宿主。
- 状态及 runs 收敛 `.wl-skills/state/design/`，兼容读取旧清单/回执；事务清理仅移除有归属且未经修改的文件/区块，项目覆盖、契约和外来内容保留。
- 任务、doctor 与验证使用真实包内资源路径及独立规则快照，已安装依赖可直接路由，无需复制资源后才就绪；Windsurf 旧壳退出默认生成。

- 按所选宿主为 Codex、Claude Code、Cline、Roo、Kilo、ZCode、Kiro 和 Cursor 提供任务 gateway 薄入口；业务 Skill 仍按需读取 canonical 来源，不复制整套流程。
- ZCode 兼容版复用通用 `.agents/skills` 入口，不再额外生成 `.zcode` 副本，避免重复技能元数据与同名调用歧义；诊断仍识别已有原生入口。
- 原生技能描述改为中文能力前置，补充显式调用、真实项目路径与首次工具回执提示；明确组合步骤可复用 runId 分阶段处理，只询问上下文无法确定的实质选择。
- task/status 增加可读的 notice.summary、usageChain 和 nextActions，区分路由、宿主发现、内容读取、实际执行和校验；没有宿主或模型读取事件时继续标为未验证。
- doctor-host 按实际宿主及插件别名诊断入口、MCP 配置与版本；GPT、GLM 或笼统 VS Code 名称返回需要指定宿主，不再回退猜测已就绪；静态文件不冒充加载或连接证据。
- 安装、更新与清理跟踪本包新增宿主入口，保留用户改动、外来技能和其他包的贡献；README 增加诊断、显式调用及同 runId 回执的快速核对方式。

## [1.0.2] — 2026-10-15

- 重写 README：按实际能力梳理定位、接入步骤、使用场景与验证入口，完整细节保留在对应手册。
- 统一 World Leading 精密工业系列 Logo，提供深浅色版本并纳入 npm 发布内容。

## [1.0.1] — 2026-10-13

- 流程图布局与验证器共用每页父关系无环校验；自指或互相包含在写入前拒绝，保留跨页 ID 复用与业务流程回路。
- draw.io 验证复用 XML 解析属性，支持合法单引号与科学计数法，非法尺寸/非有限数值不再绕过 F12；`edgeLabel` 继续允许省略宽高。
- 任务提示与验证覆盖共用标准规则解析，显示标准中的中文名称并补齐 FC-01–FC-05；未实现联查明确进入回执与 pendingChecks。
- 增加父环、非法几何、XML 等价写法与输出零写入回归，流程图最终渲染与业务语义仍需独立复核。
- 14 个原生 CLI 命令共用单一目录：真实命令分发、命令名接受、帮助和公开 inventory 同源，保留各命令原执行器与独立使用边界。
- 修正 `validate-model` 的公开副作用声明：业务模型只读，真实校验仍写本包 runs 回执；明确布局、安装/恢复和各协议操作的条件副作用。
- 增加全部 14 命令真实入口、只读/记录写入和非法参数零写入回归，能力目录不扩大结构化只读执行器权限。

## [1.0.0] — 2026-10-11

- 增加 executor-invoke-v1 结构化检查入口，复用本包原执行器并保留旧五操作。
- 完整参数 Schema、任务准入和路径边界校验；共享快照来源及离线防漂移门禁。
- 更新独立维护、Harness 兼容与持续验收说明。
- 运行依赖 Ajv 固定升级至 8.20.0，修复 GHSA-2g4f-4pwh-qvx6；在既有兼容范围内定向更新 fast-uri 3.1.8、brace-expansion 1.1.21 与 js-yaml 4.3.2，其余依赖锁定图保持不变。

## [0.18.0] - 2026-10-11

- verify 的显式文件与目录保持真实范围，缺失文件或无领域内容不机械报绿，跨文档不足明确提示。
- 活动节点按真实身份布局，保留普通组合几何；长中文和英文采用可读宽度并验证窄宽预览。
- 解释、方案/步骤、背景引用与禁止检查的动作判定收敛；任务意图仍不授予业务写入权限。
- notice 与 result.integration 暴露实际版本对齐，漂移返回 gap/ready=false；只读任务输入变化需重新判定，修改任务允许同 runId 复扫。
- 本包外部依赖的只读证据核实身份与真实边界，累计快照预算和 Schema 同步，保持零兄弟包/Harness 运行时依赖。


## [0.17.0] - 2026-10-11

- 区分当前请求、否定动作与历史引用，增加动作模式；解释/规划不自动检查，意图不作为业务写入授权。
- 公开协议保持 v1 和原有字段，增加带 Schema 的 result.integration、规则身份与包自有只读执行器目录。
- 编辑器 gateway 展示真实动作与规则回执；补充独立包语料、统一契约和执行边界回归，无兄弟包/Harness 依赖。


## [0.16.0] - 2026-10-11

- 任务路由前校验目标项目自身接入与平台；未接入/移动端零规则零任务写入，不继承父安装。
- 最近项目边界与跨项目拆分、独立包禁用、严格范围Schema、notice/doctor/status范围与过期证据。
- 原生及编辑器入口收窄适用描述；补充单包、移动端、开源未接入、工作区、异常配置和Maven模块回归。

所有显著变更将记录在本文件中。

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)。

---

## [0.15.0] - 2026-10-09

- 统一可见 notice（包版本/判定/技能或基础约束/规则/目标/runId/待检查项）、开始与收尾提示、规范与执行器版本漂移诊断；保持单包使用与宿主证据未验证口径。
- 新增 layout-flowchart：文字自适应宽高、独立岗位栏、泳道/间距/连线调整；输出新图不覆盖原图；F05/F12 校验、XML/路径护栏和真实浏览器回归。

## [0.14.1] — 2026-10-09（真实项目试点的职责外判定修正）

- 写诗、做饭及其明确英文表达判为 `not-applicable`，不再要求补充与设计无关的上下文。
- 已命中设计技能时保留设计意图；诗词检索的 OpenAPI 设计继续由 `api.restful` 处理。
- 通过 CLI/protocol 安装与未安装双态回归；独立使用不增加兄弟包或 harness 依赖。

## [0.14.0] — 2026-10-08（公开集成协议与输入校验收口）

- 新增公开集成协议 describe/request 统一信封：能力清单、路由语料与判定结果按公开契约暴露，供外部宿主与适配器接入；仅依赖公开入口，移除适配器后本包独立可用。
- 输入校验补齐：falsy `projectRoot` 一律拒绝并返回可解释错误；`skillPath` 回传真实安装路径。
- 补 context null 与空 targets 的 CLI 回归。

## [0.13.0] — 2026-10-07（任务判定与完整验证覆盖）

- 新增 task/route/explain/status/doctor-host、独有 Codex gateway 与实际工具回执；发布路由和路线 eval 使用同一 lib 实现。
- 任务判定解释候选、适用规则、歧义、缺口及输入上下文，相关但未覆盖的任务持久化规则建议；缺 canonical 资产不能 ready，design-model 仍可选。
- verify 逐项报告完整 [M]/[J] 规则覆盖，机械子集通过保留 mechanicalOk，完整验证含语义/未实现/跳过项时为 partial；输入、规则和 Profile 快照变更使旧证据失效。
- 模型声明、文件快照、真实执行与验证结果分别标识；gateway 安装沿现有所有权保护用户与其他包内容，正式 lint、测试和真实 npm 载荷门禁保持生效。

## [0.12.0] — 2026-10-07（共享资产保护与命名隔离）

### 新增与变更

- 共享 Markdown 使用 `wl-skills-design` 区块并记录本包贡献哈希，更新、编辑器切换、卸载及恢复保留用户文本和其他包区块。
- 目录型编辑器规则改为 `wl-skills-design.*`，路由回归文件改为 `_route-evals.design.json`；旧规则仅依据可信 state/hash 迁移，未登记文件保留。
- 补齐默认 Delivery Profile 分页快照及独立能力边界声明，保持 `design-model` 可选，不新增其他 WL 包运行依赖。
- 新增真实 CLI 共存、引用、旧版迁移、项目 Profile、空文件、恢复与路径预检回归。

### 修复

- 预存相同文件仅引用，不自动认领；`--force` 只更新可信归属的本包内容，清理保留修改与引用记录。项目 Delivery Profile 不因强制升级重置。
- 预存空 `AGENTS.md`/`CLAUDE.md` 经安装、升级、编辑器切换、卸载和恢复后仍存在；未知旧记录保守保留空文件。
- `restore` 仅恢复本包贡献并保留后续外来文字；备份清理与 `--purge` 仅处理已登记且未修改的本包备份，保留用户附加文件。
- 整批规划检查目标与祖先路径类型，写入前复核来源和目标基线，失败恢复文件及安装状态；正规发布依赖和 package-lock 根版本保持一致。

---

## [0.11.1] — 2026-08-15（快速上手文档定版）

### 修复与变更

- README「快速开始」重排为三场景上手（从零到一 / 接入半成品 / 机械验证），含可直接复制的示例指令、三层输入节奏与日常管理速查。
- 包内使用指南（安装后 `.github/guides/usage.md`）同步增加「快速上手」章节，并接入输入准备清单与四域 verify 示例。

---

## [0.11.0] — 2026-08-15（四域机械验证闭环与 lint 门禁）

### 新增

- `verify db`：机械执行数据库标准 [M] 项——命名/后缀语义/保留字/索引前缀（A01–A08）、主键唯一与系统字段口径（B02/B06）、索引清单与业务唯一覆盖（C02/C03）、四节/ER↔清单/10 列字典/DDL COMMENT（D01–D04）、清单↔字典↔DDL 三方表集合与逐字段类型长度一致（E01/E02）、联动矩阵覆盖（X05）。
- `verify api`：机械执行接口标准 [M] 项——编码与 operationId 唯一、URI 风格与 URL↔Method 一致（A01–A03）、四节齐全、7 列字段表+字段稳定 ID、契约类型白名单、示例 JSON 可解析、必填枚举、RFC 3339 日期时间（B02–B10）、总览 10 列清单与接口↔清单↔错误码三方闭合（D01–D05）；B01/D08 显式 skip。
- ESLint 9 门禁：`npm run lint` 并入 verify 链；首跑修复 docx 检查未定义变量 bug 与 2 处死代码。
- doctor 新增“调度正文能力索引必须覆盖全部已发布 Skill”门禁，杜绝索引漂移。

### 修复与变更

- demo 升级为四域金样本：表名补标准后缀（`eqm_inspection_main`/`eqm_inspection_dtl`，24 处引用 6 文件协同修改并经 verify 复核）、API 字段表升级 7 列契约类型并补 operationId、总览升级 10 列接口清单与带 HTTP 状态的错误码清单。
- db/api SKILL 与指南切换为“CLI 机械先行 + [J] 语义补充”流程；四份标准图例统一；doc-intake 差距分析四域全部走 CLI。
- 新增 5 组 verify db/api 金样本与负例回归测试；维护清单规划项收敛（OpenAPI 深度解析列为独立规划项）。
- 历史债务清理：移除废弃 `spec-gen/` 目录；`.gitignore` 的 `docs/` 收窄为 `/docs/`；README/维护清单/ADR 计数与结构同步；修正 CHANGELOG 版本顺序。

---

## [0.10.0] — 2026-08-15（双轨机械验证、文档接入与开源治理）

### 新增

- `[M]`/`[J]` 双轨验证标记：四份标准验证清单逐项标注机械/语义执行方式；Agent 验证流程改为“机械先行、语义补充、同一编号合并”。
- `wl-skills-design verify` 命令：`verify spec`（20 项机械检查：结构、编码连续性、表格形状、IPO 空单元格、追溯闭合）与 `verify flowchart`（泳道色标、三层 GROUP、起止节点、连线样式、几何重叠、活动编码与占位符）；未覆盖项显式 skip。
- `doc-intake` Skill：半成品文档接入（采集归位/未归类区）、差距分析（机械+语义+字典值漂移/名称近似漂移检测）、补全计划（复用变更影响补丁格式）、draft design-model 铸造；配套 prompt、指南、模板与匿名样例。
- 开源治理：Apache-2.0 许可证与 NOTICE；根目录 CONTRIBUTING/SECURITY/CODE_OF_CONDUCT；CODEOWNERS、issue/PR 模板；GitHub Actions Publish 工作流（OIDC provenance）；README 双语。

### 修复与变更

- 流程图匿名样例修正为标准编码体系（CAIG-A-01-E-01）、补齐判定分支「是/否」标签；样例 index 的双格式编码说明按标准收敛。
- demo 升级为 verify 全绿活样例：补 4.1.6 权限矩阵、4.2-data-report、七列活动说明表、五列 IPO（GB 风格步骤）、三句系统目标与标准角色/术语表。
- 意图识别新增 评估/审查/走查（review）与 整理（maintain）；接口域负向新增 翻译；路由语料扩至 37 条，含新歧义并列用例。
- 删除 kit-internal 未匿名流程图并移除 doctor 隐私豁免；.gitignore 移除误导性 package-lock 条目。
- 机械验证测试与金样本回归（包内样例与 demo 必须全绿，破损文件必须被检出）。

---

## [0.9.0] — 2026-08-15（炼钢级颗粒度基线与全链路加固）

### 新增

- 需求说明书标准新增 GB 颗粒度基线（§5.1 按钮级覆盖 + §5.2 GB1–GB8）：命令按钮处理逻辑按编号步骤书写，覆盖数据对象、字典稳定值、前置校验、审计履历、联动外同步、异常文案、展示规则与步骤可测性；执行类活动与命令按钮一一对应。
- 新增匿名合成样例 `requirements-spec-doc/examples/05-ipo-granularity.md` 作为步骤级 IPO 对照。
- 功能编码支持可选子域码 `[模块码][子域码][NNN]`，适配 10+ 功能的二级菜单模块。
- CLI 新增 `restore --list` / `restore --id <backupId>` / `uninstall --purge`。
- design-model 校验新增 DM014–DM018：必填字段缺失、未定义字段、`nameEn`/`operationId` 命名、`source.path` 约束，逐码补齐测试。

### 修复与安全

- restore 覆盖现存文件前生成安全快照，恢复操作本身可再次 restore 撤销。
- 写入操作增加锁文件（5 分钟过期自动清理），防止并发安装互相破坏；状态写入去除删除窗口，全程原子替换。
- 状态文件校验 package 与 schemaVersion；升级遇到已停用编辑器 profile 时自动降级并告警，不再直接失败。
- doctor 隐私扫描改为去分隔符归一化匹配，堵住分隔符绕过；清理 `03-database.md` 历史绕过写法，评审样例编码改为 `DEMO-OM`。
- 调度正文意图链补齐 `maintain`，并新增与 `manifest.intentPriority` 的一致性门禁；Prompt 数量改由 manifest 派生断言。
- 路由排序实际使用 manifest `priority` 作为同分决胜；意图识别新增 审查/走查 同义词；路由语料扩至 31 条，新增歧义并列（ask-one-question）与纯负例。
- `package-smoke.js` 升级为真实 npm 载荷冒烟：pack 白名单/黑名单断言 + 全新目录安装 + 安装后 CLI 全命令闭环。

### 验证

- 以一套已交付复杂模块（需求/数据库/接口三分册）与对应前后端代码完成逆向闭环验证：活动↔命令端点、画面编码↔前端 pageId、字典↔词典、表↔DDL 均可 1:1 追溯；源文档中的字典值漂移与表名拼写漂移由 D4 联动检查（V13/V15）覆盖。结论记入 ADR-015。

---

## [0.8.0] — 2026-07-18（独立闭环与可选兼容协议）

### 新增

- 发布 `code-architecture` Skill 与 AC01–AC20，覆盖模块边界、前后端分层、契约、依赖方向、测试和发布质量门。
- 新增 `validate-model` 只读命令，机械校验实际项目 design-model 的稳定 ID、引用完整性、追踪端点和 profile 版本。
- 内置 WL 交付兼容协议 v1 与 `jh4j3-openapi3@1.0` 快照，明确 kit/bd 独立使用、可选握手和自定义 profile 规则。

### 修复与变更

- 明确 design-model 是可选追踪增强，不是前后端生成的硬依赖。
- 修正稳定 ID 语义：前端页面映射 `screen.id`，后端实体映射 `table.id`，字段映射 `field.id`。
- 设计模型 API profile 增加 `profileId/protocolVersion`，避免跨包默认约定漂移。

---

## [0.7.1] — 2026-07-15（原生 Skill、安全路由与隐私加固）

### 新增

- manifest v2 确定性路由：短语边界、intent、上下文、负向词、阈值与最小分差，并提供 21 条路由回归语料。
- JSON Schema 2020-12 设计模型，以稳定 ID 连接术语、字段、功能、流程、页面、表、接口和追溯关系。
- OpenAPI 3.1 模板、九类编辑器 profile、CLI 状态哈希、dry-run、restore、安全卸载和打包安装烟测。

### 变更

- 八个已发布 Skill 改为原生平铺目录与最小 frontmatter；长说明迁移到 `.github/guides/skills/`。
- validate、review、impact 默认只读；repair 需要明确授权，创建流程只可修正本轮新产物。
- 数据库与接口规范改为画像驱动，不再隐式假设方言、系统字段、响应包装、分页、认证、幂等或并发策略；接口契约采用 OpenAPI 3.1 / JSON Schema 逻辑类型、RFC 3339 时间和原生 JSON 语义。
- 所有发布样例改为匿名合成标识，移除组织、地点、行业背景、专有模块码和系统缩写；模板增加纯度门禁。
- 删除无法证明为纯合成来源的旧 DOCX、流程图、原型和分析附件；二进制隐私检查覆盖元数据、修订标识、嵌入媒体和自定义属性。
- Cursor、Windsurf、Cline 使用当前目录式规则路径，不再生成旧版单文件。

### 修复与安全

- CLI 改为全量预检、事务写入、失败回滚、覆盖前备份与本地改动保护，避免半安装或静默覆盖。
- doctor 新增 Skill 命名、frontmatter、相对链接、路由、隐私、模板、draw.io、适配器和设计模型检查。
- CI 覆盖 Windows/Linux 与 Node 20/22/24；移除存在审计问题的未使用提交流程依赖，当前依赖审计为 0 个已知漏洞。

### 文档

- README、使用指南、架构、贡献说明、Skill 清单和发布流程同步更新。

---

## [0.7.0] — 2026-06（变更影响分析：从生成器升级为设计协同引擎）

### 新增
- **变更影响分析 Skill（`cross-change-impact/`）**：对字段/状态/接口/页面/流程等增量变更做跨文档影响分析，输出 `CHANGE_IMPACT` 报告
  - 新增规范 `standards/09-change-impact.md`：定义变更登记、影响传播规则、P0/P1/P2 等级、补丁任务格式、CI-A/B/C/X 20 项验证清单
  - 新增 3 个 sub-skill：`01-change-intake`（变更采集）/ `02-impact-matrix`（影响矩阵）/ `03-patch-plan`（补丁计划）
  - 新增模板 `templates/change-impact-report.md`
  - 新增匿名合成样例 `examples/01-status-change-impact.md`：设备点检新增退回状态，演示 spec/glossary/DB/API/prototype/review 六域联动
  - 新增 prompt：`analyze-change-impact` / `validate-change-impact`
- 新增 ADR-014：把变更影响分析作为“设计协同引擎”的第一层能力，先分析影响，再排补丁，再复验

### 变更
- `_manifest.json` / `_registry.md` / `standards/index.md` / `copilot-instructions.md` / `cross/README.md`：注册变更影响分析 ✅ v1.0、standards 09 ✅
- README：能力数、目录树、工作流和调度示例同步更新，新增“变更影响 → 补丁计划 → 复验”的增量协同路径
- `package.json`：version 0.6.1 → 0.7.0；description 规范数 8→9，补充变更影响分析能力
- 同步重建 10 个编辑器配置文件（v0.6.1 → v0.7.0）

---

## [0.6.1] — 2026-06（机器可读路由 + 闭环门禁增强）

### 新增
- 新增 `.github/skills/_manifest.json`：作为 AI Skill 的机器可读执行路由，显式声明 Skill 状态、规范路径、prompt、精确触发词、语义触发、必要上下文、输出物和闭环阶段
- 新增 ADR-013：记录 `_manifest.json` 取代 `_registry.md` 成为执行源，`_registry.md` 降级为人读索引
- `scripts/check.js` 增强 manifest/闭环检查：已发布 Skill 必须具备 `USAGE.md`、`templates/`、`examples/`、规范文件、prompt、触发词、必要上下文、输出定义和完整生成-验证-修复-复验闭环
- 新增测试：覆盖 manifest 执行要素，以及 `init` 默认保护已有文件

### 变更
- `copilot-instructions.md` 路由规则改为先读 `_manifest.json`，按 exact / semantic / context 评分；低置信度先询问，非 released 状态禁止读取 `SKILL.md`
- CLI `init` 默认不再覆盖目标项目已有且不同的文件；`update` / `--force` 覆盖前仍自动备份 `.bak.<时间戳>`
- CLI `--help` 改为动态统计规范数、Skill 数、prompt 数和编辑器数，减少文档漂移
- 维护文档同步更新：触发词维护改为先改 `_manifest.json`，再同步 `_registry.md`
- `package.json`：version 0.6.0 → 0.6.1；`prepare` 在无 `.git` 场景不再输出 husky 噪音

---

## [0.6.0] — 2026-06（每个 Skill 双层资料：模板 + 样例，且随包发布）

### 新增
- **匿名合成样例随包发布 + 全域覆盖**（ADR-012）：每个 Skill 目录新增 `examples/`，存放基于匿名合成场景的「匿名合成样例（质量标杆）」，`npx` 安装后在目标项目内可直接打开，AI 生成时**对照自检且必须做得不低于它**
  - 流程图：`examples/01-purchase-approval.drawio`（采购审批全规范流程）+ `examples/README.md`
  - 需求说明书：`examples/00-doc-outline` / `01-flow-desc` / `02-function-ipo` / `03-flow-screen-map` / `04-api` 共 5 份
  - **原型（新增样例）**：`examples/01-page-annotation.md` 匿名任务列表 D3 完整标注
  - 数据库：`examples/01-data-dictionary.md` 订单主表+明细表（7 系统字段 + 索引 + 三方联动）
  - 接口：`examples/01-restful.md` 订单状态变更 + `examples/02-integration.md` 订单下达推送
  - **集成评审（新增样例）**：`examples/01-review-report.md` 订单模块第 1 轮评审（P0 一票否决 + 暂挂排除分母演示）
  - **术语词典（新增样例）**：`examples/01-glossary.md` 订单+计划域完整词典（四类词条 + 联动矩阵）
  - 每个样例结尾固定附「**自检：本样例为何达标**」清单，把质量标杆显式化为可逐条对照的检查点
- 新增 ADR-012（每个 Skill 双层资料：templates 空白模板 + examples 匿名合成样例，两层都随包发布）

### 变更
- **templates 归零职责**：把此前混入项目业务数据的模板改写为纯 `{占位符}` 空白骨架——`data-dictionary.md` / `table-definition.md` / `restful-def.md` / `integration-def.md` / `interface-list.md`。自此 `templates/` 永远是空白起点，`examples/` 永远是质量标杆，职责零歧义
- **各 SKILL.md 第三步双指**：同时标注「空白模板（templates）」与「匿名合成样例（examples，质量标杆，须不低于它）」
- **修复发布期断链**：此前 `files/` 内多处文档（`06-spec-doc.md §十二`、spec `USAGE.md`、`create-spec-section.prompt.md`、`sub/03-function-ipo.md`）引用 `kit-internal/examples/`——该路径在目标项目里不存在。现全部改指随包发布的 `examples/`（doctor 的 SKILL 引用检查 18 → 23 项且全过）
- **README 重写**：新增「核心设计理念」「双层资料：模板 + 样例」「一次 AI 调度长什么样」等章节，目录层级与架构讲解更清晰
- `kit-internal/`：`README.md` / `CONTRIBUTING.md`（新增双层资料约定）/ `skills/README.md`（补原型 + 各域样例计数）同步更新
- `package.json`：version 0.5.0 → 0.6.0；同步重建 10 个编辑器配置

### 移除
- **删除 `kit-internal/examples/`**：样例已迁入各 Skill 的 `examples/`（随包发布），避免「两份样例」认知混乱，样例此后只此一处

---

## [0.5.0] — 2026-06（新增原型设计 Skill + spec-gen 瘦身）

### 新增
- **原型设计标注 Skill（`requirements-prototype/`）**：把 spec 功能设计转成结构化原型标注，达到「开发就绪（D3）」深度，可被 `prototype-scan`（wl-skills-kit）直接消费生成代码
  - 规范 `standards/02-prototype.md` 从 stub 升级为完整规范：8 种交互模式 + 决策树、每页 7 项必标内容、三级深度（D1/D2/D3）、与 spec 的字段对齐规则、特定行业行业特化（页面模式映射/高频字典/批次合并批次拆分等特殊交互）、**23 项验证清单（PT-A/B/C/X 四组）** + 闭环修复协议
  - 薄 SKILL + 2 sub（`01-page-layout` 定模式骨架 / `02-field-annotation` 字段标注核心）+ 1 template（`page-annotation` 7 项必标）
  - 2 个 prompt：`create-prototype` / `validate-prototype`
  - **页面编码复用 spec 功能编码**（不另起编码体系），PT-X X05 校验原型「关联 IPO」编码 ∈ spec 4.x.4
- 新增 ADR-010（原型规范定位为标注深度标准而非视觉规范）、ADR-011（spec-gen 废弃项目特定脚本）

### 变更
- `_registry.md` / `standards/index.md` / `copilot-instructions.md`：原型设计 🔲 → ✅ v1.0、standards 02 ✅
- `package.json`：version 0.4.2 → 0.5.0，description 补「原型标注」技能
- 同步重建 10 个编辑器配置（v0.4.2 → v0.5.0）
- `kit-internal/skills/README.md`：原型从规划中移至已发布；补充增量设计/版本追踪/错误恢复的后续规划

### 移除
- **spec-gen 瘦身**：删除 `generate_spec_doc.py`（示例项目特定硬编码，不可复用）与 `create_skeleton.py`（一次性骨架提取工具，已完成使命）；保留通用的 `draw_flow.py`（流程图双轨生成器）。设计文档生成的正确路径是 Skill 体系（`create-spec-section`），不再维护项目特定的 Python 生成器

---

## [0.4.2] — 2026-06（工程小项勘误）

### 修复
- **husky v9 弃用警告**：`.husky/commit-msg` 移除已弃用的 `#!/usr/bin/env sh` + `. "$(dirname ...)/_/husky.sh"` 两行（husky v9+ 不再需要，v10 将直接失败），仅保留 commitlint 调用
- **README 错别字**：修正流程图示例中的错别字

### 待决策（未改）
- `package.json` `license: UNLICENSED` 与 `publishConfig.access: public` 的语义矛盾仍待团队拍板（开源 MIT / 保持内部受限），本版未改动发布行为

---

## [0.4.1] — 2026-06（数据库/接口规范最佳实践补强）

### 修复
- **`revNo` / `version` 命名打架（真 bug）**：03 §二 新增可选系统字段 **S8 `version`（乐观锁，并发控制）**，与 §六 `revNo`（业务履历版本号）明确区分职责；db 样例中的 `version` 字段由"规范未定义"变为合规

### 新增（03 数据库）
- §五·补 **字段类型与工程约定**：逻辑类型→物理类型映射表（MySQL/PG/Oracle/达梦）、长度精度字符集约定（金额 `decimal(18,2)` 等全库口径统一）、冗余字段标注 `[冗余:来源表.字段]`、外键策略（默认逻辑外键不建物理 FK）
- 验证清单新增 **DB-E 组（4 项）**，总数 30 → **34 项**

### 新增（04 接口）
- §3.4 **分页/排序/过滤**统一约定：参数 `pageNum`/`pageSize`/`sort`，分页响应 `{records,total,pageNum,pageSize,pages}`
- §4.5 **字段传输格式**统一约定：日期 `yyyy-MM-dd`、金额字符串（防 JS 精度丢失）、枚举传存储值、布尔 0/1
- §4.6 **批量接口报文**结构（部分成功 `successCount`/`failCount`/`failures`），对齐 spec §7.4
- **统一响应 `code` 定为字符串，成功固定 `"2000"`**（消除原 `"0"` 与字符串错误码混用的矛盾）
- 验证清单 IF-B 组新增 B09/B10/B11，总数 35 → **38 项**

### 变更
- 全包同步 30→34 / 35→38 计数：SKILL/USAGE/sub/prompt/07 评审/README/kit-internal，重建 10 个编辑器配置
- 修正 07 §一 D3 数据源章节引用 `§八` → `§十`（接口验证清单实际在 §十）

---

## [0.4.0] — 2026-06（新增术语/字段词典 Skill，字段对齐中央锚点 + 工程化收尾）

### 新增
- **术语/字段词典 Skill（`cross-glossary/`）**：为全链路建立统一语言（Ubiquitous Language）中央词典——把同一业务概念在 spec/DB/接口的**中文名↔英文名↔类型↔枚举↔模块码**钉成单一映射，作为字段对齐的**中央锚点**，让字段对不齐从「评审时发现」提前到「设计时杜绝」
  - 规范 `standards/08-glossary.md`：四类词条（业务术语/字段/枚举/编码注册）、字段词条 9 列单一映射格式、与 spec/DB/接口联动 G1~G5、对既有 DB-X/IF-X/D4 校验的**锚点化增强**（两两互比 O(N²) → 与词典比对 O(N)）、**18 项验证清单（GL-A/B/C/X 四组）**+ 闭环修复协议
  - 3 个 sub-skill：`01-build-glossary`（编码注册+业务术语）/ `02-field-entry`（字段+枚举，核心）/ `03-glossary-review`（三方 ⊆ 词典校验+联动矩阵+报告）
  - 1 个模板：`glossary`（四类词条骨架）
  - 2 个 prompt：`create-glossary` / `validate-glossary`
- 新增 ADR-009（术语词典作为字段对齐中央锚点、cross 类、锚点化既有校验、向后兼容）
- **`tests/` 单元测试套件**（零依赖，`node:test`）：`npm test` 覆盖 CLI（--version/未知选项与命令退出码/--help/init/--dry-run/update 备份）与构建脚本（sync --check 无漂移、doctor 通过、编辑器数与 `editors.json` 启用数一致、registry 正则解析 ✅ Skill）——补齐「防漂移机制本身无测试」的命门
- CI 工作流新增「单元测试」步骤（doctor 之后、安装冒烟测试之前）

### 变更
- `_registry.md` / `standards/index.md` / `copilot-instructions.md` / `cross/README.md`：新增术语字段词典 ✅ v1.0、standards 08 ✅
- `07-design-review.md §十一`：补充与 08 词典的关系（D4 字段/枚举一致性以「三方 ⊆ 词典」为基准，词典缺失时回退两两互比）
- `package.json`：description 规范数 7→8、补术语词典技能；版本 0.3.0 → 0.4.0
- CLI `--help` / README：规范数 7→8、技能覆盖表新增术语词典行、prompt 数 9→11、目录树补全 glossary skill 与 2 个 prompt
- `kit-internal/skills/README.md`：术语词典从🔴规划中移至已发布
- 同步重建 10 个编辑器配置文件（v0.3.0 → v0.4.0）
- **去除过时的「特殊字符路径」绕行说明**：仓库已迁纯 ASCII 路径，README / `_compat/README.md` / `CONTRIBUTING.md` / `kit-internal/README.md` 删除「复制到临时目录运行/发布」的临时方案；`kit-internal/README.md` 发布流程改为 `npm version` + `npm publish`（鉴权走 `npm login` / CI token，不再在仓库写 `.npmrc`）；ADR-008 标注限制已解除
- **脚本去硬编码**：`check.js` 的「编辑器配置漂移检查：N 个配置」与 `sync-editors.js --check` 的成功提示改为从 `editors.json` 动态取启用数，消除下一个潜在漂移点
- **CLI `update` 备份改为带时间戳**：`.bak` → `.bak.<时间戳>`，避免连续 update 冲掉上一次的本地改动备份；`.gitignore` 排除 `*.bak` / `*.bak.*`
- **编辑器头部描述对齐**：`headers/cursor-mdc.txt` / `headers/trae.txt` 的 description 由「流程图/原型/数据库/接口/代码设计」（含未发布能力）统一为「N 条设计规范 + Skill 自动调度」，并重新 `sync` 同步产物
- README 维护指南：`vim` 手改示例改为「编辑 + `npm run check`」闭环，明确 9（重建）vs 10（校验）编辑器配置的来历

### 修复
- `bin/wl-skills-design.js` 头部注释 `CLI v${PKG.version}` 的伪模板插值（实际不替换）改为去除版本占位

---

## [0.3.0] — 2026-05（工程化加固：同步脚本 + 一致性自检 + 文档勘误）

### 新增
- **`scripts/sync-editors.js` 多编辑器同步器**：从 `copilot-instructions.md` + `_compat/` 自动重建 9 个编辑器配置，版本号从 `package.json` 注入——`npm run sync` 取代「手改 10 处版本号 + 人肉拷正文」，根除配置漂移；`--check` 模式只校验不写入
- **`scripts/check.js` 一致性自检（doctor）**：`npm run check` 校验 ① `_registry.md` 标 ✅ 的 Skill 其 `SKILL.md` 存在 ② `standards/index.md` 引用的规范文件存在 ③ 各 `SKILL.md` 引用的 standards/sub/templates 路径存在 ④ 编辑器配置无漂移
- **发布前闸门 `prepublishOnly`**：`sync --check && check`，配置漂移或引用断裂直接阻断 `npm publish`
- **CI 工作流**（`.github/workflows/ci.yml`）：PR / push 跑漂移校验 + doctor + init 安装冒烟测试
- 新增 ADR-008（同步与自检脚本化决策）

### 变更
- **CLI `update` 覆盖前自动备份**：对含本地改动的文件先写 `.bak` 再覆盖，避免无声冲掉用户自定义内容
- 版本号统一从 `package.json` 注入，10 个编辑器配置版本号 v0.2.1 → v0.3.0
- `_compat/README.md` / `CONTRIBUTING.md`：手动同步流程改为脚本化（`npm run sync` / `npm run check`），并标注特殊字符路径需临时目录运行
- `kit-internal/skills/README.md` 规划清单新增：术语/字段词典（🔴 高，作为字段对齐中央锚点）、测试用例/验收标准、NFR 规范、数据埋点设计
- `.npmignore` 排除 `scripts/`（维护者构建工具，不发布）

### 修复
- **CLI `--help` 文本严重过时**：「5 条规范 / 仅流程图可用」→ 实际「7 条规范 / 5 个 Skill 已发布」
- **README 错别字**：仔表盘 → 仪表盘、P0 阶断清单 → P0 阻断清单、需求设计朴限 → 需求设计环节
- `headers/kiro.txt` description「5 条设计规范」→「7 条设计规范」

---



### 新增
- **spec 验证落盘报告**：`validate-spec-section.prompt.md` 验证完成后落盘 `docs/spec/reports/SPEC_REVIEW_{模块}_{日期}.md`，与 `DB_REVIEW_*` / `IF_REVIEW_*` 三者对齐——补齐「设计集成评审」采集 D1 需求维度的数据源（此前 D1 只能现场重验）
- **db / api 匿名合成样例**：`kit-internal/examples/db/01-data-dictionary-example.md`（10 列数据字典 + 7 系统字段 + 索引 + 三方联动）、`kit-internal/examples/api/01-restful-example.md`（RESTful 定义 + 统一包装 + spec/DB 联动），补足 few-shot 参考
- kit-internal README 新增**发布到 npm** 流程（特殊字符路径需复制到临时目录发布）

### 变更
- `_registry.md`：补充「规划中 Skill 其 SKILL.md 未创建，命中触发词时不读取、直接提示不可用」防护说明
- `design-review/sub/01-collect.md`、`standards/07-design-review.md`：D1 数据源明确为 `SPEC_REVIEW_*.md`（43 项）
- `CONTRIBUTING.md`：新增 Skill 类别补充 `cross/`（跨域聚合类）；规范编号示例 06→08
- `package.json`：description 规范数 6→7、补全五大技能；版本 0.2.0 → 0.2.1
- 同步重建 9 个编辑器配置文件版本号

### 移除
- 删除历史遗留的项目业务文档目录（不属于通用工具包）
- 解除 `spec-gen/output/assets/PLAN-A-01.drawio` git 追踪（项目生成物）
- `.gitignore` 补全 `*.drawio` / `__pycache__/` / `docs/` 排除规则

### 修复
- `copilot-instructions.md` 及 9 个编辑器配置版本号 v1.0.0 → 与 npm 包对齐
- README：examples 树补 db/api，去除项目特定（示例组织）注释

---

## [0.2.0] — 2026-05（新增设计集成评审 Skill，三份产物聚合评分闭环）

### 新增
- **设计集成评审 Skill（`cross-design-review/`）**：把需求设计（spec）、数据库设计（DB）、接口设计（IF）三份产物聚合成一份带评分的评审报告——**第二层报告**，消费各产物 validate 结论再叠加跨文档联动与综合评分
  - 规范 `standards/07-design-review.md`：评分模型（维度得分 = 通过/(总−暂挂)，4 等级 🟢🟡🟠🔴）、**P0 一票否决闸门**、问题分级 P0/P1/P2/P3、**D4 跨文档三角联动 18 项**（spec→DB / spec→IF / IF→DB / 命名口径 / 可追溯）、追溯矩阵、报告六部分结构、评审执行清单 RV 12 项、复评协议、报告模板
  - 3 个 sub-skill：`01-collect`（采集三维度结论）/ `02-cross-check`（三角联动 + 追溯矩阵，核心）/ `03-score-report`（评分 + 分级 + 出报告）
  - 1 个模板：`review-report`（仪表盘 + P0 清单 + 追溯矩阵 + 修复任务）
  - 1 个 prompt：`design-review`
- **追溯矩阵**：spec 功能编码 → 接口 → 落库表 正向闭环视图，一眼定位断点（✅ 闭环 / ❌ 断点 / ⚠️ 暂挂）
- 新增 ADR-007（架构决策：集成评审作为第二层报告、跨域 cross/ 类、复用而非重算、P0 一票否决）

### 变更
- `_registry.md` / `standards/index.md` / `copilot-instructions.md`：新增设计集成评审 ✅ v1.0、standards 07 ✅
- 新增 `skills/cross/README.md`（跨域集成类 Skill 说明）
- 同步重建 9 个编辑器配置文件
- 修正 README 文档漂移：规范数 6→7、技能覆盖表新增集成评审行、目录树补全 DB/IF/cross skill 与 9 个 prompt、ADR 计数更新
- `guides/usage.md`：补全数据库/接口/评审/说明书的触发示例（移除过时「规划中」标记）

---

## [0.1.0] — 2026-05（新增数据库设计 + 接口设计两大 Skill，全链路闭环）

### 新增
- **数据库设计 Skill（`data-database-design/`）**：从需求说明书 IPO 表推导数据库设计，输出 ER 图 / DB 清单 / 数据字典（10 列标准表）/ DDL 全套产物
  - 规范 `standards/03-database.md`：命名约定、**7 个强制系统字段**、主键与索引、文档 4 节结构、变更履历设计、与 spec 字段联动、**30 项验证清单（DB-A/B/C/D/X 五组）**+ 闭环修复协议
  - 4 个 sub-skill：`01-erd`（实体推导）/ `02-table-design`（字段+系统字段+索引，核心）/ `03-ddl`（建表脚本）/ `04-db-review`（验证+自动修复+报告）
  - 3 个模板：`db-skeleton` / `data-dictionary`（10 列）/ `table-definition`
  - 2 个 prompt：`create-db-design` / `validate-db-design`
- **接口设计 Skill（`api-interface-design/`）**：从需求说明书功能编码推导接口清单，覆盖系统集成报文 + HTTP/RESTful 两类
  - 规范 `standards/04-api-design.md`：接口分类与命名、HTTP/RESTful 规范、请求/应答报文结构、触发条件五要素、**统一响应包装 `{code,msg,data,traceId}`**、错误码、安全设计、幂等与重试、与 spec/DB 联动、**35 项验证清单（IF-A/B/C/D/X 五组）**+ 闭环修复协议
  - 4 个 sub-skill：`01-interface-list`（清单推导+覆盖检查）/ `02-integration`（集成报文，核心）/ `03-restful`（RESTful）/ `04-if-review`（验证+自动修复+报告）
  - 4 个模板：`if-skeleton` / `interface-list` / `integration-def` / `restful-def`
  - 2 个 prompt：`create-if-design` / `validate-if-design`
- **spec → DB → 接口三角联动验证**：DB-X 校验 spec IPO 字段 ⊆ DB 字段；IF-X 校验 spec 功能编码 → 接口覆盖、接口字段英文名 ⊆ DB 字段英文名；跨文件缺对端时标「跨文件暂挂」

### 设计基线（来自匿名合成场景文档）
- 数据字典严格沿用 10 列：序号/字段英文名/字段中文名/主外键/是否索引/类型/长度/空否/缺省/备注
- 接口报文沿用 6 列主档/明细档 + 触发条件六行表
- 在既有格式基线上叠加最佳实践：系统字段、索引章节、命名前缀、统一响应、错误码、安全/幂等、接口编码唯一递增

### 变更
- `_registry.md` / `standards/index.md` / `copilot-instructions.md` / `data/README.md` / `api/README.md`：数据库设计、接口设计状态 🔲 规划中 → ✅ 可用
- 同步重建 9 个编辑器配置文件（CLAUDE.md / .cursorrules / .clinerules / .windsurfrules / AGENTS.md 等）
- 新增 ADR-006（架构决策：复用 spec 闭环 + 既有文档格式基线）

---

## [0.0.9] — 2026-05（一致性补丁：流程五要素 + 活动编码格式对齐）

### 修复
- **`create-spec-section.prompt.md` 默认落盘路径修正**：与 spec §十.2/§十.3 单一权威保持一致
- **流程说明五要素格式对齐**：`examples/spec/01-flow-desc-example.md` 与 `sub/02-module-flow.md` 统一为 `【触发条件】【主要角色】【核心路径】【关键判断】【流程产出】`
- **活动编码格式统一**：`sub/02-module-flow.md` 对齐 `[流程编码]-[E/C/M]-[NN]` 标准格式

---

## [0.0.8] — 2026-05（全面闭环修复：43 项单一权威 + 表列对齐 + 编码统一）

### 修复
- **验证清单彻底单一权威化（M1）**：`validate-spec-section.prompt.md` 整体重写——不再自定义检查清单，全部指向 `06-spec-doc.md §十一（43 项）`，消除双源脱节根因；X 组集合比对算法与暂挂处理走 §十三+§十四，P0~P3 修复优先级对齐 §十四 第三阶段
- **验证总项数从 42 修正为 43**：逐组实际清点（A5+B6+C4+D4+E11+F3+G2+H2+X6）并全文同步；`create-spec` prompt / `SKILL.md` / `06-spec-doc.md` §十一标题、§十三、§十四 全部改为 43
- **Sub-Skill 生成表列数对齐规范（M4）**：
  - `sub/01-overview.md`：岗位定义表 3 列→5 列（增序号/岗位职责/在本系统中的角色），专有名称表 2 列→4 列（增序号/类别）
  - `sub/04-data-report.md`：外部输入表补「取数条件」列、数据输出表「触发条件」改为「推送时机」并补「用途说明」列、报表清单 5 列→8 列（增主要使用角色/数据刷新策略/导出支持）
  - `templates/doc-skeleton.md`：占位表列数同步
- **活动编码格式统一（M5）**：`01-flowchart.md §七` 从旧 `FGPM-E-01` 格式重写为指向 spec §十.2/§十.3 单一权威（`[流程编码]-[E/C/M]-[NN]`），示例改为 `BASE-A-02-E-01`；`06-spec-doc.md §十.3` 补 C/M 类型说明及 FC-01 互引要求；验证清单 C02、flowchart SKILL 快速参考均同步
- **06-spec §六.2 流程说明格式（A1）**：从旧叙事段落（"第一步…第二步…"）改为五要素结构（`【触发条件】【主要角色】【核心路径】【关键判断】【流程产出】`），与 `sub/02-module-flow.md` 保持一致
- **Sub-Skill 落盘路径统一（A2）**：02/03 均写入同一 `docs/spec/{项目代号}/4.{序号}-{子模块名}.md`，04 写入 `4.N-data-report.md`，消除多文件分散与五文件结构冲突；各 Sub-Skill 内旧 validate 调用的"X 类 N 项"硬编码改为引用适用检查组名
- **`sub/01-overview.md` 删除冗余信息确认表（A7）**：删除与推断/确认双表重叠的「章节\|必须知道的信息」旧表，保留精简版
- **`sub/03-function-ipo.md` BASE001 示例补「重置」按钮（A6）**：列表页由 4 行→5 行，与标准列表页模板一致
- **`sub/02-module-flow.md` 图例格式统一（B4）**：从自定义表格改为与 spec §六.2 一致的固定 list 格式

### 新增
- **H03（条件项）**：`06-spec-doc.md §十一 H 组` 新增行级数据权限（Row-level Security）验证条目，标注「仅当系统存在行级权限需求时计入」，不影响强制总数 43

---

## [0.0.7] — 2026-05（详说规范全面重写，覆盖 Word 模板 + IPO 代码设计标准）

### 重写
- **`standards/06-spec-doc.md` 全面重写 v2.0**（从约 400 行扩展到 870 行）
  - 新增 **§零 Word 文档模板固定结构**：页眉公司标识带、页脚3行元数据带、第一封面（信息表）、第二封面（审批签字表）、修订记录页、目录页，全部含固定字段+变量字段说明
  - 升级 **功能设计详规（§七）**：画面逻辑写法添加控件类型表；字段描述模板（外键关联/枚举下拉/数字/日期/文本/只读带出）；四段式写法要求明确正反按子段寻找；状态机表格模板；主从表结构模板
  - 升级 **流程说明规范（§六）**：流程说明固定段落结构（触发条件+关键环节+业务产出）；活动说明表新增输入/输出列
  - 升级 **验证清单**：从 18 项扩展到 32 项，新增固定页面完整性（5项）+组织架构章节质量（4项）+流程说明质量（3项）
  - 每个节末新增 **“代码设计视角”**：说明该节产出如何作为 AI 代码设计输入

---

## [0.0.6] — 2026-05（文档拆分蓝图 + SKILL.md 结构化策略）

### 新增
- **`templates/doc-skeleton.md`**：完整文档「拆分蓝图」文件，明确规定一份说明书由 5 个文件组成（`ch1-3.md` / `4.x-{name}.md` × N / `4.N-data-report.md`），每文件的内容边界、生成职责、命名规则、7步生成操作流程、速查表
- **`SKILL.md` 重写**：删除内联骨架模板，改为强制首读 `templates/doc-skeleton.md`，明确每个 Sub-Skill 对应写入哪个目标文件（流程节和 IPO 节写入同一子模块文件），新增「写入文件」列
- **匿名验证样例**：通用任务功能完整 IPO 表（列表页 + 新增页，含状态机和提交逻辑）

### 修复
- 匿名 IPO 样例 A10 自动修复：取消按钮处理逻辑去除「返回」字眼

---

## [0.0.5] — 2026-05（全类型 Skill 验证闭环完整覆盖）

### 新增
- **D 类检查（6 项）**：概述章节（1～3章）结构验证（组织架构图占位 / 岗位表格 / 本语表 / 功能层级表）
- **E 类检查（5 项）**：数据需求表+报表设计验证（编码对应 / 查询条件表+输出字段表 / 报表样例占位）
- `sub/01-overview.md` 补充落盘路径说明及 validate 引用
- `sub/04-data-report.md` 补充落盘路径说明及 validate 引用
- `validate-spec-section.prompt.md` 章节类型识别表更新，报告模板补充 D/E 类，修复优先级升级

---

## [0.0.4] — 2026-05（需求设计说明书 Skill + 闭环升级）

### 新增
- **需求设计说明书 Skill 全套**（`requirements-spec-doc/`）
  - 权威规范：`standards/06-spec-doc.md`（8章，18项验证清单，IPO表四段式格式规范）
  - 主入口：`SKILL.md` + `USAGE.md`
  - 4 个 Sub-Skill：总体设计 / 流程说明体系 / 功能 IPO 表（核心）/ 数据报表
  - VS Code Prompt：`create-spec-section.prompt.md`（含文件落盘）
  - VS Code Prompt：`validate-spec-section.prompt.md`（A类12项+B类8项+C类5项，自动修复）
  - 匿名合成样例：`kit-internal/examples/spec/`，4个文件（如菜项目 199 条目大纲、BASE001 完整 IPO、流程画面对照表）
- **IPO 表 Sub-Skill 补充场景模板**：多 Tab 页 / 状态机功能 / 主从表功能

### 调整
- `_registry.md` 添加需求设计说明书触发词（9 个关键词）
- `standards/index.md` 添加 06 条目
- `kit-internal/skills/README.md` 添加 spec skill 行
- `README.md` 技能覆盖表 / 仓库结构图全面同步

---

## [0.0.2] — 2025-05（Patch 优化）

### 修复
- 连线规范关键错误：source 应指向 **name 层**（非 code 层），target 指向 code 层；跨泳道 parent 必须是外层主容器 id
- `standards/01-flowchart.md` 示例中 `source="n1-dept"` 改为 `source="n1-name"`（dept 层在最底部，非退出点）
- `create-flowchart.prompt.md` 错误描述"source/target 指向 code 层"
- `package.json` description 包含错误版本号 `v1.0.0`

### 新增
- CLI `--version` / `-v` 标志：`npx @agile-team/wl-skills-design --version`
- `validate-flowchart.prompt.md` 添加 `replace_string_in_file` 工具，验证后自动执行修复（真正闭环）
- `package.json` 补全 `homepage`、`bugs` 字段及 `scripts.cz`
- `.gitignore` 补充 `*.tgz` 和 `package-lock.json`
- `SKILL.md` 连线规范表新增 source/target 层级和跨泳道 parent 规则说明

### 调整
- `editors.json` 版本号从错误的 `1.0.0` 修正为 `0.0.1`

---

## [0.0.1] — 2025-05（首次发布）

### 新增
- 流程图设计 Skill（draw.io 泳道图规范）
  - 完整规范文件：`.github/standards/01-flowchart.md`（15 章节，画布/泳道/节点/色标/连线/编码/验证）
  - AI 触发文件：`.github/skills/requirements-flowchart/SKILL.md`
  - 骨架模板：`.github/skills/requirements-flowchart/templates/skeleton.drawio`
  - VS Code 创建提示词：`.github/prompts/create-flowchart.prompt.md`
  - VS Code 验证提示词：`.github/prompts/validate-flowchart.prompt.md`
- 多编辑器适配层（`_compat/`）支持 10 种编辑器
- Skill 触发词路由（`_registry.md`）单一数据源架构
- 规范门控索引（`standards/index.md`）
- 规划中规范占位文件（02～05）
- 各编辑器根配置文件（CLAUDE.md, .cursorrules, .windsurfrules 等）
- 维护者文档（`kit-internal/`）：ADR、CONTRIBUTING、Skill 维护清单
