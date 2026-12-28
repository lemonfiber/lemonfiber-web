import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";
import { weighed } from "./scripts/weight.mjs";

/** The messages compiled for the page and for the worker it registers. */
const messages = () =>
  paraglideVitePlugin({
    project: "./project.inlang",
    outdir: "./src/paraglide",
  });

export default defineConfig({
  plugins: [svelte(), messages(), weighed()],

  worker: { plugins: () => [messages()] },

  // Without this, Vite resolves Svelte's server build and mount() throws
  // lifecycle_function_unavailable under Vitest.
  resolve: { conditions: ["browser"] },

  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    sourcemap: false,
    rolldownOptions: { output: { entryFileNames: "assets/[name]-[hash].js" } },
  },

  test: {
    // Testing Library cleans up between tests only when afterEach is global.
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest-setup.ts"],
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,svelte}"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.testing.ts",
        "src/**/*.stories.ts",
        "src/**/*.stories.svelte",
        "src/main.ts",
        "src/waking.ts",
        "src/paraglide/**",
      ],
      reporter: ["text", "lcov"],
      thresholds: {
        lines: 100,
        statements: 100,
        branches: 100,
        functions: 100,
      },
    },
  },
});
