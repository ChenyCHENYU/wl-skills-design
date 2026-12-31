"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const pkg = require("../package.json");
const { decide } = require("../lib/task-runtime");
const { scopeFileRelevant } = require("../lib/verification-targets");
const bin = path.resolve(__dirname, "../bin/wl-skills-design.js");

const cases = [
  ["只检查现有的设计说明书", "matched", ["requirements.spec"], "inspect"],
  ["验证现有接口设计说明书", "matched", ["api.restful"], "inspect"],
  ["检查数据库设计说明书", "matched", ["data.database"], "inspect"],
  ["检查硬件设计说明书", "gap", []],
  ["为订单接口生成只读回归用例，先别执行。", "not-applicable", []],
  ["根据接口文档生成 API 测试用例", "not-applicable", []],
  ["为订单接口设计回归测试用例", "not-applicable", []],
  ["基于测试用例设计接口", "matched", ["api.restful"]],
  ["设计测试用例管理接口", "matched", ["api.restful"]],
  ["设计订单接口并生成测试用例", "matched", ["api.restful"]],
  ["生成订单接口文档，包含回归用例", "matched", ["api.restful"]],
  ["设计接口", "matched", ["api.restful"]],
  ["设计用户模块接口", "matched", ["api.restful"]],
  ["规划订单模块 API", "matched", ["api.restful"]],
  ["设计数据库", "matched", ["data.database"]],
  ["设计采购数据表", "matched", ["data.database"]],
  ["设计接口调用流程图", "matched", ["requirements.flowchart"]],
  ["设计数据库访问流程图", "matched", ["requirements.flowchart"]],
  ["设计用户模块接口并绘制接口调用流程图", "ambiguous", []],
  ["不要设计用户模块接口，只评审数据库设计", "matched", ["data.database"], "inspect"],
  ["旧需求写过“设计用户模块接口”，本次只绘制流程图", "matched", ["requirements.flowchart"]],
  ["只解释如何设计用户模块接口，不生成文件", "matched", ["api.restful"], "explain"],
  ["先列一个设计用户模块接口的计划，不改文件", "matched", ["api.restful"], "plan"],
  ["设计数据库并设计用户模块接口", "ambiguous", []],
  ["根据评审后的需求设计说明书、原型和测试用例，生成 WBS 并估算开发人天", "matched", ["planning.wbs"], "apply"],
  ["核对 WBS 的人天与依赖", "matched", ["planning.wbs"], "inspect"],
  ["评审这份 WBS 的功能拆分和人天", "matched", ["planning.wbs"], "inspect"],
  ["只解释如何生成 WBS，不要写文件", "matched", ["planning.wbs"], "explain"],
  ["不要生成 WBS，只检查需求说明书", "matched", ["requirements.spec"], "inspect"],
  ["上次做了 WBS，这次生成接口文档", "matched", ["api.restful"], "apply"],
  ["生成需求说明书并生成 WBS", "ambiguous", []],
  ["检查 myWbsHelper", "needs-context", []],
  ["排查接口调用报错", "needs-context", []],
  ["写一首诗", "not-applicable", []],
  ["设计报表，排查接口调用报错", "gap", []],
  ["设计 myapiHelper", "gap", []],
  [`设计${"的".repeat(41)}接口`, "gap", []],
];

for (const [task, status, skills, mode] of cases) test(`公开 CLI 与协议识别设计动宾顺序：${task}`, () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "wl-design-natural-"));
  const project = path.join(temporary, "project");
  fs.mkdirSync(project);
  fs.writeFileSync(path.join(project, "package.json"), JSON.stringify({ private: true, devDependencies: { [pkg.name]: pkg.version } }));
  const run = (args, expectedExit = 0) => {
    const result = spawnSync(process.execPath, [bin, ...args], { cwd: project, encoding: "utf8", timeout: 30000 });
    assert.equal(result.status, expectedExit, result.stderr || result.stdout);
    return JSON.parse(result.stdout);
  };
  try {
    const request = path.join(temporary, "request.json");
    fs.writeFileSync(request, JSON.stringify({ operation: "route", projectRoot: project, task }));
    const envelope = run(["protocol", "request", "--input-file", request, "--json"]);
    assert.equal(envelope.ok, true);
    const direct = run(["route", "--input", task, "--target", project, "--json"], status === "ambiguous" ? 2 : status === "gap" ? 1 : 0);
    for (const result of [direct, envelope.result]) {
      const decision = result.decision || result;
      assert.equal(decision.status, status);
      assert.deepEqual(decision.selectedSkills, skills);
      assert.equal(decision.action.businessWritesAuthorized, false);
      if (status === "not-applicable") {
        assert.deepEqual(decision.requiredChecks, []);
        if (result.plan) assert.deepEqual(result.plan.steps, []);
      }
      if (mode) assert.equal(decision.action.mode, mode);
      if (["explain", "plan"].includes(mode)) assert.equal(decision.action.checksAllowed, false);
    }
    assert.equal(envelope.result.integration.packageName, pkg.name);
    assert.equal(envelope.result.integration.runId, null);
    assert.deepEqual(fs.readdirSync(project), ["package.json"]);
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});

test("WBS 判定区分机械校验与人工复核，默认只跟踪派工文件", () => {
  const root = path.resolve(__dirname, "..");
  const decision = decide(root, "核对 WBS 人天与依赖");
  assert.equal(decision.intent, "validate");
  assert.deepEqual(decision.files.map(item => item.resourceId), [".github/skills/planning-wbs/SKILL.md", ".github/standards/10-wbs.md"]);
  const rules = kind => decision.ruleDetails.filter(item => item.kind === kind).map(item => item.id);
  assert.deepEqual(rules("mechanical"), Array.from({ length: 11 }, (_, i) => `planning.wbs:WBS${String(i + 1).padStart(2, "0")}`));
  assert.deepEqual(rules("semantic"), ["planning.wbs:WBS12", "planning.wbs:WBS13", "planning.wbs:WBS14"]);
  const tracks = (file, targets = ["."]) => scopeFileRelevant(root, file, { decision, targets });
  assert.ok(tracks("docs/wbs/dispatch.wbs.json"));
  assert.ok(tracks("docs/wbs/module/WBS.json"));
  assert.ok(!tracks("docs/wbs/reviewed.json"));
  assert.ok(!tracks("docs/wbs/dispatch.md"));
  assert.ok(!tracks("docs/wbs/newwbs.json"));
  assert.ok(!tracks("docs/other/dispatch.wbs.json"));
  assert.ok(tracks("docs/other/dispatch.wbs.json", ["docs/other"]));
  assert.ok(tracks("docs/other/dispatch.json", ["docs/other/dispatch.json"]));
});
