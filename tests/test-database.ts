import path from "node:path";

/** Every test run targets a dedicated SQLite file, never the dev database. */
export const TEST_DATABASE_URL = `file:${path.resolve(
  __dirname,
  "../prisma/test.db",
)}`;
