import { aTimeout, fixture, html } from "@open-wc/testing";
import { assert } from "@esm-bundle/chai";
import { start } from "./test-helpers.js";
import { sendKeys } from "@web/test-runner-commands";
import { Controller } from "downflow";

/**
  // - `flow-bind="name"`
  // - `flow-bind:name="*my-controller"
  // - `flow-bind:name="$app"
  // - `flow-bind="name:$app"`
  // - `flow-bind="myName:*my-controller"`
 */

test("Should properly parse bindings", async () => {
  const application = start();

  const el = await fixture(html`<input flow-bind="name" />`);

  const bindings = application.parseBindings(el);

  assert.deepEqual(bindings[0], { scopeString: null, property: "name" });
});

test("Should properly parse bindings", async () => {
  const application = start();

  const el = await fixture(html`<input flow-bind="foo.bar.baz" />`);

  const bindings = application.parseBindings(el);

  assert.deepEqual(bindings[0], {
    scopeString: null,
    property: "foo.bar.baz",
  });
});

test("Should properly 2-way bind attributes onto the given context.", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(html`<input flow-bind="name" />`);
  el.click();
  el.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(application.state.name, word);
});

test("Should properly 2-way bind with nested keys that aren't defined onto the given context.", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(html`<input flow-bind="foo.bar.baz" />`);
  el.click();
  el.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(application.state.foo.bar.baz, word);
});

test("Should properly 2-way bind attributes onto the given state.", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(html`<input flow-bind="name" />`);
  el.click();
  el.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(application.state.name, word);
});

test("Should properly 2-way bind with nested keys that aren't defined onto the given state.", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(html`<input flow-bind="foo.bar.baz" />`);
  el.click();
  el.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(application.state.foo.bar.baz, word);
});

test("Should properly bind to a controller", async () => {
  const application = start();
  application.state = {};

  application.register(
    class extends Controller {
      static controllerName = "foo";
    },
  );

  const el = await fixture(
    html`<div flow-controller="foo">
      <input flow-bind="*foo.bar.baz" />
    </div>`,
  );

  const input = el.querySelector("input");
  input.click();
  input.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(application.state?.foo?.bar?.baz, undefined);
  const controller = application.getController(el, "foo");
  assert.equal(controller.state.bar.baz, word);
});

test("Should properly bind to a controller via scope", async () => {
  const application = start();
  application.state = {};

  application.register(
    class extends Controller {
      static controllerName = "foo";
    },
  );

  const el = await fixture(
    html`<div flow-controller="foo">
      <input flow-scope="*foo" flow-bind="bar.baz" />
    </div>`,
  );

  const input = el.querySelector("input");
  input.click();
  input.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(application.state?.foo?.bar?.baz, undefined);
  const controller = application.getController(el, "foo");
  assert.equal(controller.state.bar.baz, word);
});

test("Should properly bind on initial load", async () => {
  const application = start();
  application.state = {};

  await fixture(html`<input value="bar" flow-bind="foo" />`);
  assert.equal(application.state.foo, "bar");
});

test("Existing state wins when the value attribute changes", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(html`<input flow-bind="foo" />`);
  assert.equal(application.state.foo, ""); // seeded from the empty input

  el.setAttribute("value", "bar");
  await aTimeout(1);

  assert.equal(application.state.foo, "");
  assert.equal(el.value, "");
});

test("inputs bound to the same key stay in sync", async () => {
  const application = start();
  application.state = { name: "" };

  const el = await fixture(html`
    <div>
      <input id="first" flow-bind="name" />
      <input id="second" flow-bind="name" />
    </div>
  `);

  el.querySelector("#first").focus();
  await sendKeys({ type: "foo" });
  await aTimeout(1);

  assert.equal(application.state.name, "foo");
  assert.equal(el.querySelector("#second").value, "foo");
});

test("form.reset() updates bound state", async () => {
  const application = start();
  application.state = {};

  const form = await fixture(
    html`<form><input value="Ann" flow-bind="name" /></form>`,
  );

  application.state.name = "Bob";
  await aTimeout(1);
  assert.equal(form.querySelector("input").value, "Bob");

  form.reset();
  await aTimeout(10);

  assert.equal(application.state.name, "Ann");
  assert.equal(form.querySelector("input").value, "Ann");
});

test("Support flow-bind=name:$app.key", async () => {
  const application = start();
  application.state = {};

  const form = await fixture(
    html`<form flow-scope="$formFields">
      <input value="Ann" flow-bind="$app.name" />
    </form>`,
  );

  assert.equal(form.querySelector("input").value, "Ann");

  application.state.name = "Bob";
  await aTimeout(1);
  assert.equal(form.querySelector("input").value, "Bob");
});
