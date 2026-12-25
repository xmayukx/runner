import path from "path";
import { defineConfig } from "vitest/config";

// The tests wipe tables, so they only ever run against a local database.
const url = process.env.TEST_DATABASE_URL;
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  throw new Error("Set TEST_DATABASE_URL to a throwaway database on localhost");
}

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { env: { DATABASE_URL: url }, fileParallelism: false },
});
