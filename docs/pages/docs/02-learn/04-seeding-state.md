---
title: Seeding State
---

Downflow has a unique feature, _state seeding_.

In short, you can provide one, or many, script tags, and attach them to either your app or a controller. Your application should be able to turn the objects it uses to build pages to seed the initial state of your application.

## A simple example

```html
<script type="application/json" flow-state="$app">
  { "user": { "name": "Konnor" } }
</script>

<p>Hello, <span flow-text="user.name"></span>!</p>
```

Browsers never run a `type="application/json"` script, so this works under a strict Content Security Policy with no `nonce` attribute.

## Where the data goes

The `flow-state` attribute tells downflow which object should receive the JSON.

- `$app`  -> Seeds `application.state`
- `*controller_name` -> the state of the closest parent controller with the given `controller_name`

```html
<div flow-controller="counter">
  <script type="application/json" flow-state="*counter">
    { "count": 5 }
  </script>

  <span flow-text="*counter.count"></span>
</div>
```

For `*<controller_name>`, put the `<script>` **inside** the controller's element.

## Order doesn't matter

The script can come before or after the elements (but does need to be a child in the case of controllers) that use it, and it can arrive later, such as in an htmx swap. Downflow reads every script first, then binds elements. Downflow tracks which scripts have already been seeded, so modifying an existing script will not result in a state update.

```html
<input flow-bind="name" />

<script type="application/json" flow-state="$app">{ "name": "Konnor" }</script>
<!-- The input shows "Konnor", even though the script comes last. -->
```

A controller registered after the page loads still receives its seed.

## State seeding hierarchy

Several things can supply a value. In order of priority:

1. **JSON Script Tag** - This takes precedence over everything.
2. **JavaScript defaults.** - `application.state = { ... }` or a controller's `initialize()`.
3. **The HTML itself.** - application state can be seeded directly from `flow-text` and `flow-bind` elements, and will be explained in the [Seeding From the HTML](#seeding-from-the-html) section.

Keys that your JSON scripts don't seed are ignored. So a controller can say `{ count: 0, label: "clicks" }`, the JSON can say `{ "count": 5 }`, and you end up with `count: 5` and `label: "clicks"`, as it basically does a "deepMerge".

This is true even if you assign `application.state` **after** `start()`. Seeds are applied to the new object.

### Seeding from the HTML

When no JSON supplies a key, these fill it in from what the server rendered:

```html
<input flow-bind="name" value="Konnor" />
<span flow-text="city">Providence</span>
```

`flow-bind` copies the control's value. `flow-text` copies its text, as a string.

For numbers, booleans, arrays or objects, use a JSON script instead.

`<span flow-text="count">5</span>` seeds `"5"`, so `count += 1` gives `"51"`.

`flow-attr` and `flow-prop` never seed. If their key is missing, they leave the HTML alone.

## Multiple scripts

You can use as many scripts as you like. They are merged in document order, and later ones win.

```html
<script type="application/json" flow-state="$app">
  { "user": { "name": "Konnor", "role": "admin" } }
</script>
<script type="application/json" flow-state="$app">
  { "user": { "role": "editor" } }
</script>
<!-- user is { name: "Konnor", role: "editor" } -->
```

Objects merge key by key. Arrays are replaced, not combined.

## Rules

- **Scripts must be inside the `rootElement`.** By default that's the whole page (`document`), `<head>` included.
- **Each script is applied once** to a given state object. Editing a script's text afterwards does nothing, and a re-render won't undo what users have changed.
- **JSON can't replace functions.** If `state.save` is a function, a `"save": "..."` key is ignored.
- **The JSON must be an object.** Anything else logs an error, and the script gets ignored.
- **`$formFields` can't be seeded.** Rendered input values already handle this, so there is really nothing to seed.

## Escaping on the server

A browser ends a script at the first `</script>`, even inside a JSON string. If your data can contain user text, **escape `<`, `>` and `&` as `\u003c`, `\u003e` and `\u0026`** when you write it out. Most frameworks have a helper for this, such as Rails' `json_escape`. Without it, a name like `</script><img onerror=...>` becomes an HTML injection.

## When something is missing

Check these first:

- An unknown `flow-state` value (anything other than `$app` or `*name`) logs a warning.
- Invalid JSON logs `downflow: invalid flow-state` with the script element.
- `*name` with no matching controller does nothing until one appears.
