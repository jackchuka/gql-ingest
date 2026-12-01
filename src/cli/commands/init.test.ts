import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Command } from "commander";
import { select } from "@inquirer/prompts";
import { generateExampleEntity } from "../templates";
import { registerInitCommand } from "./init";

vi.mock("@inquirer/prompts", () => ({ select: vi.fn() }));
vi.mock("../templates", async () => ({
  ...(await vi.importActual<typeof import("../templates")>("../templates")),
  ensureDirectories: vi.fn(),
  generateConfigYaml: vi.fn(),
  generateExampleEntity: vi.fn(),
}));

const run = (...args: string[]) => {
  const program = new Command();
  registerInitCommand(program);
  return program.parseAsync(["init", "./project", "-q", ...args], { from: "user" });
};

const format = () => vi.mocked(generateExampleEntity).mock.calls[0][3];

describe("init", () => {
  const isTTY = process.stdin.isTTY;

  beforeEach(() => {
    process.stdin.isTTY = true;
    vi.mocked(select).mockResolvedValue("yaml");
  });

  afterEach(() => {
    process.stdin.isTTY = isTTY;
    vi.clearAllMocks();
  });

  it("does not prompt when --format is given", async () => {
    await run("--format", "json");

    expect(select).not.toHaveBeenCalled();
    expect(format()).toBe("json");
  });

  it("prompts for the format without the flag", async () => {
    await run();

    expect(select).toHaveBeenCalledTimes(1);
    expect(format()).toBe("yaml");
  });

  it("uses the default format with --no-interactive", async () => {
    await run("--no-interactive");

    expect(select).not.toHaveBeenCalled();
    expect(format()).toBe("csv");
  });
});
