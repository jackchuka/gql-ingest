import type { Command } from "commander";
import path from "path";
import { input, select } from "@inquirer/prompts";
import { createConsoleLogger, noopLogger } from "../../lib/logger";
import type { DataFormat } from "../templates";
import {
  generateEntityFiles,
  validateEntityName,
  toPascalCase,
  isDataFormat,
  DATA_FORMAT_CHOICES,
  DEFAULT_DATA_FORMAT,
} from "../templates";

const DEFAULT_FIELDS = "id,name";

interface AddOptions {
  path: string;
  format?: string;
  fields?: string;
  mutation?: string;
  interactive: boolean;
  quiet: boolean;
}

export function registerAddCommand(program: Command): void {
  program
    .command("add <entity-name>")
    .description("Add a new entity to the configuration")
    .option("-p, --path <path>", "Config directory path", process.cwd())
    .option("-f, --format <format>", "Data format (csv, json, yaml, jsonl)")
    .option("--fields <fields>", "Comma-separated field names")
    .option("--mutation <name>", "GraphQL mutation name")
    .option("--no-interactive", "Skip prompts, use defaults for values not given as flags")
    .option("-q, --quiet", "Suppress output", false)
    .action(async (entityName: string, options: AddOptions) => {
      const logger = options.quiet ? noopLogger : createConsoleLogger();
      const configPath = path.resolve(options.path);

      try {
        // Validate entity name
        if (!validateEntityName(entityName)) {
          logger.error(
            "Invalid entity name. Use alphanumeric characters, hyphens, and underscores. Must start with a letter.",
          );
          process.exit(1);
        }

        // Determine if interactive mode is available
        const isInteractive = options.interactive && process.stdin.isTTY;

        if (options.format && !isDataFormat(options.format)) {
          logger.error(
            `Invalid format. Must be one of: ${DATA_FORMAT_CHOICES.map((c) => c.value).join(", ")}`,
          );
          process.exit(1);
        }

        // A value given as a flag is used as is; prompts only ask for the rest
        const format: DataFormat =
          options.format && isDataFormat(options.format)
            ? options.format
            : isInteractive
              ? await select({
                  message: "Select data format:",
                  choices: DATA_FORMAT_CHOICES,
                  default: DEFAULT_DATA_FORMAT,
                })
              : DEFAULT_DATA_FORMAT;

        const fieldsInput =
          options.fields ??
          (isInteractive
            ? await input({
                message: "Enter field names (comma-separated):",
                default: DEFAULT_FIELDS,
              })
            : DEFAULT_FIELDS);
        const fields = fieldsInput
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean);

        const defaultMutationName = `Create${toPascalCase(entityName)}`;
        const mutationName =
          options.mutation ||
          (isInteractive
            ? await input({ message: "GraphQL mutation name:", default: defaultMutationName })
            : defaultMutationName);

        // Generate files
        await generateEntityFiles(
          configPath,
          entityName,
          {
            format,
            fields,
            mutationName,
          },
          logger,
        );

        logger.info("");
        logger.info(`Created entity: ${entityName}`);
        logger.info(`  - ${entityName}/${entityName}.${format}`);
        logger.info(`  - ${entityName}/${entityName}.graphql`);
        logger.info(`  - ${entityName}/entity.json`);
      } catch (error) {
        if (error instanceof Error && error.name === "ExitPromptError") {
          // User cancelled the prompt
          process.exit(0);
        }
        logger.error("Error adding entity:", error);
        process.exit(1);
      }
    });
}
