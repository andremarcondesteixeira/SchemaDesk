# S from SOLID: the Single Responsibility Principle

> The rule, in the repository owner's words: "S from SOLID principles"

## What the principle asks

Every unit of code (a function, a class, a module, a file, a folder) has one
reason to change. A responsibility is a reason to change, which means a group of
people or a kind of decision that can ask for the change, not a count of lines
or of functions.

## Report as a violation

- A unit that would have to change for two unrelated reasons: it both decides a
  rule and draws the result, both reads from the outside world and computes,
  both parses and stores, both formats text and chooses what to say.
- A name that needs "and", "or", "manager", "helper", "utils", "misc" or
  "common" to cover what the unit does.
- A change that adds an unrelated job to an existing unit because that unit was
  already open, when the job belongs somewhere else or in a new unit.
- Code placed in the wrong part of the project's architecture. Read the
  project's rules and the README of each folder involved: when the project
  defines what each folder is for, code that does another folder's job is a
  violation of this principle.
- A function whose body falls into sections that share no data with each other.
- A test file that tests several unrelated units.

## Do not report

- A unit that is long but does one job.
- An entry point whose single job is to connect the other parts.
- A split you would propose only by counting lines. Name the two reasons to
  change, and who or what would ask for each one. If you cannot, there is no
  violation.

## What a fix looks like

State the two (or more) reasons to change, say which lines serve which, and say
where each part should live, using the names and folders the project already
has.
