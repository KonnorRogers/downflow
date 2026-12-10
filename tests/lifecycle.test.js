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

  application.context = {
    foo: "bar"
  }

  await aTimeout(0)

  assert.equal(document.querySelector("#two").textContent, "bar")

})
