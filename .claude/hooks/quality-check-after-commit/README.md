# The "Quality Check after commit" hook

## What it is for

The rules of this repository ([AGENTS.md](../../../AGENTS.md)) say that an AI
coding agent runs a Quality Check when it finishes a task, on the commits made
since the last Quality Check. A task is finished by a commit, and a rule in a
file can be forgotten in the middle of long work. This hook makes Claude Code
itself notice the commit: right after a shell command that calls `git commit`
has succeeded, it places a notice in front of the model that names the rule and
the skill. The hook cannot tell whether the commit finished a task, so the
notice says that a commit that finishes none needs no Quality Check, and leaves
that to the model.

The hook only reminds. It does not run the Quality Check, and it cannot force
the model to run it. The Quality Check itself is the skill in
[.agents/skills/quality-check/](../../../.agents/skills/quality-check/SKILL.md).

The hook belongs to Claude Code. Other AI coding agents do not run it, and
follow the rule in `AGENTS.md` unaided.

## How it works

`.claude/settings.json` registers the hook for the `PostToolUse` event of the
`Bash` and `PowerShell` tools. After every successful call of one of them,
Claude Code starts `announce-quality-check-rule-after-commit.mjs` with Node.js and
writes a JSON description of the call to its standard input.

| File | What it holds |
| --- | --- |
| `announce-quality-check-rule-after-commit.mjs` | The program Claude Code runs. It reads standard input, asks for the answer, and writes it out. It decides nothing. |
| `quality-check-notice.mjs` | Every decision, as pure functions: how the command is read from the input, whether it calls `git commit`, and what the hook answers. |
| `quality-check-notice.test.mjs` | The tests of both files. |

The hook answers in one of three ways:

| What it received | What it does |
| --- | --- |
| A command that calls `git commit` | Writes the notice as JSON to standard output and exits with 0. Claude Code adds the notice to what the model sees. |
| Any other command | Writes nothing and exits with 0. |
| Something it cannot read as a shell tool call | Writes the reason to standard error and exits with 1. Claude Code shows the reason to the user and carries on. |

## What it does not catch

- **It reads the text of the command, not what git did.** A command that only
  mentions `git commit`, inside a quoted string for instance, is announced as
  well. The notice therefore states what was observed and ends with "If the
  command did not create a commit, no Quality Check is due for it either."
- **It does not know whether the commit finished a task.** The notice comes
  after every commit, and says that one that finishes no task needs no
  Quality Check.
- **Commits made in other ways are not announced**: `git merge`, `git revert`,
  `git cherry-pick`, `git rebase`, a commit made through an alias or a script,
  and a commit the user makes outside Claude Code.
- **A commit in a command that fails as a whole** is not announced, because
  Claude Code runs this hook only after a successful tool call.

In all of these cases the rule in `AGENTS.md` still applies. The hook is a
second safeguard for the common case, not the rule.

## Running the tests

From the root of the repository:

```sh
node --test --experimental-test-coverage .claude/hooks/
```

The tests need nothing but Node.js. The coverage report at the end must show
100% for both program files.

## Changing or switching off the hook

In Claude Code, `/hooks` lists the hooks that are registered. To switch this
one off, remove its entry from `.claude/settings.json`.
