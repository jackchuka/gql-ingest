import { blocksToMarkdown } from "@tailor-platform/e2g/markdown";
import type { GuideOutput } from "@tailor-platform/e2g/vitest/reporter";

export const output: GuideOutput = {
  path: (page) => `docs/guides/${page.slug}.md`,
  render: (page) =>
    [
      `# ${page.meta.title}`,
      page.meta.description,
      `<!-- Generated from ${page.source}. Edit the test, not this page. -->`,
      blocksToMarkdown(page.blocks),
    ].join("\n\n"),
};
