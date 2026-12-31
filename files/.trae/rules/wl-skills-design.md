---
description: "产品设计 AI 技能规范（8 条设计规范 + Skill 自动调度，由 wl-skills-design 维护）"
globs:
  - "**/*.drawio"
  - "**/*.md"
  - "**/*.sql"
  - "**/*.yaml"
alwaysApply: true
---

<!-- Trae 规则文件。由 wl-skills-design 维护，请勿手动编辑正文内容。 -->
<!-- 源文件：.github/copilot-instructions.md -->

---

# wl-skills-design 产品设计调度说明

## 项目适用边界

先确认目标项目自身的接入证据（本包安装清单、直接依赖或 `.wl-skills-scope.json` 显式启用），再判定任务。只在目标已接入且平台适用时读取规则；父目录安装、兄弟包、Vue 文件或触发词不能证明接入。未接入的开源项目不套用规则、不建议自动安装；UniApp/小程序/App/PDA/移动 H5 不适用。跨项目目标分别判定，沿最近项目边界停止，不能越过未接入子项目找父清单。工具返回 `scope` 作为静态范围证据，宿主加载仍需实际事件。


> 版本：v1.1.1。详细能力按需从 Agent Skill 加载，不要把全部规范注入无关任务。

## 调度入口

1. 仅针对需求、设计、文档评审、原型和 WBS。只问用法先用只读 `route`，实际任务才执行 `node node_modules/@agile-team/wl-skills-design/bin/wl-skills-design.js task --input "<完整任务>" --json`，本地文件缺失时仅可使用已有同版本离线缓存：`npx --offline --yes --package @agile-team/wl-skills-design@1.1.1 wl-skills-design task --input "<任务>" --json`；无缓存明确未执行，不自动联网安装。记录实际 runId、matched/baseline/ambiguous/gap/not-applicable、理由和候选；相关却缺能力/规则必须显示 gap 并持久化规则建议。读取工具返回的包内或项目覆盖 `_manifest.json` 路径，只选择 `status=released` 的能力。

编辑前必须展示实际 `notice`：匹配技能或基础约束、实际工具、待检查项和 runId（版本在详情）；命令失败或版本不一致须明示，不能静默跳过。
2. 先判定动作意图：`impact` → `review` → `validate` → `repair` → `maintain` → `create`。
3. 再判定领域；普通代码 review、PR review 和代码重构不得进入产品设计评审。
4. 应用 manifest 中的精确词、负向词、优先级和最小领先分差。并列或信息不足时只追问一个关键问题。
5. 选定后读取对应 `SKILL.md`；详细标准、模板和样例只在该 Skill 要求时加载。

## 执行约束

- `validate` 和 `review` 默认只读，只输出规则编号、位置、证据和建议。
- 只有用户明确要求修复，或正在修复本轮新生成产物时，才可进入 `repair`。
- 标准文件是规则事实源；Skill 只定义工作流，Prompt 只定义人工快捷入口。
- 缺失业务事实使用 `【待补充：说明】`，不得编造客户、系统、字段或审批结论。
- 模板不得包含组织名称、项目标识、地点、业务单号或线上业务数据。
- 工作区存在 `docs/design-model.json` 时，优先用稳定 ID 做跨文档集合校验；冲突先报告，不静默覆盖。
- 各包必须独立可用；WL 兼容协议是内置约定而非包依赖。没有 design-model 时不得阻断前后端契约建立。
- 输出必须说明所用 Skill、标准、产物路径、验证结果和暂挂项。

## 能力索引

- `requirements-flowchart`：draw.io 泳道流程图
- `requirements-prototype`：D1–D3 页面与交互标注
- `requirements-spec-doc`：需求设计说明书与 IPO
- `data-database-design`：ER、数据字典、DDL
- `api-interface-design`：集成报文与 RESTful 接口
- `cross-glossary`：术语、字段、枚举与编码注册
- `cross-design-review`：跨文档评审和追溯矩阵
- `cross-change-impact`：增量变更影响矩阵和补丁计划
- `doc-intake`：半成品文档接入、差距分析和补全任务
- `code-architecture`：模块边界、分层依赖、契约和质量门设计
- `planning-wbs`：功能拆分、业务用例、WBS 派工与人天复核

人读索引与使用指南随 npm 包提供；任务先按工具返回的真实路径读取所选技能和规范。

## 可观测性与证据

- `.agents/skills/wl-skills-design/SKILL.md` 是 Codex 发现入口，按需读取 canonical Skill；安装存在不能证明宿主已经发现或模型已选中。
- task/route/explain 只产生判定和计划。文件 SHA 是快照，模型自述读取或执行必须标“模型声明”。
- 实际 `verify <domain> --run-id <runId> --json` 回执区分机械、语义、跳过及不适用；机械子集通过不能宣称完整规范验证通过。
- `status --run-id <runId> --json` 检查真实执行、验证覆盖和输入新鲜度；静态入口诊断按当前实际宿主选择：ZCode 使用 `doctor-host --host zcode --json`，Codex 使用 `doctor-host --host codex --json`，均复用同版本执行器。入口存在不证明宿主已经加载。

同一用户任务跨已安装且适用的包复用同一 `--run-id <id>` 或 `WL_TASK_RUN_ID`；本包仍可独立使用，无需安装其他 WL 包。
