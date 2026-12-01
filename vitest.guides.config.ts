import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { guideProjects, guidesReporter } from "@tailor-platform/e2g/vitest/reporter";
import { output } from "./guides/output.ts";

export default defineConfig({
  test: {
    include: ["guides/**/*.test.ts"],
    projects: guideProjects(["en"], {
      terminal: {
        path: [fileURLToPath(new URL("guides/bin", import.meta.url))],
        cols: 80,
        rows: 12,
        env: { NO_COLOR: "1" },
        // request timings differ on every run
        replace: [
          [/\b\d+ms\b/g, "12ms"],
          [/\b\d+\.\d+s\b/g, "0.01s"],
        ],
      },
    }),
    reporters: [
      "default",
      guidesReporter({
        output,
        shots: {
          dir: "docs/assets/guides",
          path: (page, name, ext) => `docs/assets/guides/${page.slug}/${name}.${ext}`,
        },
        manifest: "docs/.guides.json",
        prune: true,
      }),
    ],
  },
});
