"use strict";
const { inspectWbs, inScope, kinds } = require("./wbs.js");

function draft(model) {
  if (!model || !Array.isArray(model.features) || model.tasks !== undefined)
    throw new Error("请提供带 features 的评审输入。已有 tasks 时请保留现有计划，按变更范围修订");
  const tasks = [];
  for (const f of model.features) {
    if (!f || !inScope(f)) continue;
    if (!Array.isArray(f.work) || !f.work.length || f.work.some((k) => !kinds.has(k)) || !Array.isArray(f.cases))
      throw new Error(f.id + " 需要列明 work 和 cases，不能按按钮自动猜测任务");
    for (const kind of f.work) {
      tasks.push({
        id: f.id + "-" + kind,
        title: f.name + " · " + kinds.get(kind),
        kind,
        featureIds: [f.id],
        caseIds: f.cases.map((c) => c?.id),
        acceptance: f.cases.map((c) => c?.then).join("。"),
        owner: "",
        dependsOn: [],
        start: "",
        end: "",
        estimate: { low: null, likely: null, high: null, basis: "" },
      });
    }
  }
  const plan = { people: [], calendar: { holidays: [], workingDays: [] }, ...model, tasks };
  const invalid = inspectWbs(plan).checks.filter(
    (c) => c.status === "fail" && ["WBS01", "WBS02", "WBS03", "WBS04", "WBS05"].includes(c.rule),
  );
  if (invalid.length) throw new Error(invalid.map((c) => [c.rule, c.evidence, c.message].join(" ")).join("\n"));
  return plan;
}

function cell(v) {
  return (
    String(v ?? "待补")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replace(/([\\|*_[\]`])/g, "\\$1")
      .replace(/[\r\n]+/g, " ")
      .trim() || "待补"
  );
}

const scope = { add: "新增", modify: "修改", reuse: "复用", pending: "待确认", excluded: "不做" };
function report(model) {
  const { checks, metrics } = inspectWbs(model);
  if (!metrics) throw new Error(checks[0].message);
  const issues = checks.filter((c) => c.status !== "pass");
  const { developmentPoints, counts, measured, estimates } = metrics;
  const range = (e) =>
    e ? [e.low, e.likely, e.high].map((x) => (Number.isFinite(x) ? x : "待补")).join(" / ") : "待补";
  const list = (xs) => (Array.isArray(xs) ? xs.join("、") : "");
  const types = new Map([
    ["normal", "正常"],
    ["exception", "异常"],
    ["boundary", "边界"],
  ]);
  const lines = [
    "# " + cell(model.module) + " · WBS 工作任务清单",
    "",
    issues.length
      ? "**待修订**　见文末未完成的检查。"
      : "**机械检查通过，待人工评审**　核实范围、估算依据和实际可用人员后再派工。",
    "",
    "本期开发功能点（新增与修改去重）" +
      (developmentPoints ?? "待核") +
      "，其中新增 " +
      counts.add +
      "、修改 " +
      counts.modify +
      "。复用 " +
      counts.reuse +
      "，待确认 " +
      counts.pending +
      "，排除 " +
      counts.excluded +
      "。任务共 " +
      metrics.taskCount +
      " 项，共用任务按任务编号只计一次。",
    "",
    "估算合计（低值 / 最可能 / 高值，单位为人天） " +
      range(estimates) +
      "。按最可能值检查容量，允许在起止日期之间拆分投入。",
    "",
    measured
      ? "已回填 " +
        measured.tasks +
        " 项，实耗 " +
        measured.actual +
        " 人天。与这些任务的原估算相比，差额为 " +
        measured.delta +
        " 人天。"
      : "实耗与偏差待回填。",
  ];
  function table(name, head, rows) {
    if (!rows.length) return;
    const row = (cells) => "| " + cells.map(cell).join(" | ") + " |";
    lines.push("", "## " + name, "", row(head), row(head.map(() => "---")), ...rows.map(row));
  }
  table(
    "评审依据",
    ["资料", "版本", "位置"],
    model.sources.map((s) => [s.id, s.version, s.location]),
  );
  table(
    "功能、入口与范围",
    ["编号", "功能", "对象与动作", "业务结果", "入口或事件", "岗位", "来源", "本期", "未决原因与答复人"],
    model.features.map((f) => [
      f.id,
      f.name,
      [f.object, f.action].filter(Boolean).join(" / "),
      f.result,
      f.entry || (inScope(f) ? "待补" : "—"),
      list(f.roles) || (inScope(f) ? "待补" : "—"),
      list(f.sourceIds),
      Object.hasOwn(scope, f.change) ? scope[f.change] : "待核",
      [f.reason, f.owner].filter(Boolean).join(" / ") || "—",
    ]),
  );
  table(
    "业务用例",
    ["功能", "用例", "类型", "前置条件", "操作", "预期结果"],
    model.features
      .filter(inScope)
      .flatMap((f) =>
        Array.isArray(f.cases)
          ? f.cases.map((c) => [f.id, c?.id, types.get(c?.type) || "待核", c?.given, c?.when, c?.then])
          : [],
      ),
  );
  table(
    "开发与测试任务",
    ["任务", "内容", "功能", "负责人", "前置任务", "开始", "结束", "用例", "完成条件"],
    model.tasks.map((t) => [
      t.id,
      t.title,
      t.featureIds?.length ? list(t.featureIds) : "",
      t.owner,
      list(t.dependsOn) || "—",
      t.start,
      t.end,
      list(t.caseIds),
      t.acceptance,
    ]),
  );
  table(
    "人天与复盘",
    ["任务", "低 / 最可能 / 高", "估算依据", "实际人天", "偏差原因"],
    model.tasks.map((t) => [
      t.id,
      range(t.estimate),
      t.estimate?.basis,
      t.actual ?? "未填",
      t.varianceReason || (t.actual === undefined || t.actual === t.estimate?.likely ? "—" : "待补"),
    ]),
  );
  table(
    "按人核对派工",
    ["人员", "每日可用人天", "按开工日排列的任务", "本批最可能投入（人天）"],
    model.people.map((p) => {
      const assigned = model.tasks
        .filter((t) => t.owner === p.id)
        .sort((a, b) => String(a.start).localeCompare(String(b.start)));
      const total = assigned.reduce((sum, t) => sum + (t.estimate?.likely ?? NaN), 0);
      return [
        p.id,
        p.capacity,
        list(assigned.map((t) => t.id)) || "—",
        !assigned.length ? 0 : estimates ? Number(total.toFixed(6)) : "待核",
      ];
    }),
  );
  lines.push(
    "",
    "按周一至周五计算。另休 " +
      cell(list(model.calendar?.holidays) || "无") +
      "。补班 " +
      cell(list(model.calendar?.workingDays) || "无") +
      "。",
  );
  table(
    "待处理事项",
    ["规则", "位置", "问题"],
    issues.map((c) => [c.rule, c.evidence, c.message]),
  );
  lines.push(
    "",
    "## 派工前再核三件事",
    "",
    "- [ ] 业务与测试对照原件核实功能范围、异常预期和双方结果。",
    "- [ ] 接手人核实复用部分、估算依据与验收方法，合并重复工作。",
    "- [ ] 项目负责人核实人员到岗、其他项目占用、连续作业和对方联调时间。",
  );
  return lines.join("\n");
}
module.exports = { draft, report };
