---
code: T04
title: 'The user adds folders and entries to a tree by naming them'
kind: feature
test-level: acceptance
status: todo
requirements: [A-10, A-11, A-12, A-13, G-20, G-21, G-22, G-23, G-24, G-26, G-27, G-30, G-31, G-60, D-1, D-3, D-4, D-5, D-10, D-11, D-12, D-13, D-16, ST-4, ST-6]
---

# T04 The user adds folders and entries to a tree by naming them

## What it is for

Each layer's "+" buttons add tree items of the kinds that layer holds. The user names the new tree item in an input in the tree. A folder is stored at once; an entry is a draft, open in a tab.

## Notes

Until T05.08, new tree items go into the root folder: the selected tree item does not exist yet.

The GUI state first holds something of substance here, so the rules about it (A-10 to A-13) start applying here. They are rules of design, kept by the Quality Check, not behaviors with a test of their own.
