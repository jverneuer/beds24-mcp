/**
 * Node-ESM smoke test for the BUILT package.
 *
 * The repo's own gate runs under Bun, which defines a `require` global in ESM;
 * Node does not. A runtime `require("node:fs")` in the source therefore passed
 * every Bun test yet broke the published package under Node:
 *   - `dbExists()` swallowed the `ReferenceError` and always returned false, so
 *     the server auto-rebuilt the index on every startup and `status` reported
 *     it missing;
 *   - `buildIndex()` threw `ReferenceError: require is not defined`, so the
 *     published `beds24-mcp-server index` command failed outright.
 *
 * This test spawns `node` against the compiled `dist/` and drives both
 * `require`-using paths. It skips when `dist/` is absent (a bare checkout
 * without `bun run build`); CI builds before testing, so it runs there.
 */

import { test, expect } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const distEntry = join(import.meta.dir, "..", "dist", "index.js");
const hasDist = existsSync(distEntry);

test.skipIf(!hasDist)("built package works under Node ESM (no require global)", () => {
	// An empty .md file exercises `readText` (the indexer reads it before
	// chunking) without triggering an embed, so the real model never loads.
	const script = [
		`import { mkdtempSync, writeFileSync } from "node:fs";`,
		`import { tmpdir } from "node:os";`,
		`import { join } from "node:path";`,
		`import { dbExists, buildIndex } from ${JSON.stringify(distEntry)};`,
		`const dir = mkdtempSync(join(tmpdir(), "beds24-node-esm-"));`,
		`writeFileSync(join(dir, "empty.md"), "");`,
		`const res = await buildIndex({ knowledgeDir: dir });`,
		`if (res.files !== 1) { console.error("files=" + res.files); process.exit(3); }`,
		`if (typeof dbExists() !== "boolean") process.exit(4);`,
		`process.exit(0);`,
	].join("\n");

	const res = spawnSync("node", ["--input-type=module", "-e", script], {
		encoding: "utf8",
		env: { ...process.env, BEDS24_DB_PATH: ":memory:" },
	});
	expect(res.status, `node exited ${res.status}\n${res.stderr}`).toBe(0);
});
