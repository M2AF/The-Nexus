# Handoff board — The Nexus
<!-- handoff v1. LIVE STATE ONLY: rewrite in place, keep under ~60 lines.
     History goes in HANDOFF_LOG.md. Machine fields above the first ## are managed by handoff.py. -->

owner: none
task: -
lease_until: -
repo: .
verify: npm run check && npm test
verified: 238497e · 238497e; check pass; 115 pass/1 skip; packaged MCP and fixture launch pass · 2026-12-05T16:47-04:00
head: 238497e (main) dirty 2
updated: 2026-12-05T16:47-04:00 · codex

resources: -

## Now
- Opt-in authenticated loopback MCP implemented (95defd4), documented (238497e). Nexus settings > Nebula assistant > Local assistant controls. Disabled by default.
- Tools: status/search_library/launch_game/set_favorite/rescan. Private account/launch data excluded; existing validated launch service and renderer trust checks retained. Native overlay unchanged.
- npm run check pass; tests 115 pass/1 skip. Source + packaged cross-app UI/MCP/probe game launch pass through Nebula's desktop-tools-check.mjs. Descriptors removed on clean shutdown.
- Canonical win-unpacked, portable and NSIS builds refreshed; installer checksums refreshed. Evidence output/nebula-mcp-*.log and Gemma Harness/output/desktop-tools/{VALIDATION.md,artifacts.json,packaged-ui.json}.

## Next
- Implementation complete. User enables Local assistant controls in Nexus settings.

## Traps
- COMMIT WIP even half-finished: the whole native/overlay source was lost on 2026-11-14 because it was left untracked and another agent's branch/clean removed it. Never leave feature work untracked.
- Rebuilt NexusOverlay.dll is NOT byte-identical across builds (MSVC embeds timestamp/PDB GUID); source is the source of truth. DLL is gitignored at native/overlay/NexusOverlay.dll.
- Never execute the DLL outside an approved test, restore quarantine, add exclusions, or disable protection. Do not change injection method solely to dodge detection.
- output/native-overlay/graphics-result.json + friends-ui.png regenerated 2026-11-14 and DO reflect current source (isolated pass). output/ is gitignored, so evidence is reproducible via the two smoke scripts, not committed.

## Skills
- agent-handoff: board/journal/lease. Claude: C:/Users/balla/.claude/skills/agent-handoff/SKILL.md.
- fullstack-iteration / debugging: native build + JS integration restore and verification.

## Pointers
- Source: native/overlay/{bridge,renderer,test-game}.cpp, shared.h, CMakeLists.txt, vendor/minhook; integration in main.js (~L309), lib/native-overlay.js, app/native-overlay.js.
- Docs: docs/NATIVE-OVERLAY-DEFENDER-SUBMISSION.md, NATIVE-OVERLAY-SECURITY-REVIEW.md, GAME-OVERLAY-ARCHITECTURE.md, OVERLAY.md.
- Evidence: output/native-overlay/{submission-state.json,security-review.json,graphics-result.json,friends-ui.png}. Build: cmake -S native/overlay -B output/native-overlay-build -G "Visual Studio 17 2022" -A x64 && cmake --build ... --target NexusOverlay --config Release.
