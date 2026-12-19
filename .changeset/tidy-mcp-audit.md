---
"@jverneuer/beds24-knowledge": patch
"@jverneuer/beds24-mcp-server": patch
---

Fix Node-ESM breakage and the interactive setup prompt

- **knowledge**: replace the runtime `require("node:fs")` in `dbExists()` and
  `readText()` with static imports. Node ESM has no `require` global, so
  `dbExists()` swallowed a `ReferenceError` and always returned false (the
  server auto-rebuilt the index on every startup and `status` reported it
  missing), and `buildIndex()` threw `ReferenceError: require is not defined` —
  breaking the published `beds24-mcp-server index` command. Bun defines
  `require` in ESM, which is why the Bun test suite never caught it.
- **server**: `prompt()`/`confirm()` now return Promises. `readline.question`
  invokes its callback asynchronously, so the previous synchronous `return`
  always yielded `null` and silently disabled the interactive harness picker.
