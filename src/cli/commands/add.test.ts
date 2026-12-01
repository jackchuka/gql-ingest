import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Command } from "commander";
import { input, select } from "@inquirer/prompts";
import { generateEntityFiles } from "../templates";
import { registerAddCommand } from "./add";

vi.mock("@inquirer/prompts", () => ({ input: vi.fn(), select: vi.fn() }));
vi.mock("../templates", async () => ({
  ...(await vi.importActual<typeof import("../templates")>("../templates")),
  generateEntityFiles: vi.fn(),
}));

const run = (...args: string[]) => {
  const program = new Command();
  registerAddCommand(program);
  return program.parseAsync(["add", "users", "-q", ...args], { from: "user" });
};

const generated = () => vi.mocked(generateEntityFiles).mock.calls[0][2];

describe("add", () => {
  const isTTY = process.stdin.isTTY;

  beforeEach(() => {
    process.stdin.isTTY = true;
    vi.mocked(select).mockResolvedValue("yaml");
    vi.mocked(input).mockImplementation(async ({ message }) =>
      message.startsWith("Enter field names") ? "a,b" : "PromptedMutation",
    );
  });

  afterEach(() => {
    process.stdin.isTTY = isTTY;
    vi.clearAllMocks();
  });

  it("does not prompt for values given as flags", async () => {
    await run("-f", "json", "--fields", "id,name,email", "--mutation", "CreateUser");

    expect(select).not.toHaveBeenCalled();
    expect(input).not.toHaveBeenCalled();
    expect(generated()).toEqual({
      format: "json",
      fields: ["id", "name", "email"],
      mutationName: "CreateUser",
    });
  });

  it("prompts only for the values that were not given", async () => {
    await run("-f", "json");

    expect(select).not.toHaveBeenCalled();
    expect(input).toHaveBeenCalledTimes(2);
    expect(generated()).toEqual({
      format: "json",
      fields: ["a", "b"],
      mutationName: "PromptedMutation",
    });
  });

  it("prompts for everything without flags", async () => {
    await run();

    expect(generated()).toEqual({
      format: "yaml",
      fields: ["a", "b"],
      mutationName: "PromptedMutation",
    });
  });

  it("uses defaults for missing values with --no-interactive", async () => {
    await run("--no-interactive", "--fields", "id,title");

    expect(select).not.toHaveBeenCalled();
    expect(input).not.toHaveBeenCalled();
    expect(generated()).toEqual({
      format: "csv",
      fields: ["id", "title"],
      mutationName: "CreateUsers",
    });
  });
});
