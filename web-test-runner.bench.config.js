import { playwrightLauncher } from "@web/test-runner-playwright";
import baseConfig from "./web-test-runner.config.js";

/**
 * Benchmarks: `npm run bench`
 * Chromium only, one file at a time, so timings aren't skewed by other pages.
 * @type {import("@web/test-runner").TestRunnerConfig}
 */
export default {
  ...baseConfig,
  files: ["./bench/**/*.bench.js"],
  concurrentBrowsers: 1,
  concurrency: 1,
  testFramework: {
    config: {
      ui: "tdd",
      timeout: 120000,
      retries: 0,
    },
  },
  browsers: [playwrightLauncher({ product: "chromium" })],
};
