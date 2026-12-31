"use strict";
const taskIntent = require("./task-intent.cjs");

// 此发布模块同时供 CLI 和路线评测使用，避免开发脚本产生第二套路由。
function normalize(text) {
  return text.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
}

function containsPhrase(text, phrase) {
  return taskIntent.phraseMatches(text, phrase);
}

function containsCombination(text, combinations = []) {
  const clauses = text.split(/[,，。；;\n]|并且?|同时|以及|然后|另外/u);
  return combinations.some(({ verbs, objects, exclude = [] }) => clauses.some((clause) => !exclude.some((phrase) => containsPhrase(clause, phrase)) && verbs.some((verb) => {
    let offset = -1;
    while ((offset = clause.indexOf(verb, offset + 1)) >= 0) {
      if (!containsPhrase(clause, verb)) continue;
      const before = clause.slice(Math.max(0, offset - 40), offset);
      const after = clause.slice(offset + verb.length, offset + verb.length + 40);
      if (objects.some((object) => containsPhrase(before, object) || containsPhrase(after, object))) return true;
    }
    return false;
  })));
}

function matchesTrigger(skill, text) {
  return skill.triggers.exact.some(item => containsPhrase(text, item)) || containsCombination(text, skill.triggers.combinations);
}

function workflowOwners(text) {
  const owners = new Set();
  const domains = [/需求|说明书/u, /流程|泳道/u, /原型|画面/u, /数据库|数据表/u, /接口|\bapi\b/iu, /词典|术语/u];
  if (/评审|审查|检查|核对|review/iu.test(text) && /一起|跨文档|之间|一致|全套|对照/u.test(text)
      && domains.filter(pattern => pattern.test(text)).length >= 2) owners.add("cross.designReview");
  if (/影响|波及|同步/u.test(text) && /变更|改成|修改|调整|改为|改[^，。；;\n]{0,20}(?:接口|字段|流程|状态)/u.test(text)) owners.add("cross.changeImpact");
  if (/接收|接入|导入|整理|补全/u.test(text) && /文档|详设|word/iu.test(text) && /完整|补充|缺失|差距|旧|既有|这批/u.test(text)) owners.add("doc.intake");
  return owners;
}

function candidateFocus(text, planning) {
  const parts = text.split(/([,，。；;\n]|并且?|同时|然后|另外)/u);
  const design = /生成|编写|绘制|设计(?!方案|文档|说明|规范|标准|模型|结果|图|稿)|画/u;
  // 评审材料是拆解、复核 WBS 的输入，不能把其中的设计文件当成本次输出。
  const production = planning ? new RegExp(design.source + "|编制|制定|拆分|拆解|分解(?!结构)|梳理|拆出|核对|复核|检查|校验|验证|修复|整改|调整|更新", "u") : design;
  const nextAction = new RegExp("^\\s*(?:请|先|帮我)?\\s*(?:" + production.source + ")", "u");
  const source = planning ? /根据|依据|基于|参考|按(?:照)?|从|对照/u : /根据|依据|基于|参考|按(?:照)?/u;
  const input = new RegExp(`(?:${source.source})([^,，。；;\\n]{1,64})`, "gu");
  return parts.map((part, index) => part.replace(input, (whole, reference) => {
    const next = parts[index + 2] || "";
    if (planning && /^[,，]$/u.test(parts[index + 1] || "") && next.search(source) === 0 && production.test(next)) return "";
    const verbs = [...reference.matchAll(new RegExp(production.source, "gu"))];
    if (verbs.length) {
      const at = verbs.at(-1).index;
      const prohibition = reference.slice(0, at).match(/(?:不要|不用|无需|禁止|不得|不可|不能|别|不再|不|do not|don't)\s*$/iu)?.[0] || "";
      return prohibition + reference.slice(at);
    }
    if (/^[,，]$/u.test(parts[index + 1] || "") && nextAction.test(next)) return "";
    return whole;
  })).join("");
}

function detectIntent(prompt, planning = false) {
  const text = normalize(taskIntent.analyzeTask(prompt).activeText);
  // “生成 WBS 并评估人天”仍在起草，单独要求评估原表则保留只读评审。
  const draft = planning && /生成|编制|制定|拆分功能点|拆解开发任务/u.test(text);
  const rules = [
    ["impact", /变更|影响|change impact/],
    ["review", /评审|评分|审查|走查|review|追溯矩阵/],
    ["review", draft ? /评估(?!(?:开发|任务)?(?:人天|工作量))/ : /评估/],
    ["validate", /验证|校验|检查|核对|复核|validate|audit/],
    ...(planning ? [["validate", /验算|\bverify\b/], ["review", /合理|有无遗漏|是否漏/]] : []),
    ["repair", /修复|整改|repair|fix/],
    ["maintain", /维护|登记|统一|对齐|整理|maintain/],
    ...(planning ? [["maintain", /更新|调整/]] : []),
  ];
  return rules.find(([, regex]) => regex.test(text))?.[0] || "create";
}

// 接口是测试对象时，不能仅凭“生成 + 接口”发起接口设计。
// 分句保留独立的设计请求，也允许“设计测试用例管理接口”这样的真实接口任务。
function apiTestOnly(text, focused) {
  if (!/(?:接口|\bapi\b|openapi|swagger)/iu.test(text)) return false;
  const artifact = /(?:测试|回归|验收|冒烟|集成|单元)(?:测试)?用例|(?:回归|接口|单元)测试|测试脚本|test cases?/iu;
  if (!artifact.test(focused)) return false;
  const clauses = text.split(/[,，。；;\n]|并且?|同时|然后|另外|以及/u);
  const design = /(?:设计(?!说明书|方案|文档|稿)|规划|生成|编写|定义|核对|检查|评审|验证|绘制).{0,40}(?:接口|\bapi\b|openapi|swagger|设计说明书|数据库|原型|流程图|wbs)/iu;
  return !clauses.some(clause => {
    const target = artifact.exec(clause);
    if (!target) return design.test(clause);
    const tail = clause.slice(target.index + target[0].length);
    return /^(?:的)?(?:管理|查询|导入|导出|维护|创建|执行|生成)?(?:接口|api|设计说明书|数据库|原型|流程图)/iu.test(tail)
      || /(?:包含|附带|涵盖|支持|带有|带)(?:只读)?$/u.test(clause.slice(0, target.index)) && design.test(clause);
  });
}

function routeFocus(activeText, manifest) {
  const planningSkill = manifest.skills.find(skill => skill.id === "planning.wbs" && skill.status === "released");
  const planning = planningSkill && matchesTrigger(planningSkill, activeText);
  const focused = planning ? candidateFocus(activeText, true) : activeText;
  const planningTarget = planning && matchesTrigger(planningSkill, focused);
  const owners = workflowOwners(planningTarget ? focused : activeText);
  const text = planningTarget ? focused : owners.size ? activeText : candidateFocus(activeText, false);
  return { planningTarget, owners, text };
}

function route(prompt, manifest) {
  const activeText = normalize(taskIntent.analyzeTask(prompt).activeText);
  const weights = manifest.routingPolicy.scoreWeights;
  const { planningTarget, owners, text } = routeFocus(activeText, manifest);
  if (!planningTarget && !owners.size && apiTestOnly(activeText, text)) return { skill: null, intent: detectIntent(text), candidates: [], outsideDomain: "api-test" };
  const ownedSkill = owners.size === 1 ? manifest.skills.find(skill => owners.has(skill.id)) : null;
  const lexicalIntent = detectIntent(text, planningTarget);
  const intent = ownedSkill && !ownedSkill.intents.includes(lexicalIntent) ? ownedSkill.intents[0] : lexicalIntent;
  const independentCreation = /(?:并且?|然后|另外|再|同时)[^，。；;\n]{0,8}(?:设计|生成|绘制|画|编写|创建)/u.test(text);
  const candidates = [];
  for (const skill of manifest.skills.filter((item) => item.status === "released")) {
    const negative = skill.triggers.negative.some((item) => containsPhrase(text, item));
    const exact = owners.has(skill.id) || matchesTrigger(skill, text);
    const context = skill.context.signals.some((item) => containsPhrase(text, item));
    let score = exact ? weights.exact : 0;
    if (skill.intents.includes(intent)) score += weights.intent;
    if (context) score += weights.context;
    if (negative) score += weights.negative;
    if (owners.has(skill.id) && !independentCreation) score += weights.intent;
    candidates.push({ id: skill.id, name: skill.name, description: skill.description || skill.name, score, priority: skill.priority ?? 0, exact, context, negative });
  }
  candidates.sort((a, b) => b.score - a.score || b.priority - a.priority || a.id.localeCompare(b.id, "en"));
  const first = candidates[0];
  const second = candidates[1];
  const winner = first.score >= manifest.routingPolicy.minimumScore && first.score - second.score >= manifest.routingPolicy.minimumMargin ? first.id : null;
  return { skill: winner, intent, candidates };
}


module.exports = { containsPhrase, detectIntent, normalize, route };
