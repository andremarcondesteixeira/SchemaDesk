/**
 * Decides what the "Quality Check after commit" hook answers to Claude Code.
 *
 * Claude Code runs this hook after every successful call of one of its shell
 * tools (Bash or PowerShell) and hands it a description of that call as JSON.
 * When the shell command made a git commit, the hook answers with a notice that
 * Claude Code places in front of the model: the rules of this repository
 * (AGENTS.md) call for a Quality Check when a task is finished, and a commit is
 * where a task is finished, so the notice makes sure a finished task is not
 * overlooked. The hook cannot tell whether the commit finished a task: the
 * notice says so, and leaves that to the model.
 *
 * Everything in this file is a pure function of the text the hook receives, so
 * that all of it can be tested without starting a process. The one file that
 * touches the outside world is `announce-quality-check-rule-after-commit.mjs`.
 *
 * What the hook cannot know: it sees the text of the command, not what git did.
 * A command that only mentions `git commit` (inside a quoted string, for
 * instance) is announced too. For that reason the notice states what was
 * observed and leaves the conclusion to the model, which knows what it ran.
 */

/**
 * One global option of git, as it can stand between `git` and the name of the
 * subcommand: `--no-pager`, `-C some/path`, `-c user.name=someone`. The value
 * that follows an option is optional, may be quoted, and never begins with a
 * dash. That last rule keeps the pattern unambiguous: a word that begins with a
 * dash is always a new option and never the value of the one before it, so the
 * pattern cannot be made to try an exploding number of readings of a long
 * command.
 */
const GIT_GLOBAL_OPTION_PATTERN_SOURCE = String.raw`-\S+(?:\s+(?:"[^"]*"|'[^']*'|[^-\s"']\S*))?`;

/**
 * Matches a call of `git commit` anywhere in the text of a shell command:
 * alone, after other commands (`git add . && git commit -m "..."`), and with
 * global options before the subcommand (`git -C prototype commit`).
 *
 * The characters refused before `git` and after `commit` keep longer words
 * from matching: `legit commit`, `git commit-tree`, `git commit_helper`.
 */
const GIT_COMMIT_INVOCATION_PATTERN = new RegExp(
  String.raw`(?<![\w.-])git(?:\.exe)?\s+(?:${GIT_GLOBAL_OPTION_PATTERN_SOURCE}\s+)*commit(?![\w-])`,
);

/**
 * The notice that Claude Code shows to the model after a commit.
 *
 * It states facts and does not give orders, as the documentation of Claude Code
 * recommends for context added by hooks: text written as a command from the
 * system can be mistaken for an attempt to manipulate the model.
 */
export const QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT = [
  "A shell command that calls `git commit` has just succeeded in this repository.",
  'The rules of this repository (AGENTS.md, section "Quality Check") call for the Quality Check skill to be run when a task is finished, on the commits made since the last Quality Check, before the turn ends.',
  "The skill's instructions are in .agents/skills/quality-check/SKILL.md.",
  "If this commit does not finish a task, no Quality Check is due for it.",
  "If the command did not create a commit, no Quality Check is due for it either.",
].join(" ");

/**
 * How much of an unreadable hook input is quoted in the error that reports it.
 * Enough to recognise what arrived, and short enough to keep the error
 * readable when a whole command output was received by mistake.
 */
const MAXIMUM_LENGTH_OF_QUOTED_HOOK_INPUT = 300;

/**
 * Says whether the text of a shell command calls `git commit`.
 *
 * @param {string} shellCommandText The command exactly as the shell tool received it.
 * @returns {boolean} True when the text contains a call of `git commit`.
 */
export function doesShellCommandCallGitCommit(shellCommandText) {
  return GIT_COMMIT_INVOCATION_PATTERN.test(shellCommandText);
}

/**
 * The result of reading the JSON that Claude Code hands to the hook: either
 * the text of the shell command that ran, or the reason it could not be found.
 *
 * @typedef {{ kind: "shellCommandFound", shellCommandText: string }
 *   | { kind: "hookInputNotUnderstood", explanation: string }} ParsedHookInput
 */

/**
 * Reads the text of the shell command out of the hook input.
 *
 * Claude Code sends `{ "tool_name": "...", "tool_input": { "command": "..." } }`
 * (among other fields) for both of its shell tools. Anything else means that the
 * hook is attached to the wrong tool or that the format has changed, and the
 * explanation says exactly what arrived, so that whoever reads it can tell
 * which.
 *
 * @param {string} standardInputText Everything the hook received on standard input.
 * @returns {ParsedHookInput}
 */
export function parseShellCommandTextFromHookInput(standardInputText) {
  let hookInput;
  try {
    hookInput = JSON.parse(standardInputText);
  } catch (jsonSyntaxError) {
    return {
      kind: "hookInputNotUnderstood",
      explanation:
        `The hook input is not valid JSON (${jsonSyntaxError.message}). ` +
        `It begins with: ${quoteBeginningOfHookInput(standardInputText)}`,
    };
  }

  const shellCommandText = hookInput?.tool_input?.command;
  if (typeof shellCommandText !== "string") {
    return {
      kind: "hookInputNotUnderstood",
      explanation:
        'The hook input has no text at "tool_input.command", which is where Claude Code puts ' +
        "the command of a Bash or PowerShell tool call. " +
        `Found there: ${JSON.stringify(shellCommandText) ?? "nothing"}. ` +
        `The whole input begins with: ${quoteBeginningOfHookInput(standardInputText)}`,
    };
  }

  return { kind: "shellCommandFound", shellCommandText };
}

/**
 * Quotes the beginning of the hook input for an error message, and says so when
 * the rest was left out.
 *
 * @param {string} standardInputText Everything the hook received on standard input.
 * @returns {string} The beginning of the input, as a quoted JSON string.
 */
function quoteBeginningOfHookInput(standardInputText) {
  if (standardInputText.length <= MAXIMUM_LENGTH_OF_QUOTED_HOOK_INPUT) {
    return JSON.stringify(standardInputText);
  }
  const numberOfCharactersLeftOut = standardInputText.length - MAXIMUM_LENGTH_OF_QUOTED_HOOK_INPUT;
  return (
    JSON.stringify(standardInputText.slice(0, MAXIMUM_LENGTH_OF_QUOTED_HOOK_INPUT)) +
    ` (and ${numberOfCharactersLeftOut} more characters)`
  );
}

/**
 * Everything the hook's process does in answer to one tool call: what it writes
 * and the code it exits with.
 *
 * Claude Code reads the three together. Exit code 0 with JSON on standard
 * output is a successful hook whose JSON is acted on. Exit code 0 with nothing
 * written is a hook with nothing to say. Exit code 1 is a hook that failed
 * without blocking anything: Claude Code shows its standard error to the user
 * and carries on.
 *
 * @typedef {{ exitCode: 0 | 1, standardOutputText: string, standardErrorText: string }} HookAnswer
 */

/**
 * Decides the hook's whole answer from the text it received.
 *
 * @param {string} standardInputText Everything the hook received on standard input.
 * @returns {HookAnswer}
 */
export function decideHookAnswer(standardInputText) {
  const parsedHookInput = parseShellCommandTextFromHookInput(standardInputText);

  if (parsedHookInput.kind === "hookInputNotUnderstood") {
    return {
      exitCode: 1,
      standardOutputText: "",
      standardErrorText:
        'The "Quality Check after commit" hook could not tell whether a commit was made, ' +
        `so it announced nothing. ${parsedHookInput.explanation}\n`,
    };
  }

  if (!doesShellCommandCallGitCommit(parsedHookInput.shellCommandText)) {
    return { exitCode: 0, standardOutputText: "", standardErrorText: "" };
  }

  return {
    exitCode: 0,
    standardOutputText: JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT,
      },
    }),
    standardErrorText: "",
  };
}
