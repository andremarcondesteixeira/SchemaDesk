---
name: ai-agents-development-methodology
description: The development methodology every AI coding agent follows in this repository. Strict ATDD in nested cycles. Every feature starts with a failing end-to-end acceptance test (Playwright), then failing integration and unit tests, made green from the innermost out. Every test is seen failing first, for the correct reason. Each cycle is a task with a task code, kept in a file of the task board. Coverage is 100%, always. Use it whenever you write, change or fix code, tests, styles or configuration that changes what the software does.
---

# AI agents development methodology (pointer for Claude Code)

The methodology is kept once, for every AI coding agent, in
`.agents/skills/ai-agents-development-methodology/` at the root of this
repository. Claude Code only finds skills under `.claude/skills/`, so this file
exists to lead there. It holds no instructions of its own, so that there is one
text to keep right and not two.

Read `.agents/skills/ai-agents-development-methodology/SKILL.md` now, in full,
and follow it.
