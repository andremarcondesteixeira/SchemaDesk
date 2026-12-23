# Performance over Developer Convenience

> The rule, in the repository owner's words: "Performance is always more
> important than DX/developer convenience"

## What the principle asks

When the fast way and the easy-to-write way differ, the fast way wins. Always.
"It was simpler to write" is never a reason for code that takes more time,
more memory, more network or more battery than it has to.

The rule ranks performance above the developer's convenience. It does not rank
performance above the other principles of this Quality Check: a faster form
that is wrong, unsafe or worse for the user is not what this principle asks
for.

## How to review

For every finding, state the cost in concrete terms: what work is done, how
often it runs (on each key press, on each frame, once for each item, once at
start), and how it grows with the size of the input. A finding that cannot name
its cost is not a finding.

## Report as a violation

- Work that grows faster than it needs to: a search through a list inside a
  loop over the same list, a sort or a full scan repeated where one pass or an
  index would do.
- Work repeated with the same result: the same value computed again on every
  call, every event or every drawing of the screen, when it could be computed
  once or only when its inputs change.
- More work than was asked for: all of something built, read, loaded, copied or
  drawn when only a part is needed or only a part changed.
- Work at the wrong moment: something slow done while the user waits, at start
  when it is needed later, or on each event of a rapid stream (scrolling,
  resizing, pointer movement, typing) with no limit on how often.
- Waste in talking to the platform: a layout measured and changed by turns in a
  loop, the screen redrawn where nothing changed, listeners, timers or
  observers that are never removed, requests made one after another that could
  be made together.
- Memory that is held or copied for no purpose: a large structure duplicated
  where it could be shared, a reference kept after its use is over.
- A heavy dependency, or a large part of one, brought in for something small.

## Do not report

- A difference that cannot matter at the sizes and rates this program really
  has, when the faster form would be no clearer and no simpler. Say what sizes
  you assumed. The owner's rule is about not trading speed for convenience. It
  is not a request to rewrite code that costs nothing.
- Code that runs only in tests or only while building, unless it makes the
  suite or the build noticeably slower.
- A guess. If you believe something is slow and cannot show why from the code,
  say what should be measured, and mark your confidence as unsure.

## What a fix looks like

Give the cost now and the cost after, in the same terms, and show the faster
form. Say plainly what it costs the developer (more code, a cache to keep
right, a structure to maintain), because that cost is the one this principle
says to pay.
