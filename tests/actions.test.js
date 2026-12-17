import { aTimeout, fixture, html } from "@open-wc/testing";
import { assert } from "@esm-bundle/chai";
import { start } from "./test-helpers.js";
import Sinon from "sinon";
import { sendKeys } from "@web/test-runner-commands";

setup(() => {
  Sinon.restore();
});

test("Should properly listen for events", async () => {
  const application = start();

  const spy = Sinon.spy();
  application.state = {
    call: spy,
  };

  const el = await fixture(html`<input flow-action="input#call" />`);
  el.click();
  el.focus();
  const word = "foo";
  await sendKeys({
    type: word,
  });
  await aTimeout(1);
  assert.equal(spy.callCount, 3);
});

test("Should properly listen for events on window", async () => {
  const application = start();

  const spy = Sinon.spy();
  application.state = {
    call: spy,
  };

  const el = await fixture(
    html`<input flow-action="keydown.esc@window#call" />`,
  );

  el.click();
  el.focus();
  await sendKeys({
    press: "Escape",
  });
  await aTimeout(1);
  assert.equal(spy.callCount, 1);
});

test("Should properly listen to modifiers", async () => {
  const application = start();

  const spy = Sinon.spy();
  application.state = {
    call: spy,
  };

  const el = await fixture(
    html`<input flow-action="keydown.shift+esc@window#call" />`,
  );

  el.click();
  el.focus();
  await sendKeys({
    press: "Shift+Escape",
  });
  await aTimeout(1);
  assert.equal(spy.callCount, 1);
});

test("$app actions ignore flow-scope", async () => {
  const application = start();
  let calls = 0;
  application.state = {
    doThing() {
      calls++;
    },
  };

  const el = await fixture(html`
    <div flow-scope="*missing">
      <form flow-action="submit->$app#doThing">
        <button>Submit</button>
      </form>
    </div>
  `);

  el.addEventListener("submit", (e) => e.preventDefault());
  el.querySelector("button").click();
  await aTimeout(1);
  assert.equal(calls, 1);
});

test("$form actions ignore flow-scope", async () => {
  const application = start();
  let calls = 0;

  const el = await fixture(html`
    <div flow-scope="*missing">
      <form flow-action="submit->$form#doThing">
        <button>Submit</button>
      </form>
    </div>
  `);

  el.querySelector("form").doThing = () => {
    console.log("do thing");
    calls += 1;
  };
  el.addEventListener("submit", (e) => e.preventDefault());

  el.querySelector("button").click();
  await aTimeout(1);
  assert.equal(calls, 1);
});

// should probably error?
// test("$formFields actions ignore flow-scope", async () => {
//   const application = start();
//   let calls = 0;

//   const el = await fixture(html`
//     <div flow-scope="*missing">
//       <form flow-action="submit->$formFields#doThing">
//         <button>Submit</button>
//       </form>
//     </div>
//   `);

//   el.querySelector("form").doThing = () => {
//     console.log("do thing")
//     calls += 1
//   }
//   el.addEventListener("submit", (e) => e.preventDefault())

//   el.querySelector("button").click();
//   await aTimeout(1)
//   assert.equal(calls, 1);
// });
