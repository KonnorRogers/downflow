import { aTimeout, fixture } from "@open-wc/testing";
import { assert } from "@esm-bundle/chai";
import { start } from "./test-helpers.js";
import { Controller } from "downflow";
import Sinon from "sinon";

const html = String.raw;

const seed = (to, data) =>
  `<script type="application/json" flow-state="${to}">${JSON.stringify(data)}</script>`;

test("seeds application state", async () => {
  const application = start();
  application.state = {};

  const expectedName = "Konnor";
  const el = await fixture(
    `<div>
      ${seed("$app", { user: { name: expectedName } })}
      <span flow-text="user.name"></span>
    </div>`,
  );
  await aTimeout(1);

  assert.equal(el.querySelector("span").textContent, expectedName);
});

test("Should properly seed out of order scripts", async () => {
  start();

  const name = "Konnor";
  const el = await fixture(html`
    <div>
      <input flow-bind="name" />
      ${seed("$app", { name: name })}
    </div>
  `);

  await aTimeout(0);
  assert.equal(el.querySelector("input").value, name);
});

test("Should properly seed when application state called later", async () => {
  const application = start();

  const el = await fixture(html`
    <div>
      <input flow-bind="name" />
      ${seed("$app", { name: "Bar" })}
    </div>
  `);

  application.state = {
    name: "Foo",
  };

  await aTimeout(0);
  assert.equal(el.querySelector("input").value, "Bar");
});

test("Should properly seed when application state called later", async () => {
  const application = start();

  const newName = "Foo";

  const el = await fixture(html`
    <div>
      <input flow-bind="name" />
      ${seed("$app", { name: "Bar" })}
    </div>
  `);

  application.state = {
    name: newName,
  };

  await aTimeout(0);
  // the seed from "Bar" should win here.
  assert.equal(el.querySelector("input").value, "Bar");
});

test("seeds application state", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(
    `<div>${seed("$app", { user: { name: "Konnor" } })}<span flow-text="user.name"></span></div>`,
  );
  await aTimeout(1);

  assert.equal(el.querySelector("span").textContent, "Konnor");
});

test("a script AFTER the input still wins over the input's empty value", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(
    `<div><input flow-bind="name">${seed("$app", { name: "Konnor" })}</div>`,
  );
  await aTimeout(1);

  assert.equal(application.state.name, "Konnor");
  assert.equal(el.querySelector("input").value, "Konnor");
});

test("a script AFTER a flow-text span still seeds it", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(
    `<div><span flow-text="name"></span>${seed("$app", { name: "Konnor" })}</div>`,
  );
  await aTimeout(1);

  assert.equal(el.querySelector("span").textContent, "Konnor");
});

test("seeds a controller and keeps its other defaults", async () => {
  const application = start();
  application.register(
    class extends Controller {
      static controllerName = "counter";
      initialize() {
        this.state = { count: 0, label: "clicks" };
      }
    },
  );

  const el = await fixture(`
    <div flow-controller="counter">
      ${seed("*counter", { count: 5 })}
      <span id="c" flow-text="*counter.count"></span>
      <span id="l" flow-text="*counter.label"></span>
    </div>`);
  await aTimeout(1);

  assert.equal(el.querySelector("#c").textContent, "5");
  assert.equal(el.querySelector("#l").textContent, "clicks");
});

test("seeds a controller that is registered after the script", async () => {
  const application = start();

  const el = await fixture(`
    <div flow-controller="counter">
      ${seed("*counter", { count: 5 })}
      <span flow-text="*counter.count"></span>
    </div>`);
  assert.equal(el.querySelector("span").textContent, "");

  application.register(
    class extends Controller {
      static controllerName = "counter";
    },
  );
  await aTimeout(1);

  assert.equal(el.querySelector("span").textContent, "5");
});

test("only the nearest controller of that name is seeded", async () => {
  const application = start();
  application.register(
    class extends Controller {
      static controllerName = "item";
    },
  );

  const el = await fixture(`
    <div>
      <div id="a" flow-controller="item">${seed("*item", { n: "a" })}</div>
      <div id="b" flow-controller="item">${seed("*item", { n: "b" })}</div>
    </div>`);
  await aTimeout(1);

  assert.equal(
    application.getController(el.querySelector("#a"), "item").state.n,
    "a",
  );
  assert.equal(
    application.getController(el.querySelector("#b"), "item").state.n,
    "b",
  );
});

test("multiple scripts deep merge, later wins, arrays are replaced", async () => {
  const application = start();
  application.state = {};

  await fixture(`
    <div>
      ${seed("$app", { a: { x: 1, y: 1 }, list: [1, 2] })}
      ${seed("$app", { a: { y: 2 }, list: [3] })}
    </div>`);
  await aTimeout(1);

  assert.deepEqual(application.state.a, { x: 1, y: 2 });
  assert.deepEqual(application.state.list, [3]);
});

test("a script only applies once, so later re-renders don't undo changes", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(`<div>${seed("$app", { name: "Konnor" })}</div>`);
  await aTimeout(1);

  application.state.name = "Changed";
  el.append(document.createElement("p")); // triggers another reconcile
  await aTimeout(1);

  assert.equal(application.state.name, "Changed");
});

test("a script that arrives later is applied", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(`<div></div>`);
  el.insertAdjacentHTML("beforeend", seed("$app", { late: "yes" }));
  await aTimeout(1);

  assert.equal(application.state.late, "yes");
});

test("seeds again when application.state is replaced after start", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(
    `<div>${seed("$app", { name: "Konnor" })}<span flow-text="name"></span></div>`,
  );
  await aTimeout(1);

  application.state = { other: 1 };
  await aTimeout(1);

  assert.equal(application.state.name, "Konnor");
  assert.equal(el.querySelector("span").textContent, "Konnor");
});

test("scripts outside the rootElement are ignored", async () => {
  const container = await fixture(`<div></div>`);
  const outside = document.createElement("div");
  outside.innerHTML = seed("$app", { leaked: true });
  document.body.append(outside);

  const application = start({ rootElement: container });
  application.state = {};
  await aTimeout(1);

  assert.equal(application.state.leaked, undefined);
  outside.remove();
});

test("invalid JSON logs an error and does not stop the walk", async () => {
  const error = Sinon.stub(console, "error");
  const application = start();
  application.state = { foo: "bar" };

  const el = await fixture(`
    <div>
      <script type="application/json" flow-state="$app">{ nope</script>
      <span flow-text="foo"></span>
    </div>`);
  await aTimeout(1);

  assert.equal(el.querySelector("span").textContent, "bar");
  Sinon.assert.called(error);
});

test("__proto__ in a seed cannot pollute Object.prototype", async () => {
  const application = start();
  application.state = {};

  await fixture(`
    <div>
      <script type="application/json" flow-state="$app">{"__proto__":{"polluted":true},"ok":1}</script>
    </div>`);
  await aTimeout(1);

  assert.equal({}.polluted, undefined);
  assert.equal(application.state.ok, 1);
});

test("a seed cannot replace a function on state", async () => {
  const application = start();
  application.state = { go() {} };

  await fixture(`<div>${seed("$app", { go: "evil" })}</div>`);
  await aTimeout(1);

  assert.equal(typeof application.state.go, "function");
});

test("escaped </script> in a value survives as plain text", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(String.raw`
    <div>
      <script type="application/json" flow-state="$app">{"bio":"\u003c/script\u003e\u003cb\u003ehi"}</script>
      <p flow-text="bio"></p>
    </div>`);
  await aTimeout(1);

  assert.equal(application.state.bio, "</script><b>hi");
  assert.equal(el.querySelector("p").textContent, "</script><b>hi");
  assert.equal(el.querySelector("b"), null);
});

test("JSON beats text already in the HTML", async () => {
  const application = start();
  application.state = {};

  const el = await fixture(
    `<div>${seed("$app", { name: "Konnor" })}<span flow-text="name">Fallback</span></div>`,
  );
  await aTimeout(1);

  assert.equal(el.querySelector("span").textContent, "Konnor");
});
