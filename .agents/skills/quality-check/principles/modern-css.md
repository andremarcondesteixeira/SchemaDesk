# CSS uses the most modern approach that the latest Chrome, Edge and Firefox support

> The rule, in the repository owner's words: "use the most modern approach
> possible that is supported in the latest versions of Chrome, Edge and
> Firefox."

## Where it applies

The project's own styles: its stylesheets, and anything else that decides how
the page looks or is laid out (a `style` attribute, a class toggled from a
script to do what CSS could do alone, a script that measures or positions
elements). It does not judge the styles of third-party packages.

## What the principle asks

For each thing a stylesheet does, the CSS uses the newest way of doing it that
the latest stable versions of **all three** of Chrome, Edge and Firefox
support, without a flag. Two failures follow from that, and both are
violations:

- **Too old**: an older technique, a workaround or a hack, where all three
  browsers support a modern feature made for the purpose.
- **Too new**: a feature that one of the three does not support yet in its
  latest stable version, or supports only behind a flag or a prefix. The page
  must work in all three, so the right approach is then the newest one they
  all share.

Safari is not one of the three. A feature that Chrome, Edge and Firefox all
support is allowed even when Safari lacks it. A feature that is Baseline
(supported by all the major browsers, Safari included) is supported by the
three.

## Report as a violation

The older technique, where the modern feature in brackets is supported by all
three:

- Layout with floats, `display: table`, inline blocks or absolute positioning
  (Grid and Flexbox), and spacing between items made with margins on the items
  (`gap`).
- A physical property where the logical one says what is meant: `margin-left`,
  `width`, `top` (`margin-inline-start`, `inline-size`, `inset-block-start`),
  and `top`/`right`/`bottom`/`left` set one by one (`inset`).
- A selector made heavier, or repeated, to win the cascade, and any
  `!important` (cascade layers, `:where()`, `:is()`), and a rule repeated for
  each parent where one nested rule would do (CSS nesting).
- A script, or a class set by a script, for what a selector or a query can now
  see: a parent's state (`:has()`), the size of a container (container
  queries), the keyboard focus (`:focus-visible`), the user's preferences
  (`prefers-color-scheme`, `prefers-reduced-motion`).
- A value repeated by hand where a custom property, `calc()`, `clamp()`,
  `min()` or `max()` would state the rule once, and a colour mixed or darkened
  by hand (`color-mix()`, relative colours, `light-dark()`).
- A padding hack for proportions (`aspect-ratio`), `100vh` worked around for
  mobile toolbars (`dvh`, `svh`, `lvh`), a clearfix, a vendor prefix that no
  current version of the three needs.
- A script that animates, measures or positions what CSS can now do itself
  (transitions and animations, `@starting-style`, anchor positioning, the
  popover and dialog styles) when all three support it.

The newer feature that one of the three lacks:

- Any property, value, selector or at-rule that one of Chrome, Edge or Firefox
  does not support in its latest stable version, without a flag. Say which
  browser lacks it.

## Do not report

- A technique that is still the modern way of doing its job.
- An older technique kept because the modern one is missing from one of the
  three browsers. The code should say so in a comment; if it does not, that is
  for the documentation reviewer.
- A choice between two modern features that are both supported, unless one of
  them was made for the purpose and the other is a workaround.
- Styles that are not the project's own, and anything outside the styles.

## Support you are not sure of

The support of the newest features changes with each release. When you report
that a feature is, or is not, supported by all three, say what you know of its
support in each of Chrome, Edge and Firefox. If you cannot be sure of the
latest versions, report the finding as `unsure`, and say what should be
checked (the feature's page on MDN, or its Baseline status).

## What a fix looks like

Name the technique in use, the modern feature that replaces it, and the
support of that feature in Chrome, Edge and Firefox. Show the rule rewritten
with it. For a feature that one browser lacks, name the newest approach that
all three share.
