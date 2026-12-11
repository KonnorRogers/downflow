import { Application, Controller } from "downflow";

/**
 * Builds a "big" page: a `list` controller holding `rows` controller rows
 * (each a target of the list, with its own target, text bindings, a 2-way
 * bound input and an action) plus `filler` plain elements that downflow has
 * no reason to care about.
 */
const ROWS = 1000;
const FILLER = 10000;
const ITERATIONS = 30;

class RowController extends Controller {
  static controllerName = "row";
  static targets = ["label"];

  initialize() {
    this.context = { label: "row", name: "" };
  }

  select() {}
}

class ListController extends Controller {
  static controllerName = "list";
  static targets = ["row"];
}

/** @param {number} i */
function rowHTML(i) {
  return `<div flow-controller="row" flow-target="list.row" class="row">
    <span flow-target="row.label" flow-context="row" flow-text="label"></span>
    <span flow-text="$context.title"></span>
    <input flow-context="row" flow-bind="name">
    <button flow-action="click->row#select">select</button>
    <span class="plain">${i}</span>
  </div>`;
}

function buildPage() {
  const container = document.createElement("div");
  container.id = "bench";

  let html = `<div flow-controller="list" id="list">`;
  for (let i = 0; i < ROWS; i++) html += rowHTML(i);
  html += `</div>`;
  html += `<div id="filler">`;
  for (let i = 0; i < FILLER; i++)
    html += `<div class="filler"><b>${i}</b></div>`;
  html += `</div>`;

  container.innerHTML = html;
  document.body.append(container);
  return container;
}

/**
 * A macrotask without setTimeout's clamping, so we're measuring after every
 * MutationObserver callback + queued microtask has run.
 */
function nextTask() {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve(undefined);
    };
    port2.postMessage(null);
  });
}

/**
 * Downflow reacts in microtasks (MutationObserver callbacks, its own queued
 * reconcile, the effect scheduler). Draining a generous number of microtask
 * turns times all of that, but not browser rendering, which happens between
 * tasks and depends on frame timing rather than on downflow.
 */
async function settle() {
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

/** @param {number[]} ary */
function median(ary) {
  const sorted = [...ary].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** @type {Record<string, number>} */
const results = {};

/**
 * @param {string} name
 * @param {() => unknown} fn - the mutation to time (end-to-end through downflow's reaction)
 */
async function measure(name, fn) {
  const times = [];
  for (let i = 0; i < ITERATIONS; i++) {
    const start = performance.now();
    fn();
    await settle();
    times.push(performance.now() - start);
    // Let the browser render / GC outside the timed window.
    await nextTask();
  }

  results[name] = median(times);
}

suiteTeardown(() => {
  const rows = Object.entries(results).map(([name, ms]) => ({
    scenario: name,
    "median ms": ms < 0.1 ? "<0.1" : ms.toFixed(2),
  }));
  console.log(
    `\n[downflow bench] ${ROWS} rows + ${FILLER} filler elements\n` +
      rows
        .map((r) => `  ${r.scenario.padEnd(36)} ${r["median ms"]}ms`)
        .join("\n"),
  );
});

suite("large DOM", () => {
  /** @type {Application} */
  let app;
  /** @type {HTMLElement} */
  let container;

  suiteSetup(async () => {
    container = buildPage();
    app = new Application();
    app.context = { title: "title" };
    app.register(RowController);
    app.register(ListController);

    const start = performance.now();
    app.start();
    results["initial start()"] = performance.now() - start;
    await nextTask();
  });

  suiteTeardown(() => {
    app.stop();
    container.remove();
  });

  test("toggle class on an unrelated element", async () => {
    const el = /** @type {HTMLElement} */ (container.querySelector(".filler"));
    await measure("toggle unrelated class", () => el.classList.toggle("x"));
  });

  test("toggle class on a row", async () => {
    const el = /** @type {HTMLElement} */ (container.querySelector(".row"));
    await measure("toggle class on a row", () => el.classList.toggle("x"));
  });

  test("append + remove a row", async () => {
    const template = document.createElement("template");
    template.innerHTML = rowHTML(-1);
    const row = /** @type {HTMLElement} */ (template.content.firstElementChild);
    const list = /** @type {HTMLElement} */ (container.querySelector("#list"));

    let attached = false;
    await measure("append / remove a row", () => {
      if (attached) row.remove();
      else list.prepend(row);
      attached = !attached;
    });
    row.remove();
    await nextTask();
  });

  test("add a target to a row", async () => {
    const row = /** @type {HTMLElement} */ (container.querySelector(".row"));
    const span = document.createElement("span");
    span.setAttribute("flow-target", "row.label");

    let attached = false;
    await measure("append / remove a target", () => {
      if (attached) span.remove();
      else row.append(span);
      attached = !attached;
    });
    span.remove();
    await nextTask();
  });

  test("update a controller's context (reactive effect)", async () => {
    const row = /** @type {HTMLElement} */ (container.querySelector(".row"));
    const controller = app.getController(row, "row");
    let i = 0;
    await measure("reactive context update", () => {
      // @ts-expect-error
      controller.context.label = `label ${i++}`;
    });
  });

  test("update the application context (1 key, bound in every row)", async () => {
    let i = 0;
    await measure("app context update (1000 bindings)", () => {
      // @ts-expect-error
      app.context.title = `title ${i++}`;
    });
  });

  test("type into a bound input", async () => {
    const input = /** @type {HTMLInputElement} */ (
      container.querySelector("input")
    );
    let i = 0;
    await measure("input event on bound input", () => {
      input.value = String(i++);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });
});
