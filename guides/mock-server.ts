import { createServer, type IncomingHttpHeaders } from "node:http";

export interface MockRequest {
  headers: IncomingHttpHeaders;
  variables: Record<string, unknown>;
}

export type MockResponse =
  | { data: Record<string, unknown> }
  | { data: null; errors: { message: string }[] };

export interface MockServer {
  url: string;
  requests: MockRequest[];
  close(): Promise<void>;
}

/** A GraphQL endpoint that answers each request with what `respond` returns and keeps what it received. */
export async function startMockServer(
  respond: (request: MockRequest) => MockResponse,
): Promise<MockServer> {
  const requests: MockRequest[] = [];
  const server = createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => (body += chunk));
    request.on("end", () => {
      const { variables = {} }: { variables?: Record<string, unknown> } = JSON.parse(body);
      const received = { headers: request.headers, variables };
      requests.push(received);
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(respond(received)));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("the mock server is not listening on a port");
  }
  return {
    url: `http://127.0.0.1:${address.port}/graphql`,
    requests,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

export const ENDPOINT = "https://your-api.com/graphql";
