import { execSync } from "node:child_process";
import { TEST_DATABASE_URL } from "./test-database";

/** Creates a clean schema in the test database once per run. */
export default function setup() {
  execSync("pnpm exec prisma db push --skip-generate --force-reset", {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: "pipe",
  });
}
