import { aTimeout, fixture, html } from "@open-wc/testing-helpers";
import { assert } from "@esm-bundle/chai";
import { Controller } from "downflow";
import Sinon from "sinon";
import { clickOnElement, start } from "./test-helpers";

setup(() => {
  Sinon.restore();
});

test("It should bind to document and listen for new controllers (append nested)", async () => {
  const application = start();

  const connectSpy = Sinon.spy();
  const disconnectSpy = Sinon.spy();
  const constructorSpy = Sinon.spy();

  application.register(
    class Example extends Controller {
      static controllerName = "example";

      constructor(element) {
        super(element);
        assert.instanceOf(this.element, HTMLElement);
        constructorSpy();
      }

      connectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        connectSpy();
      }

      disconnectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        disconnectSpy();
      }
    },
  );

  Sinon.assert.notCalled(constructorSpy);
  Sinon.assert.notCalled(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);

  const el = await fixture(html`
    <div>
      <div flow-controller="example"></div>
    </div>
  `);

  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);

  el.remove();
  await aTimeout(1);
  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.calledOnce(disconnectSpy);

  document.body.append(el);
  await aTimeout(1);

  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledTwice(connectSpy);
  Sinon.assert.calledOnce(disconnectSpy);

  el.remove();
  await aTimeout(1);
  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledTwice(connectSpy);
  Sinon.assert.calledTwice(disconnectSpy);
});

/**
 * Test again, this time with a slightly different fixture.
 */
test("It should bind root level and listen for new controllers (append top-level)", async () => {
  const application = start();

  const connectSpy = Sinon.spy();
  const disconnectSpy = Sinon.spy();
  const constructorSpy = Sinon.spy();

  application.register(
    class Example extends Controller {
      static controllerName = "example";
      constructor(element) {
        super(element);
        assert.instanceOf(this.element, HTMLElement);
        constructorSpy();
      }

      connectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        connectSpy();
      }

      disconnectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        disconnectSpy();
      }
    },
  );

  Sinon.assert.notCalled(constructorSpy);
  Sinon.assert.notCalled(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);

  const el = await fixture(html` <div flow-controller="example"></div> `);

  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);

  el.remove();
  await aTimeout(1);
  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.calledOnce(disconnectSpy);

  document.body.append(el);
  await aTimeout(1);

  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledTwice(connectSpy);
  Sinon.assert.calledOnce(disconnectSpy);

  el.remove();
  await aTimeout(1);
  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledTwice(connectSpy);
  Sinon.assert.calledTwice(disconnectSpy);
});

test("It should invoke the lifecycle if the controllers already exist in the DOM.", async () => {
  const el = await fixture(html`<div flow-controller="example"></div>`);
  await aTimeout(1);

  const application = start();

  const connectSpy = Sinon.spy();
  const disconnectSpy = Sinon.spy();
  const constructorSpy = Sinon.spy();

  application.register(
    class Example extends Controller {
      static controllerName = "example";
      constructor(element) {
        super(element);
        assert.instanceOf(this.element, HTMLElement);
        constructorSpy();
      }

      connectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        connectSpy();
      }

      disconnectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        disconnectSpy();
      }
    },
  );

  Sinon.assert.calledOnce(constructorSpy);
});

test("It should invoke lifecycles when attributes change", async () => {
  const el = await fixture(html`<div></div>`);
  await aTimeout(1);

  const application = start();

  const connectSpy = Sinon.spy();
  const disconnectSpy = Sinon.spy();
  const constructorSpy = Sinon.spy();

  application.register(
    class Example extends Controller {
      static controllerName = "example";
      constructor(element) {
        super(element);
        assert.instanceOf(this.element, HTMLElement);
        constructorSpy();
      }

      connectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        connectSpy();
      }

      disconnectedCallback() {
        assert.instanceOf(this.element, HTMLElement);
        disconnectSpy();
      }
    },
  );

  Sinon.assert.notCalled(constructorSpy);
  Sinon.assert.notCalled(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);

  el.setAttribute("flow-controller", "example");
  await aTimeout(1);

  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);

  el.removeAttribute("flow-controller");
  await aTimeout(1);

  Sinon.assert.calledOnce(constructorSpy);
  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.calledOnce(disconnectSpy);
});

test("Should remove global listeners when the element is removed", async () => {
  const application = start();

  const clickSpy = Sinon.spy();

  application.register(
    class Example extends Controller {
      static controllerName = "example";

      handleClick() {
        clickSpy();
      }
    },
  );

  document.body.innerHTML = `<div flow-controller="example" flow-action="click@document->example#handleClick">Hello World.</div>`;
  await clickOnElement(document.querySelector("div"));
  Sinon.assert.calledOnce(clickSpy);

  // Remove the data-action and we should no longer listen.
  document.querySelector("div").setAttribute("flow-action", "");
  await clickOnElement(document.querySelector("div"));
  Sinon.assert.calledOnce(clickSpy);
});

test("Should not abandon the whole walk on errors", async () => {
  const container = await fixture(html`
    <div>
      <div id="one" flow-action="click@windw->x#y"></div>
      <div id="two" flow-text="foo"></div>
    </div>
  `);

  const application = start({ rootElement: container });

  application.state = {
    foo: "bar",
  };

  await aTimeout(0);

  assert.equal(document.querySelector("#two").textContent, "bar");
});

test("Should clean up controllers when the element is removed", async () => {
  const container = await fixture(html`
    <div>
      <div flow-controller="example"></div>
    </div>
  `);

  const application = start({ rootElement: container });

  application.register(
    class Example extends Controller {
      static controllerName = "example";
    },
  );
  await aTimeout(0);
  assert.equal(application._connectedElements.size, 1);

  container.innerHTML = "";
  await aTimeout(0);
  assert.equal(application._connectedElements.size, 0);
});

test("Should keep the element connected when only one of its controllers is removed", async () => {
  const calls = [];

  const container = await fixture(html`
    <div>
      <div id="target" flow-controller="a b"></div>
    </div>
  `);

  const application = start({ rootElement: container });

  application.register(
    class A extends Controller {
      static controllerName = "a";
      connectedCallback() {
        calls.push("a:connected");
      }
      disconnectedCallback() {
        calls.push("a:disconnected");
      }
    },
  );
  application.register(
    class B extends Controller {
      static controllerName = "b";
      connectedCallback() {
        calls.push("b:connected");
      }
      disconnectedCallback() {
        calls.push("b:disconnected");
      }
    },
  );
  await aTimeout(0);

  const el = container.querySelector("#target");
  const a = application.getController(el, "a");

  assert.equal(application._connectedElements.size, 1);
  assert.deepEqual(calls.sort(), ["a:connected", "b:connected"]);
  calls.length = 0;

  // Remove only "b".
  el.setAttribute("flow-controller", "a");
  await aTimeout(0);

  // "b" is destroyed, "a" is untouched.
  assert.deepEqual(calls, ["b:disconnected"]);
  assert.equal(application.getController(el, "b"), undefined);
  assert.equal(application.getController(el, "a"), a);
  assert.equal(a.isConnected, true);

  // The element is still connected because "a" still is.
  assert.equal(application._connectedElements.size, 1);

  // Now remove "a" too.
  el.removeAttribute("flow-controller");
  await aTimeout(0);

  assert.deepEqual(calls, ["b:disconnected", "a:disconnected"]);
  assert.equal(application.getController(el, "a"), undefined);
  assert.equal(application._connectedElements.size, 0);
});

test("Should disconnect but keep the controller when the element is removed, and reconnect on re-append", async () => {
  const calls = [];

  const container = await fixture(html`
    <div>
      <div id="target" flow-controller="example"></div>
    </div>
  `);

  const application = start({ rootElement: container });

  application.register(
    class Example extends Controller {
      static controllerName = "example";
      connectedCallback() {
        calls.push("connected");
      }
      disconnectedCallback() {
        calls.push("disconnected");
      }
    },
  );
  await aTimeout(0);

  const el = container.querySelector("#target");
  const inst = application.getController(el, "example");
  assert.deepEqual(calls, ["connected"]);

  el.remove();
  await aTimeout(0);
  assert.deepEqual(calls, ["connected", "disconnected"]);
  assert.equal(application._connectedElements.size, 0);
  assert.equal(application.getController(el, "example"), inst); // instance kept

  container.appendChild(el);
  await aTimeout(0);
  assert.deepEqual(calls, ["connected", "disconnected", "connected"]);
  assert.equal(application.getController(el, "example"), inst); // same instance
  assert.equal(application._connectedElements.size, 1);
});

test("Should destroy the controller when the flow-controller attribute is removed", async () => {
  const container = await fixture(html`
    <div>
      <div id="target" flow-controller="example"></div>
    </div>
  `);

  const application = start({ rootElement: container });
  application.register(
    class Example extends Controller {
      static controllerName = "example";
    },
  );
  await aTimeout(0);

  const el = container.querySelector("#target");
  el.removeAttribute("flow-controller");
  await aTimeout(0);

  assert.equal(application.getController(el, "example"), undefined);
  assert.equal(application._connectedElements.size, 0);
});

test("binds to a controller registered after start", async () => {
  const container = await fixture(html`
    <div>
      <div flow-controller="counter">
        <span flow-text="*counter.count"></span>
      </div>
    </div>
  `);

  const application = start({ rootElement: container });
  application.register(
    class Counter extends Controller {
      static controllerName = "counter";
      constructor(...args) {
        super(...args);
        this.state = {
          count: 5,
        };
      }
    },
  );
  await aTimeout(0);

  assert.equal(container.querySelector("span").textContent, "5");

  const controller = application.getController(
    container.querySelector("div[flow-controller]"),
    "counter",
  );

  controller.state.count = 6;
  await aTimeout(0);
  assert.equal(container.querySelector("span").textContent, "6");
});

test("Should not disconnect a controller that is moved within the same task", async () => {
  const application = start();
  const connectSpy = Sinon.spy();
  const disconnectSpy = Sinon.spy();

  application.register(
    class extends Controller {
      static controllerName = "example";
      connectedCallback() {
        connectSpy();
      }
      disconnectedCallback() {
        disconnectSpy();
      }
    },
  );

  const el = await fixture(html`
    <div>
      <div id="a"><div flow-controller="example"></div></div>
      <div id="b"></div>
    </div>
  `);

  Sinon.assert.calledOnce(connectSpy);

  // Remove + insert in the same task produces both a removal and an addition record.
  el.querySelector("#b").append(el.querySelector("[flow-controller]"));
  await aTimeout(1);

  Sinon.assert.calledOnce(connectSpy);
  Sinon.assert.notCalled(disconnectSpy);
});

test("Should disconnect controllers in a removed subtree, even when a sibling is untouched", async () => {
  const application = start();
  const disconnectSpy = Sinon.spy();

  application.register(
    class extends Controller {
      static controllerName = "example";
      disconnectedCallback() {
        disconnectSpy(this.element.id);
      }
    },
  );

  const el = await fixture(html`
    <div>
      <section>
        <div><div id="nested" flow-controller="example"></div></div>
      </section>
      <div id="sibling" flow-controller="example"></div>
    </div>
  `);

  el.querySelector("section").remove();
  await aTimeout(1);

  Sinon.assert.calledOnceWithExactly(disconnectSpy, "nested");
});

test("Should re-resolve descendant bindings when a controller is added to an ancestor", async () => {
  const application = start();
  application.state = { label: "app" };

  application.register(
    class extends Controller {
      static controllerName = "example";
      initialize() {
        this.state = { label: "controller" };
      }
    },
  );

  const el = await fixture(html`
    <div>
      <div><span flow-text="*example.label"></span></div>
    </div>
  `);

  const span = el.querySelector("span");
  assert.equal(span.textContent, "");

  el.setAttribute("flow-controller", "example");
  await aTimeout(1);
  assert.equal(span.textContent, "controller");
});
