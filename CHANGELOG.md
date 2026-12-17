## Downflow 2. Electric Boogaloo.

### BREAKING CHANGES

- `$form` is now the form element. What was previously `$form` is now `$formFields` which reads the key / value pairs on the form.
- Removed `flow-bind:` syntax, and now its `flow-bind="*controller_name.foo"`, or `flow-bind="$app.foo"`. This allows us to 2way bind on different properties in the future if we wanted.
- `flow-text="<controller_name>#key"` has been reworked to `*controller_name.<key>`. `app`, `form`, and `scope` are all reserved names now.
- top level `$context` has been renamed to `$app`
- `flow-context` has been renamed to `flow-scope`
- `Controller.context` has been renamed to `Controller.state`. Controller state can now be access via: `flow-text="*controller_name.foo"`. Note the `*` to signify a "reference" to a controller.
- `Application.context` has been renamed to `Application.state`

### Bug Fixes

- Fixed a bug in modifier + globalTarget parsing.
- Fixed a bug where `rootElement` was not properly being set.
- Fixed a bug with boolean attributes not properly using using `toggleAttribute`.
- Fixed a bug where keys like `esc` would fire on every key stroke.
- Fixed bugs around controller lifecycles, controller signatures, and lazy registered controllers.

## 1.0.0

- `flow-context` can be one of `$form`, `$context`, or `<controller-name>`, and will read from the controller's `context`
- Added global `application.functions` that can be called from anywhere
- Added `flow-prop`, `flow-attr`, and `flow-context` attributes.
- Changed syntax for `#form`, `#context`, and `<controller_name>#state` to now be unified under `flow-context`.
- Removed hacky reactivity and moved to `@vue/reactivity`. `application.context` is now a reactive ref, and `Controller.state` is now reactive by default.
- Removed `global` controller. If you want it, attach a `data-controller="global"` to the top level root element. It was too hacky to stay.
