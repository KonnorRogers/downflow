---
---

## flow-text

Sets an element's `textContent`.

```html
<span flow-text="count">0</span>
```

### Filters

`flow-text` (and only `flow-text`) can pipe its value through a named filter before it hits the page. See [Filters]({{ "/docs/learn/filters/" | url }}).

```html
<script type="module">
    import { Application } from "downflow"
    const application = Application.start()
    application.state = {
        name: "Moto"
    }
    application.filters = {
        displayName (value) {
            return `Hello, ${value}`
        }
    }
</script>
<span flow-text="name | displayName"></span>
```

## flow-attr

Sets a DOM attribute on an element. The value is `attribute:key`.

```html
<input flow-attr="value:foo">
```

Reads `foo` off your state and sets it as the `value` attribute. If `foo` is `null`, `undefined`, or `false`, downflow removes the attribute instead of writing `"null"` onto the page.

Attributes are always strings. Set a boolean off with `flow-attr` and you get the string `""` sitting in the DOM, which HTML still treats as present.

## flow-prop

Sets a JavaScript property on the element instead of an attribute. Same syntax, `property:key`.

```html
<input flow-prop="value:foo">
```

The difference matters for things like `checked` or `disabled`, where you want the actual property, not a string on the tag.

## Nested keys

Any of the three accept a dotted path.

```html
<span flow-text="user.name"></span>
```

Downflow walks `user`, then `name`. If a step along the way is missing, you get an empty binding, not an error.

## flow-scope

By default, `flow-text`, `flow-attr`, and `flow-prop` read from `application.state`. Use `flow-scope` to read from somewhere else instead. `flow-scope` will apply to all children of that element.

```html
<div flow-controller="counter">
  <span flow-scope="*counter" flow-text="count"></span>
</div>
```

`flow-scope` takes one of:

- `$form`: the closest `<form>` ancestor, or a form referenced by a `form="id"` attribute. See [Forms]({{ "/docs/learn/forms/" | url }}).
- `$formFields`: A reactive state of fields attached to `$form`. See [Forms]({{ "/docs/learn/forms/" | url }}).
- `$app`: `application.state`, no matter what.
- `*<controller_name>` where the closest ancestor with that name in its `flow-controller` attribute, reading that controller's own `state`.

`flow-scope` is inherited. Set it once on a parent and every `flow-text`, `flow-attr`, and `flow-prop` underneath uses it, until something closer overrides it.

```html
<div flow-controller="foo" flow-scope="*foo">
  <span flow-text="bar"></span>
  <!-- reads foo controller's "state" -->
  <span flow-scope="$app" flow-text="bar"></span>
  <!-- opts back out, reads application.state -->
</div>
```

### Breaking out of the current state

Sometimes you want one binding to ignore the `flow-scope` around it. Prefix the key instead of changing the attribute:

```html
<span flow-scope="*foo" flow-text="$app.bar"></span>
<!-- reads application.state.bar for `flow-text`, not foo's -->

<span flow-text="*counter.count"></span>
<!-- reads the "counter" controller's state.count directly -->
```

`$formFields.key` and `$app.key` work the same way for reaching the form or the app root. `*controllerName.key` reaches straight into a named controller's `state`

## flow-controller

Creates a new instance of a registered controller.

```html
<div flow-controller="counter"></div>
```

## flow-target

Registers a target for a registered controller.

```html
<div flow-controller="counter">
    <output flow-target="counter.output"></output>
</div>
```

## flow-action

```html
<div flow-action="click#doThing">
</div>
```

Calls `doThing()` on the nearest state.

```html
<div flow-action="click->foo#doThing">
</div>
```

Calls `doThing()` on the closest registered `foo` controller instance

## Negation

A key can start with `!` to flip a boolean. Stack them if you really want to (`!!` flips it back).

```html
<div flow-attr="hidden:!isOpen"></div>
```

Alternatively:

```html
<div flow-attr:hidden="!isOpen"></div>
```
