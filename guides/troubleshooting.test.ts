import { cpSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll } from "vitest";
import { expect, guidePage, test } from "@tailor-platform/e2g/vitest";
import { ENDPOINT, startMockServer, type MockServer } from "./mock-server.ts";

const DEMO = fileURLToPath(new URL("../examples/demo", import.meta.url));

const page = guidePage("troubleshooting", {
  title: "Troubleshooting",
  description: "What gql-ingest prints when a run fails, and how to fix it.",
});

let server: MockServer;

beforeAll(async () => {
  server = await startMockServer(({ variables }) =>
    variables.name === "Grace"
      ? { data: null, errors: [{ message: "Email is already taken" }] }
      : { data: { createUser: { id: "user-1" } } },
  );
});

afterAll(async () => {
  await server.close();
});

test("troubleshooting", page, async ({ guide, terminal }) => {
  const { cwd } = terminal.options;
  if (!cwd) throw new Error("the guide terminal has no working directory");
  cpSync(DEMO, cwd, { recursive: true });

  const run = async (command: string, exitCode: number) => {
    const result = await terminal.run(`${command}; echo "exit code: $?"`);
    expect(result.output).toContain(`exit code: ${exitCode}`);
    await guide.command(result, { replace: [[server.url, ENDPOINT]] });
  };

  await guide.say(
    "A failed run exits with code 1, so a script or a CI job stops on it. Each section below shows a failure as gql-ingest prints it.",
  );

  await guide.say("## No entity files matched");
  await guide.step("A pattern that matches no file stops the run before any request.", () =>
    run(`gql-ingest -e ${server.url} './entities/*.json'`, 1),
  );
  await guide.say(
    "Pass the path of each `entity.json`, or a pattern that reaches them, such as `'./*/entity.json'`.",
  );

  await guide.say("## Invalid headers");
  await guide.step("`-h` takes a JSON object, not a header line.", () =>
    run(`gql-ingest -e ${server.url} -h 'Authorization: Bearer YOUR_TOKEN' users/entity.json`, 1),
  );
  await guide.say(
    'Write the headers as JSON and quote the whole value: `-h \'{"Authorization": "Bearer YOUR_TOKEN"}\'`.',
  );

  await guide.say("## The API rejects a row");
  await guide.step(
    "A rejected row is printed with the message from the API. The other rows are still ingested, and the summary counts the failures.",
    () => run(`gql-ingest -e ${server.url} users/entity.json`, 1),
  );
  await guide.say(
    "Fix the rows that failed in the data file and run again. The rows that succeeded are sent again too, so use a mutation that tolerates that, or keep only the failed rows in the file.",
  );
});
