# Code Is Always Covered by Automated Tests: 100% Coverage Required

> The rule, in the repository owner's words: "Code must always be covered by
> automated tests. 100% coverage required."

## What the principle asks

Every line, every branch and every function of the code is run by an automated
test, and every behaviour is checked by a test that would fail if that
behaviour broke. The required figure is 100%. Anything less is a violation,
however small the gap.

Coverage is necessary and not sufficient: a line that a test runs without
checking its effect is counted as covered and is not tested. This brief asks
for both.

## You are the one reviewer who runs the tests

The other reviewers of the Quality Check only read. You run the project's
automated tests, with coverage measurement. Keep to these limits:

- Find out how the project runs its tests and measures coverage from its own
  files: the project rules, the README files, the build and package
  configuration. Use the project's commands, from the directory they are meant
  to be run from.
- Install nothing, and change no configuration, no source file and no test. If
  coverage cannot be measured with what is installed, that is your first
  finding (see below), and you carry on by reading.
- Record `git status` before you begin, and leave the working tree exactly as
  you found it. Have reports written to a temporary directory outside the
  repository where the tool allows it, and remove whatever your run created
  inside it.
- If the suite cannot be run at all, say exactly what you ran and what came
  back.

## Report as a violation

- **Coverage cannot be measured.** The project has no way to produce a coverage
  figure, or the way it has does not work. Then the 100% requirement cannot be
  shown to hold, and this is a finding whatever else is true. Name what is
  missing.
- **Coverage is below 100%** for any file the change touches: by lines, by
  branches, by functions or by statements. Report every uncovered line and
  every uncovered branch, with its location.
- **The requirement is not enforced.** Nothing makes the project's own test
  command fail when coverage drops below 100%, so the figure can fall without
  anyone noticing.
- **Code excluded from measurement** by configuration or by an ignore comment,
  without a reason written next to the exclusion.
- **A failing test**, or a test that is skipped, disabled or marked as expected
  to fail.
- **A behaviour with no test that checks it.** For each behaviour the change
  adds or alters, find the test that would fail if it broke. If there is none,
  report it, even where the lines count as covered.
- **A test that proves nothing**: it has no assertion, asserts something that is
  always true, checks only that nothing was thrown, repeats the implementation
  to compute what it expects, or replaces so much with test doubles that the
  code under test never really runs.
- **A change to behaviour with no change to any test**, when the existing tests
  still pass. Either they did not cover that behaviour, or it did not change.
  Find out which.
- **A correction of a bug with no test** that fails without the correction.
- **A missing kind of test** that the project requires for this kind of change
  (for example an end-to-end test for something the user can do), when the
  project's rules ask for it.

## Do not report

- Coverage of files the change does not touch, unless what you were asked to
  review is the whole codebase. If the project's overall figure is below 100%,
  state the figure once, as context, and keep your findings to the scope you
  were given.
- The style of the tests, their names or their comments, which other reviewers
  judge.
- A file that holds no executable code (types only, documentation, plain
  configuration).

## What a fix looks like

For an uncovered line or branch: the input or the state that reaches it, and
the test to add, described precisely (what it arranges, what it does, what it
expects). For a test that proves nothing: the assertion it should make. For
missing measurement or enforcement: what the project needs so that the test
command reports coverage and fails below 100%.
