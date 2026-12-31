"use strict";

// 本包标准是规则名称与清单的唯一来源；任务提示与验证覆盖复用同一解析。
// 带 [M/J] 的清单优先于解释表，避免表格覆盖已声明的机械/语义类别。
function parseStandardRules(text, { includeTables = true } = {}) {
  const rules = new Map();
  const readable = (value, fallback) => value.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").trim() || fallback;
  for (const match of text.matchAll(/^- \[ \]\s+\*{0,2}([A-Z]+-?\d+[a-z]?)\*{0,2}\s*(?:\[([MJ])\])?\s*[.．—-]?\s*(.*?)\s*$/gm)) {
    rules.set(match[1], { id: match[1], kind: match[2] === "M" ? "mechanical" : "semantic", name: readable(match[3], match[1]) });
  }
  if (includeTables) for (const match of text.matchAll(/^\|\s*([A-Z]+-?\d+[a-z]?)\s*\|\s*([^|]+)\|/gm)) {
    if (!rules.has(match[1])) rules.set(match[1], { id: match[1], kind: "semantic", name: readable(match[2], match[1]) });
  }
  return [...rules.values()];
}

// 任务收据只收录正式清单及有明确校验表头的条目。示例表名、GB 创作指导和
// 严重度枚举仍可从规范读取，不能变成校验器从未承诺执行的额外检查。
function parseChecklistRules(text) {
  const checklist = parseStandardRules(text, { includeTables: false });
  const ids = new Set(checklist.map(row => row.id));
  let active = false;
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith("|")) active = false;
    if (/^\|\s*(?:编号|项)\s*\|\s*(?:检查项|校验)\s*\|/.test(line)) active = true;
    if (!active) continue;
    for (const row of parseStandardRules(line)) {
      if (ids.has(row.id)) continue;
      ids.add(row.id);
      checklist.push(row);
    }
  }
  return checklist;
}

module.exports = { parseStandardRules, parseChecklistRules };
