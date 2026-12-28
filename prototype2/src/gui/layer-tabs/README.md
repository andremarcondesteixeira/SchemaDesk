# src/gui/layer-tabs

The layer tabs: the row of the two tabs, Schema and Data, at the top of the
navigation panel, and under it the panel of each application layer (G-10 to
G-12). Only the selected layer's panel is shown; the other one stays in the
page, hidden. Their look is in [`../../../styles/layer-tabs.css`](../../../styles/layer-tabs.css),
and the look of the selected tab in [`../../../styles/states.css`](../../../styles/states.css).

| File | What it holds |
| --- | --- |
| `layer-tabs.tsx` | The component: the tabs, with the ARIA roles `tablist`, `tab` and `tabpanel`, Schema selected at start, a click that selects a tab, and each panel labelled by its tab. |
| `layer-tabs.test.tsx` | Its unit tests. |
