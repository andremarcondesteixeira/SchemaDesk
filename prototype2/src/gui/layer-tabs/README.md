# src/gui/layer-tabs

The layer tabs: the row of the two tabs, Schema and Data, at the top of the
navigation panel, and under it the panel of each application layer (G-10 to
G-12). Only the selected layer's panel is shown; the other one stays in the
page, hidden. Their look is in [`../../../styles/layer-tabs.css`](../../../styles/layer-tabs.css),
and the look of the selected tab in [`../../../styles/states.css`](../../../styles/states.css).

| File | What it holds |
| --- | --- |
| `application-layers.ts` | The two application layers, in the order of their tabs, and their type as the layer tabs name them. |
| `layer-tabs.tsx` | The component: the tabs, with the ARIA roles `tablist`, `tab` and `tabpanel`, Schema selected at start, a click or a key that selects a tab, and each panel labelled by its tab, holding the content it is given for its layer. A key that selects a tab moves the focus to it, and only the selected tab is a stop of the Tab key. |
| `layer-tabs.test.tsx` | Its unit tests: the start, a click, the one stop of the Tab key, and the content of each panel. |
| `layer-tabs.integration.test.tsx` | Its integration tests with the rule of the keys: a key selects the tab it leads to and moves the focus there, and any other key changes nothing. |
| `the-layer-tab-a-key-leads-to.ts` | The rule of the keys, as a pure function: ArrowRight and ArrowLeft lead to the next and the previous tab, wrapping around, Home and End to the first and the last (G-11). It takes the key press with its modifiers, and a key pressed with Alt, Ctrl, Meta or Shift leads to no tab. |
| `the-layer-tab-a-key-leads-to.test.ts` | Its unit tests. |
