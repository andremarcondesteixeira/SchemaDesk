# Security over Developer Convenience

> The rule, in the repository owner's words: "Security is always more important
> than DX/developer convenience"

## What the principle asks

When the safe way and the easy way differ, the safe way wins. Always. Nothing is
left open because closing it took more work, and "this is only a prototype",
"nobody will send that" or "it is behind a login" are not reasons.

## How to review

Find every place where the change handles something it does not control: what a
user types or drops in, a file, storage, a URL, the network, another program, a
dependency. Follow each such value to where it is used. Every finding names
where the untrusted value comes in, where it does harm, and what an attacker
gains.

## Report as a violation

- Untrusted data used as code or as markup: text placed into a page as HTML, an
  attribute, a URL, a style or a script; text built into a query, a command, a
  path, a pattern or a format string; data passed to anything that evaluates
  it.
- Untrusted data trusted for its shape: a parsed document used without checking
  what it contains, an object merged into another key by key, a size, a count
  or an index taken from outside and used without a limit.
- A secret in the wrong place: a key, a token, a password or personal data
  written in the source, in a committed file, in a log, in an error message, in
  a URL, or in storage that other code can read.
- A check made in the wrong place or not at all: a permission decided only where
  the user could change the decision, an identity taken on the word of the
  caller, a check that can be skipped by taking another route.
- A protection switched off or weakened to get something working: a disabled
  check of certificates or origins, a content policy loosened, a safe default
  overridden, escaping turned off.
- A resource an outsider can exhaust: unbounded input, unbounded growth, a
  pattern whose matching time explodes on crafted text.
- A dependency that is new, unpinned, unmaintained, fetched at run time from
  somewhere else, or far larger in reach than its use, and any script that
  downloads and runs code.
- Randomness, hashing or encryption used for protection and not suited to it,
  or written by hand.
- Information given away: internal details in what an outsider sees, a
  difference in response that reveals whether something exists.

## Do not report

- A theoretical weakness with no path from an untrusted source to the place of
  harm. Trace the path, or do not report it.
- A value the program itself produced and that no outsider can influence,
  treated as trusted. Check that no outsider really can.
- The wording of error messages in general, which the "Errors" reviewer
  reports. Report here only what an error gives away.

Security has no NOT APPLICABLE by default: a change with no visible untrusted
input can still add a dependency, a secret or a weakened setting. Give the
verdict NOT APPLICABLE only after checking for those.

## What a fix looks like

State the source, the place of harm and the gain for an attacker, and show the
safe form: the escaping, the parsing, the limit, the check or the removal. Say
plainly what it costs the developer, because that cost is the one this
principle says to pay.
