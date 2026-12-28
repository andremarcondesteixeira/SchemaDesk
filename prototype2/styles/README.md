# styles

The stylesheets, in vanilla CSS. Each is linked from `index.html` with a
`<link>` element, and never imported from a script: Vite would put an imported
stylesheet in the page as a `<style>` element, which the page's content
security policy refuses (T-9). Every rule is in a cascade layer (S-CSS-1,
S-CSS-2), and the stylesheets are linked in the order of their layers. Outside
`tokens.css`, a color, a space or a size is always a token (S-CSS-4). Stylelint
(`npm run lint:styles`) refuses an `!important`, and a length or a color written
outside `tokens.css`.

| File | What it holds |
| --- | --- |
| `layers.css` | The order of the six layers, declared once; linked first (S-CSS-1). |
| `reset.css` | The `reset` layer: the browser's defaults that get in the way, such as the margin around the page. |
| `tokens.css` | The `tokens` layer: the custom properties every other layer takes its colors, spaces and sizes from (S-CSS-4), and the faces of the font, imported from `@fontsource/atkinson-hyperlegible` (T-8). |
| `base.css` | The `base` layer: the elements with no class: the body, with the font and the color all the text inherits, and the buttons, which take them too. |
| `layout.css` | The `layout` layer: the page grid (G-1, T-4), with the navigation panel's starting width (G-2), the row of the banner of an unexpected error above the panels (G-90), and the navigation panel as a column. |
| `layer-tabs.css` | The `components` layer of the layer tabs: the row of tabs over its dividing line, and the panel under it. |
| `trees.css` | The `components` layer of the trees: the message a tree shows in place of its tree items, such as the one of an empty tree. |
| `unexpected-errors.css` | The `components` layer of the banner of an unexpected error: the warning in a warm color, with its close button at the end of its line. |
| `states.css` | The `states` layer: how a part of the page looks in a state the user put it in: the ring around what has the keyboard focus, and the selected layer tab. Linked last. |
