"use strict";

const js = require("@eslint/js");

module.exports = [
  {
    ignores: ["node_modules/", "files/", "demo/", "kit-internal/", "spec-gen/", "lib/vendor/"],
  },
  js.configs.recommended,
  {
    files: ["lib/verify.js", "lib/router.js"],
    rules: { complexity: ["error", 20] },
  },
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "commonjs",
      globals: {
        console: "readonly",
        process: "readonly",
        Buffer: "readonly",
        URL: "readonly",
        setTimeout: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
        require: "readonly",
        module: "readonly",
        exports: "readonly",
      },
    },
    rules: {
      "no-console": "off",
    },
  },
];
