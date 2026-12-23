/**
 * The program that Claude Code runs as the "Quality Check after commit" hook.
 *
 * It is registered in `.claude/settings.json` for the PostToolUse event of the
 * Bash and PowerShell tools. Claude Code writes a JSON description of the tool
 * call to this program's standard input, and reads its standard output, its
 * standard error and its exit code.
 *
 * This file only moves text between the process and the decision: it reads
 * standard input, asks `decideHookAnswer` what to answer, and writes that
 * answer out. Every decision is made in `quality-check-notice.mjs`.
 */

import { readFileSync } from "node:fs";
import { decideHookAnswer } from "./quality-check-notice.mjs";

/** The file descriptor on which every process receives its standard input. */
const STANDARD_INPUT_FILE_DESCRIPTOR = 0;

const hookAnswer = decideHookAnswer(readFileSync(STANDARD_INPUT_FILE_DESCRIPTOR, "utf8"));

process.stdout.write(hookAnswer.standardOutputText);
process.stderr.write(hookAnswer.standardErrorText);
process.exitCode = hookAnswer.exitCode;
