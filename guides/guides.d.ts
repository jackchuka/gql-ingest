import type { Text } from "@tailor-platform/e2g";

declare module "@tailor-platform/e2g" {
  interface Register {
    locales: "en";
    meta: { title: Text; description: Text };
  }
}
