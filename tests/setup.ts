import { TEST_DATABASE_URL } from "./test-database";

process.env.DATABASE_URL = TEST_DATABASE_URL;

// jest-dom only applies to the DOM-based tests.
if (typeof document !== "undefined") {
  await import("@testing-library/jest-dom/vitest");
}
