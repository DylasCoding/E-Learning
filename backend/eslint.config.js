const ts = require("typescript-eslint");
module.exports = [
  ...ts.configs.recommended,
  {
    files: ["test/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
];
