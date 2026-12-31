"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { parseXml, serialize, descendants, geometryValues, geometryProblem, rowHeight, activityGroup, parentCycleCells } = require("./flowchart-layout.js");
const { parseChecklistRules } = require("./standard-rules.js");
const { inspectWbs } = require("./wbs.js");

function readText(file) {
  return fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

const DOMAIN_STANDARDS = { spec: "06-spec-doc.md", flowchart: "01-flowchart.md", db: "03-database.md", api: "04-api-design.md", wbs: "10-wbs.md" };

function ruleInventory(domain) {
  const text = fs.readFileSync(path.join(__dirname, "..", "files", ".github", "standards", DOMAIN_STANDARDS[domain]), "utf8");
  return parseChecklistRules(text);
}

function result(domain, subject, checks, checkedFiles) {
  const pass = checks.filter((item) => item.status === "pass").length;
  const fail = checks.filter((item) => item.status === "fail").length;
  const skip = checks.filter((item) => item.status === "skip").length;
  const inventory = ruleInventory(domain);
  const coverage = inventory.map((rule) => {
    const found = checks.filter((item) => item.rule === rule.id);
    const status = rule.kind === "semantic" && !found.some((item) => item.status === "fail") ? "skip" : found.some((item) => item.status === "fail") ? "fail" : found.some((item) => item.status === "skip") ? "skip" : found.some((item) => item.status === "pass") ? "pass" : found.some((item) => item.status === "not-applicable") ? "not-applicable" : "skip";
    return { ...rule, status, reason: rule.kind === "semantic" && status === "skip" ? "semantic-review-not-executed" : !found.length ? "mechanical-rule-not-implemented" : found.find((item) => item.status === "skip")?.message || (status === "not-applicable" ? found[0].message : undefined) };
  });
  // legacy ok 仅保持机械子集结果；validationStatus/coverage 明确完整规范尚未验证。
  const validationStatus = fail ? "failed" : coverage.some((item) => item.status === "skip") ? "partial" : coverage.some((item) => item.status === "pass") ? "passed" : "unverified";
  return { domain, subject, checkedFiles, coverageMode: "mechanical-subset", ok: fail === 0, mechanicalOk: fail === 0, validationStatus, coverage: { status: validationStatus === "passed" ? "complete" : "partial", checks: coverage, mechanical: coverage.filter((item) => item.kind === "mechanical"), semantic: coverage.filter((item) => item.kind === "semantic"), unverified: coverage.filter((item) => item.status === "skip") }, checks, summary: { pass, fail, skip, total: checks.length } };
}

function check(rule, status, evidence, message) {
  return { rule, mechanical: true, kind: "mechanical", status, evidence, message };
}

function pass(rule, evidence) {
  return check(rule, "pass", evidence, "");
}

function fail(rule, evidence, message) {
  return check(rule, "fail", evidence, message);
}

function skip(rule, message) {
  return check(rule, "skip", "", message);
}

/* ------------------------------ Markdown 解析 ------------------------------ */

function parseMarkdown(file) {
  const lines = readText(file).split(/\r?\n/);
  const headings = [];
  for (const [index, line] of lines.entries()) {
    const match = line.match(/^(#{1,6})\s+(.*)$/);
    if (match) headings.push({ level: match[1].length, text: match[2].trim(), line: index + 1 });
  }
  return { file, lines, headings, tables: tableRows(lines) };
}

function headingTextsContain(headings, keyword) {
  return headings.some((item) => item.text.includes(keyword));
}

function tableRows(lines) {
  const tables = [];
  let current = null;
  for (const [index, line] of lines.entries()) {
    if (/^\s*\|/.test(line)) {
      const cells = line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((item) => item.trim());
      if (/^[\s|:-]+$/.test(line)) continue;
      if (!current) current = { startLine: index + 1, rows: [] };
      current.rows.push({ line: index + 1, cells });
    } else if (current) {
      tables.push(current);
      current = null;
    }
  }
  if (current) tables.push(current);
  return tables;
}

function tableColumns(table) {
  return table.rows[0]?.cells.length || 0;
}

/* ------------------------------ spec 验证 ------------------------------ */

const ACTIVITY_CODE = /([A-Z][A-Z0-9]{1,5})-A-(\d{2})-([ECM])-(\d{2})/g;
const FLOW_CODE = /\b([A-Z][A-Z0-9]{1,5})-A-(\d{2})\b/g;

function collectCodes(text) {
  const activities = new Map();
  const flows = new Set();
  let match;
  ACTIVITY_CODE.lastIndex = 0;
  while ((match = ACTIVITY_CODE.exec(text))) {
    flows.add(`${match[1]}-A-${match[2]}`);
    const key = `${match[1]}-A-${match[2]}-${match[3]}`;
    if (!activities.has(key)) activities.set(key, new Set());
    activities.get(key).add(Number(match[4]));
  }
  return { activities, flows };
}

function markdownFiles(dir, selectedFiles) {
  const directory = path.resolve(dir);
  const files = selectedFiles === undefined
    ? fs.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isFile() && /\.md$/.test(entry.name)).map((entry) => path.join(directory, entry.name))
    : [...new Set(selectedFiles.map((file) => path.resolve(file)))];
  for (const file of files) {
    if (path.dirname(file) !== directory || !/\.md$/i.test(file) || !fs.existsSync(file) || !fs.statSync(file).isFile()) throw new Error(`待验证 Markdown 文件无效：${file}`);
  }
  if (!files.length) throw new Error(`目录内没有待验证 Markdown 文件：${dir}`);
  return files.sort();
}

function scopeOf(doc, heading) {
  const next = doc.headings.find((item) => item.line > heading.line && item.level <= heading.level);
  return doc.lines.slice(heading.line, next ? next.line - 1 : undefined).join("\n");
}

function verifySpecOverview({ dir, selectedFiles, rel, ch13, checks }) {
  if (!ch13) {
    checks.push(selectedFiles ? skip("S01", "所选文件不含 ch1-3.md；完整分册结构未检查") : fail("S01", `${path.basename(dir)}/`, "缺少 ch1-3.md"));
  } else {
    const has = ["系统目标", "组织", "总体设计"].filter((kw) => headingTextsContain(ch13.headings, kw));
    if (has.length === 3) checks.push(pass("S01", rel({ file: ch13.file, line: 1 })));
    else checks.push(fail("S01", rel({ file: ch13.file, line: 1 }), `ch1-3 缺少章节：${["系统目标", "组织", "总体设计"].filter((kw) => !has.includes(kw)).join("、")}`));
  }

  if (ch13) {
    const goalHeading = ch13.headings.find((item) => item.text.includes("系统目标") && item.level <= 3);
    if (!goalHeading) {
      checks.push(skip("S02", "未找到系统目标章节"));
    } else {
      const scope = scopeOf(ch13, goalHeading);
      const goalLines = scope
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-*]\s+/, "").replace(/^\d+[.、]\s+/, "").trim())
        .filter((line) => line && !/^【此处插入/.test(line));
      const clean = goalLines.map((item) => item.replace(/[*`【】]/g, ""));
      const badCount = clean.length < 3 || clean.length > 5;
      const badLength = clean.filter((item) => item.length < 20 || item.length > 60);
      if (badCount || badLength.length) {
        const reasons = [];
        if (badCount) reasons.push(`目标条数 ${clean.length}（要求 3～5）`);
        if (badLength.length) reasons.push(`${badLength.length} 条不在 20～60 字`);
        checks.push(fail("S02", `${path.basename(ch13.file)}:${goalHeading.line}`, reasons.join("；")));
      } else {
        checks.push(pass("S02", `${path.basename(ch13.file)}:${goalHeading.line}`));
      }
    }
  }
}

function verifySpecStructure({ dir, selectedFiles, rel, submodules, dataReport, checks }) {
  if (!submodules.length) {
    checks.push(selectedFiles ? skip("S03", "所选文件不含子模块；完整分册结构未检查") : fail("S03", `${path.basename(dir)}/`, "未找到 4.x-*.md 子模块文件"));
  }
  const SUBMODULE_SECTIONS = ["系统流程清单", "系统流程说明", "画面对照", "功能设计", "内部接口", "权限"];
  for (const doc of submodules) {
    const missing = SUBMODULE_SECTIONS.filter((kw) => !headingTextsContain(doc.headings, kw));
    if (missing.length) checks.push(fail("S03", rel({ file: doc.file, line: 1 }), `${path.basename(doc.file)} 缺小节：${missing.join("、")}`));
  }
  if (submodules.length && checks.filter((item) => item.rule === "S03" && item.status === "fail").length === 0) {
    checks.push(pass("S03", `${path.basename(dir)}/`));
  }

  if (!dataReport) {
    checks.push(selectedFiles ? skip("S04", "所选文件不含数据报表；完整分册结构未检查") : fail("S04", `${path.basename(dir)}/`, "缺少 4.N-data-report.md"));
  } else {
    const missing = ["数据需求", "报表"].filter((kw) => !headingTextsContain(dataReport.headings, kw));
    if (missing.length) checks.push(fail("S04", rel({ file: dataReport.file, line: 1 }), `缺少章节：${missing.join("、")}`));
    else checks.push(pass("S04", rel({ file: dataReport.file, line: 1 })));
  }
}

function verifyPlaceholders(docs, checks) {
  let s05Fail = 0;
  let s05Count = 0;
  for (const doc of docs) {
    for (const [index, line] of doc.lines.entries()) {
      if (line.includes("此处插入")) {
        s05Count += 1;
        if (!/【此处插入[^】]*】/.test(line)) {
          s05Fail += 1;
          if (s05Fail <= 3) checks.push(fail("S05", `${path.basename(doc.file)}:${index + 1}`, "图片占位必须使用【此处插入 …】完整格式"));
        }
      }
    }
  }
  checks.push(s05Fail ? fail("S05", "", `${s05Fail} 处占位格式非法`) : pass("S05", `共 ${s05Count} 处占位`));
}

function verifySpecCodes(activities, flows, functionCodes, checks) {
  const badFlows = [...flows].filter((code) => !/^[A-Z][A-Z0-9]{1,5}-A-\d{2}$/.test(code));
  checks.push(badFlows.length ? fail("C01", "", `流程编码格式非法：${badFlows.slice(0, 3).join("、")}`) : pass("C01", `共 ${flows.size} 个流程编码`));

  const continuity = [];
  for (const [prefix, seq] of activities.entries()) {
    const sorted = [...seq].sort((a, b) => a - b);
    for (let index = 0; index < sorted.length; index += 1) {
      if (sorted[index] !== index + 1) {
        continuity.push(`${prefix}-${index + 1}`);
        break;
      }
    }
  }
  checks.push(continuity.length ? fail("C02", "", `活动编码不连续：${continuity.slice(0, 3).join("、")}`) : pass("C02", `${activities.size} 组活动编码连续`));
  const badFunctions = functionCodes.filter((item) => !/^[A-Z]{2,6}([A-Z]{2,4})?\d{3}$/.test(item.code));
  checks.push(badFunctions.length ? fail("C03", `${path.basename(badFunctions[0].file)}:${badFunctions[0].line}`, `功能编码格式非法：${badFunctions.map((item) => item.code).slice(0, 3).join("、")}`) : pass("C03", `共 ${functionCodes.length} 个功能编码`));

  const seen = new Set(), duplicates = new Set();
  for (const code of [...flows, ...activities.keys(), ...functionCodes.map(item => item.code)]) {
    if (seen.has(code)) duplicates.add(code);
    seen.add(code);
  }
  const dup = [...duplicates];
  checks.push(dup.length ? fail("C04", "", `编码重复：${dup.slice(0, 3).join("、")}`) : pass("C04", "无重复编码"));
}

function verifySpecTables(docs, checks) {
  const checkTableShape = (rule, keyword, columns, extraKeyword) => {
    let seen = 0;
    let bad = null;
    for (const doc of docs) {
      for (const table of doc.tables) {
        const header = table.rows[0]?.cells.join("|") || "";
        if (header.includes(keyword) && (!extraKeyword || header.includes(extraKeyword))) {
          seen += 1;
          if (tableColumns(table) !== columns && !bad) {
            bad = { file: doc.file, line: table.startLine, actual: tableColumns(table) };
          }
        }
      }
    }
    if (!seen) return skip(rule, `未找到含「${keyword}」的表`);
    if (bad) return fail(rule, `${path.basename(bad.file)}:${bad.line}`, `列数为 ${bad.actual}（要求 ${columns}）`);
    return pass(rule, `${seen} 张表列数正确`);
  };
  checks.push(checkTableShape("D01", "角色名称", 5));
  checks.push(checkTableShape("D03", "术语", 4));
  checks.push(checkTableShape("F02", "活动编码", 7, "执行角色"));
  checks.push(checkTableShape("I04", "处理逻辑（Process）", 5));

  let i05Bad = 0;
  for (const doc of docs) {
    for (const table of doc.tables) {
      const header = table.rows[0]?.cells.join("|") || "";
      if (!header.includes("处理逻辑（Process）")) continue;
      for (const row of table.rows.slice(1)) {
        if (row.cells.filter((cell) => cell === "").length) {
          i05Bad += 1;
          if (i05Bad <= 3) checks.push(fail("I05", `${path.basename(doc.file)}:${row.line}`, "IPO 行存在空单元格（无输入应填 /）"));
        }
      }
    }
  }
  checks.push(i05Bad ? fail("I05", "", `${i05Bad} 行含空单元格`) : pass("I05", "IPO 无空单元格"));
}

function verifySpecFunctions(docs, checks) {
  let i01Bad = null;
  let i01Seen = 0;
  for (const doc of docs) {
    for (const heading of doc.headings) {
      if (!/【[A-Z0-9]+】/.test(heading.text) || heading.level > 5) continue;
      i01Seen += 1;
      const scope = scopeOf(doc, heading);
      const hasScreen = /画面逻辑|画面交互/.test(scope);
      const hasIpo = scope.includes("处理逻辑（IPO）");
      if (!hasScreen || !hasIpo) {
        i01Bad = { file: doc.file, line: heading.line, text: heading.text };
        break;
      }
    }
  }
  if (!i01Seen) checks.push(skip("I01", "未找到功能设计小节"));
  else checks.push(i01Bad ? fail("I01", `${path.basename(i01Bad.file)}:${i01Bad.line}`, `${i01Bad.text} 缺画面逻辑或 IPO 小节`) : pass("I01", `${i01Seen} 个功能结构完整`));
}

function verifyFlowSections({ submodules, rel, checks }) {
  for (const doc of submodules) {
    const flowSection = doc.headings.find((item) => item.text.includes("系统流程说明"));
    if (!flowSection) {
      checks.push(fail("F01", rel({ file: doc.file, line: 1 }), `${path.basename(doc.file)} 缺系统流程说明小节`));
      continue;
    }
    const scope = doc.lines.slice(flowSection.line).join("\n");
    const designHeading = doc.headings.find((item) => item.text.includes("画面对照"));
    const bounded = designHeading ? doc.lines.slice(flowSection.line, designHeading.line - 1).join("\n") : scope;
    const missing = [];
    if (!/【此处插入|流程图|drawio/.test(bounded)) missing.push("流程图占位");
    if (!bounded.includes("活动说明") && !/活动编码/.test(bounded)) missing.push("活动说明");
    if (missing.length) checks.push(fail("F01", `${path.basename(doc.file)}:${flowSection.line}`, missing.join("、")));
  }
  if (submodules.length && !checks.some((item) => item.rule === "F01" && item.status === "fail")) {
    checks.push(pass("F01", "流程说明结构完整"));
  }
}

function verifyFlowList(flowList, flows, selectedFiles, checks) {
  const flowListCodes = [...flowList];
  const orphanActivities = [...flows].filter((code) => flowListCodes.length && !flowList.has(code));
  const uncoveredFlows = flowListCodes.filter((code) => !flows.has(code));
  if (selectedFiles) checks.push(skip("X01", "仅检查所选文件；完整分册的流程清单与活动交叉核对未检查"));
  else if (!flowListCodes.length) checks.push(skip("X01", "未找到流程清单表"));
  else if (orphanActivities.length || uncoveredFlows.length) {
    const parts = [];
    if (orphanActivities.length) parts.push(`活动引用了未登记流程：${orphanActivities.slice(0, 3).join("、")}`);
    if (uncoveredFlows.length) parts.push(`流程清单无活动：${uncoveredFlows.slice(0, 3).join("、")}`);
    checks.push(fail("X01", "", parts.join("；")));
  } else checks.push(pass("X01", `流程清单与活动双向一致（${flowListCodes.length} 条流程）`));
}

// Definitions and references must come from separate columns. A reference
// in the screen map cannot serve as evidence that the activity exists.
function readCodes(table, column, pattern, output) {
  if (column < 0) return;
  for (const row of table.rows.slice(1)) {
    for (const match of (row.cells[column] || "").matchAll(pattern)) {
      const code = match[1] || match[2] || match[0];
      if (!output.has(code)) output.set(code, row.line);
    }
  }
}

function specReferences(doc) {
  const defined = new Map(), mapped = new Map(), functions = new Map(), referenced = new Map();
  for (const table of doc.tables) {
    const header = table.rows[0].cells;
    const activity = header.findIndex(cell => cell.includes("活动编码"));
    if (activity < 0) continue;
    const isDefinition = header.some(cell => cell.includes("执行角色"));
    if (!isDefinition && !header.some(cell => /画面|功能编码/.test(cell))) continue;
    readCodes(table, activity, /[A-Z][A-Z0-9]{1,5}-A-\d{2}-[ECM]-\d{2}/g, isDefinition ? defined : mapped);
    if (!isDefinition) readCodes(table, header.findIndex(cell => cell.includes("功能编码")),
      /【([A-Z0-9]+)】|\b([A-Z]{2,6}(?:[A-Z]{2,4})?\d{3})\b/g, referenced);
  }
  for (const heading of doc.headings) {
    const code = heading.text.match(/【([A-Z0-9]+)】/)?.[1];
    if (code) functions.set(code, heading.line);
  }
  return { defined, mapped, functions, referenced };
}

function missingReference(source, destination, file) {
  for (const [code, line] of source) {
    if (!destination.has(code)) return { code, evidence: path.basename(file) + ":" + line };
  }
  return null;
}

function verifyScreenReferences(submodules, checks) {
  let unmapped, unknownActivity, orphanFunction, unknownFunction;
  for (const doc of submodules) {
    const { defined, mapped, functions, referenced } = doc.references;
    unmapped ||= missingReference(defined, mapped, doc.file);
    unknownActivity ||= missingReference(mapped, defined, doc.file);
    orphanFunction ||= missingReference(functions, referenced, doc.file);
    unknownFunction ||= missingReference(referenced, functions, doc.file);
  }
  if (!submodules.length) {
    for (const id of ["F03", "X02", "X03"]) checks.push(skip(id, "所选范围未包含子模块"));
    return;
  }
  checks.push(unmapped ? fail("F03", unmapped.evidence, "活动 " + unmapped.code + " 未出现在画面对照表") : pass("F03", "对照表覆盖全部活动"));
  if (unknownActivity) checks.push(fail("X02", unknownActivity.evidence, "对照表活动 " + unknownActivity.code + " 无活动说明"));
  else if (unmapped) checks.push(fail("X02", unmapped.evidence, "对照表缺少活动 " + unmapped.code));
  else checks.push(pass("X02", "对照表与活动说明双向一致"));
  if (unknownFunction) checks.push(fail("X03", unknownFunction.evidence, "对照表引用未定义功能 " + unknownFunction.code));
  if (orphanFunction) checks.push(fail("X03", orphanFunction.evidence, "功能 " + orphanFunction.code + " 未出现在对照表"));
  if (!unknownFunction && !orphanFunction) checks.push(pass("X03", "功能与对照表一致"));
}

function registeredFlows(docs) {
  const flowList = new Set();
  FLOW_CODE.lastIndex = 0;
  for (const doc of docs) {
    for (const table of doc.tables) {
      const header = table.rows[0]?.cells.join("|") || "";
      if (!header.includes("活动编码") && /流程清单|流程编码/.test(header)) {
        const text = table.rows.slice(1).map((row) => row.cells.join("|")).join("\n");
        let m;
        FLOW_CODE.lastIndex = 0;
        while ((m = FLOW_CODE.exec(text))) flowList.add(`${m[1]}-A-${m[2]}`);
      }
    }
  }
  return flowList;
}

function verifySpecDir(dir, selectedFiles) {
  const files = markdownFiles(dir, selectedFiles);
  const docs = files.map(parseMarkdown);
  const checks = [];
  const rel = (item) => `${path.basename(dir)}/${path.basename(item.file)}:${item.line ?? 1}`;
  const ch13 = docs.find((item) => /ch1[-_]3\.md$/.test(item.file));
  const submodules = docs.filter((item) => /^4\.\d+.*\.md$/.test(path.basename(item.file)) && !/data-report/.test(path.basename(item.file)));
  const dataReport = docs.find((item) => /data-report/.test(path.basename(item.file)));

  if (selectedFiles && !ch13 && !submodules.length && !dataReport) checks.push(fail("S01", `${path.basename(dir)}/`, "本验证器未识别所选文件的需求分册类型（ch1-3.md 或 4.x-*.md）；需补充目标上下文或对应规则，不能宣称机械通过"));

  const context = { dir, checks, rel, selectedFiles, ch13, submodules, dataReport };
  verifySpecOverview(context);
  verifySpecStructure(context);
  verifyPlaceholders(docs, checks);
  for (const doc of submodules) doc.references = specReferences(doc);
  const activityText = submodules.flatMap(doc => [...doc.references.defined.keys()]).join("\n");
  const { activities, flows } = collectCodes(activityText);
  const functionCodes = [];
  for (const doc of docs) {
    for (const heading of doc.headings) {
      const match = heading.text.match(/【([A-Z0-9]+)】/);
      if (match) functionCodes.push({ code: match[1], file: doc.file, line: heading.line });
    }
  }
  verifySpecCodes(activities, flows, functionCodes, checks);
  verifySpecTables(docs, checks);
  verifySpecFunctions(docs, checks);
  verifyFlowSections(context);
  verifyFlowList(registeredFlows(docs), flows, selectedFiles, checks);
  verifyScreenReferences(submodules, checks);
  return { ...result("spec", dir, checks, files), verificationScope: { kind: selectedFiles ? "selected-files" : "directory", completeDocumentSet: selectedFiles === undefined } };
}

/* ------------------------------ flowchart 验证 ------------------------------ */

function decodeValue(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function parseDrawio(file) {
  const content = readText(file);
  const pageNodes = descendants(parseXml(content), "diagram");
  const pages = pageNodes.map((node, index) => ({
    index,
    name: node.attrs.name || `第${index + 1}页`,
    body: node.children.map((child) => serialize(child)).join("\n"),
  }));
  const cells = [];
  for (const [page, node] of pageNodes.entries()) {
    for (const cell of descendants(node, "mxCell")) {
      const attrs = cell.attrs;
      const geo = geometryValues(cell.children.find((child) => child.name === "mxGeometry")?.attrs || {});
      cells.push({
        page,
        id: attrs.id,
        value: decodeValue(attrs.value || ""),
        rawValue: attrs.value || "",
        style: attrs.style || "",
        parent: attrs.parent,
        source: attrs.source,
        target: attrs.target,
        vertex: attrs.vertex === "1",
        edge: attrs.edge === "1",
        geometry: geo,
      });
    }
  }
  return { content, pages, cells };
}

function cellKey(cell, id = cell.id) {
  return String(cell.page) + ":" + id;
}

function collectGroupLayers(group, layers, layerCells) {
  const width = group.geometry.width || 0;
  let y = 0;
  let bad = layers.length !== 3 || width < 132;
  for (const [index, child] of layers.entries()) {
    const geo = child.geometry;
    const minimum = rowHeight(child.rawValue, width, index === 1 ? 14 : 10, index === 1 ? 40 : 20);
    if (Math.abs((geo.x || 0)) > 0.05 || Math.abs((geo.y || 0) - y) > 0.05 || Math.abs((geo.width || 0) - width) > 0.05 || (geo.height || 0) < minimum) bad = true;
    y += geo.height || 0;
    if (index < 3) layerCells[["code", "name", "dept"][index]].push(child);
  }
  if (Math.abs(y - (group.geometry.height || 0)) > 0.05) bad = true;
  return bad;
}

function verifyFlowGroups({ flowCells, childrenOf, name, checks }) {
  const allGroups = flowCells.filter((cell) => /(?:^|;)group(?:;|$)/.test(cell.style) && cell.vertex);
  const groups = allGroups.filter((group) => activityGroup({ attrs: group }, (childrenOf.get(cellKey(group)) || []).filter((cell) => cell.vertex).map((cell) => ({ attrs: cell }))));
  const badGroups = groups.filter((group) => (childrenOf.get(cellKey(group)) || []).filter((child) => child.vertex).length !== 3);
  checks.push(groups.length && !badGroups.length ? pass("F04", `${groups.length} 个 GROUP 均为 3 层`) : fail("F04", name, groups.length ? `${badGroups.length} 个 GROUP 子节点数 ≠ 3` : "未找到 GROUP 节点"));

  const layerCells = { code: [], name: [], dept: [] };
  const badSize = [];
  for (const group of groups) {
    const layers = (childrenOf.get(cellKey(group)) || []).filter((item) => item.vertex).sort((a, b) => (a.geometry.y || 0) - (b.geometry.y || 0));
    if (collectGroupLayers(group, layers, layerCells)) badSize.push(group.id);
  }
  checks.push(groups.length && !badSize.length ? pass("F05", "三段宽度一致、顺序相接、文字有足够空间，岗位栏独立") : fail("F05", name, `${badSize.length} 个活动尺寸/文字空间不符：${badSize.slice(0, 3).join("、")}`));

  const badCode = layerCells.code.filter((cell) => !/font-size:\s*10px|fontSize=10/.test(`${cell.style} ${cell.rawValue}`) || cell.style.includes("fillColor"));
  checks.push(layerCells.code.length && !badCode.length ? pass("F06", `${layerCells.code.length} 个编码层 10px 白底`) : fail("F06", name, `${badCode.length} 个编码层样式不符（10px、无 fillColor）`));
  const badName = layerCells.name.filter((cell) => !/font-size:\s*14px|fontSize=14/.test(`${cell.style} ${cell.rawValue}`));
  checks.push(layerCells.name.length && !badName.length ? pass("F07", `${layerCells.name.length} 个名称层 14px`) : fail("F07", name, `${badName.length} 个名称层缺少 14px 字体`));
  const badDept = layerCells.dept.filter((cell) => !cell.style.includes("#eeeeee"));
  checks.push(layerCells.dept.length && !badDept.length ? pass("F08", `${layerCells.dept.length} 个岗位层 #eeeeee`) : fail("F08", name, `${badDept.length} 个岗位层缺 #eeeeee`));
  return layerCells;
}

function verifyFlowEdges({ flowCells, childrenOf, name, checks }) {
  const terminal = flowCells.filter((cell) => cell.style.includes("#76608a"));
  checks.push(terminal.length >= 2 ? pass("F09", `${terminal.length} 个起止节点`) : fail("F09", name, `紫色起止节点 #76608a 少于 2 个（实际 ${terminal.length}）`));

  const rhombus = flowCells.filter((cell) => cell.style.includes("rhombus"));
  const edges = flowCells.filter((cell) => cell.edge);
  const labeled = new Set(edges.filter(edge => edge.value || childrenOf.get(cellKey(edge))?.some(label => label.value))
    .map(edge => cellKey(edge, edge.source)));
  const unlabeledDiamond = rhombus.filter(diamond => !labeled.has(cellKey(diamond)));
  checks.push(!rhombus.length || !unlabeledDiamond.length ? pass("F10", rhombus.length ? `${rhombus.length} 个判定均有分支标签` : "无判定节点") : fail("F10", name, `${unlabeledDiamond.length} 个判定缺少分支标签`));

  const badEdges = edges.filter((edge) => !edge.style.includes("orthogonalEdgeStyle"));
  checks.push(edges.length && !badEdges.length ? pass("F11", `${edges.length} 条连线直角折线`) : fail("F11", name, `${badEdges.length} 条连线未使用 orthogonalEdgeStyle`));
}

function verifyFlowLinks({ flowCells, byId, name, checks }) {
  const duplicate = flowCells.find(cell => cell.id && byId.get(cellKey(cell)) !== cell);
  checks.push(duplicate ? fail("引用", name, "重复节点 ID：" + duplicate.id) : pass("引用", "节点 ID 唯一"));
  for (const cell of flowCells) {
    const missing = ["parent", "source", "target"].find(field => {
      const id = cell[field];
      return id && id !== "1" && !byId.has(cellKey(cell, id));
    });
    if (!missing) continue;
    checks.push(fail("引用", name, "引用不存在节点：" + cell[missing] + "（第 " + (cell.page + 1) + " 页，" + cell.id + "." + missing + "）"));
    return;
  }
  checks.push(pass("引用", "parent/source/target 引用完整"));
}

function measureFlowChildren(rects, parent) {
  let overlaps = 0;
  let overflow = 0;
  for (const [i, a] of rects.entries()) {
    const ra = { x: 0, y: 0, ...a.geometry };
    if (parent.vertex && parent.geometry.width && (ra.x < -0.05 || ra.y < -0.05 || ra.x + ra.width > parent.geometry.width + 0.05 || ra.y + ra.height > parent.geometry.height + 0.05)) overflow += 1;
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j];
      const rb = { x: 0, y: 0, ...b.geometry };
      if (ra.x < rb.x + rb.width - 2 && ra.x + ra.width > rb.x + 2 && ra.y < rb.y + rb.height - 2 && ra.y + ra.height > rb.y + 2) overlaps += 1;
    }
  }
  return { overlaps, overflow };
}

function verifyFlowGeometry({ cells, flowCells, byId, childrenOf, name, checks }) {
  // 坐标是相对于 parent 的；只比较同父级节点，跨 GROUP 的局部坐标不能混用。
  const badGeometry = cells.filter((cell) => geometryProblem(cell.geometry, cell.vertex && !/(?:^|;)edgeLabel(?:;|$)/.test(cell.style)));
  const invalidGeometry = new Set(badGeometry);
  let overlaps = 0;
  let overflow = 0;
  for (const [parentId, children] of childrenOf) {
    const parent = byId.get(parentId);
    if (!parent) continue;
    const rects = children.filter(cell => cell.vertex && !invalidGeometry.has(cell) && cell.geometry.width && !cell.style.includes("edgeLabel"));
    const measured = measureFlowChildren(rects, parent);
    overlaps += measured.overlaps;
    overflow += measured.overflow;
  }
  checks.push(!badGeometry.length && !overlaps && !overflow ? pass("F12", "几何数值有效，同父级节点无重叠且未越出容器；实际字体渲染仍需复核") : fail("F12", name, `${badGeometry.length} 个非法几何、${overlaps} 对重叠、${overflow} 个节点越出容器${badGeometry.length ? `：${badGeometry.slice(0, 3).map((cell) => cell.id || "匿名节点").join("、")}` : ""}`));

  const offlineBad = flowCells.filter((cell) => cell.value.includes("线下") && cell.vertex && !cell.style.includes("dashed=1"));
  checks.push(!offlineBad.length ? pass("F13", "线下节点均为虚线") : fail("F13", name, `${offlineBad.length} 个线下节点未用 dashed=1`));
}

function verifyActivityCodes(layerCells, name, checks) {
  const activityCodes = [];
  const badFormat = [];
  let placeholders = 0;
  const isPlaceholder = (value) => /^(XXXX|TBD|\[|待)/i.test(value) || /TBD/i.test(value);
  for (const cell of layerCells.code) {
    if (!cell.value) continue;
    if (isPlaceholder(cell.value)) {
      placeholders += 1;
      continue;
    }
    if (/^[A-Z][A-Z0-9]*-A-\d{2}-[ECM]-\d{2}$/.test(cell.value)) activityCodes.push(cell.value);
    else badFormat.push(cell.value);
  }
  checks.push(!badFormat.length ? pass("F14", `${activityCodes.length} 个活动编码格式正确${placeholders ? `，${placeholders} 个占位待回填` : ""}`) : fail("F14", name, `编码格式非法：${badFormat.slice(0, 3).join("、")}`));
  checks.push(skip("F15", "模块色标匹配需语义判断"));

  const prefixes = new Set(activityCodes.map((code) => code.replace(/-[ECM]-\d{2}$/, "")));
  const badPrefix = [...prefixes].filter((prefix) => !/^[A-Z][A-Z0-9]{1,5}-A-\d{2}$/.test(prefix));
  checks.push(!prefixes.size || !badPrefix.length ? pass("FC-04", [...prefixes].slice(0, 3).join("、")) : fail("FC-04", name, `流程编码格式非法：${badPrefix.join("、")}`));

  const gaps = [];
  for (const prefix of prefixes) {
    const seq = new Set(activityCodes.filter((code) => code.startsWith(`${prefix}-`)).map((code) => Number(code.slice(-2))));
    const sorted = [...seq].sort((a, b) => a - b);
    for (let index = 0; index < sorted.length; index += 1) {
      if (sorted[index] !== index + 1) {
        gaps.push(`${prefix}…${index + 1}`);
        break;
      }
    }
  }
  checks.push(!gaps.length ? pass("FC-05", "活动编码连续") : fail("FC-05", name, `活动编码跳号：${gaps.slice(0, 3).join("、")}`));

  checks.push(skip("FC-01", "需与 spec 活动说明表联查，当前版本未实现"));
  checks.push(skip("FC-02", "需与 spec 岗位定义表联查，当前版本未实现"));
  checks.push(skip("FC-03", "需与 spec 画面对照表联查，当前版本未实现"));
}

function verifyFlowchartFile(file) {
  const { content, pages, cells } = parseDrawio(file);
  const checks = [];
  const name = path.basename(file);
  const pageNames = pages.map((page) => page.name);

  checks.push(
    /mxfile|mxGraphModel/.test(content) ? pass("结构", name) : fail("结构", name, "缺少 mxfile/mxGraphModel")
  );
  const cyclicParents = parentCycleCells(cells);
  checks.push(!cyclicParents.length ? pass("引用", "各页 parent 包含关系无环") : fail("引用", name, `parent 包含关系成环：${cyclicParents.slice(0, 5).map((cell) => `${cell.page}:${cell.id}`).join("、")}`));

  const legendOk = pages.length >= 2 && (pageNames[0].includes("标准") || pageNames[0].includes("图例") || pages[0].body.includes("流程标准定义"));
  checks.push(legendOk ? pass("F01", `第 1 页：${pageNames[0]}`) : fail("F01", name, pages.length < 2 ? "少于 2 页（Tab1 应为图例页）" : "第 1 页不是流程标准定义图例页"));

  const flowPages = pages.slice(1);
  if (!flowPages.length) {
    for (const rule of ["F02", "F03", "F04", "F05", "F06", "F07", "F08", "F09", "F10", "F11", "F12", "F13", "F14", "FC-04", "FC-05"]) {
      checks.push(skip(rule, "没有实际流程页"));
    }
    return result("flowchart", file, checks, [file]);
  }
  const flowCells = cells.filter((cell) => cell.page >= 1);
  const pageBody = flowPages.map((page) => page.body).join("\n");

  checks.push(pageBody.includes("#dae8fc") ? pass("F02", "外层泳道 #dae8fc") : fail("F02", name, "未找到外层蓝色泳道 #dae8fc"));
  checks.push(pageBody.includes("#f5f5f5") ? pass("F03", "子泳道 #f5f5f5") : fail("F03", name, "未找到灰色子泳道 #f5f5f5"));

  const byId = new Map(flowCells.map((cell) => [cellKey(cell), cell]));
  const childrenOf = new Map();
  for (const cell of flowCells) {
    if (!cell.parent) continue;
    if (!childrenOf.has(cellKey(cell, cell.parent))) childrenOf.set(cellKey(cell, cell.parent), []);
    childrenOf.get(cellKey(cell, cell.parent)).push(cell);
  }
  const context = { flowCells, cells, childrenOf, byId, name, checks };
  const layerCells = verifyFlowGroups(context);
  verifyFlowEdges(context);
  verifyFlowLinks(context);
  verifyFlowGeometry(context);
  verifyActivityCodes(layerCells, name, checks);
  return result("flowchart", file, checks, [file]);
}

/* ------------------------------ db 验证 ------------------------------ */

const DB_RESERVED = new Set([
  "order", "group", "select", "insert", "update", "delete", "desc", "asc", "key", "index",
  "table", "database", "user", "rows", "range", "check", "primary", "foreign", "unique", "condition", "trigger",
]);
const DB_DICT_HEADER = ["序号", "字段英文名", "字段中文名", "主/外键", "是否索引", "类型", "长度", "空否", "缺省", "备注"];
const SYSTEM_FIELDS = new Set(["created_by", "created_time", "updated_by", "updated_time", "deleted_flag", "tenant_id", "version"]);

function stripTicks(value) {
  return value.replace(/`/g, "").trim();
}

function decodeCell(value) {
  return stripTicks(value).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function tableAfter(tables, line, untilLine) {
  return tables.find((table) => table.startLine > line && (!untilLine || table.startLine < untilLine));
}

function parseDdl(sqlText) {
  const tables = [];
  const create = /CREATE TABLE `?([a-z0-9_]+)`?\s*\(/gi;
  let match;
  while ((match = create.exec(sqlText))) {
    const name = match[1];
    const bodyStart = create.lastIndex;
    const closeIdx = sqlText.indexOf("\n)", bodyStart);
    if (closeIdx < 0) continue;
    const body = sqlText.slice(bodyStart, closeIdx);
    const tail = sqlText.slice(closeIdx, closeIdx + 300);
    const columns = new Map();
    for (const line of body.split(/\r?\n/)) {
      const column = line.trim().match(/^`(\w+)`\s+([A-Z]+)(?:\((\d+)(?:,\d+)?\))?(.*)$/);
      if (column) {
        columns.set(column[1], {
          type: column[2].toLowerCase(),
          length: column[3] ? Number(column[3]) : null,
          comment: (column[4].match(/COMMENT '([^']*)'/) || [])[1] || null,
        });
        continue;
      }
    }
    const indexes = [];
    for (const line of body.split(/\r?\n/)) {
      const index = line.trim().match(/^(PRIMARY KEY|UNIQUE KEY|KEY)\s+(?:`(\w+)`)?\s*\(([^)]+)\)/);
      if (index) {
        indexes.push({
          kind: index[1] === "PRIMARY KEY" ? "pk" : index[1] === "UNIQUE KEY" ? "uk" : "idx",
          name: index[2] || "",
          fields: index[3].split(",").map((item) => stripTicks(item)),
        });
      }
    }
    tables.push({ name, columns, indexes, comment: (tail.match(/COMMENT='([^']*)'/) || [])[1] || null });
    create.lastIndex = closeIdx;
  }
  return tables;
}

function verifyDbSections(doc, base, checks) {
  const { tables } = doc;
  const sectionKeywords = [
    ["D01", "ER"],
    ["D01", "DB 清单"],
    ["D01", "数据字典"],
    ["D01", "DDL"],
  ];
  const sectionTexts = doc.headings.map((item) => item.text);
  const missingSections = sectionKeywords.filter(([, kw]) => !sectionTexts.some((text) => text.includes(kw))).map(([, kw]) => kw);
  checks.push(
    missingSections.length
      ? fail("D01", `${base}:1`, `缺少固定节：${missingSections.join("、")}`)
      : pass("D01", `${base} 四节齐全`)
  );

  const listTable = tables.find((table) => (table.rows[0]?.cells.join("|") || "").includes("表名"));
  const entityTable = tables.find((table) => (table.rows[0]?.cells.join("|") || "").includes("对应物理表"));
  const declared = (listTable?.rows.slice(1) || []).map((row) => ({
    name: stripTicks(row.cells[1] || ""),
    type: row.cells[3] || "",
    line: row.line,
  }));
  if (!entityTable) {
    checks.push(fail("D02", `${base}:1`, "缺 ER 实体清单表"));
  } else {
    const entityRefs = entityTable.rows.slice(1).map((row) => stripTicks(row.cells[1] || "")).filter(Boolean);
    const declaredNamesLocal = new Set(declared.map(item => item.name));
    const dangling = entityRefs.filter((name) => !declaredNamesLocal.has(name));
    checks.push(dangling.length ? fail("D02", `${base}:${entityTable.startLine}`, `ER 实体引用未登记表：${dangling.join("、")}`) : pass("D02", `${base} 实体与 DB 清单一致`));
  }
  return declared;
}

function collectDictionaries(doc, base, checks) {
  const { tables } = doc;
  const dictTables = [];
  for (const heading of doc.headings) {
    const nameMatch = heading.text.match(/^`?([a-z][a-z0-9_]*)`?\s*·/);
    if (!nameMatch || !/^#{3,4}\s/.test(doc.lines[heading.line - 1])) continue;
    const nextHeading = doc.headings.find((item) => item.line > heading.line && /^#{1,4}\s/.test(doc.lines[item.line - 1]));
    const dict = tableAfter(tables, heading.line, nextHeading?.line);
    if (!dict) {
      checks.push(fail("D03", `${base}:${heading.line}`, `表 ${nameMatch[1]} 缺数据字典表`));
      continue;
    }
    const header = dict.rows[0].cells.map((cell) => cell.replace(/\s/g, ""));
    const headerOk = header.length === 10 && header.every((cell, index) => cell && (cell === DB_DICT_HEADER[index] || DB_DICT_HEADER[index].includes(cell) || cell.includes(DB_DICT_HEADER[index])));
    if (!headerOk) {
      checks.push(fail("D03", `${base}:${dict.startLine}`, `表 ${nameMatch[1]} 字典列头为 ${header.length} 列（要求 10 列标准）`));
    }
    const indexHeading = doc.headings.find((item) => item.line > dict.startLine && item.text.includes("索引清单"));
    const indexTable = sectionTable(doc, indexHeading);
    const scopeEnd = doc.headings.find((item) => item.line > heading.line && item.level <= heading.level);
    const indexInScope = indexHeading && (!scopeEnd || indexHeading.line < scopeEnd.line) ? indexTable : null;
    dictTables.push({ name: nameMatch[1], dict, headerOk, indexes: indexInScope, headingLine: heading.line });
  }
  return dictTables;
}

function verifyDbNames(base, declared, dictTables, ddlTables, checks) {
  const declaredNames = declared.map((item) => item.name);
  const dictNames = dictTables.map((item) => item.name);
  const ddlNames = ddlTables.map((item) => item.name);
  const names = new Set(declaredNames);
  const sameTables = list => names.size === list.length && new Set(list).size === list.length && list.every(name => names.has(name));
  const consistent = names.size > 0 && sameTables(declaredNames) && sameTables(dictNames) && sameTables(ddlNames);
  checks.push(
    consistent
      ? pass("E01", `${base} 清单/字典/DDL 表集合一致（${dictNames.length} 张）`)
      : fail("E01", `${base}:1`, `表集合为空、重复或不一致：清单 [${declaredNames}] 字典 [${dictNames}] DDL [${ddlNames}]`)
  );

  for (const item of declared) {
    if (item.name && !/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(item.name)) {
      checks.push(fail("A01", `${base}:${item.line}`, `表名 ${item.name} 不符合小写蛇形多段格式`));
    }
    const typeName = item.type || "";
    if (/主/.test(typeName) && !/主键/.test(typeName) && !/_main$/.test(item.name)) {
      checks.push(fail("A02", `${base}:${item.line}`, `主档表 ${item.name} 应以 _main 结尾`));
    }
    if (/明细/.test(typeName) && !/_(?:dtl|detail)$/.test(item.name)) {
      checks.push(fail("A02", `${base}:${item.line}`, `明细表 ${item.name} 应以 _dtl/_detail 结尾`));
    }
  }
}

function checkFieldType(field, entry, fieldTypes, checks) {
  const { type, length, file: base, line } = entry;
  const existing = fieldTypes.get(field);
  if (existing && (existing.type !== entry.type || (entry.length !== "-" && existing.length !== "-" && existing.length !== entry.length))) {
    const isSystem = SYSTEM_FIELDS.has(field);
    checks.push(
      fail(isSystem ? "B06" : "E02", `${base}:${line}`, `字段 ${field} 与 ${existing.file} 类型口径不一致（${existing.type}/${existing.length} ≠ ${type}/${length}）`)
    );
  } else if (!existing) {
    fieldTypes.set(field, entry);
  }
}

function verifyDbField(row, base, fieldTypes, checks) {
  const field = stripTicks(row.cells[1]);
  const zhName = row.cells[2] || "";
  const type = (row.cells[5] || "").toLowerCase();
  const length = row.cells[6] || "";
  const remark = row.cells[9] || "";
  if (!/^[a-z][a-z0-9_]*$/.test(field)) checks.push(fail("A03", `${base}:${row.line}`, `字段 ${field} 不符合小写蛇形`));
  if (DB_RESERVED.has(field)) checks.push(fail("A04", `${base}:${row.line}`, `字段 ${field} 是数据库保留字`));
  if (/tinyint|int\(/.test(type) && /标志|flag/i.test(zhName + remark) && !/flag$/.test(field)) {
    checks.push(fail("A05", `${base}:${row.line}`, `布尔语义字段 ${field} 应以 _flag 结尾`));
  }
  if (/datetime|timestamp/.test(type) && /时间/.test(zhName) && !/time$|_at$/.test(field)) {
    checks.push(fail("A05", `${base}:${row.line}`, `时间语义字段 ${field} 应以 _time 结尾`));
  }
  checkFieldType(field, { type, length, file: base, line: row.line }, fieldTypes, checks);
}

function verifyIndexes({ indexes, name, dict, headingLine }, base, rows, checks) {
  if (!indexes || indexes.rows.length < 2) {
    checks.push(fail("C02", `${base}:${headingLine}`, `表 ${name} 缺索引清单或行数不足`));
    return 0;
  }
  for (const row of indexes.rows.slice(1)) {
    const indexName = stripTicks(row.cells[0] || "");
    const indexType = row.cells[1] || "";
    const expectPrefix = /主键/.test(indexType) ? "pk_" : /唯一/.test(indexType) ? "uk_" : "idx_";
    if (indexName && !indexName.startsWith(expectPrefix)) {
      checks.push(fail(expectPrefix === "uk_" ? "A07" : expectPrefix === "pk_" ? "A08" : "A06", `${base}:${row.line}`, `索引 ${indexName} 前缀应为 ${expectPrefix}`));
    }
  }
  const uniqueRemarkFields = rows.filter((row) => /唯一/.test(row.cells[9] || "")).map((row) => stripTicks(row.cells[1]));
  for (const field of uniqueRemarkFields) {
    const covered = indexes.rows.slice(1).some((row) => /唯一/.test(row.cells[1] || "") && (row.cells[2] || "").split(/[^a-zA-Z0-9_]+/).includes(field));
    if (!covered) checks.push(fail("C03", `${base}:${dict.startLine}`, `字段 ${field} 声明业务唯一但无 uk_ 索引覆盖`));
  }
  return indexes.rows.length - 1;
}

function verifyDictionaries(dictTables, base, fieldTypes, checks) {
  if (!dictTables.length) return;
  const start = checks.length;
  let fieldCount = 0;
  let indexRowsTotal = 0;
  for (const dictTable of dictTables) {
    const { name, dict } = dictTable;
    const rows = dict.rows.slice(1).filter((row) => row.cells.length >= 8 && row.cells[1]);
    fieldCount += rows.length;
    for (const row of rows) verifyDbField(row, base, fieldTypes, checks);
    const pkCount = rows.filter(row => (row.cells[3] || "").toUpperCase() === "PK").length;
    if (pkCount !== 1) checks.push(fail("B02", `${base}:${dict.startLine}`, `表 ${name} 主键行数 ${pkCount}（要求 1）`));
    indexRowsTotal += verifyIndexes(dictTable, base, rows, checks);
  }
  const failed = new Set(checks.slice(start).filter(item => item.status === "fail").map(item => item.rule));
  if (!failed.has("A03")) checks.push(pass("A03", `${base} 共 ${fieldCount} 个字段命名合规`));
  if (!failed.has("B02")) checks.push(pass("B02", `${base} ${dictTables.length} 张表主键唯一`));
  if (!failed.has("C02")) checks.push(pass("C02", `${base} 索引清单共 ${indexRowsTotal} 条`));
  if (dictTables.every(item => item.headerOk)) checks.push(pass("D03", `${base} 数据字典 10 列标准`));
}

function verifyDdlColumns(ddlTables, dictTables, base, checks) {
  const byName = new Map(dictTables.map(item => [item.name, item]));
  for (const ddl of ddlTables) {
    if (ddl.comment === null) checks.push(fail("D04", `${base}`, `DDL 表 ${ddl.name} 缺表 COMMENT`));
    for (const [column, definition] of ddl.columns) {
      if (definition.comment === null) checks.push(fail("D04", `${base}`, `DDL 字段 ${ddl.name}.${column} 缺 COMMENT`));
    }
    const dictTable = byName.get(ddl.name);
    if (!dictTable) continue;
    const dictFields = new Map(
      dictTable.dict.rows.slice(1).filter((row) => row.cells[1]).map((row) => [stripTicks(row.cells[1]), row])
    );
    const ddlOnly = [...ddl.columns.keys()].filter((column) => !dictFields.has(column));
    const dictOnly = [...dictFields.keys()].filter((field) => !ddl.columns.has(field));
    if (ddlOnly.length || dictOnly.length) {
      checks.push(fail("E01", `${base}`, `表 ${ddl.name} 字段不一致：DDL 多 [${ddlOnly}] / 字典多 [${dictOnly}]`));
      continue;
    }
    for (const [field, row] of dictFields) {
      const ddlDef = ddl.columns.get(field);
      const dictType = (row.cells[5] || "").toLowerCase();
      const dictLength = row.cells[6] || "-";
      if (ddlDef.type !== dictType) {
        checks.push(fail("E01", `${base}:${row.line}`, `${ddl.name}.${field} 类型不一致：字典 ${dictType} ≠ DDL ${ddlDef.type}`));
      }
      if (dictLength !== "-" && ddlDef.length !== null && String(ddlDef.length) !== dictLength) {
        checks.push(fail("E01", `${base}:${row.line}`, `${ddl.name}.${field} 长度不一致：字典 ${dictLength} ≠ DDL ${ddlDef.length}`));
      }
    }
  }
}

function verifyDbOverview(overviewFile, known, selectedFiles, checks) {
  const doc = parseMarkdown(overviewFile);
  const base = path.basename(overviewFile);
  const matrixHeading = doc.headings.find((item) => item.text.includes("联动矩阵"));
  if (!matrixHeading) {
    checks.push(fail("X05", `${base}:1`, "分册总览缺少 spec→DB 联动矩阵"));
  } else {
    const matrix = sectionTable(doc, matrixHeading);
    if (!matrix) return checks.push(fail("X05", `${base}:${matrixHeading.line}`, "联动矩阵缺少表格"));
    const referenced = new Set();
    for (const row of matrix?.rows.slice(1) || []) {
      const table = stripTicks(row.cells[2] || "");
      if (table) referenced.add(table);
    }
      const unknown = [...referenced].filter((table) => !known.has(table));
      const uncovered = [...known].filter((table) => !referenced.has(table));
      if (selectedFiles) {
        checks.push(skip("X05", "仅检查所选文件；完整目录的跨文档联动矩阵未检查"));
      } else if (unknown.length || uncovered.length) {
        const parts = [];
        if (unknown.length) parts.push(`矩阵引用了未定义表：${unknown.join("、")}`);
        if (uncovered.length) parts.push(`表未入矩阵：${uncovered.join("、")}`);
        checks.push(fail("X05", `${base}:${matrixHeading.line}`, parts.join("；")));
      } else {
        checks.push(pass("X05", `${base} 联动矩阵覆盖全部 ${known.size} 张表`));
      }
    }
}

function verifyDbDir(dir, selectedFiles) {
  const files = markdownFiles(dir, selectedFiles);
  const overviewFile = files.find((item) => /^00-/.test(path.basename(item)));
  const moduleFiles = files.filter((item) => item !== overviewFile);
  const checks = [];
  const fieldTypes = new Map();
  const known = new Set();
  for (const file of moduleFiles) {
    const doc = parseMarkdown(file);
    const base = path.basename(file);
    const declared = verifyDbSections(doc, base, checks);
    const dictTables = collectDictionaries(doc, base, checks);
    for (const item of dictTables) known.add(item.name);
    const sqlText = [...doc.lines.join("\n").matchAll(/```sql\r?\n([\s\S]*?)```/g)].map((match) => match[1]).join("\n");
    const ddlTables = parseDdl(sqlText);
    verifyDbNames(base, declared, dictTables, ddlTables, checks);
    verifyDictionaries(dictTables, base, fieldTypes, checks);
    verifyDdlColumns(ddlTables, dictTables, base, checks);
  }

  if (overviewFile) verifyDbOverview(overviewFile, known, selectedFiles, checks);
  else if (moduleFiles.length) {
    checks.push(skip("X05", "缺少 00-db-overview.md，联动矩阵未检查"));
  }

  return { ...result("db", dir, checks, files), verificationScope: { kind: selectedFiles ? "selected-files" : "directory", completeDocumentSet: selectedFiles === undefined } };
}

/* ------------------------------ api 验证 ------------------------------ */

const API_TYPE_PATTERN = /^(string|integer|number|boolean|array|object)(\((date|date-time|int32|int64|int8|decimal)\))?(<[^>]+>)?$/;
const API_REQUIRED_VALUES = new Set(["必填", "可空", "选填", "条件必填", "条件"]);

function verifyApiEndpoint({ code, evidence, scopeTables }, operationIds, checks) {
  const metaTable = scopeTables.find((table) => (table.rows[0]?.cells.join("|") || "").includes("项目") && (table.rows[0]?.cells.join("|") || "").includes("内容"));
  const meta = new Map(metaTable ? metaTable.rows.slice(1).map((row) => [row.cells[0], decodeCell(row.cells[1] || "")]) : []);
  const url = meta.get("URL") || "";
  const method = (meta.get("Method") || "").toUpperCase();
  const operationId = stripTicks(meta.get("operationId") || "");

  if (!url || !method) checks.push(fail("A03", evidence, `接口 ${code} 触发条件缺 URL/Method`));
  else {
    const prefix = url.match(/^(GET|POST|PUT|DELETE|PATCH)\s+/i);
    const path = prefix ? url.slice(prefix[0].length) : url;
    if (!/^\/[a-z0-9\-/{}_.]*$/i.test(path) || /[A-Z]/.test(path.replace(/\{[^}]+\}/g, ""))) {
      checks.push(fail("A03", evidence, `接口 ${code} URI 不符合小写 kebab 资源风格：${path}`));
    }
    if (!prefix || prefix[1].toUpperCase() !== method) {
      checks.push(fail("A03", evidence, `接口 ${code} URL 动词与 Method(${method}) 不一致`));
    }
    if (!/\/v\d+\//.test(path)) checks.push(skip("D05", `${code} URI 未体现版本段`));
  }

  if (!operationId) checks.push(fail("A02", evidence, `接口 ${code} 缺 operationId`));
  else if (operationIds.has(operationId)) checks.push(fail("A02", evidence, `operationId 重复：${operationId}（${operationIds.get(operationId)}）`));
  else operationIds.set(operationId, evidence);
}

function verifyRequestFields({ base, code, evidence, scopeLines, scopeTables, heading }, checks) {
  const requestHeadingLine = scopeLines.findIndex((line) => /请求报文/.test(line));
  const nextHeading = scopeLines.findIndex((line, i) => i > requestHeadingLine && /^#{1,4}\s/.test(line));
  const fieldTable = requestHeadingLine < 0 ? null : tableAfter(scopeTables, heading.line + requestHeadingLine,
    nextHeading < 0 ? undefined : heading.line + nextHeading + 1);
  if (!fieldTable) {
    checks.push(fail("B03", evidence, `接口 ${code} 缺请求字段表`));
  } else {
    const header = fieldTable.rows[0].cells.map((cell) => cell.replace(/\s/g, ""));
    if (header.length !== 7 || !header[1].includes("字段稳定ID") || !header[4].includes("契约类型") || !header[5].includes("必填")) {
      checks.push(fail("B03", `${base}:${fieldTable.startLine}`, `接口 ${code} 字段表为 ${header.length} 列（要求 7 列标准）`));
    }
    for (const row of fieldTable.rows.slice(1)) {
      const type = decodeCell(row.cells[4] || "");
      if (!API_TYPE_PATTERN.test(type.replace(/\s/g, ""))) {
        checks.push(fail("B04", `${base}:${row.line}`, `${code} 字段 ${row.cells[3] || ""} 使用非契约类型：${type}`));
      }
      const required = (row.cells[5] || "").trim();
      if (!API_REQUIRED_VALUES.has(required)) {
        checks.push(fail("B07", `${base}:${row.line}`, `${code} 字段 ${row.cells[3] || ""} 必填值非法：${required}`));
      }
      const stableId = stripTicks(row.cells[1] || "");
      if (!stableId || !/^[A-Z][A-Z0-9_-]{1,63}$/.test(stableId)) {
        checks.push(fail("B03", `${base}:${row.line}`, `${code} 字段稳定 ID 缺失或非法：${stableId}`));
      }
    }
  }
}

function verifyApiExamples({ scope, code, evidence }, checks) {
  let totalJson = 0;
  for (const block of scope.matchAll(/```json\r?\n([\s\S]*?)```/g)) {
    totalJson += 1;
    try {
      JSON.parse(block[1]);
    } catch (error) {
      checks.push(fail("B06", evidence, `${code} 示例 JSON 解析失败：${error.message.slice(0, 60)}`));
    }
    if (/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(block[1])) {
      checks.push(fail("B10", evidence, `${code} 示例含空格分隔的日期时间，应使用 RFC 3339（T 分隔）`));
    }
  }
  return totalJson;
}

function collectApiErrors({ scopeLines, scopeTables, heading, base }, interfaceErrorCodes) {
  const errorHeadingLine = scopeLines.findIndex((line) => /状态码与错误码|错误码/.test(line));
  if (errorHeadingLine >= 0) {
    const errorTable = scopeTables.find((table) => table.startLine > errorHeadingLine + heading.line && (table.rows[0]?.cells.join("|") || "").includes("错误码"));
    for (const row of errorTable?.rows.slice(1) || []) {
      const errorCode = stripTicks(row.cells[1] || "");
      if (errorCode && errorCode !== "0") interfaceErrorCodes.push({ code: errorCode, evidence: `${base}:${row.line}` });
    }
  }
}

function verifyApiList(listTable, base, codes, selectedFiles, checks) {
  if (!listTable) return checks.push(fail("D02", base, "接口清单缺表格"));
  const header = listTable.rows[0].cells.join("|");
  const requiredKeywords = ["稳定ID", "编码", "类型", "协议", "提供方", "消费方", "关联功能", "字段", "数据落点"];
  const missing = requiredKeywords.filter((keyword) => !header.replace(/\s/g, "").includes(keyword));
  checks.push(missing.length ? fail("D02", `${base}:${listTable.startLine}`, `接口清单缺列：${missing.join("、")}`) : pass("D02", `接口清单 ${listTable.rows.length - 1} 条、10 列齐全`));
  if (selectedFiles) {
    checks.push(skip("D02", "仅检查所选文件；完整目录的清单与详细定义交叉核对未检查"));
  } else {
    const declared = new Set();
    for (const row of listTable.rows.slice(1)) {
      const code = stripTicks(row.cells[1] || "");
      declared.add(code);
      if (code && !codes.has(code)) checks.push(fail("D02", `${base}:${row.line}`, `清单接口 ${code} 无详细定义`));
    }
    for (const code of codes.keys()) {
      if (!declared.has(code)) {
        checks.push(fail("D02", `${codes.get(code)}`, `接口 ${code} 未登记入总览清单`));
      }
    }
  }
}

function verifyApiErrorList(errorTable, base, interfaceErrorCodes, checks) {
  if (!errorTable) return checks.push(fail("D03", base, "错误码清单缺表格"));
  const header = errorTable.rows[0].cells.join("|");
  if (!header.includes("HTTP") || !header.includes("稳定错误标识")) {
    checks.push(fail("D03", `${base}:${errorTable.startLine}`, "错误码清单需含 HTTP 状态与稳定错误标识列"));
  }
  const seen = new Set();
  for (const row of errorTable.rows.slice(1)) {
    const errorCode = stripTicks(row.cells[1] || "");
    if (!errorCode) continue;
    if (seen.has(errorCode)) checks.push(fail("D04", `${base}:${row.line}`, `错误标识重复：${errorCode}`));
    seen.add(errorCode);
  }
  for (const item of interfaceErrorCodes) {
    if (!seen.has(item.code)) checks.push(fail("D03", item.evidence, `接口错误码 ${item.code} 未登记入总览清单`));
  }
}

function sectionTable(doc, heading) {
  if (!heading) return null;
  const next = doc.headings.find(item => item.line > heading.line && item.level <= heading.level);
  return tableAfter(doc.tables, heading.line, next?.line);
}

function verifyApiOverview(doc, codes, interfaceErrorCodes, selectedFiles, checks) {
  const base = path.basename(doc.file);
  const listHeading = doc.headings.find((item) => item.text.includes("接口清单"));
  const errorHeading = doc.headings.find((item) => item.text.includes("错误码清单"));
  checks.push(listHeading && errorHeading ? pass("D01", `${base} 清单与错误码清单齐全`) : fail("D01", `${base}:1`, "总览缺接口清单或错误码清单"));
  if (listHeading) verifyApiList(sectionTable(doc, listHeading), base, codes, selectedFiles, checks);
  if (errorHeading) verifyApiErrorList(sectionTable(doc, errorHeading), base, interfaceErrorCodes, checks);
}

function verifyApiModule(doc, { checks, codes, operationIds, interfaceErrorCodes }) {
  const base = path.basename(doc.file);
  let totalJson = 0;
  const interfaceHeadings = doc.headings.filter((item) => item.level === 3 && /^###\s+([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)\s+\S/.test(`${item.level === 3 ? "### " : ""}${item.text}`) && item.text.match(/^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)\s+/));

  if (!interfaceHeadings.length) checks.push(fail("A01", `${base}:1`, "未找到接口定义标题（### 接口编码 接口名称）；不能把普通 Markdown 当作已验证的接口设计"));

  for (const heading of interfaceHeadings) {
    const code = heading.text.match(/^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)/)[1];
    const next = doc.headings.find((item) => item.line > heading.line && item.level <= 3);
    const scopeLines = doc.lines.slice(heading.line, next ? next.line - 1 : undefined);
    const scope = scopeLines.join("\n");
    const scopeTables = doc.tables.filter(table => table.startLine > heading.line && (!next || table.startLine < next.line));
    const evidence = `${base}:${heading.line}`;

    if (codes.has(code)) checks.push(fail("A01", evidence, `接口编码重复：${code}（${codes.get(code)}）`));
    else codes.set(code, evidence);

    const sections = {
      trigger: /触发条件/.test(scope),
      request: /请求报文/.test(scope),
      response: /应答报文/.test(scope),
      errors: /状态码与错误码|错误码/.test(scope),
    };
    const missing = Object.entries(sections).filter(([, ok]) => !ok).map(([name]) => name);
    checks.push(missing.length ? fail("B02", evidence, `接口 ${code} 缺少：${missing.join("、")}`) : pass("B02", `${code} 四节齐全`));

    const api = { base, code, evidence, scopeLines, scopeTables, heading, scope };
    verifyApiEndpoint(api, operationIds, checks);
    verifyRequestFields(api, checks);
    totalJson += verifyApiExamples(api, checks);
    collectApiErrors(api, interfaceErrorCodes);
  }
  return totalJson;
}

function verifyApiDir(dir, selectedFiles) {
  const files = markdownFiles(dir, selectedFiles);
  const docs = files.map(parseMarkdown);
  const overview = docs.find(doc => /^00-/.test(path.basename(doc.file)));
  const checks = [];
  const codes = new Map();
  const operationIds = new Map();
  const interfaceErrorCodes = [];
  let totalJson = 0;

  for (const doc of docs) {
    if (doc !== overview) totalJson += verifyApiModule(doc, { checks, codes, operationIds, interfaceErrorCodes });
  }
  if (overview) verifyApiOverview(overview, codes, interfaceErrorCodes, selectedFiles, checks);
  else checks.push(skip("D01", "缺少 00-api-overview.md"));

  if (codes.size) {
    const failedRules = new Set(checks.filter((item) => item.status === "fail").map((item) => item.rule));
    if (!failedRules.has("A01")) checks.push(pass("A01", `接口编码 ${codes.size} 个唯一`));
    if (!failedRules.has("A02")) checks.push(pass("A02", `operationId ${operationIds.size} 个唯一`));
    if (!totalJson) checks.push(skip("B06", "未发现 JSON 报文示例，无法检查语法"));
    else if (!failedRules.has("B06")) checks.push(pass("B06", `示例 JSON ${totalJson} 个全部可解析`));
  }

  const hasIntegration = docs.some(doc => doc.lines.some(line => /集成|KIND|消息/.test(line)));
  checks.push(hasIntegration ? skip("B01", "集成接口六项触发表检查待扩展") : check("B01", "not-applicable", "已扫描文档的接口类型", "无系统集成接口"));

  if (fs.existsSync(path.join(dir, "openapi.yaml")) || fs.existsSync(path.join(dir, "openapi.yml"))) {
    checks.push(skip("D08", "存在 openapi.yaml，结构解析待扩展"));
  } else {
    checks.push(skip("D08", "无 openapi.yaml（profile 未要求）"));
  }

  return { ...result("api", dir, checks, files), verificationScope: { kind: selectedFiles ? "selected-files" : "directory", completeDocumentSet: selectedFiles === undefined } };
}

function verifyWbsFile(file) {
  const text = readText(file);
  let model, invalidJson;
  try {
    model = JSON.parse(text);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    invalidJson = fail("WBS01", path.basename(file), "无法解析 WBS 文件，请检查 JSON 格式");
  }
  const { checks, ...details } = invalidJson ? { checks: [invalidJson] } : inspectWbs(model);
  if (checks.some((item) => item.rule === "WBS01" && item.status === "fail")) {
    const seen = new Set(checks.map((item) => item.rule));
    for (const rule of ruleInventory("wbs")) {
      if (rule.kind === "mechanical" && !seen.has(rule.id)) checks.push(skip(rule.id, "WBS01 格式或结构检查失败，未执行此项检查"));
    }
  }
  return { ...details, ...result("wbs", file, checks, [file]) };
}

module.exports = { verifySpecDir, verifyFlowchartFile, verifyDbDir, verifyApiDir, verifyWbsFile, collectCodes, parseDrawio, parseDdl };
