#!/usr/bin/env node

"use strict";

const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "wlsd-pack-smoke-"));

function npmCli() {
  const candidate = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  if (fs.existsSync(candidate)) return candidate;
  for (const directory of (process.env.PATH || "").split(path.delimiter)) {
    const executable = path.join(directory, process.platform === "win32" ? "npm.cmd" : "npm");
    if (!fs.existsSync(executable)) continue;
    const resolved = fs.realpathSync(executable);
    if (resolved.endsWith("npm-cli.js")) return resolved;
  }
  return require.resolve("npm/bin/npm-cli.js");
}

function npm(args, cwd) {
  return execFileSync(process.execPath, [npmCli(), ...args, "--offline", `--cache=${path.join(tempRoot, "npm-cache")}`], { cwd, stdio: "pipe" }).toString();
}

// Seed an isolated offline install with the exact installed runtime dependency graph.
// This does not use a user's npm cache or replace the real tarball installation.
function runtimeArtifacts(packageRoot, packDir) {
  const pending = [packageRoot], seen = new Set(), artifacts = [];
  while (pending.length) {
    const parent = pending.shift();
    const descriptor = JSON.parse(fs.readFileSync(path.join(parent, "package.json"), "utf8"));
    for (const name of Object.keys(descriptor.dependencies || {})) {
      let directory = path.dirname(require.resolve(name, { paths: [parent] }));
      while (!fs.existsSync(path.join(directory, "package.json")) || JSON.parse(fs.readFileSync(path.join(directory, "package.json"))).name !== name) {
        const next = path.dirname(directory); if (next === directory) throw new Error(`不能找到运行依赖 ${name}`); directory = next;
      }
      const dependency = JSON.parse(fs.readFileSync(path.join(directory, "package.json")));
      const identity = `${dependency.name}@${dependency.version}`;
      if (seen.has(identity)) continue;
      seen.add(identity); pending.push(directory);
      const result = JSON.parse(npm(["pack", directory, "--json", "--ignore-scripts", `--pack-destination=${packDir}`], packDir));
      artifacts.push(path.join(packDir, result[0].filename));
    }
  }
  return artifacts;
}

try {
  const packDir = path.join(tempRoot, "pack");
  fs.mkdirSync(packDir);
  const packOutput = npm(["pack", ROOT, "--json", "--ignore-scripts", `--pack-destination=${packDir}`], packDir);
  const packed = JSON.parse(packOutput);
  assert.strictEqual(packed.length, 1, "npm pack 应只产出一个 tarball");
  const tarball = path.join(packDir, packed[0].filename);
  assert.ok(fs.existsSync(tarball), "tarball 必须存在");

  const fileList = packed[0].files.map((item) => item.path);
  for (const required of ["bin/wl-skills-design.js", "lib/design-model.js", "lib/router.js", "lib/task-runtime.js", "lib/task-observability.cjs", "files/.agents/skills/wl-skills-design/SKILL.md", "files/.github/skills/_manifest.json", "README.md", "CHANGELOG.md"]) {
    assert.ok(fileList.includes(required), `发布载荷缺少 ${required}`);
  }
  for (const forbidden of ["kit-internal", "spec-gen/", "scripts/", "tests/", "demo/"]) {
    assert.ok(!fileList.some((item) => item.startsWith(forbidden)), `发布载荷不得包含 ${forbidden}`);
  }

  const installDir = path.join(tempRoot, "install");
  fs.mkdirSync(installDir);
  fs.writeFileSync(path.join(installDir, "package.json"), JSON.stringify({ name: "smoke-host", private: true }), "utf8");
  npm(["install", tarball, ...runtimeArtifacts(ROOT, packDir), "--no-save", "--ignore-scripts", "--no-audit", "--no-fund"], installDir);
  const cli = path.join(installDir, "node_modules", "@agile-team", "wl-skills-design", "bin", "wl-skills-design.js");
  assert.ok(fs.existsSync(cli), "安装后必须存在 bin 入口");
  const runInstalled = (args, cwd) => execFileSync(process.execPath, [cli, ...args], { cwd, stdio: "pipe" }).toString();

  const agents = path.join(tempRoot, "agents");
  fs.mkdirSync(agents);
  runInstalled(["init", "--editor", "agents", "--json"], agents);
  assert.ok(fs.existsSync(path.join(agents, "AGENTS.md")));
  assert.ok(!fs.existsSync(path.join(agents, ".github", "skills")), "compact 资源保留包内");
  assert.ok(fs.existsSync(path.join(agents, ".wl-skills/state/design", "manifest.json")));
  assert.ok(!fs.existsSync(path.join(agents, "CLAUDE.md")));
  assert.ok(!fs.existsSync(path.join(agents, ".github", "copilot-instructions.md")));
  runInstalled(["doctor", "--json"], agents);
  const routed = JSON.parse(runInstalled(["task", "--input", "创建库存数据库设计", "--json"], agents));
  assert.strictEqual(routed.decision.status, "matched");
  assert.strictEqual(routed.executionStatus, "not-executed");
  assert.ok(routed.runId);
  const observed = JSON.parse(runInstalled(["status", "--run-id", routed.runId, "--json"], agents));
  assert.strictEqual(observed.validationStatus, "unverified");
  const host = JSON.parse(runInstalled(["doctor", "--host", "codex", "--json"], agents));
  assert.strictEqual(host.hostDiscovery, "unverified");
  assert.strictEqual(host.gateway.status, "present");
  const wbsBin = path.join(path.dirname(cli), "wl-design-wbs.js");
  const wbsExamples = path.resolve(path.dirname(cli), "../files/.github/skills/planning-wbs/examples");
  const runWbs = (action, file) => execFileSync(process.execPath, [wbsBin, action, "--file", file], { cwd: agents, encoding: "utf8" });
  assert.ok(fs.existsSync(path.join(installDir, "node_modules/.bin", process.platform === "win32" ? "wl-design-wbs.cmd" : "wl-design-wbs")));
  assert.strictEqual(JSON.parse(runWbs("draft", path.join(wbsExamples, "reviewed.json"))).tasks.length, 8);
  const wbsFile = "dispatch.wbs.json";
  fs.copyFileSync(path.join(wbsExamples, wbsFile), path.join(agents, wbsFile));
  const task = JSON.parse(runInstalled(["task", "--input", "校验 WBS 派工清单", "--file", wbsFile, "--json"], agents));
  assert.deepStrictEqual(task.notice.skills, ["planning.wbs"]);
  const verified = JSON.parse(runInstalled(["verify", "wbs", "--file", wbsFile, "--run-id", task.runId, "--json"], agents));
  assert.deepStrictEqual(verified.summary, { pass: 11, fail: 0, skip: 0 });
  assert.strictEqual(verified.reports[0].metrics.taskCount, 7);
  assert.strictEqual(JSON.parse(runInstalled(["status", "--run-id", task.runId, "--json"], agents)).validationStatus, "partial");
  assert.match(runWbs("report", wbsFile), /待人工评审/);

  const modelDir = path.join(agents, "docs");
  fs.mkdirSync(modelDir);
  fs.writeFileSync(
    path.join(modelDir, "design-model.json"),
    JSON.stringify({ schemaVersion: 1, projectCode: "SMOKE_APP", fields: [], functions: [], traceLinks: [] }),
    "utf8"
  );
  runInstalled(["validate-model", "--json"], agents);
  runInstalled(["uninstall", "--json"], agents);
  assert.ok(!fs.existsSync(path.join(agents, "AGENTS.md")));
  assert.ok(fs.existsSync(path.join(agents, ".wl-skills/state/design", "backups")));
  runInstalled(["restore", "--json"], agents);
  assert.ok(fs.existsSync(path.join(agents, "AGENTS.md")), "restore 必须能撤销卸载");

  const cursor = path.join(tempRoot, "cursor");
  fs.mkdirSync(cursor);
  runInstalled(["init", "--editor", "cursor"], cursor);
  assert.ok(fs.existsSync(path.join(cursor, ".agents", "skills", "wl-skills-design", "SKILL.md")));
  assert.ok(!fs.existsSync(path.join(cursor, ".cursorrules")));
  assert.ok(fs.existsSync(path.join(cursor, "AGENTS.md")));

  console.log("  ✔ package smoke 通过（真实 npm 载荷安装）");
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
