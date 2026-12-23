# `src/dom/` — building elements, and updating the page from them

The tools the views and the page rendering service use to work with the page's elements (the DOM).

**Rules of this folder**

- It imports nothing from the other folders. It knows nothing about SchemaDesk: no layer, no tree,
  no state. It could be used as it is for any other page.
- It has no state of its own, apart from three tables about elements: which listeners each element has,
  what stands behind each stand-in element, and which inputs each element of the page was last built
  from (see below). Each forgets an element when nothing else uses it.
- A function that builds returns what it built and changes nothing else. A function that changes
  something returns nothing. No function does both.
- What is exported is read-only: the attribute and listener objects can't be changed by who receives them.

| File | In one sentence |
| --- | --- |
| [`build-elements.ts`](#build-elementsts) | Builds an element in one expression, with its event listeners, or describes one that is only built when it has to be. |
| [`update-element-in-page.ts`](#update-element-in-pagets) | Makes an element of the page match a freshly built one, changing only what differs. |
| [`keyboard-events.ts`](#keyboard-eventsts) | Reads which key a keyboard event is about. |
| `update-element-in-page.test.ts` | The tests of the first two files, on jsdom's simulated page. `keyboard-events.ts` is tested through the views that use it, in `src/start-application.test.ts`. |

---

## `build-elements.ts`

### Building

```ts
htmlElement('button', { type: 'button', class: 'primary' }, 'Save')
// builds   <button type="button" class="primary">Save</button>
```

| Export | What it is |
| --- | --- |
| `htmlElement(tagName, attributes?, ...children)` | Builds an HTML element with its attributes and its children. |
| `svgElement(tagName, attributes?, ...children)` | The same for an SVG element. (SVG elements must be created in another way, or the browser does not draw them.) |
| `ElementAttributes` | The attributes: names and values. A value of `false`, `null` or `undefined` leaves the attribute out. |
| `setAttributeOfElement(element, attributeName, attributeValue)` | Gives one attribute a value. It is `setAttribute`, except for `style`: see below. |
| `ElementChild` | A child: an element, a string (which becomes text), or `false`, `null` or `undefined`, which are left out. An array given as a child is flattened, so the result of `someList.map(...)` can be passed as one child. |
| `joinClassNames(...classNames)` | Joins the class names that apply into one `class` value, leaving out the ones that are `false`. When none applies it returns `false`, so the attribute is left out. |

Leaving out what is `false` is what lets a view write a condition right where the thing is built:

```ts
htmlElement('li', { 'aria-expanded': isFolder(treeItem) && String(treeItem.isExpanded) },
    isFolder(treeItem) && iconView('chevron'))
```

**The `style` attribute is written through the element's `style` object**, not with `setAttribute`. The
page's Content-Security-Policy (in `prototype.html`) forbids styles written in attributes, and the browser
applies that to `setAttribute('style', …)` too. A style set through `element.style` is the code's own
doing and is allowed. The element ends up with the same `style` attribute either way.

### Event listeners

```ts
htmlElementWithEventListeners('input', { type: 'text' }, {
    keydown: event => submit(event.currentTarget.value),   // currentTarget is an HTMLInputElement
})
```

| Export | What it does |
| --- | --- |
| `htmlElementWithEventListeners(tagName, attributes, eventListeners, ...children)` | Builds an element that reacts to events: `htmlElement`, with the listeners (`{ click: …, keydown: … }`) given between the attributes and the children. |
| `EventListenersOf<SomeElement>` | The type of that object: for each type of event, the function to call. In each listener, `event.currentTarget` has the type of the element being built, so a listener reads the element it is on with no check and no cast. |
| `getEventListeners(element)` | The listeners that were given to an element. |
| `replaceEventListeners(element, newEventListeners)` | Replaces all the listeners of an element by others. |

**Why listeners are not attached with `addEventListener` directly.** Elements stay in the page from one
drawing to the next, but their listeners must not: each was written by a view for one particular state.
The browser gives no way to list or remove the listeners already on an element. So the listeners of
every element are kept in a table, and each element gets one real listener per type of event, which
looks up in the table what to do right now. `updateElementInPage` can then hand the listeners of a
freshly built element to the element in the page that it stands for.

**A listener therefore never refers to the element it was built with**: that element is only a
description, and the listener ends up on the element of the page. It reads `event.currentTarget`.

### Elements built only when their inputs change

```ts
htmlElementBuiltOnlyWhenInputsChange('main', 'Main-Panel', [treeItemsById, dispatchAction],
    () => htmlElement('main', { id: 'Main-Panel' }, /* ...the whole panel... */))
```

| Export | What it does |
| --- | --- |
| `htmlElementBuiltOnlyWhenInputsChange(tagName, id, inputs, buildElement)` | Describes a part of the page without building it. Returns a **stand-in**: an empty element with the tag and the id of the real one. |
| `ElementToBuildWhenInputsChange` | What stands behind a stand-in: `inputs` and `buildElement`. |
| `getElementToBuildWhenInputsChange(element)` | What stands behind an element, or `undefined` if it is not a stand-in. |

**Why.** The views describe the whole page after every change of the state, and most of the page does
not depend on what changed: a tree does not depend on the width of the panels. Building such a part
again and comparing it with the page is work whose result is known in advance.

**How.** When `updateElementInPage` meets a stand-in, it compares its `inputs` with the inputs that the
element in the page was last built from. If each is the very same value (`Object.is`), the element in
the page is left alone with everything in it. If not, `buildElement` is called and the page is brought
up to date with what it returns.

**What the caller must see to:** `inputs` holds everything that `buildElement` reads, the function that
dispatches included; and `buildElement` returns an element with the same tag and the same id as the
stand-in (it is checked, and an error names the element when it does not).

---

## `update-element-in-page.ts`

`updateElementInPage(elementInPage, wantedElement)` changes an element that is in the page until it is
the same as a freshly built one: same attributes, same listeners, same children, at every depth.

**Why it exists.** The views build the whole page again every time the state changes. Replacing the old
elements by the new ones would lose everything that lives in the elements and not in the state: the
keyboard focus, the text being typed, the scroll position, a drag in progress. So the old elements stay,
and only what differs is changed. (The technique is often called "patching" or "DOM diffing".)

**How an element in the page is matched with a wanted one:**

- If the wanted element has an `id`: with the child in the page that has the same id and the same tag,
  wherever it is among its siblings.
- If it has no `id`: with the child at the same position, if that child has the same tag and no id.

An element that is matched is kept and brought up to date. One that is not is built anew, and whatever
the old one held is lost.

**The rule this gives the views: an element that comes and goes among elements that stay needs an `id`,
and so do the children of a list that reorders.** The tree items and the tabs have one. So does
a message that appears above a list for a moment: without an id, when it goes away, the list that
followed would be compared with the message (same position, another tag), not matched, and built again
from nothing.

The wanted element is used up: its new children are moved into the page, so it must not be used again.

**A wanted element that is a stand-in** (see
[above](#elements-built-only-when-their-inputs-change)) is only built when its inputs are not the very
same as those the element in the page was built from. The updater remembers, for each such element of
the page, the inputs it was last built from.

**What a change of the state costs.** Only the parts whose inputs changed are built and compared. A move
of the resize handle builds neither tree nor the main panel.

---

## `keyboard-events.ts`

`getKeyPressedWithoutModifiers(event)` returns the key that was pressed (`'ArrowDown'`, `'Enter'`, ...),
or `undefined` if it was pressed together with Ctrl, Alt or the Meta key.

Those combinations belong to the browser and to the operating system (Alt+ArrowLeft goes back a page).
The application's own keys must not take them over. So the listeners for the keys that move around
(in a tree, in a row of tabs, on the resize handle) read the key through this function, and do nothing
when they get `undefined`.

The name input does not use it: there, Enter and Escape mean the same whatever else is held.
