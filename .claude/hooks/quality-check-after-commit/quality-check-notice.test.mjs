/**
 * Tests of the "Quality Check after commit" hook.
 *
 * Run them from the root of the repository with:
 *
 *     node --test --experimental-test-coverage .claude/hooks/
 *
 * The decisions are tested by calling the pure functions directly. The program
 * that Claude Code runs is tested once more as a real process, with a hook
 * input written to its standard input, because that is the only way to know
 * that what it writes and the code it exits with are what Claude Code expects.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, test } from "node:test";
import {
  QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT,
  decideHookAnswer,
  doesShellCommandCallGitCommit,
  parseShellCommandTextFromHookInput,
} from "./quality-check-notice.mjs";

/**
 * Builds the JSON that Claude Code hands to a PostToolUse hook of a shell tool.
 *
 * @param {string} shellCommandText The command that the shell tool ran.
 * @returns {string} The hook input, as the text the hook reads.
 */
function buildHookInputForShellCommand(shellCommandText) {
  return JSON.stringify({
    session_id: "session-of-a-test",
    hook_event_name: "PostToolUse",
    tool_name: "Bash",
    tool_input: { command: shellCommandText },
    tool_response: {},
  });
}

describe("recognising a call of git commit in the text of a shell command", () => {
  const shellCommandsThatCallGitCommit = [
    "git commit",
    'git commit -m "Rename the variable"',
    "git commit --amend --no-edit",
    'git add -A && git commit -m "Add the skill"',
    "cd prototype; git commit -m x",
    'git -C prototype commit -m "x"',
    'git -C "folder with spaces" commit -m x',
    "git -C 'folder with spaces' commit -m x",
    'git -c user.name=someone -c user.email=someone@example.com commit -m "x"',
    "git --no-pager commit -m x",
    "git.exe commit -m x",
    "git\tcommit",
    "git commit -m \"$(cat <<'EOF'\nA message\non two lines\nEOF\n)\"",
  ];

  for (const shellCommandText of shellCommandsThatCallGitCommit) {
    test(`a commit is recognised in: ${JSON.stringify(shellCommandText)}`, () => {
      assert.equal(doesShellCommandCallGitCommit(shellCommandText), true);
    });
  }

  const shellCommandsThatDoNotCallGitCommit = [
    "",
    "git status",
    "git log --oneline -5",
    "git log --grep commit",
    "git show HEAD",
    "git commit-tree abc123",
    "git commit_all",
    "legit commit",
    "digit commit",
    "./tools/my-git commit",
    "npm run commit",
    "git add commit.txt",
    "git --no-pager log",
  ];

  for (const shellCommandText of shellCommandsThatDoNotCallGitCommit) {
    test(`no commit is recognised in: ${JSON.stringify(shellCommandText)}`, () => {
      assert.equal(doesShellCommandCallGitCommit(shellCommandText), false);
    });
  }

  test("a long row of options without a commit is refused quickly", () => {
    const commandWithManyOptions = `git ${"--option ".repeat(5000)}status`;

    const timeBeforeInMilliseconds = performance.now();
    const wasCommitRecognised = doesShellCommandCallGitCommit(commandWithManyOptions);
    const elapsedMilliseconds = performance.now() - timeBeforeInMilliseconds;

    assert.equal(wasCommitRecognised, false);
    assert.ok(
      elapsedMilliseconds < 1000,
      `Recognising took ${elapsedMilliseconds} ms for a command of ${commandWithManyOptions.length} characters; ` +
        "the pattern must stay linear in the length of the command.",
    );
  });
});

describe("reading the shell command out of the hook input", () => {
  test("the command of a shell tool call is found", () => {
    assert.deepEqual(parseShellCommandTextFromHookInput(buildHookInputForShellCommand("git status")), {
      kind: "shellCommandFound",
      shellCommandText: "git status",
    });
  });

  test("input that is not JSON is reported with the parser's message and the input itself", () => {
    const parsedHookInput = parseShellCommandTextFromHookInput("this is not JSON");

    assert.equal(parsedHookInput.kind, "hookInputNotUnderstood");
    assert.match(parsedHookInput.explanation, /^The hook input is not valid JSON \(.+\)\. /);
    assert.match(parsedHookInput.explanation, /It begins with: "this is not JSON"$/);
  });

  test("empty input is reported as invalid JSON", () => {
    const parsedHookInput = parseShellCommandTextFromHookInput("");

    assert.equal(parsedHookInput.kind, "hookInputNotUnderstood");
    assert.match(parsedHookInput.explanation, /It begins with: ""$/);
  });

  test("a long unreadable input is quoted only at its beginning, with the count of what was left out", () => {
    const parsedHookInput = parseShellCommandTextFromHookInput("x".repeat(350));

    assert.equal(parsedHookInput.kind, "hookInputNotUnderstood");
    assert.ok(
      parsedHookInput.explanation.endsWith(`It begins with: "${"x".repeat(300)}" (and 50 more characters)`),
      `The explanation was: ${parsedHookInput.explanation}`,
    );
  });

  test("a tool call without a command is reported with what was found in its place", () => {
    const hookInputOfAnotherTool = JSON.stringify({ tool_name: "Read", tool_input: { file_path: "README.md" } });

    const parsedHookInput = parseShellCommandTextFromHookInput(hookInputOfAnotherTool);

    assert.equal(parsedHookInput.kind, "hookInputNotUnderstood");
    assert.match(parsedHookInput.explanation, /has no text at "tool_input\.command"/);
    assert.match(parsedHookInput.explanation, /Found there: nothing\. /);
    assert.ok(
      parsedHookInput.explanation.endsWith(`The whole input begins with: ${JSON.stringify(hookInputOfAnotherTool)}`),
      `The explanation was: ${parsedHookInput.explanation}`,
    );
  });

  test("a command that is not text is reported with its value", () => {
    const parsedHookInput = parseShellCommandTextFromHookInput(JSON.stringify({ tool_input: { command: 42 } }));

    assert.equal(parsedHookInput.kind, "hookInputNotUnderstood");
    assert.match(parsedHookInput.explanation, /Found there: 42\. /);
  });

  test("JSON that is not an object is reported as having no command", () => {
    const parsedHookInput = parseShellCommandTextFromHookInput("null");

    assert.equal(parsedHookInput.kind, "hookInputNotUnderstood");
    assert.match(parsedHookInput.explanation, /Found there: nothing\. /);
  });
});

describe("deciding the hook's answer", () => {
  test("a commit is announced to the model as context added to the tool call", () => {
    const hookAnswer = decideHookAnswer(buildHookInputForShellCommand('git commit -m "x"'));

    assert.equal(hookAnswer.exitCode, 0);
    assert.equal(hookAnswer.standardErrorText, "");
    assert.deepEqual(JSON.parse(hookAnswer.standardOutputText), {
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT,
      },
    });
  });

  test("the notice names the rule and the place of the skill's instructions", () => {
    assert.match(QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT, /AGENTS\.md/);
    assert.match(QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT, /\.agents\/skills\/quality-check\/SKILL\.md/);
  });

  test("the notice says that a Quality Check is due when the commit finishes a task, and not for every commit", () => {
    assert.match(QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT, /when a task is finished/);
    assert.match(QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT, /If this commit does not finish a task, no Quality Check is due for it\./);
    assert.doesNotMatch(QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT, /every new commit/);
  });

  test("a command without a commit is answered with silence", () => {
    assert.deepEqual(decideHookAnswer(buildHookInputForShellCommand("git status")), {
      exitCode: 0,
      standardOutputText: "",
      standardErrorText: "",
    });
  });

  test("an input that cannot be understood fails without blocking, and says why", () => {
    const hookAnswer = decideHookAnswer("this is not JSON");

    assert.equal(hookAnswer.exitCode, 1);
    assert.equal(hookAnswer.standardOutputText, "");
    assert.match(
      hookAnswer.standardErrorText,
      /^The "Quality Check after commit" hook could not tell whether a commit was made, so it announced nothing\. The hook input is not valid JSON/,
    );
    assert.ok(hookAnswer.standardErrorText.endsWith("\n"), "The error must end its line.");
  });
});

describe("the program that Claude Code runs", () => {
  const pathOfHookProgram = join(import.meta.dirname, "announce-quality-check-rule-after-commit.mjs");

  /**
   * Runs the hook as Claude Code does: as a process of its own, with the hook
   * input on standard input.
   *
   * @param {string} standardInputText What the process receives on standard input.
   * @returns {{ exitCode: number | null, standardOutputText: string, standardErrorText: string }}
   */
  function runHookProgram(standardInputText) {
    const finishedProcess = spawnSync(process.execPath, [pathOfHookProgram], {
      input: standardInputText,
      encoding: "utf8",
    });
    return {
      exitCode: finishedProcess.status,
      standardOutputText: finishedProcess.stdout,
      standardErrorText: finishedProcess.stderr,
    };
  }

  test("after a commit it writes the notice and exits with success", () => {
    const standardInputText = buildHookInputForShellCommand('git add -A && git commit -m "x"');

    assert.deepEqual(runHookProgram(standardInputText), decideHookAnswer(standardInputText));
    assert.equal(
      JSON.parse(runHookProgram(standardInputText).standardOutputText).hookSpecificOutput.additionalContext,
      QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT,
    );
  });

  test("after any other command it writes nothing and exits with success", () => {
    assert.deepEqual(runHookProgram(buildHookInputForShellCommand("npm test")), {
      exitCode: 0,
      standardOutputText: "",
      standardErrorText: "",
    });
  });

  test("on an input it cannot understand it writes the reason to standard error and exits with 1", () => {
    const finishedHook = runHookProgram("this is not JSON");

    assert.equal(finishedHook.exitCode, 1);
    assert.equal(finishedHook.standardOutputText, "");
    assert.match(finishedHook.standardErrorText, /The hook input is not valid JSON/);
  });
});
