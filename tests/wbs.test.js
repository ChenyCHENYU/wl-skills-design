"use strict";
/* global structuredClone */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inspectWbs } = require("../lib/wbs.js");
const { draft, report } = require("../lib/wbs-output.js");
const input = require("../files/.github/skills/planning-wbs/examples/reviewed.json");
const plan = require("../files/.github/skills/planning-wbs/examples/dispatch.wbs.json");
const find = (p, rule) => inspectWbs(p).checks.find((c) => c.rule === rule);
const errors = (p) =>
  inspectWbs(p)
    .checks.filter((c) => c.status === "fail")
    .map((c) => c.rule);

test("草稿保留评审输入，只按确认范围与工作类型展开，不能直接派工或重建原计划", () => {
  const incoming = structuredClone(input);
  const p = draft(incoming);
  assert.deepEqual(incoming, input);
  assert.equal(p.tasks.length, 8);
  assert.ok(p.tasks.every((t) => !t.featureIds.includes("F3") && t.owner === "" && t.estimate.likely === null));
  assert.deepEqual(p.tasks.find((t) => t.id === "F2-test").caseIds, ["C3", "C4"]);
  assert.deepEqual([...new Set(errors(p))], ["WBS06", "WBS07", "WBS09"]);
  assert.equal(find(p, "WBS10").status, "skip");
  assert.match(report(p), /待修订/);
  assert.throws(() => draft(plan), /已有 tasks/);
  delete incoming.features[0].work;
  assert.throws(() => draft(incoming), /work/);
});
test("共用工作只计一次，实耗只与已填任务比较，复用工作保留但不新增功能点", () => {
  const p = structuredClone(plan);
  assert.deepEqual(errors(p), []);
  const { metrics, checks } = inspectWbs(p);
  assert.equal(checks.length, 11);
  assert.equal(metrics.developmentPoints, 2);
  assert.equal(metrics.taskCount, 7);
  assert.deepEqual(metrics.estimates, { low: 4.5, likely: 8.5, high: 14 });
  assert.deepEqual(metrics.measured, { tasks: 2, actual: 3, delta: 0.5 });
  p.features[1].change = "reuse";
  p.features[2].change = "excluded";
  delete p.features[2].owner;
  assert.deepEqual(errors(p), []);
  assert.equal(inspectWbs(p).metrics.developmentPoints, 1);
  assert.deepEqual(inspectWbs(p).metrics.estimates, metrics.estimates);
});
const problems = [
  ["01", "任务编号冲突", (p) => p.tasks.push(p.tasks[0])],
  ["02", "来源丢失", (p) => p.sources.pop()],
  ["02", "未决项没有答复人", (p) => delete p.features[2].owner],
  [
    "03",
    "同一功能换入口",
    (p) => Object.assign(p.features[1], { action: p.features[0].action, result: p.features[0].result }),
  ],
  ["04", "缺少正常用例", (p) => (p.features[0].cases[0].type = "boundary")],
  ["04", "用例跨功能重号", (p) => (p.features[1].cases[0].id = "C1")],
  ["04", "预期未写", (p) => (p.features[0].cases[0].then = "待确认")],
  ["05", "用例漏挂", (p) => p.tasks.forEach((t) => (t.caseIds = t.caseIds.filter((id) => id !== "C4")))],
  ["05", "派给待确认功能", (p) => (p.tasks[0].featureIds = ["F3"])],
  ["05", "遗漏已确认的工作", (p) => p.features[0].work.push("data")],
  ["05", "共用任务缺少其中一个功能的用例", (p) => (p.tasks[4].caseIds = ["C1"])],
  ["06", "三点倒置", (p) => (p.tasks[0].estimate.low = 2)],
  ["06", "人天没有依据", (p) => (p.tasks[0].estimate.basis = "")],
  ["07", "可用率不合法", (p) => (p.people[0].capacity = 1.2)],
  ["07", "查不到接手人", (p) => (p.tasks[0].owner = "未分配")],
  ["08", "依赖成环", (p) => (p.tasks[1].dependsOn = ["I1"])],
  ["08", "前置任务不存在", (p) => (p.tasks[1].dependsOn = ["deleted"])],
  ["09", "日期不存在", (p) => (p.tasks[0].end = "2026-02-29")],
  ["09", "日期例外冲突", (p) => (p.calendar = { holidays: ["2026-01-03"], workingDays: ["2026-01-03"] })],
  ["09", "未等前置完成就开工", (p) => (p.tasks[4].start = "2026-01-08")],
  ["10", "周末与人员兼职", (p) => (p.tasks[4].end = "2026-01-11")],
  ["11", "偏差没写原因", (p) => delete p.tasks[1].varianceReason],
  ["11", "实耗为负", (p) => (p.tasks[2].actual = -1)],
];
for (const [n, label, breakPlan] of problems)
  test("WBS" + n + " " + label, () => {
    const p = structuredClone(plan);
    breakPlan(p);
    const c = find(p, "WBS" + n);
    assert.equal(c.status, "fail");
    assert.ok(c.evidence && c.message);
  });
test("同一人三天内排五人天缺二人天，调整为能分配的重叠窗口后复验", () => {
  const p = structuredClone(plan);
  const [a, , b] = p.tasks;
  for (const [t, n] of [
    [a, 3],
    [b, 2],
  ]) {
    Object.assign(t, {
      start: "2026-01-05",
      end: "2026-01-07",
      estimate: { low: 1, likely: n, high: 3, basis: "按相似动作分步核算" },
    });
    delete t.actual;
  }
  assert.deepEqual(errors(p), ["WBS10"]);
  assert.match(find(p, "WBS10").message, /缺 2 人天/);
  a.estimate.likely = 1;
  assert.deepEqual(errors(p), []);
  p.calendar.holidays = ["2026-01-07"];
  assert.match(find(p, "WBS10").message, /缺 1 人天/);
  p.calendar.workingDays = ["2026-01-04"];
  a.start = "2026-01-04";
  // 补班只释放窗口内的容量。服务岗的 7 日也已调休，要同步调整其工作窗口。
  assert.match(find(p, "WBS10").evidence, /服务岗/);
  p.tasks[3].start = "2026-01-04";
  assert.deepEqual(errors(p), []);
});
test("先完成窗口更窄的任务，不因总量可排就忽略局部冲突", () => {
  const p = structuredClone(plan);
  const [a, , b] = p.tasks;
  a.end = "2026-01-08";
  b.start = b.end = "2026-01-05";
  assert.deepEqual(errors(p), []);
  b.estimate.likely = b.estimate.high = 2;
  assert.match(find(p, "WBS10").message, /缺 1 人天/);
});
test("错误输入不会伪造检查结果，核对表转义表格与 HTML", () => {
  assert.throws(() => report({}), /版本/);
  const p = structuredClone(plan);
  p.features[0].name = "甲|乙\n<test>";
  const text = report(p);
  assert.ok(text.includes("甲\\|乙 &lt;test&gt;"));
  assert.match(text, /待人工评审/);
  const bad = structuredClone(input);
  bad.features[0].cases[0].then = "";
  assert.throws(() => draft(bad), /WBS04/);
});

test("结构完整仍可能误写业务预期，核对表列出人工检查和人员工作量", () => {
  const p = structuredClone(plan);
  p.features[1].cases[1].then = "拒绝后恢复待确认";
  assert.deepEqual(errors(p), []);
  const md = report(p);
  assert.match(md, /服务岗 \| 1 \| F1-service、F2-service \| 3\.5/);
  assert.match(md, /业务与测试对照原件/);
  assert.match(md, /\| C4 \| 边界/);
});
