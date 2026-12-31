# 从评审记录到单模块派工

可先看[确认订单与撤销确认](../../skills/planning-wbs/examples/01-order-review.md)的演示，再按[WBS 规范](../../standards/10-wbs.md)整理本模块的真实资料。

## 1　先确定哪些功能能交给开发

从本期需求原件、原型、接口、数据设计和业务用例开始。可以直接给助手这样的任务。

> 根据本模块已确认的设计和用例生成 WBS 派工草稿。按岗位列出目录菜单与非菜单入口，沿流程找出能单独验收的业务结果，注明来源和用例编号。列出未决问题和答复人，仅对已明确的功能拆任务。

- 业务和需求人员确认范围。测试带业务实例参加文档评审，补上异常和边界用例，写明结果在哪个页面、记录或对端查验。
- 有跨系统交接时，用同一编号走完两端。先核对状态、字段单位、回执和重复处理。涉及本期范围的争议在原设计和用例中修订，保留处理结论。
- 参考[评审输入](../../skills/planning-wbs/examples/reviewed.json)填写[空白模板](../../skills/planning-wbs/templates/reviewed.json)。只给已确定的新增、修改和复用功能列 `work`。未决事项列原因及答复人，本期不做的记录原因。若全部待确认，先交问题清单。

## 2　生成草稿，再由接手人核对

以下命令在已安装本包的项目根目录执行。路径可替换为项目实际位置。首次任务先运行第一条，已有同一任务的 runId 时沿用它。记录任务返回的 runId，后续示例用环境变量 `RUN_ID` 表示这个值。

```sh
npx --no-install wl-skills-design task --input "从需求与业务用例生成 WBS 派工任务" --target . --json
npx --no-install wl-design-wbs draft --file docs/wbs/reviewed.json
```

`draft` 读取不含 `tasks` 的评审输入，按每项功能的工作种类各起一条任务。初始验收文字取自用例预期。它只将 JSON 输出到终端。需要保留时另存草稿，确认文件名未被占用。已有派工表时直接核对旧计划，保留已有的任务编号和实绩。

1. 把任务标题改成交付内容，检查用例和验收条件是否适合该项工作。共用准备工作合并一次，分别关联受益功能和用例。测试准备可以先行，依赖联调结果的验收另排。
2. 补上前置任务和实际负责人。就每项工作核对可复用部分、相近实绩或分步估算，填写三种情形的人天及依据。暂缺的事项在草稿中留空说明。
3. 确认每人可投入的时间、日历及起止日期。与对方约好验收所需的数据和联调窗口。按[派工示例](../../skills/planning-wbs/examples/dispatch.wbs.json)整理完整计划。

## 3　查问题、出核对表、留记录

将 `RUN_ID` 设为上述任务返回的实际编号，再执行以下命令。即使检查发现问题，也可查看工具记录并输出核对表。

```sh
npx --no-install wl-skills-design verify wbs --file docs/wbs/dispatch.wbs.json --run-id "$RUN_ID" --json
npx --no-install wl-skills-design status --run-id "$RUN_ID" --json
npx --no-install wl-design-wbs report --file docs/wbs/dispatch.wbs.json
```

- `verify wbs` 针对结构化派工计划检查 WBS01 至 WBS11。先补估算、人员或日期缺口，再复查被跳过的容量检查。`report` 将 Markdown 核对表输出到终端，验证记录由 `verify` 和 `status` 提供。
- WBS12 至 WBS14 由项目人员核对原件、估工依据和真实到岗情况。逐项写清证据、结论、负责人和复验结果。工具只读取清单里的来源引用，无法据此确认原文真实性、业务是否漏拆或任务一定能按期完成。
- 原件只有表格或文档时，先用[人工核对模板](../../skills/planning-wbs/templates/wbs.md)记录行列、章节及差异。转换为 JSON 后标出未映射项，避免把转换过程丢失的信息误判成原件缺失。
- 后续变更从受影响的设计与用例开始，对照功能编号更新任务、估工和依赖并复验。完成时回填实际人天与偏差原因，下一批相似工作可据此调整估计。
