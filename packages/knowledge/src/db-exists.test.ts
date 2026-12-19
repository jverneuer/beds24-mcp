/**
 * Contract test for `dbExists()` — it must reflect the real filesystem.
 *
 * `dbExists()` used to call `require("node:fs")`. That is undefined in Node ESM
 * (the published package's target), so the `ReferenceError` was swallowed and
 * `dbExists()` always returned false for Node consumers. Bun defines `require`
 * in ESM, which is why the Bun suite never caught it. This test pins the
 * contract — true exactly when the index file exists — and, with
 * node-esm.test.ts, guards against a regression to a runtime `require`.
 *
 * `paths.ts` reads `BEDS24_DB_PATH` once at import time, so it is set before the
 * dynamic import below.
 */

import { test, expect, describe, afterAll } from "bun:test";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "beds24-dbexists-"));
const dbPath = join(dir, "index.db");
process.env.BEDS24_DB_PATH = dbPath;
const db = await import("./db.js");

afterAll(() => {
	rmSync(dir, { recursive: true, force: true });
});

describe("dbExists — real filesystem contract", () => {
	test("false when the index file is absent", () => {
		expect(db.dbExists()).toBe(false);
	});

	test("true when the index file exists on disk", () => {
		writeFileSync(dbPath, "");
		expect(db.dbExists()).toBe(true);
	});
});
