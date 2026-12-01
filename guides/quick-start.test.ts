import { afterAll, beforeAll } from "vitest";
import { expect, guidePage, test } from "@tailor-platform/e2g/vitest";
import { startMockServer, type MockServer } from "./mock-server.ts";

const ENDPOINT = "https://your-api.com/graphql";

const page = guidePage("quick-start", {
  title: "Quick start",
  description: "Scaffold a configuration, add an entity and ingest its data.",
});

let server: MockServer;

beforeAll(async () => {
  server = await startMockServer({ createUsers: { id: "1" } });
});

afterAll(async () => {
  await server.close();
});

test("quick start", page, async ({ guide, terminal }) => {
  await guide.step(
    "Run `gql-ingest init ./my-project` to create a configuration directory, and pick a data format.",
    async () => {
      const session = await terminal.spawn("gql-ingest init ./my-project");
      await session.waitForText("Select data format");
      await guide.screen("init-format", session, {
        alt: "The data format picker of gql-ingest init",
      });
      session.press("Enter");
      expect(await session.waitForExit()).toBe(0);
    },
  );

  await guide.step(
    'Run `gql-ingest add users -p ./my-project -f json --fields "id,name,email"` to add an entity, and confirm the name of its mutation.',
    async () => {
      const session = await terminal.spawn(
        'gql-ingest add users -p ./my-project -f json --fields "id,name,email"',
      );
      await session.waitForText("GraphQL mutation name");
      await guide.screen("add-mutation", session, {
        alt: "gql-ingest add asking for the mutation name",
      });
      session.press("Enter");
      await session.waitForText("Created entity: users");
      expect(await session.waitForExit()).toBe(0);
    },
  );

  await guide.step("Ingest the entity's data into your GraphQL API.", async () => {
    const result = await terminal.run(`gql-ingest -e ${server.url} ./my-project/users/entity.json`);
    expect(result.exitCode).toBe(0);
    await guide.command(result, {
      replace: [
        [server.url, ENDPOINT],
        [/\b\d+ms\b/g, "12ms"],
        [/\b\d+\.\d+s\b/g, "0.01s"],
      ],
    });
  });
});
