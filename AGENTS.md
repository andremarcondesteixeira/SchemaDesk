# Rules for AI coding agents in this repository

This file is read by every AI coding agent that works here. Claude Code reads it
through `CLAUDE.md`, which imports it.

## Quality Check

The Quality Check is a skill. It reviews code against the 28 design principles
of the repository's owner, with six independent reviewers that verify up to
five principles each, and reports every violation without changing any code. Its instructions are in
[.agents/skills/quality-check/SKILL.md](.agents/skills/quality-check/SKILL.md).

Run the Quality Check:

1. **When the user asks for it.**
2. **After every git commit you make, on that commit.** Make the commit first,
   then run the Quality Check before you end your turn. No commit is exempt:
   not a small one, not one that only touches documentation, and not one that
   applies the corrections of an earlier Quality Check.

To run it, read the skill's `SKILL.md` in full and follow it. If your tool lists
a skill named `quality-check`, invoking that skill does the same.

The Quality Check ends with a report and a question to the user about which
findings to correct. Correct nothing it reports until the user has answered.
