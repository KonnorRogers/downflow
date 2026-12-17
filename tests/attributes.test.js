import { aTimeout, fixture, html } from "@open-wc/testing";
import { assert } from "@esm-bundle/chai";
import { start } from "./test-helpers.js";

test("Should properly bind attributes", async () => {
  const application = start();
  application.state = {
    foo: "bar",
  };

  const el = await fixture(html`<input flow-attr="value:foo" />`);

  assert.equal(el.getAttribute("value"), "bar");
});

test("Should properly bind attributes with negatives", async () => {
  const application = start();
  application.state = {
    isOpen: false,
  };

  const el = await fixture(html`<div flow-attr="hidden:!isOpen"></div>`);
  assert.equal(el.hasAttribute("hidden"), true);

  application.state.isOpen = true;
  await aTimeout(0);
  assert.equal(el.hasAttribute("hidden"), false);
});
