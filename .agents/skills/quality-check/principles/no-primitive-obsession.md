# No Primitive Obsession

> The rule, in the repository owner's words: "NO PRIMITIVE OBSESSION, EVER"

## What the principle asks

A value that means something has a type that says what it means. A bare
`string`, `number` or `boolean` says only how the value is stored, so the
compiler cannot stop a width from being passed where a count was expected, or
an item's identifier where a folder's was.

The owner wrote "EVER". There is no exemption for cost or for convenience:
"it is only used here" and "it is just a string" are not reasons.

## Where it applies: the application's own code, and nowhere else

The owner's rule:

> No primitive obsession applies to the application's own code: don't try to
> fix HTML and CSS and JS, don't try to fix third-party tools.

So the principle judges the TypeScript the project writes for its own
behavior: the application's modules and their types, and the helpers its tests
share. It does not judge:

- **HTML, CSS and JavaScript themselves**: the markup and its attributes, the
  stylesheets and their values, and the platform's own APIs (the DOM, the
  JavaScript built-ins), which take and give primitives by their nature;
- **third-party tools**: the configuration of the build, the tests, the
  linter, TypeScript and npm (`vite.config.ts`, `playwright.config.ts`,
  `tsconfig.json`, `package.json`, the linter's configuration), and the APIs
  of the libraries, which take the primitives their authors chose.

Report none of these, and propose no wrapper type for them. Where the
application's own code holds a meaningful value up to the point where it hands
it to the platform or a tool, judge the application's side only (see the last
item of "Do not report").

## Report as a violation

- An identifier, a name, a key, a path, a URL, a colour, an email address or any
  other text with a meaning or a format, typed as plain text.
- A quantity with a unit or a range (pixels, a percentage, a share, a duration,
  an index into a specific collection, a count of a specific thing, an amount
  of money), typed as a plain number.
- Text that can only be one of a fixed set of values, typed as plain text.
- A boolean that stands for a state or a choice with names of its own, and above
  all a boolean parameter, which reads as `true` or `false` at the place of the
  call and says nothing.
- Two or more primitives that always travel together and are passed separately.
- A function with two or more parameters of the same primitive type that a
  caller could swap without the compiler noticing.
- A number or a piece of text written directly in the code with a meaning it
  does not state.
- Parallel collections that belong together index by index, or a map from plain
  text whose keys are a specific kind of thing.
- A value given a meaningful type at one place and taken out of it, back to a
  primitive, to be passed on.

## Do not report

- A value with no meaning beyond itself in the place it is used: a loop
  counter, a position inside one function, text handed straight to a platform
  call that takes text and which the program attaches no meaning to.
- The inside of the type that wraps the primitive. The primitive has to live
  somewhere, and that is the one place.
- A boundary of a platform or a library that demands the primitive, at the
  moment of the call, when the program's own code holds the meaningful type up
  to that point.

## What a fix looks like

Name the concept the primitive stands for, using the project's own vocabulary,
show the type it should have, and name one concrete mix-up that this type
would make the compiler refuse.
