<!-- hotsheet:begin section=claude-adapter v=1 -->

## Shared Project Guidance (AGENTS.md)

`AGENTS.md` is the shared source of truth for this repository's engineering rules. Read it completely before making or reviewing changes, and follow it as if its contents appeared here.

- Project workflows are exposed as skills under `.gemini/skills/`. Use a skill when the user names it or the request clearly matches its description.
- The skill adapters load workflow instructions from `.claude/skills/`. Keep project-owned adapter metadata in sync with those workflows. Hot Sheet manages its installed shared skills.
- Claude tool names in shared documents describe capabilities, not required product-specific tools — use this tool's equivalent file-search, shell, editing, or web capability.
- Edit `.rulesync/rules/project-local.md` for Kerf-specific rules and follow the regeneration instructions in `AGENTS.md`. Keep Gemini-specific configuration under `.gemini/`.

<!-- hotsheet:end section=claude-adapter -->
