---
agent: agent
description: 只读复核功能拆分、用例、工作量依据、人员容量和派工依赖
---

# 核对 WBS 派工计划

请复核 `${input:file:请提供派工文件和对应设计、评审记录及用例的位置}`。

1. 读取 [WBS 技能](../skills/planning-wbs/SKILL.md) 和 [WBS 规范](../standards/10-wbs.md)。记录原件位置和版本，保持原件不变。
2. 对派工 JSON 用同一 runId 执行 `wl-skills-design verify wbs --file <文件> --run-id <runId> --json` 和 `wl-skills-design status --run-id <runId> --json`。其他格式按[核对模板](../skills/planning-wbs/templates/wbs.md)人工检查，列出未执行的工具检查。
3. 按 WBS12 至 WBS14 从原件反查漏拆、重复计量、业务预期与估算依据。明确哪些结果需要业务、测试、开发或项目负责人确认，避免把数据齐全视为估算合理。
4. 按规则编号、功能或任务、证据位置、影响、处理建议和复验方式报告差异。把无证据的问题标为待核，仅输出核对结果。
