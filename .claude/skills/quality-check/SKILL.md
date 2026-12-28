---
name: quality-check
description: Quality Check. Reviews code against the repository owner's design principles, with seven independent reviewers that verify up to five principles each, and reports every violation without changing any code. Use it when the user asks for a quality check, and when a task is finished, on the commits made since the last Quality Check.
---

# Quality Check (pointer for Claude Code)

The Quality Check is kept once, for every AI coding agent, in
`.agents/skills/quality-check/` at the root of this repository. Claude Code only
finds skills under `.claude/skills/`, so this file exists to lead there. It
holds no instructions of its own, so that there is one text to keep right and
not two.

Read `.agents/skills/quality-check/SKILL.md` now, in full, and follow it. The
briefs it refers to are in `.agents/skills/quality-check/principles/`.
