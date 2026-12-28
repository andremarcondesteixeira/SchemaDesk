---
code: T03
title: 'The trees of both layers come from storage, and start empty'
kind: feature
test-level: acceptance
status: todo
requirements: [ST-1, ST-2, ST-3, ST-7, ST-9, G-35, A-3, A-4]
---

# T03 The trees of both layers come from storage, and start empty

## What it is for

At start the GUI reads both trees from the storage it is given. The in-memory storage starts with both trees empty, and each panel says that its tree has nothing yet.

## Notes

ST-2 leaves open whether storage keeps whole trees or one change at a time (OQ-4): decide it in T03.02.
