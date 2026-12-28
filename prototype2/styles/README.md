# styles

The stylesheets, in vanilla CSS. Each is linked from `index.html` with a
`<link>` element, and never imported from a script: Vite would put an imported
stylesheet in the page as a `<style>` element, which the page's content
security policy refuses (T-9). Every rule is in a cascade layer (S-CSS-1,
S-CSS-2).

| File | What it holds |
| --- | --- |
| `layout.css` | The `layout` layer: the page grid (G-1, T-4), with the navigation panel's starting width (G-2). |
