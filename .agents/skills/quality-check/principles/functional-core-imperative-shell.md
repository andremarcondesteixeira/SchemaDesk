# Functional Core, Imperative Shell

> The rule, in the repository owner's words: "the architecture is Functional
> Core, Imperative Shell, using DDD principles and Clean Architecture
> principles."

## What the principle asks

The code that decides is pure, and the code that acts decides nothing.

- **The functional core** holds the domain: its types and every rule. It is
  values in, values out. It does no input or output, holds no promise, reads no
  clock and no random value, mutates nothing, throws nothing, and imports
  nothing from the shell. The same arguments always give the same result, so
  that its tests give it values and check the values it gives back, with no
  fake and no waiting.
- **The imperative shell** is around it, and is thin. For each thing the user
  can do, it reads what is needed, asks the functional core to decide, has the
  outcome stored, and keeps the new state. Its only branches are on the outcome
  the core gave (in prototype 2, on `Ok` and `Err`). Every rule it would need is
  asked of the core.
- **The shell makes the changes of one aggregate one at a time.** It starts a
  change only once the storing of the change before it has resolved, so that
  each change is decided on the state the one before it left, and never on a
  state that is about to be replaced.

In prototype 2, the functional core is the aggregate of each tree, and the
shell of each tree is next to it, in `core/` (specification, section 5: A-7
and A-9).

## Report as a violation

- In the functional core: a `Promise`, `async` or `await`; a call to a
  repository, to storage, to the browser or to the console; `Date`,
  `performance.now()`, `Math.random()` or `crypto`; an import from the shell;
  a `throw`.
- In the functional core: a mutation of anything it was given or of a value
  that outlives the call (an assignment to a property, `push`, `splice`,
  `sort` in place, a `let` that is changed across calls, a module-level
  variable that changes).
- In the shell: a rule of the domain. A condition on what a tree holds, a
  check of a name, a comparison that decides whether a change is allowed, a
  computation of the new state. Anything other than asking the core, acting
  on the outcome it gave, and keeping the new state.
- A decision made after the input or output it depends on, inside the shell,
  that could have been made by the core from values: the shell reads, then
  decides itself what to do with what it read.
- A shell that can start a change of an aggregate while the storing of the
  one before it is still pending, so that two changes are decided on the same
  state.
- A test of the functional core that needs a fake, a mock, a timer or an
  `await`: the core it tests is not pure.

## Do not report

- The shell's own input and output: awaiting the repository, keeping the new
  state, handing back the outcome. That is what the shell is for.
- A local variable that a pure function changes while it builds its result
  and that no caller can see, when an immutable form would be much harder to
  read. Say so as `unsure` only if the mutation can leak.
- Code outside the core (the GUI, storage, the composition root). Its
  architecture is judged by principles 30 and 35, and its errors by
  principle 36.
- A `throw` in the core that is a TypeScript necessity with no other form,
  and that the code explains; report it as `unsure`.

## What a fix looks like

Name the impure thing (quote it) and the module it is in. For an effect in the
functional core, move the effect to the shell and give the core the value the
effect produced, as an argument (the current time, a new id, what was read).
For a rule in the shell, move the rule into the functional core, as a function
that takes values and gives the outcome, and have the shell ask it.
