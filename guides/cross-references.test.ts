import { cpSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll } from "vitest";
import { expect, guidePage, test } from "@tailor-platform/e2g/vitest";
import { ENDPOINT, startMockServer, type MockServer } from "./mock-server.ts";

const DEMO = fileURLToPath(new URL("../examples/demo", import.meta.url));
const USER_IDS: Record<string, string> = { Ada: "user-1", Grace: "user-2" };

const page = guidePage("cross-references", {
  title: "Reference another entity",
  description: "Create users first, then items that point at the ids the API gave those users.",
});

let server: MockServer;

beforeAll(async () => {
  server = await startMockServer(({ variables }) => ({
    data:
      "email" in variables
        ? { createUser: { id: USER_IDS[String(variables.name)] } }
        : {
            createItem: {
              id: `item-${String(variables.sku)}`,
              name: variables.name,
              sku: variables.sku,
            },
          },
  }));
});

afterAll(async () => {
  await server.close();
});

test("reference another entity", page, async ({ guide, terminal }) => {
  const { cwd } = terminal.options;
  if (!cwd) throw new Error("the guide terminal has no working directory");
  cpSync(DEMO, cwd, { recursive: true });

  await guide.say(
    "An item belongs to a user, but a user's id only exists once the API has created the user. `outputCapture` keeps the id from each response, and `$ref` reads it when a later entity needs it.",
  );

  await guide.step(
    "In the users entity, capture the id of each created user under the user's name.",
    async () => {
      await guide.command(await terminal.run("cat users/entity.json"));
    },
  );

  await guide.step(
    "In the items entity, map `createdBy` to the id captured for the item's owner.",
    async () => {
      await guide.command(await terminal.run("cat items/entity.json"));
      await guide.command(await terminal.run("cat items/items.csv"));
    },
  );

  await guide.step(
    "In `config.yaml`, make items wait for users. The same file holds retry and parallelism settings.",
    async () => {
      await guide.command(await terminal.run("cat config.yaml"));
    },
  );

  await guide.step("Ingest both entities. Pass the headers your API needs with `-h`.", async () => {
    const result = await terminal.run(
      `gql-ingest -e ${server.url} -c config.yaml -h '{"Authorization": "Bearer YOUR_TOKEN"}' users/entity.json items/entity.json`,
    );
    expect(result.exitCode).toBe(0);
    await guide.command(result, { replace: [[server.url, ENDPOINT]] });

    const items = server.requests.filter(({ variables }) => "createdBy" in variables);
    expect(items.map(({ variables }) => variables)).toEqual([
      { name: "Notebook", sku: "notebook-1", createdBy: "user-1" },
      { name: "Compiler", sku: "compiler-1", createdBy: "user-2" },
    ]);
    expect(
      server.requests.every(({ headers }) => headers.authorization === "Bearer YOUR_TOKEN"),
    ).toBe(true);
  });
});
