# Local assistant connector

Open Settings and enable **Local assistant controls** under **Nebula assistant**. Disabled by default. Connect from Nebula > clock icon > Desktop tools > Connect Nexus.

Nexus writes `assistant-connector.json` in its user-data directory (normally `%APPDATA%/The Nexus`). Keep this file private: it contains a random bearer token. It is removed on disable or clean shutdown. The endpoint is an ephemeral port bound to `127.0.0.1`, POST `/mcp`, using MCP Streamable HTTP. Browser origins and unauthenticated requests are rejected. No cloud account is involved.

Available tools: `status`, `search_library`, `launch_game`, `set_favorite`, `rescan`. Game results include ID/name/provider/installed/owned/favorite/last launch only. Private account state and launch targets are excluded. Launching calls the same validated service as the launcher UI; renderer IPC trust checks and native overlay protections remain intact.

Nebula handles per-action user approval and GPU memory handoff before a game launch. A successful launch returns directly without another LLM response. Other clients holding the token have the same capabilities, so grant access only to trusted local assistants.

Checks: `npm run check`, `npm test`; focused MCP integration is `node --test test/assistant-connector.test.js`. Packaged cross-app validation lives in Nebula's `desktop-tools-check.mjs` and uses isolated profiles plus a harmless local probe executable, never a real game.
