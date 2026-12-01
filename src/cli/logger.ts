import type { Logger } from "../lib/logger";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function graphqlMessages(error: Error): string[] {
  const response: unknown = "response" in error ? error.response : undefined;
  if (!isRecord(response) || !Array.isArray(response.errors)) return [];
  return response.errors.flatMap((item: unknown) =>
    isRecord(item) && typeof item.message === "string" ? [item.message] : [],
  );
}

/** One line a person can act on, in place of a stack trace. */
export function describeError(error: Error): string {
  const messages = graphqlMessages(error);
  if (messages.length > 0) return messages.join("; ");
  return error.cause instanceof Error
    ? `${error.message}: ${describeError(error.cause)}`
    : error.message;
}

const plain = (args: unknown[]) =>
  args.map((arg) => (arg instanceof Error ? describeError(arg) : arg));

/** A console logger that prints errors as their description. */
export function createCliLogger(): Logger {
  return {
    debug: (message, ...args) => console.debug(message, ...plain(args)),
    info: (message, ...args) => console.info(message, ...plain(args)),
    warn: (message, ...args) => console.warn(message, ...plain(args)),
    error: (message, ...args) => console.error(message, ...plain(args)),
  };
}
