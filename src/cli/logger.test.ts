import { afterEach, describe, expect, it, vi } from "vitest";
import { createCliLogger, describeError } from "./logger";

describe("describeError", () => {
  it("uses the messages of a GraphQL error response", () => {
    const error = Object.assign(new Error('long: {"response":{}}'), {
      response: { errors: [{ message: "Email is taken" }, { message: "Name is required" }] },
    });

    expect(describeError(error)).toBe("Email is taken; Name is required");
  });

  it("adds the cause of a network error", () => {
    const error = new Error("fetch failed", { cause: new Error("connect ECONNREFUSED") });

    expect(describeError(error)).toBe("fetch failed: connect ECONNREFUSED");
  });

  it("falls back to the message", () => {
    expect(describeError(new Error("boom"))).toBe("boom");
  });
});

describe("createCliLogger", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints an error as its description and leaves other arguments alone", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const row = { name: "Ada" };

    createCliLogger().error("failed", row, new Error("boom"));

    expect(error).toHaveBeenCalledWith("failed", row, "boom");
  });
});
