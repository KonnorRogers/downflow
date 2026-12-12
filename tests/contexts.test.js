import { aTimeout, fixture, html } from "@open-wc/testing-helpers";
import { Controller } from "downflow";
import { assert } from "@esm-bundle/chai";
import { sendKeys } from "@web/test-runner-commands";
import { start } from "./test-helpers.js";

test("Should properly handle swapping of scopes", async () => {
  const application = start();
  application.context = { email: "bar" };

  application.register(
    class extends Controller {
      initialize() {
        this.context = { email: "foo" };
      }
    },
    "foo",
  );

  const el = await fixture(
    html`<div flow-controller="foo">
      <span flow-context="foo" flow-text="email"></span>
    </div>`,
  );

  assert.equal(el.querySelector("span").textContent, "foo");
  // We change the scope.
  el.querySelector("span").removeAttribute("flow-context");
  await aTimeout(1);
  assert.equal(el.querySelector("span").textContent, "bar");
});

test("Should properly handle form scopes", async () => {
  const application = start();
  const form = await fixture(
    html`<form>
      <input name="foo" />
      <span flow-context="$form" flow-text="foo"></span>
    </form>`,
  );

  assert.equal(form.querySelector("span").textContent, "");

  form.querySelector("input").focus();
  await sendKeys({ type: "foo" });

  assert.equal(form.querySelector("input").value, "foo");
  assert.equal(form.querySelector("span").textContent, "foo");
});

test("Should properly handle form scopes in the value", async () => {
  const application = start();
  const form = await fixture(
    html`<form>
      <input name="foo" />
      <span flow-text="$form.foo"></span>
    </form>`,
  );

  assert.equal(form.querySelector("span").textContent, "");

  form.querySelector("input").focus();
  await sendKeys({ type: "foo" });

  assert.equal(form.querySelector("input").value, "foo");
  assert.equal(form.querySelector("span").textContent, "foo");
});

test("Should properly handle busting using $context", async () => {
  const application = start();
  application.context = {
    foo: "BIZZY",
  };
  const form = await fixture(
    html`<form>
      <input name="foo" />
      <span flow-context="$form" flow-text="$context.foo"></span>
    </form>`,
  );

  assert.equal(form.querySelector("span").textContent, "BIZZY");

  form.querySelector("input").focus();
  await sendKeys({ type: "foo" });

  assert.equal(form.querySelector("input").value, "foo");
  assert.equal(form.querySelector("span").textContent, "BIZZY");
});

test("Should rebind when an ancestor switches from $form to the application context", async () => {
  const application = start();
  application.context = { foo: "app" };

  const form = await fixture(
    html`<form flow-context="$form">
      <input name="foo" value="form" />
      <span flow-text="foo"></span>
    </form>`,
  );

  const span = form.querySelector("span");
  assert.equal(span.textContent, "form");

  form.removeAttribute("flow-context");
  await aTimeout(1);
  assert.equal(span.textContent, "app");
});

test("Should keep tracking the application context when it is replaced", async () => {
  const application = start();
  application.context = { foo: "one" };

  const span = await fixture(html`<span flow-text="foo"></span>`);
  assert.equal(span.textContent, "one");

  application.context = { foo: "two" };
  await aTimeout(1);
  assert.equal(span.textContent, "two");
});

test("Should keep tracking a controller context when it is replaced", async () => {
  const application = start();

  application.register(
    class extends Controller {
      initialize() {
        this.context = { foo: "one" };
      }
    },
    "example",
  );

  const el = await fixture(
    html`<div flow-controller="example">
      <span flow-text="example#foo"></span>
    </div>`,
  );

  const span = el.querySelector("span");
  assert.equal(span.textContent, "one");

  application.getController(el, "example").context = { foo: "two" };
  await aTimeout(1);
  assert.equal(span.textContent, "two");
});
