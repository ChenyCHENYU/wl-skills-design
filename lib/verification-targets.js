"use strict";

const fs = require("node:fs");
const path = require("node:path");
const IGNORED = new Set(["node_modules", ".git", "dist", "build", "target", "coverage", ".wl-skills"]);
const SKILL_DOMAINS = { "requirements.spec": "spec", "requirements.flowchart": "flowchart", "data.database": "db", "api.restful": "api", "planning.wbs": "wbs" };

function isWbsFile(file) {
  return /(?:^|\.)wbs\.json$/i.test(path.basename(file));
}

function walkFiles(dir, predicate) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "en")).flatMap(entry => {
    if (IGNORED.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) { if (predicate(full)) throw new Error(`设计资料符号链接未跟随：${full}`); return []; }
    return entry.isDirectory() ? walkFiles(full, predicate) : predicate(full) ? [full] : [];
  });
}

// Project scope means this package's established design locations, rather than
// editor instructions and dependency examples. Explicit subpaths stay exact.
function domainTargets(root, requested, domain) {
  return (requested.length ? requested : ["."]).map(item => path.resolve(root, item) === path.resolve(root)
    ? domain === "flowchart" ? "docs" : `docs/${domain}` : item);
}

function scopeFileRelevant(root, relative, plan) {
  if (plan.targets.some(target => path.resolve(root, target) === path.resolve(root, relative))) return true;
  const domains = (plan.decision?.selectedSkills || []).map(skill => SKILL_DOMAINS[skill]).filter(Boolean);
  if (!domains.length) return true;
  return domains.some(domain => {
    const relevant = domain === "wbs" ? isWbsFile(relative) : (domain === "flowchart" ? /\.drawio$/i : /\.md$/i).test(relative);
    if (!relevant) return false;
    return domainTargets(root, plan.targets, domain).some(target => {
      const scope = path.relative(root, path.resolve(root, target)).split(path.sep).join("/");
      return relative === scope || relative.startsWith(scope + "/");
    });
  });
}

module.exports = { walkFiles, domainTargets, scopeFileRelevant, isWbsFile };
