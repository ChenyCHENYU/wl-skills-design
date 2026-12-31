#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const { draft, report } = require("../lib/wbs-output.js");
const [action, flag, file, ...extra] = process.argv.slice(2);
const help =
  "wl-design-wbs draft --file reviewed.json 生成派工草稿 JSON\nwl-design-wbs report --file dispatch.wbs.json 输出 Markdown 核对表\n仅写标准输出，使用 wl-skills-design verify wbs --file dispatch.wbs.json 记录校验。";
if (action === "--help" || action === "-h") console.log(help);
else if (!["draft", "report"].includes(action) || flag !== "--file" || !file || extra.length) {
  console.error(help);
  process.exitCode = 2;
} else {
  try {
    const input = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    console.log(action === "draft" ? JSON.stringify(draft(input), null, 2) : report(input));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
