"use strict";

const kinds = new Map(
  Object.entries({
    ui: "页面与交互",
    service: "业务服务",
    data: "数据变更",
    integration: "接口联调",
    test: "业务验证",
    review: "评审与复核",
    other: "其他工作",
  }),
);
const text = (v) =>
  typeof v === "string" &&
  v.trim() !== "" &&
  v === v.trim() &&
  !/^(?:待定|待补充|待确认|TBD|TODO|【待补充.*】)$/iu.test(v);
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const unique = (ids) => new Set(ids).size === ids.length;
const ids = (v, empty = false) => Array.isArray(v) && (empty || v.length > 0) && v.every(text) && unique(v);
const entries = (v, empty = false) =>
  Array.isArray(v) &&
  v.every(record) &&
  ids(
    v.map((x) => x.id),
    empty,
  );
const inScope = (f) => ["add", "modify", "reuse"].includes(f.change);
const effort = (n) => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER;
const day = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const ms = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? ms / 86400000 : NaN;
};
const date = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
const round = (v) => Math.round(v * 1e6) / 1e6;
const weekdays = (n) => {
  const weekday = new Date(n * 86400000).getUTCDay();
  return weekday !== 0 && weekday !== 6;
};

function calendarFor({ holidays = [], workingDays = [] }) {
  if (
    ![holidays, workingDays].every((xs) => ids(xs, true) && xs.every((x) => Number.isFinite(day(x)))) ||
    !unique([...holidays, ...workingDays])
  )
    return null;
  const off = holidays.map(day).filter(weekdays);
  const extra = workingDays.map(day).filter((d) => !weekdays(d));
  // Half-open intervals. Whole weeks keep the check independent of the length of a project.
  return (from, to) => {
    const weeks = Math.floor((to - from) / 7);
    let days = weeks * 5;
    for (let i = from + weeks * 7; i < to; i++) if (weekdays(i)) days++;
    return days - off.filter((d) => d >= from && d < to).length + extra.filter((d) => d >= from && d < to).length;
  };
}

// Independent, divisible person-days. Run the earliest deadline first between
// releases/deadlines. Overlap alone does not imply a conflict.
function checkLoad(person, tasks, countDays, issue) {
  const work = tasks.map((t) => ({ id: t.id, a: day(t.start), b: day(t.end) + 1, left: t.estimate.likely }));
  const edges = [...new Set(work.flatMap((t) => [t.a, t.b]))].sort((a, b) => a - b);
  work.sort((a, b) => a.b - b.b);
  for (let i = 1; i < edges.length; i++) {
    const from = edges[i - 1],
      to = edges[i];
    let available = countDays(from, to) * person.capacity;
    const missed = [];
    for (const t of work) {
      if (t.a > from || t.b < to || t.left <= 0) continue;
      const used = Math.min(available, t.left);
      t.left -= used;
      available -= used;
      if (t.b === to && t.left > 1e-9) missed.push(t);
    }
    if (missed.length) {
      const due = date(to - 1);
      const short = round(missed.reduce((s, t) => s + t.left, 0));
      issue(
        10,
        person.id + " / " + missed.map((t) => t.id).join(", "),
        due + " 到期任务缺 " + short + " 人天，调整日期、人员或范围",
      );
    }
  }
}

function validateLinks(tasks, issue) {
  const degree = new Map(),
    edges = new Map(tasks.map((t) => [t.id, []]));
  for (const t of tasks) {
    if (!ids(t.dependsOn, true) || t.dependsOn.some((d) => d === t.id || !edges.has(d))) {
      issue(8, t.id, "前置任务必须存在且不可重复或引用自身");
      return;
    }
    degree.set(t.id, t.dependsOn.length);
    for (const d of t.dependsOn) edges.get(d).push(t.id);
  }
  const ready = tasks.filter((t) => !degree.get(t.id)).map((t) => t.id);
  for (const id of ready)
    for (const next of edges.get(id)) {
      degree.set(next, degree.get(next) - 1);
      if (!degree.get(next)) ready.push(next);
    }
  if (ready.length !== tasks.length) {
    const blocked = tasks.filter((t) => degree.get(t.id)).map((t) => t.id);
    issue(8, blocked.join(", "), "存在循环依赖，所列任务在环上或受其阻塞");
  }
}

function inspectWbs(model) {
  const checks = [],
    errors = new Set();
  function emit(n, status, evidence, message) {
    checks.push({
      rule: "WBS" + String(n).padStart(2, "0"),
      status,
      mechanical: true,
      kind: "mechanical",
      evidence,
      message,
    });
  }
  function issue(n, evidence, message) {
    errors.add(n);
    emit(n, "fail", evidence, message);
  }
  if (
    !record(model) ||
    model.version !== 1 ||
    !text(model.module) ||
    !entries(model.sources) ||
    !entries(model.features) ||
    !entries(model.people, true) ||
    !entries(model.tasks) ||
    (model.calendar !== undefined && !record(model.calendar))
  ) {
    issue(1, "WBS", "检查版本 1、模块名、来源、功能、人员、任务列表与各列表内的唯一 ID");
    return { checks };
  }
  const { sources, features, tasks, people } = model;
  const sourceIds = new Set(sources.map((s) => s.id));
  const caseOwner = new Map(),
    active = new Map(),
    keyOwner = new Map();
  const coverage = new Set(),
    workDone = new Map();
  for (const s of sources) if (!text(s.version) || !text(s.location)) issue(2, s.id, "缺少资料版本或具体位置");
  for (const f of features) {
    if (!text(f.name) || !ids(f.sourceIds) || f.sourceIds.some((id) => !sourceIds.has(id)))
      issue(2, f.id, "功能名称或来源引用缺失、重复或无效");
    if (!inScope(f)) {
      if (
        !["pending", "excluded"].includes(f.change) ||
        !text(f.reason) ||
        (f.change === "pending" && !text(f.owner))
      ) {
        issue(2, f.id, "范围无效，待核项需原因和答复人，排除项需说明理由");
      }
      continue;
    }
    active.set(f.id, f);
    workDone.set(f.id, new Set());
    if (![f.object, f.action, f.result, f.entry].every(text) || !ids(f.roles))
      issue(2, f.id, "补齐业务对象、动作、结果、入口或触发事件及岗位");
    if (f.work !== undefined && (!ids(f.work) || f.work.some((k) => !kinds.has(k))))
      issue(5, f.id, "工作类型为空、重复或未知");
    const key = JSON.stringify(
      [f.object, f.action, f.result].map((x) => (typeof x === "string" ? x.normalize("NFKC").toLowerCase() : "")),
    );
    if (keyOwner.has(key))
      issue(3, f.id, "与 " + keyOwner.get(key) + " 的业务对象、动作和结果重复，检查是否多个入口对应同一功能");
    keyOwner.set(key, f.id);
    if (!entries(f.cases) || !f.cases.some((c) => c.type === "normal")) {
      issue(4, f.id, "需要唯一编号的用例并至少覆盖正常路径");
      continue;
    }
    for (const c of f.cases) {
      if (
        caseOwner.has(c.id) ||
        ![c.given, c.when, c.then].every(text) ||
        !["normal", "exception", "boundary"].includes(c.type)
      )
        issue(4, f.id + " / " + c.id, "用例编号需全局唯一，并写明类型、前置条件、操作和预期结果");
      caseOwner.set(c.id, f.id);
    }
  }
  if (!active.size) issue(2, model.module, "没有可拆分的范围内功能");
  for (const person of people)
    if (!Number.isFinite(person.capacity) || person.capacity <= 0 || person.capacity > 1)
      issue(7, person.id, "每天可用人天应大于 0 且不超过 1");
  const byPerson = new Map(people.map((p) => [p.id, []]));
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const countDays = calendarFor(model.calendar || {});
  if (!countDays) issue(9, "calendar", "非工作日与补班日需为有效日期，不能重复或冲突");
  validateLinks(tasks, issue);
  for (const t of tasks) {
    if (!text(t.title) || !kinds.has(t.kind) || !text(t.acceptance))
      issue(5, t.id, "任务需要标题、已知类型与可核对的完成条件");
    if (
      !ids(t.featureIds) ||
      t.featureIds.some((id) => !active.has(id)) ||
      !ids(t.caseIds) ||
      t.caseIds.some((id) => !t.featureIds.includes(caseOwner.get(id))) ||
      t.featureIds.some((id) => !t.caseIds.some((c) => caseOwner.get(c) === id))
    ) {
      issue(5, t.id, "引用范围内功能和对应的业务用例，共用任务需覆盖每个关联功能");
    } else {
      for (const f of t.featureIds) workDone.get(f).add(t.kind);
      for (const c of t.caseIds) coverage.add(c);
    }
    const e = t.estimate;
    if (
      !record(e) ||
      ![e.low, e.likely, e.high].every(effort) ||
      !(e.low <= e.likely && e.likely <= e.high && e.likely > 0) ||
      !text(e.basis)
    )
      issue(6, t.id, "人天需满足 0 ≤ 低值 ≤ 最可能值 ≤ 高值，最可能值大于 0，并提供估算依据");
    if (!byPerson.has(t.owner)) issue(7, t.id, "负责人未落实到人员清单");
    else byPerson.get(t.owner).push(t);
    const start = day(t.start),
      end = day(t.end);
    if (!(start <= end)) issue(9, t.id, "使用真实的 YYYY-MM-DD 日期，结束不能早于开始");
    if (Array.isArray(t.dependsOn))
      for (const id of t.dependsOn) {
        if (day(byId.get(id)?.end) >= start) issue(9, t.id, "须在前置任务 " + id + " 结束后开工");
      }
    if (t.actual !== undefined && (!effort(t.actual) || (t.actual !== e?.likely && !text(t.varianceReason))))
      issue(11, t.id, "实耗须为非负人天，偏离原估算请注明原因");
  }
  for (const [id, f] of active) {
    const done = workDone.get(id);
    if (!done.size) issue(5, id, "功能没有有效的交付任务");
    if (ids(f.work)) for (const kind of f.work) if (!done.has(kind)) issue(5, id, "缺少已确认的任务类型 " + kind);
  }
  for (const [id, f] of caseOwner) if (!coverage.has(id)) issue(5, f + " / " + id, "用例尚未挂到任务");
  const skipLoad = [6, 7, 9].some((n) => errors.has(n));
  if (!skipLoad) for (const p of people) checkLoad(p, byPerson.get(p.id), countDays, issue);
  for (let n = 1; n <= 11; n++)
    if (!errors.has(n)) {
      if (skipLoad && n === 10) emit(n, "skip", "容量", "需先补全估算、人员和有效日期");
      else emit(n, "pass", model.module, "");
    }
  checks.sort((a, b) => a.rule.localeCompare(b.rule));
  const counts = Object.fromEntries(
    ["add", "modify", "reuse", "pending", "excluded"].map((k) => [k, features.filter((f) => f.change === k).length]),
  );
  const estimates = errors.has(6)
    ? null
    : Object.fromEntries(
        ["low", "likely", "high"].map((k) => [k, round(tasks.reduce((s, t) => s + t.estimate[k], 0))]),
      );
  const done = tasks.filter((t) => effort(t.actual));
  const measured =
    !errors.has(6) && !errors.has(11) && done.length
      ? {
          tasks: done.length,
          actual: round(done.reduce((s, t) => s + t.actual, 0)),
          delta: round(done.reduce((s, t) => s + t.actual - t.estimate.likely, 0)),
        }
      : null;
  return {
    checks,
    metrics: {
      counts,
      developmentPoints: [2, 3].some((n) => errors.has(n)) ? null : counts.add + counts.modify,
      taskCount: tasks.length,
      estimates,
      measured,
    },
  };
}
module.exports = { inspectWbs, kinds, inScope };
