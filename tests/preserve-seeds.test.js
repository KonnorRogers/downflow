import { aTimeout, fixture, html } from "@open-wc/testing-helpers";
import { assert } from "@esm-bundle/chai";
import Sinon from "sinon";
import { Controller } from "downflow";
import { start } from "./test-helpers.js";

setup(() => Sinon.restore());

test("flow-attr leaves a server attribute alone when the key is missing", async () => {
  const application = start();
  application.state = {};
  const el = await fixture(
    html`<button flow-attr="data-x:missing" data-x="server"></button>`,
  );
  await aTimeout(1);
  assert.equal(el.getAttribute("data-x"), "server");

  application.state.missing = "now";
  await aTimeout(1);
  assert.equal(el.getAttribute("data-x"), "now");
});

test("flow-attr removes the attribute for null and false", async () => {
  const application = start();
  application.state = { a: null, b: false };
  const el = await fixture(
    html`<button flow-attr="data-a:a disabled:b" data-a="x" disabled></button>`,
  );
  await aTimeout(1);
  assert.equal(el.hasAttribute("data-a"), false);
  assert.equal(el.hasAttribute("disabled"), false);
});

test("flow-prop leaves the server value alone when the key is missing", async () => {
  const application = start();
  application.state = {};
  const el = await fixture(
    html`<input flow-prop="value:missing" value="server" />`,
  );
  await aTimeout(1);
  assert.equal(el.value, "server");

  application.state.missing = "later";
  await aTimeout(1);
  assert.equal(el.value, "later");
});

test("flow-text seeds a missing key from server text", async () => {
  const application = start();
  application.state = {};
  const el = await fixture(
    html` <div>
      <span id="a" flow-text="city">Providence</span>
      <span id="b" flow-text="city"></span>
    </div>`,
  );
  await aTimeout(1);
  assert.equal(application.state.city, "Providence");
  assert.equal(el.querySelector("#b").textContent, "Providence");

  application.state.city = "Newport";
  await aTimeout(1);
  assert.equal(el.querySelector("#a").textContent, "Newport");
  assert.equal(el.querySelector("#b").textContent, "Newport");
});

test("flow-text seeds nested keys, as strings", async () => {
  const application = start();
  application.state = {};
  await fixture(
    html`<div>
      <span flow-text="user.name">Konnor</span><span flow-text="count">5</span>
    </div>`,
  );
  await aTimeout(1);
  assert.equal(application.state.user.name, "Konnor");
  assert.strictEqual(application.state.count, "5");
});

test("existing state wins over server text", async () => {
  const application = start();
  application.state = { city: "Newport" };
  const el = await fixture(html`<span flow-text="city">Providence</span>`);
  await aTimeout(1);
  assert.equal(application.state.city, "Newport");
  assert.equal(el.textContent, "Newport");
});

test("flow-text does not seed through filters or elements with children", async () => {
  const application = start();
  application.state = {};
  application.filters = { up: (s) => String(s ?? "").toUpperCase() };
  const el = await fixture(
    html` <div>
      <span flow-text="a | up">Keep</span>
      <span flow-text="b"><b>Bold</b></span>
    </div>`,
  );
  await aTimeout(1);
  assert.equal(application.state.a, undefined);
  assert.equal(application.state.b, undefined);
  assert.ok(el.querySelector("b"));
});

test("flow-text blanks once state is deliberately set to undefined", async () => {
  const application = start();
  application.state = {};
  const el = await fixture(html`<span flow-text="city">Providence</span>`);
  await aTimeout(1);
  application.state.city = undefined;
  await aTimeout(1);
  assert.equal(el.textContent, "");
});

test("flow-text seeds a controller that is registered later", async () => {
  const application = start();
  const el = await fixture(
    html` <div flow-controller="late">
      <span flow-text="*late.city">Newport</span>
    </div>`,
  );
  await aTimeout(1);
  assert.equal(el.querySelector("span").textContent, "Newport");

  application.register(class extends Controller {}, "late");
  await aTimeout(1);
  assert.equal(application.getController(el, "late").state.city, "Newport");
});

test("JSON seeds win over server text", async () => {
  const application = start();
  application.state = {};
  const el = await fixture(`
    <div>
      <span flow-text="name">Fallback</span>
      <script type="application/json" flow-state="$app">{"name":"FromJSON"}</script>
    </div>`);
  await aTimeout(1);
  assert.equal(el.querySelector("span").textContent, "FromJSON");
});

test("flow-text never seeds $formFields", async () => {
  start();
  const form = await fixture(
    html` <form>
      <input name="q" value="a" /><span flow-text="$formFields.q">ignored</span>
    </form>`,
  );
  await aTimeout(1);
  assert.equal(form.querySelector("span").textContent, "a");
});
