import js from "@eslint/js";
import globals from "globals";
import svelte from "eslint-plugin-svelte";
import svelteParser from "svelte-eslint-parser";
import tseslint from "typescript-eslint";
import wireSwitch, {
  choiceSaysBoth,
  lookupMayMiss,
} from "./scripts/wire-switch.mjs";

export default tseslint.config(
  {
    ignores: [
      "dist/",
      "coverage/",
      "storybook-static/",
      ".svelte-check/",
      "playwright-report/",
      "test-results/",
      "src/generated/**",
      "src/paraglide/**",
      "eslint.config.js",
      "svelte.config.js",
      ".dependency-cruiser.cjs",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  ...svelte.configs["flat/recommended"],

  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      wire: {
        rules: {
          "switch-has-default": wireSwitch,
          "lookup-may-miss": lookupMayMiss,
          "choice-says-both": choiceSaysBoth,
        },
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-unnecessary-condition": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
      "wire/switch-has-default": "error",
      "wire/choice-says-both": "error",
      // A refusal code is read only once the SDK has checked it is one the
      // contract lists, and the console names its own reads and actions.
      "wire/lookup-may-miss": [
        "error",
        { spoken: ["RefusalCode", "ReadName", "ActionName"] },
      ],
    },
  },

  {
    files: ["**/*.svelte"],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tseslint.parser,
        projectService: true,
        extraFileExtensions: [".svelte"],
      },
    },
  },

  // A module holding runes is read by the Svelte parser, which hands its
  // TypeScript on to the TypeScript one.
  {
    files: ["**/*.svelte.ts"],
    languageOptions: {
      parser: svelteParser,
      parserOptions: { parser: tseslint.parser, projectService: true },
    },
  },

  {
    files: ["**/*.test.ts", "**/*.testing.ts", "e2e/**/*.ts"],
    rules: { "@typescript-eslint/no-unsafe-assignment": "off" },
  },

  {
    files: ["scripts/**/*.mjs", "*.config.js"],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      globals: { ...globals.node },
      // The gate's own tooling is not part of the app's TypeScript project, so
      // it is parsed without one rather than added to it.
      parserOptions: { projectService: false, project: false },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      "no-console": "off",
    },
  },
);
