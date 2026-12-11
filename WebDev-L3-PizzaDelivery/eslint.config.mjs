import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    ".agents/",
    ".codex/",
    ".playwright-mcp/",
    ".venv/",
    "**/.turbo/",
    "**/build/",
    "**/coverage/",
    "**/dist/",
    "client/playwright-report/",
    "client/public/",
    "client/test-results/",
    "graphify-out/",
  ]),
  {
    files: ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
    extends: [js.configs.recommended],
  },
  {
    files: ["**/*.{ts,cts,mts,tsx}"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["**/*.jsx"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    files: ["client/src/**/*.{js,jsx,ts,tsx}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    files: [
      "eslint.config.mjs",
      "client/*.config.{js,mjs,ts,mts}",
      "client/e2e/**/*.{js,ts}",
      "server/**/*.{js,cjs,mjs,ts,cts,mts}",
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["client/tests/**/*.{js,jsx,ts,tsx}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
);
