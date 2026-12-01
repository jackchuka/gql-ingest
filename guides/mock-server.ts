import { createServer } from "node:http";

export interface MockServer {
  url: string;
  close(): Promise<void>;
}

// answers every mutation with the same record, which is all a guide needs
export async function startMockServer(data: Record<string, unknown>): Promise<MockServer> {
  const server = createServer((request, response) => {
    request.resume();
    request.on("end", () => {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ data }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("the mock server is not listening on a port");
  }
  return {
    url: `http://127.0.0.1:${address.port}/graphql`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
