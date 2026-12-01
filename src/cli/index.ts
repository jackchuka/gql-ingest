import { createRequire } from "node:module";
import { Command } from "commander";
import { globSync } from "tinyglobby";
import { GQLIngest } from "../lib/gql-ingest";
import { noopLogger } from "../lib/logger";
import { createCliLogger } from "./logger";
import { registerInitCommand } from "./commands/init";
import { registerAddCommand } from "./commands/add";

const GLOB_CHARS = /[*?{}[\]]/;

function resolveEntityFiles(patterns: string[]): string[] {
  const files: string[] = [];
  for (const pattern of patterns) {
    if (GLOB_CHARS.test(pattern)) {
      files.push(...globSync(pattern));
    } else {
      files.push(pattern);
    }
  }
  return [...new Set(files)];
}

// two levels up is the package root from both src/cli and dist/cli
const { version }: { version: string } = createRequire(import.meta.url)("../../package.json");

function parseHeaders(json: string): Record<string, string> | undefined {
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return undefined;
    return Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value)]));
  } catch {
    return undefined;
  }
}

const program = new Command();

program
  .name("gql-ingest")
  .description(
    "A CLI tool for ingesting data from files into a GraphQL API. Supports CSV, JSON, JSONL, and YAML file formats.",
  )
  .version(version)
  .enablePositionalOptions();

// Register scaffolding subcommands
registerInitCommand(program);
registerAddCommand(program);

// Main ingest options on root command
program
  .argument(
    "[entityFiles...]",
    "Entity file paths (JSON files defining data source, mutation, and field mapping)",
  )
  .option("-e, --endpoint <url>", "GraphQL endpoint URL")
  .option(
    "-c, --config <path>",
    "Path to config.yaml for retry, parallelism, and dependency settings",
  )
  .option(
    "-n, --entities <entities>",
    "Comma-separated list of specific entities to process (filters positional entity files by name)",
  )
  .option("-h, --headers <headers>", "JSON string of headers to include in requests")
  .option("-q, --quiet", "Suppress logging output")
  .option("-f, --format <format>", "Override data format detection (csv, json, yaml, jsonl)")
  .action(async (entityFilePatterns: string[], options) => {
    if (!options.endpoint || entityFilePatterns.length === 0) {
      program.help();
      return;
    }

    const logger = options.quiet ? noopLogger : createCliLogger();

    try {
      const entityFiles = resolveEntityFiles(entityFilePatterns);
      if (entityFiles.length === 0) {
        logger.error("No entity files matched the provided patterns");
        process.exit(1);
      }

      const headers = options.headers ? parseHeaders(options.headers) : {};
      if (headers === undefined) {
        logger.error(
          `Invalid --headers: expected a JSON object such as '{"Authorization": "Bearer TOKEN"}'`,
        );
        process.exit(1);
      }

      logger.info("Starting seed data generation...");

      const client = new GQLIngest({
        endpoint: options.endpoint,
        headers: headers,
        logger: logger,
        formatOverride: options.format,
      });

      const entities = options.entities
        ? options.entities.split(",").map((e: string) => e.trim())
        : undefined;

      const result = await client.ingest(entityFiles, {
        config: options.config,
        entities,
      });

      logger.info(client.getMetricsSummary());

      // a run that completed with failed rows or entities is still a failed command
      const failed =
        !result.success || result.metrics.failedOperations > 0 || (result.errors?.length ?? 0) > 0;
      if (failed) {
        process.exit(1);
      }
    } catch (error) {
      logger.error("Error:", error);
      process.exit(1);
    }
  });

program.parse();
