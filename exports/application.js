import { ActionParser } from "../internal/action-parser.js";
import { Controller } from "./controller.js";

import { reactive, ref, isRef, effectScope, effect } from "@vue/reactivity";
import { EffectScheduler } from "./effect-scheduler.js";

export { Controller };

const SEEDS = 'script[type="application/json"][flow-state]';
const UNSAFE_KEYS = ["__proto__", "constructor", "prototype"];

/**
 * @param {any} v
 */
function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/**
 * @param {Object} target
 * @param {Object} source
 */
function merge(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (UNSAFE_KEYS.includes(key)) {
      continue;
    } // prevents prototype pollution

    const own = Object.getOwnPropertyDescriptor(target, key);
    if (own?.get && !own.set) {
      continue;
    }
    if (typeof own?.value === "function") {
      continue;
    }

    // @ts-expect-error
    if (isObject(value) && isObject(target[key])) {
      // @ts-expect-error
      merge(target[key], value);
    } else {
      // @ts-expect-error
      target[key] = value;
    }
  }
}

/**
 * @typedef {Object} EffectPlugin
 * @property {string} name
 * @property {(el: Element) => any} run
 * @property {(attributeName: string) => boolean} match
 * @property {(el: Element) => string[]} [references]  Binding keys this effect reads.
 */

/**
 * @typedef {object} RegistryOptions
 * @property {Element | ShadowRoot} [RegistryOptions.rootElement=document.documentElement]
 */

/**
 * @param {Object} obj
 * @param {...any} args
 */
function dig(obj, ...args) {
  let current = obj;
  for (const key of args) {
    if (current == null) return undefined;
    // @ts-expect-error
    current = current[key];
  }
  return current;
}

/**
 * @typedef {Object} BindingInfo
 * @property {string | null | undefined} scope  The closest `flow-scope` string.
 * @property {Map<string, Controller | null | undefined>} controllers  Closest controller for each referenced name.
 * @property {EffectPlugin[]} effects  The effect plugins whose attributes are on the element.
 */

const CACHE_LIMIT = 2000;

/**
 * Memoizes `compute()` under `key`. Clears the map if it grows past
 * CACHE_LIMIT so pages that generate unique strings can't leak.
 * @template V
 * @param {Map<string, V>} map
 * @param {string} key
 * @param {() => V} compute
 * @returns {V}
 */
function cached(map, key, compute) {
  let value = map.get(key);
  if (value === undefined) {
    if (map.size >= CACHE_LIMIT) map.clear();
    value = compute();
    map.set(key, value);
  }
  return value;
}

/**
 * If there are still more keys to walk, and the current key is undefined, make it an object.
 * `dig_p` after `mkdir_p` ;)
 * @param {Object} obj
 * @param {...any} args
 */
function dig_p(obj, ...args) {
  let current = obj;
  for (const key of args) {
    if (current == null) {
      return null;
    }

    // @ts-expect-error
    if (current[key] == null) {
      // @ts-expect-error
      current[key] = {};
    }

    // @ts-expect-error
    current = current[key];
  }
  return current;
}

export class Application {
  /**
   * Starts the registry and listens.
   * @param {RegistryOptions} options
   */
  static start(options = {}) {
    return new this(options).start();
  }

  /**
   * @param {RegistryOptions} options
   */
  constructor(options = {}) {
    if (!options.rootElement) {
      options.rootElement = document.documentElement;
    }

    if (!(options.rootElement instanceof Element)) {
      throw new Error(
        `The rootElement must be an Element or ShadowRoot. Was given ${options.rootElement}`,
      );
    }

    /**
     * The root element which is where query selectors will be scoped from.
     * @type {Element | ShadowRoot}
     */
    this.rootElement = options.rootElement;

    this.handleMutations = this.handleMutations.bind(this);

    /**
     * Bookkeeping of controllers to be tracked in the effect bindings.
     */

    /**
     * @type {ClearableWeakMap<Controller, number>}
     */
    this._controllerIds = new ClearableWeakMap();

    /** @type {number} */
    this._controllerSequentialId = 0;

    /**
     * A map of all Controller constructors
     * @type {Map<string, typeof Controller>}
     */
    this._controllerConstructorMap = new Map();

    /**
     * Action listeners attached per element, so they can be removed on downgrade.
     * Keyed by the element the action was declared on — even when the listener
     * target is window/document — so removal cleans those up too. Inner map is
     * keyed by the raw action source string for cheap diffing.
     * @type {Map<Element, Map<string, { target: EventTarget, eventName: string, fn: EventListener, options: AddEventListenerOptions }>>}
     */
    this._actionListenerMap = new Map();

    /**
     * A WeakMap of all controller instances attached to a particular element
     * @type {ClearableWeakMap<Element, Map<string, Controller>>}
     */
    this._controllerInstanceMap = new ClearableWeakMap();

    /**
     * A Set of all elements with connected controllers.
     * @type {Set<Element>}
     */
    this._connectedElements = new Set();

    /**
     * A Map to track if a target has connected or not for a particular controller.
     * @type {ClearableWeakMap<Controller, Map<string, Set<Element>>>}
     */
    this._targetConnectionMap = new ClearableWeakMap();

    /**
     * Reverse of `_targetConnectionMap`: which controllers each target element is connected to.
     * @type {Map<Element, Set<Controller>>}
     */
    this._targetOwners = new Map();

    /**
     * last-seen text|attr|prop signature
     * @type {Map<Element, string>}
     */
    this._bindingSignatures = new Map();

    /**
     * If the registry has started listening for new elements.
     * @type {boolean}
     */
    this.started = false;

    /** @type {number} */
    this._pauseCount = 0;

    /**
     * Mutation records waiting for the next microtask to be processed.
     * @type {MutationRecord[]}
     */
    this._pendingRecords = [];

    /** @type {boolean} */
    this._reconcileQueued = false;

    /**
     * Parse results keyed by the raw attribute string. Attribute values repeat
     * a lot across a page (every row of a list), so parse each one once.
     */
    /** @type {Map<string, { key: string, filters: string[] }>} */
    this._textBindingCache = new Map();
    /** @type {Map<string, { negatives: number, scopeString: string | null, keys: string[] }>} */
    this._referenceCache = new Map();
    /** @type {Map<string, Array<import("../internal/action-parser.js").ParsedAction>>} */
    this._actionCache = new Map();

    this._seededScripts = new WeakMap();

    /**
     * Elements which have `flow-text` which have already been seeded.
     * @type {WeakSet<Element>}
     */
    this._seededText = new WeakSet();

    /**
     * What a bound element's scope resolved to the last time its bindings
     * were reconciled. Lets effects skip the ancestor walks on every run.
     * Valid until the element is next reconciled (or loses its bindings).
     * @type {Map<Element, BindingInfo>}
     */
    this._bindingInfo = new Map();

    /** The attribute to use for finding a scope. Defaults to "flow-scope". */
    this.scopeAttribute = "flow-scope";

    /** The attribute to use for finding a 2way binding. Defaults to "flow-bind". */
    this.bindAttribute = "flow-bind";

    /** The attribute to use for finding a controller. Defaults to "flow-controller". */
    this.controllerAttribute = "flow-controller";

    /**
     * @type {(node: Element) => string | null | undefined}
     */
    this.getControllerBinding = (node) => {
      return node.getAttribute?.(this.controllerAttribute);
    };

    /**
     * The attribute to use for finding a target within a controller. Defaults to "flow-target".
     */
    this.targetAttribute = "flow-target";

    /**
     * The attribute to use for writing `textContent`. Defaults to "flow-text".
     */
    this.textAttribute = "flow-text";

    /**
     * The attribute to use for finding actions. Defaults to "flow-action".
     */
    this.actionAttribute = "flow-action";

    /**
     * @type {(node: Element) => string | string[] | null | undefined}
     */
    this.getTargetBinding = (node) => {
      return node.getAttribute?.(this.targetAttribute);
    };

    /**
     * The attribute to use for finding text updates. Defaults to "flow-text".
     * @type {(node: Element) => string | null | undefined}
     */
    this.getTextBinding = (node) => {
      return node.getAttribute?.(this.textAttribute);
    };

    /**
     * Always returns a string. If no text binding found, returns null.
     * @param {Element} el
     * @returns {string | null}
     */
    this.parseTextBinding = (el) => {
      const binding = this.getTextBinding(el);

      if (!binding) {
        return null;
      }

      const { key, filters } = cached(this._textBindingCache, binding, () => {
        const [first, ...rest] = binding.split("|");
        return { key: first.trim(), filters: rest.map((str) => str.trim()) };
      });

      let value = this.resolveFiltered(el, binding);

      return value == null ? "" : String(value);
    };

    /**
     * @type {(node: Element) => string | null | undefined}
     */
    this.getActionBinding = (node) => {
      return node.getAttribute?.(this.actionAttribute);
    };

    /**
     * The attribute to use for finding scopes. scopes are the "data" you're trying to read. Defaults to "flow-scope".
     * @type {(node: Element) => null | undefined | string}
     */
    this.getScopeBinding = (node) => {
      return node.getAttribute?.(this.scopeAttribute);
    };

    /**
     * The attribute for binding an attribute! (how fun is that!). Defaults to "flow-attr"
     */
    this.attributeBindingAttribute = "flow-attr";

    /**
     * @type {(node: Element) => null | undefined | string}
     */
    this.getAttributeBinding = (node) => {
      return node.getAttribute?.(this.attributeBindingAttribute);
    };

    /**
     * The attribute for binding an attribute! (how fun is that!). Defaults to "flow-attr"
     */
    this.propertyBindingAttribute = "flow-prop";

    /**
     * The attribute to use for binding properties. Defaults to "flow-prop".
     * @type {(node: Element) => null | undefined | string}
     */
    this.getPropertyBinding = (node) => {
      return node.getAttribute?.(this.propertyBindingAttribute);
    };

    this.modifierSchema = /** @const */ {
      ctrl: "ctrlKey",
      alt: "altKey",
      meta: "metaKey",
      shift: "shiftKey",
    };

    /**
     * @type {Record<string, string | RegExp>}
     */
    this.keymapSchema = {
      enter: "Enter",
      tab: `Tab`,
      esc: `Escape`,
      space: ` `,
      up: `ArrowUp`,
      down: `ArrowDown`,
      left: `ArrowLeft`,
      right: `ArrowRight`,
      home: `Home`,
      end: `End`,
      page_up: `PageUp`,
      page_down: `PageDown`,
      [`[a-z]`]: /^[a-z]$/,
      [`[0-9]`]: /^[0-9]$/,
    };

    /**
     * @type {Record<string, (el: Element) => unknown>}
     */
    this.twoWayBindingSchema = {
      "input[type='checkbox']": (element) => {
        return /** @type {HTMLInputElement} */ (element).checked;
      },
      "input[type='radio']": (element) => {
        const elements = /** @type {HTMLInputElement} */ (element).form
          ?.elements;

        if (!elements) {
          return null;
        }

        return (
          /** @type {HTMLInputElement} */ (
            Array.from(elements).find((el) => {
              return (
                /** @type {HTMLInputElement} */ (el).name ===
                  /** @type {HTMLInputElement} */ (element).name &&
                /** @type {HTMLInputElement} */ (el).checked === true
              );
            })
          )?.value ?? null
        );
      },
      input: (element) => {
        return /** @type {HTMLInputElement} */ (element).value;
      },
      select: /** @param {Element} el */ (el) => {
        const element = /** @type {HTMLSelectElement} */ (el);

        if (!element.multiple) {
          return element.value;
        }

        return Array.from(element.selectedOptions, (o) => o.value);
      },
      default: (element) => {
        return /** @type {HTMLInputElement} */ (element).value;
      },
    };

    this._stateRef = ref({});

    this.forms = document.forms;

    this.effectScheduler = new EffectScheduler((fn) => this.flushChanges(fn));

    /**
     * @type {Map<Element, import("@vue/reactivity").EffectScope>}
     */
    this._bindingScopes = new Map();

    this._formState = new WeakMap();

    /** Forms between their "reset" event and our sync for 2 way binding
     * @type {WeakSet<HTMLFormElement>}
     */
    this._resettingForms = new WeakSet();

    /**
     * These are events to listen for that affect 2 way binding.
     */
    this.formEvents = ["change", "input"];

    /**
     * @param {Event} e
     */
    this.eventUpdateScope = (e) => {
      // this is a lie, but its just for type checking satisfaction.
      const target = /** @type {HTMLInputElement | null} */ (e.target);

      if (!target) {
        return;
      }

      this._writeState(target);
      this._syncFormFields(target);
    };

    /**
     * Object of filters. Filters are used to transform values.
     */
    this.filters = {};

    const self = this;

    /** @param {Event} e */
    this.eventResetForm = (e) => {
      const form = /** @type {HTMLFormElement} */ (e.target);

      // Add the form so we can make sure we don't accidentally overwrite while its resetting.
      this._resettingForms.add(form);

      // "reset" fires BEFORE the values are restored, so wait a tick.
      setTimeout(() => {
        this._resettingForms.delete(form);
        if (!this.started || e.defaultPrevented) return;

        for (const el of form.elements) {
          if (el.hasAttribute(this.bindAttribute)) {
            const input = /** @type {HTMLInputElement} */ (el);
            const target = this._bindingTarget(el);

            // _writeState skips unchecked radios, so handle a group with no default.
            const noRadioChecked =
              input.type === "radio" &&
              !Array.from(form.elements).some((other) => {
                const o = /** @type {HTMLInputElement} */ (other);
                return o.name === input.name && o.checked;
              });

            if (noRadioChecked && target) target.obj[target.key] = null;
            else this._writeState(el);
          }

          this._syncFormFields(el); // keeps $form correct too
        }
      });
    };

    /**
     * @type {EffectPlugin[]}
     */
    this._effects = [
      {
        name: "__downflow__text",
        run: (el) => this._effectText(el),
        match(attributeName) {
          return attributeName.includes(self.textAttribute);
        },
        references: (el) => {
          const b = this.getTextBinding(el);
          return b ? [b.split("|")[0].trim()] : [];
        },
      },
      {
        name: "__downflow__properties",
        run: (el) => self._effectProperties(el),
        match(attributeName) {
          return attributeName.includes(self.propertyBindingAttribute);
        },
        references: (el) => {
          const pairs = this._parsePairs(this.getPropertyBinding(el));

          if (!pairs) {
            return [];
          }
          return pairs.map(([, key]) => key);
        },
      },
      {
        name: "__downflow__attributes",
        run: (el) => this._effectAttributes(el),
        match(attributeName) {
          return attributeName.includes(self.attributeBindingAttribute);
        },
        references: (el) => {
          const pairs = this._parsePairs(this.getAttributeBinding(el));

          if (!pairs) {
            return [];
          }
          return pairs.map(([, key]) => key);
        },
      },
      {
        name: "__downflow__bind",
        run: (el) => this._effectBind(el),
        match: (name) => name === this.bindAttribute,
        references: (el) => {
          const key = el.getAttribute(this.bindAttribute)?.trim();
          return key ? [key] : [];
        },
      },
    ];
  }

  get state() {
    return this._stateRef.value;
  }

  set state(ctx) {
    if (isRef(ctx)) {
      this._stateRef.value = ctx.value;
    } else {
      this._stateRef.value = ctx;
    }

    if (this.started) {
      this._applySeeds();
    }
  }

  /**
   * Flushes changes and pauses the observer.
   * @param {() => void} fn
   */
  flushChanges(fn) {
    const outermost = this._pauseCount === 0;

    if (outermost) {
      // Anything pending now came from the outside world, not from us.
      const pending = this.observer?.takeRecords() ?? [];
      if (pending.length) this.handleMutations(pending);
    }

    this._pauseCount++;
    try {
      fn();
    } finally {
      this._pauseCount--;
      if (outermost && this.started) {
        const records = this.observer?.takeRecords() ?? [];
        // Ignore our own writes (text nodes, `flow-attr` / `flow-prop` output)
        // to avoid feedback loops, but keep anything structural: inserted or
        // removed elements, and changes to downflow's own attributes.
        const structural = records.filter((r) =>
          r.type === "childList"
            ? hasElement(r.addedNodes) || hasElement(r.removedNodes)
            : this._isDownflowAttribute(
                /** @type {string} */ (r.attributeName),
              ),
        );
        if (structural.length) this.handleMutations(structural);
      }
    }
  }

  /**
   * The attribute to use for finding a controller. Defaults to "flow-target".
   * @param {Element} node
   * @returns {{controllerName: string, target: string}[]}
   */
  parseTargetBinding(node) {
    let binding = this.getTargetBinding(node);

    if (!binding) {
      return [];
    }

    if (!Array.isArray(binding)) {
      binding = [binding];
    }

    // TypeScript doesnt recognize infinity.
    const parsedBinding = binding
      .map((str) => {
        // Strip leading "*" for controllers
        return str.split(/\s+/).map((s) => s.replace(/^\*/, ""));
      })
      .flat(9999);

    if (parsedBinding.length <= 0) {
      return [];
    }

    /** @type {{controllerName: string, target: string}[]} */
    const controllers = [];

    parsedBinding.forEach((str) => {
      if (str.includes(".")) {
        const parsedStr = str.split(".");

        if (parsedStr[0] && parsedStr[1]) {
          controllers.push({
            controllerName: parsedStr[0],
            target: parsedStr[1],
          });
        }
      }
    });

    return controllers;
  }

  /**
   * @param {HTMLFormElement} form
   */
  _fieldsForForm(form) {
    let state = this._formState.get(form);
    if (!state) {
      state = reactive({});
      this._formState.set(form, state);
      for (const _el of form.elements) {
        const el = /** @type {Element & {name: string | null | undefined}} */ (
          _el
        );
        if (el.name) {
          state[el.name] = this._readFormControl(el); // seed initial values
        }
      }
    }
    return state;
  }

  /**
   * @param {Element} el
   */
  _readFormControl(el) {
    for (const [key, fn] of Object.entries(this.twoWayBindingSchema)) {
      if (el.matches(key)) {
        return fn(el);
      }
    }

    return this.twoWayBindingSchema.default(el);
  }

  /**
   * Search upwards from current node to find closest controller for a given name.
   * @param {Element} root
   * @param {string} controllerName
   */
  getClosestController(root, controllerName) {
    /** @type {Controller | null | undefined} */
    let controller = null;

    this.walkParentElements(root, (el) => {
      controller = this.getController(el, controllerName);

      // end the walk early.
      if (controller) {
        return true;
      }
    });

    return /** @type {Controller | null | undefined} */ (controller);
  }

  /**
   * Search upwards from current node to find closest controller for a given name. This *excludes* the root element.
   * @param {Element} root
   * @param {string} controllerName
   */
  getClosestParentController(root, controllerName) {
    /** @type {Controller | null | undefined} */
    let controller = null;

    this.walkParentElements(root, (el) => {
      if (root === el) {
        return;
      }

      controller = this.getController(el, controllerName);

      // end the walk early.
      if (controller) {
        return true;
      }
    });

    return controller;
  }

  /**
   * Search upwards from current node to find closest controller for a given name.
   * @param {Element} root
   * @param {string} controllerName
   * @returns {Element | null | undefined}
   */
  getClosestControllerElement(root, controllerName) {
    /** @type {Controller | undefined | null} */
    let controller = null;

    /**
     * @type {Element | null}
     */
    let element = null;

    this.walkParentElements(root, (el) => {
      /** Don't skip root because the closest controller could be the current controller. */
      controller = this.getController(el, controllerName);

      // end the walk early.
      if (controller) {
        element = el;
        return true;
      }
    });

    return element;
  }

  /**
   * Search upwards from current node to find closest scope for a given name.
   * @param {Element} root
   * @returns {string | undefined | null}
   */
  getClosestScopeString(root) {
    /** @type {string | null | undefined} */
    let scopeString = null;

    this.walkParentElements(root, (el) => {
      scopeString = this.getScopeBinding(el);

      if (scopeString) {
        // end the walk early.
        return true;
      }
    });

    return scopeString;
  }

  /**
   * @param {string} key
   * @returns {{ negatives: number, scopeString: string | null, keys: string[] }}
   */
  _parseReference(key) {
    return cached(this._referenceCache, key, () =>
      this._parseReferenceUncached(key),
    );
  }

  /**
   * @param {string} key
   * @returns {{ negatives: number, scopeString: string | null, keys: string[] }}
   */
  _parseReferenceUncached(key) {
    let negatives = 0;
    while (key[negatives] === "!") negatives++;

    const keys = key.slice(negatives).split(".");
    let scopeString = null;
    if (keys[0].startsWith("*") || keys[0].startsWith("$")) {
      scopeString = keys.shift() || null;
    }

    if (scopeString === "$form") {
      console.warn(
        `downflow: "$form" is the form element. Read field values with "$formFields.${keys.slice(1).join(".")}"`,
      );
    }

    return { negatives, scopeString, keys };
  }

  /**
   * @param {Element} el
   * @param {string | null} key
   */
  resolveValue(el, key) {
    if (!key) return null;

    const { negatives, scopeString, keys } = this._parseReference(key);
    const scope = this.resolveScope(el, scopeString);

    let value = dig(scope, ...keys);
    if (isRef(value)) value = value.value;

    for (let i = 0; i < negatives; i++) value = !value;
    return value;
  }

  /**
   * Starts the registry and listens.
   * @param {RegistryOptions} options
   */
  start(options = {}) {
    this.abortController = new AbortController();
    this.rootElement =
      options.rootElement || this.rootElement || document.documentElement;

    // move the form listeners here — in the constructor abortController is undefined,
    // so they were never tied to the signal and leaked across stop/start.
    this.formEvents.forEach((evt) => {
      this.rootElement.addEventListener(evt, this.eventUpdateScope, {
        signal: this.abortController?.signal,
      });
    });

    this.rootElement.addEventListener("reset", this.eventResetForm, {
      signal: this.abortController.signal,
    });

    if (!this.started) {
      this._observe();
      this.started = true;
    }
    this.reconcile();
    return this;
  }

  /**
   * Takes records, and then disconnects the observer.
   */
  stop() {
    if (!this.started) return this;
    this.started = false;
    this._reconcileQueued = false;
    this._pendingRecords = [];

    this.observer?.disconnect();

    for (const el of [...this._connectedElements.keys()]) {
      this._destroyElement(el);
    }

    for (const el of [...this._actionListenerMap.keys()]) {
      this._removeActionsForElement(el);
    }

    for (const el of [...this._bindingScopes.keys()]) {
      this._deleteCachedScopes(el);
    }

    this.abortController?.abort("application stopped");

    this._controllerInstanceMap.clear();
    this._actionListenerMap.clear();
    this._targetConnectionMap.clear();
    this._targetOwners.clear();
    this._bindingSignatures.clear();
    this._bindingInfo.clear();
    return this;
  }

  /**
   * Registers a new controller to listen for.
   * @param {typeof Controller} Constructor
   * @param {string} [controllerName] - Use this to override the registration name.
   */
  register(Constructor, controllerName) {
    const name = controllerName || Constructor.controllerName;
    if (!name) {
      console.error(`No "controllerName" given for ${Constructor}.`);
      return;
    }

    this._controllerConstructorMap.set(name, Constructor);

    if (this.started) {
      this.reconcile();
    }
  }

  /**
   * Registers a new controller to listen for.
   * @param {{controllerName: string} | string} strOrObj
   */
  unregister(strOrObj) {
    if (typeof strOrObj === "object") {
      this._controllerConstructorMap.delete(strOrObj.controllerName);
      return;
    }
    this._controllerConstructorMap.delete(strOrObj);
  }

  /**
   * Finds a controller instance based on the element and controllerName.
   * @param {Element} element
   * @param {string} controllerName
   * @return {null | undefined | Controller}
   */
  getController(element, controllerName) {
    let map = this._controllerInstanceMap.get(element);
    if (!map) return;
    return map.get(controllerName);
  }

  /**
   * @param {string} controllerName
   * @return {undefined | null | typeof Controller}
   */
  _getConstructor(controllerName) {
    return this._controllerConstructorMap.get(controllerName);
  }

  _observe() {
    let root = this.rootElement;

    if (!this.observer) {
      this.observer = new MutationObserver(this.handleMutations);
    }

    this.observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }

  /**
   * @param {string} name
   */
  _isDownflowAttribute(name) {
    return (
      name.startsWith("flow-") ||
      name === this.controllerAttribute ||
      name === this.targetAttribute ||
      name === this.scopeAttribute
    );
  }

  /**
   * Batches mutation records and processes them on the next microtask.
   * @param {MutationRecord[]} mutations
   */
  handleMutations(mutations) {
    for (const record of mutations) this._pendingRecords.push(record);

    if (this._reconcileQueued) return;
    this._reconcileQueued = true;
    queueMicrotask(() => {
      this._reconcileQueued = false;
      const records = this._pendingRecords;
      this._pendingRecords = [];
      if (this.started) {
        this._processMutations(records);
      }
    });
  }

  /**
   * Incremental reconcile: only touches the parts of the DOM the records point at,
   * instead of walking all of `rootElement`.
   * @param {MutationRecord[]} records
   */
  _processMutations(records) {
    if (records.length === 0) return;

    const root = this.rootElement;

    /** Subtrees that need every element reconciled (inserted nodes, scope / controller swaps). @type {Set<Element>} */
    const subtreeRoots = new Set();
    /** Single elements to reconcile (attribute changes). @type {Set<Element>} */
    const elements = new Set();
    /** Subtrees that were removed and may need tearing down. @type {Set<Element>} */
    const removedRoots = new Set();

    for (const record of records) {
      if (record.type === "childList") {
        for (const node of record.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          subtreeRoots.add(/** @type {Element} */ (node));
        }
        for (const node of record.removedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          removedRoots.add(/** @type {Element} */ (node));
        }
        continue;
      }

      if (record.type === "attributes") {
        const el = /** @type {Element} */ (record.target);
        const name = /** @type {string} */ (record.attributeName);

        // Controller / scope changes affect what every descendant binding
        // resolves to, and which controller descendant targets belong to.
        if (name === this.controllerAttribute || name === this.scopeAttribute) {
          subtreeRoots.add(el);
        } else {
          elements.add(el);
        }
      }
    }

    this.flushChanges(() => {
      this._applySeeds();

      /** @type {Set<Element>} */
      const visited = new Set();

      /** @param {Element} el */
      const visit = (el) => {
        if (visited.has(el)) return;
        visited.add(el);
        this._reconcileElement(el);
      };

      // Records describe intermediate states; always act on where nodes ended up.
      for (const subtree of subtreeRoots) {
        if (root.contains(subtree)) this.walkElements(subtree, visit);
      }

      for (const el of elements) {
        if (root.contains(el)) visit(el);
      }

      for (const subtree of removedRoots) {
        if (root.contains(subtree)) continue; // moved, not removed.
        this.walkElements(subtree, (el) => {
          if (!root.contains(el)) this._teardownElement(el);
        });
      }

      // Controllers are stable, time to handle targets. A target's owner can only
      // change if the target itself, or an ancestor's controller, changed, and
      // both of those cases put the target in `visited`.
      for (const el of visited) {
        this._reconcileTargetElement(el);
      }
    });
  }

  /**
   * Reconciles controllers, actions and bindings for a single element.
   * @param {Element} el
   */
  _reconcileElement(el) {
    // Anything cached about this element's ancestors may be stale now; it is
    // rebuilt by `_reconcileBindings` below.
    this._bindingInfo.delete(el);
    this._syncFormFields(el);
    this._reconcileControllers(el); // desired flow-controller names vs connected
    this._reconcileActions(el); // desired action sources vs listener map
    this._reconcileBindings(el); // rebind only if a binding changed

    if (el.hasAttribute(this.bindAttribute)) {
      this._effectBind(el);
    }
  }

  /**
   * Disconnects controllers, removes actions and stops bindings for an element that left the DOM.
   * Controller instances are kept so a quick re-append reuses them.
   * @param {Element} el
   */
  _teardownElement(el) {
    if (this._connectedElements.has(el)) this._disconnectElement(el);
    this._disconnectTargetElement(el);
    this._removeActionsForElement(el);
    this._deleteCachedScopes(el);
  }

  /**
   * Full reconcile: walks all of `root`. Used on start / register. Mutations go
   * through the incremental `_processMutations` instead.
   */
  reconcile(root = this.rootElement) {
    const seen = new Set();

    this.flushChanges(() => {
      this._applySeeds();

      // Walk the DOM. Find any changes and upgrade / downgrade accordingly.
      this.walkElements(root, (el) => {
        seen.add(el);
        this._reconcileElement(el);
      });

      // Find detached elements
      for (const el of this._connectedElements) {
        if (!seen.has(el)) {
          // Don't fully delete this controller so we can re-use it if its rapidly connected / disconnected via moves.
          this._disconnectElement(el);
        }
      }

      for (const el of [...this._actionListenerMap.keys()]) {
        if (!seen.has(el)) {
          this._removeActionsForElement(el);
        }
      }

      for (const el of [...this._bindingScopes.keys()]) {
        if (!seen.has(el)) {
          this._deleteCachedScopes(el);
        }
      }

      // Controllers are stable, time to handle targets
      for (const el of [...this._targetOwners.keys()]) {
        if (!seen.has(el)) this._disconnectTargetElement(el);
      }

      for (const el of seen) {
        this._reconcileTargetElement(el);
      }
    });
  }

  /**
   * @param {Element} el
   */
  _reconcileControllers(el) {
    const binding = this.getControllerBinding(el);
    if (!binding && !this._controllerInstanceMap.has(el)) return;
    const desired = new Set(
      binding ? this.parseControllerNamesFromString(binding) : [],
    );

    for (const name of desired) {
      this._createControllerInstance(name, el); // idempotent: creates + connects
    }

    const map = this._controllerInstanceMap.get(el);
    if (!map) return;
    const names = [];
    for (const name of map.keys()) {
      if (!desired.has(name)) {
        names.push(name);
      }
    }

    for (const name of names) {
      this._destroyElement(el, name);
    }
  }

  /**
   * Walks from `rootNode` up through its ancestors, stopping at `this.rootElement`.
   * Return `true` from the callback to stop early.
   * @param {Element | ShadowRoot} rootNode
   * @param {(node: Element) => unknown} callback
   */
  walkParentElements(rootNode, callback) {
    // Plain `parentElement` hops: this runs for every binding lookup and every
    // action dispatch, so avoid allocating a TreeWalker each time.
    let el = /** @type {Element | null} */ (rootNode);

    while (el) {
      // If true, return early so we don't keep walking.
      if (callback(el) === true) return;
      if (el === this.rootElement) return;
      el = el.parentElement;
    }
  }

  /**
   * @param {Element | ShadowRoot} rootNode
   * @param {(node: Element, treeWalker: TreeWalker) => unknown} callback
   */
  walkElements(rootNode, callback) {
    const treeWalker = document.createTreeWalker(
      rootNode,
      NodeFilter.SHOW_ELEMENT,
    );

    /** @type {null | Node} */
    let node = treeWalker.currentNode;

    while (node) {
      let el = /** @type {Element} */ (node);
      callback(el, treeWalker);
      node = treeWalker.nextNode();
    }
  }

  /**
   * Fires disconnect lifecycle but KEEPS the instance for potential re-append.
   * @param {Element} element
   * @param {string} [controllerName]
   */
  _disconnectElement(element, controllerName) {
    const map = this._controllerInstanceMap.get(element);
    if (!map) return;
    const names = controllerName ? [controllerName] : [...map.keys()];
    const ary = [];

    for (const name of names) {
      const inst = map.get(name);
      if (!inst || !inst.isConnected) {
        continue;
      }
      this._disconnectAllTargets(inst);
      inst.disconnectedCallback?.();
      inst.isConnected = false;
      // NOTE: instance stays in the map; targets map entry stays too
      ary.push({ controller: inst, name });
    }

    this._syncConnectedElement(element);
    return { map: map, disconnectedControllers: ary };
  }

  /**
   * Fully destroys the controller - attribute removed or app stopped.
   * @param {Element} element
   * @param {string} [controllerName]
   */
  _destroyElement(element, controllerName) {
    const retVal = this._disconnectElement(element, controllerName);
    if (!retVal) {
      return;
    }
    const { map, disconnectedControllers } = retVal;

    for (const { controller, name } of disconnectedControllers) {
      this._targetConnectionMap.delete(controller);
      map.delete(name);
    }

    if (map.size === 0) {
      this._controllerInstanceMap.delete(element);
    }
  }
  /**
   * Keep the element-level index in sync with controller-level state.
   * An element is "connected" if at least one of its controllers is connected.
   * @param {Element} el
   */
  _syncConnectedElement(el) {
    const map = this._controllerInstanceMap.get(el);
    let anyConnected = false;
    if (map) {
      for (const inst of map.values()) {
        if (inst.isConnected) {
          anyConnected = true;
          break;
        }
      }
    }

    if (anyConnected) {
      this._connectedElements.add(el);
    } else {
      this._connectedElements.delete(el);
    }
  }

  /**
   * @param {Element} element
   */
  _removeActionsForElement(element) {
    const listeners = this._actionListenerMap.get(element);
    if (!listeners) return;

    listeners.forEach(({ target, eventName, fn, options }) => {
      target?.removeEventListener?.(eventName, fn, options);
    });

    this._actionListenerMap.delete(element);
  }

  /**
   * @param {string} controllerName
   * @param {Element} el
   */
  _createControllerInstance(controllerName, el) {
    let map = this._controllerInstanceMap.get(el);

    if (!map) {
      map = new Map();
      this._controllerInstanceMap.set(el, map);
    }

    let inst = map.get(controllerName);
    if (!inst) {
      const Constructor = this._getConstructor(controllerName);
      if (!Constructor) {
        return;
      }
      inst = new Constructor({
        element: /** @type {HTMLElement} */ (el),
        application: /** @type {Application} */ (this),
        controllerName,
      });
      inst.initialize();
      map.set(controllerName, inst);

      for (const _script of el.querySelectorAll(SEEDS)) {
        const script = /** @type {HTMLScriptElement} */ (_script);
        const owner = script?.parentElement?.closest(
          `[${this.controllerAttribute}~="${CSS.escape(controllerName)}"]`,
        );
        if (
          owner === el &&
          script.getAttribute("flow-state") === `*${controllerName}`
        ) {
          this._applySeed(script, inst.state);
        }
      }
    }

    if (!inst.isConnected) {
      inst.isConnected = true;
      inst.connectedCallback?.();
    }

    this._syncConnectedElement(el);
  }
  /** @param {Element} el */
  _reconcileActions(el) {
    const attr = this.getActionBinding(el);
    if (!attr && !this._actionListenerMap.has(el)) return;
    const desired = new Set();

    if (attr) {
      for (const parsed of this._parseActionsFromString(attr)) {
        desired.add(parsed.source);
        if (!this._actionListenerMap.get(el)?.has(parsed.source)) {
          this.addParsedActionToElement(parsed, el);
        }
      }
    }

    const listeners = this._actionListenerMap.get(el);

    if (!listeners) {
      return;
    }

    for (const source of [...listeners.keys()]) {
      if (desired.has(source)) {
        continue;
      }
      const rec = listeners.get(source);
      rec?.target?.removeEventListener?.(rec.eventName, rec.fn, rec.options);
      listeners.delete(source);
    }

    if (listeners.size === 0) {
      this._actionListenerMap.delete(el);
    }
  }

  /**
   * Takes an attribute and turns it into an array of controller names.
   * @param {string} str
   * @return {Array<string>}
   */
  parseControllerNamesFromString(str) {
    return str?.split(/\s+/) || [];
  }

  /**
   * @param {Controller} controller
   * @param {string} targetName
   */
  targetsForController(controller, targetName) {
    const { element, controllerName } = controller;

    const targetSelector = `
      [${CSS.escape(this.targetAttribute)}~="${CSS.escape(controllerName)}.${CSS.escape(targetName)}"],
      [${CSS.escape(this.targetAttribute)}~="*${CSS.escape(controllerName)}.${CSS.escape(targetName)}"]
  `;

    const controllerSelector = `
      [${CSS.escape(this.controllerAttribute)}~="${CSS.escape(controllerName)}"]
    `;

    return Array.from(element.querySelectorAll(targetSelector)).filter(
      (target) => {
        return target.parentElement?.closest(controllerSelector) === element;
      },
    );
  }

  /**
   * @param {string} str
   * @return {Array<string>}
   */
  _parseControllersFromTargetAttribute(str) {
    /**
     * @type {Array<string>}
     */
    const ary = [];

    str.split(/\s+/).forEach((targetString) => {
      const splitStr = targetString.split(/\./);

      const controllerName = splitStr[0];
      ary.push(controllerName);
    });

    return ary;
  }

  /**
   * @param {string} str
   * @return {Array<import("../internal/action-parser.js").ParsedAction>}
   */
  _parseActionsFromString(str) {
    return cached(this._actionCache, str, () =>
      this._parseActionsFromStringUncached(str),
    );
  }

  /**
   * @param {string} str
   * @return {Array<import("../internal/action-parser.js").ParsedAction>}
   */
  _parseActionsFromStringUncached(str) {
    /** @type {Array<import("../internal/action-parser.js").ParsedAction>} */
    const parsedActions = [];

    str
      .trim()
      .split(/\s+/)
      .forEach((str) => {
        str = str.trim();
        if (str) {
          const parsedAction = new ActionParser(str).parse();
          if (parsedAction.errors.length > 0) {
            return;
          }

          parsedActions.push(parsedAction);
        }
      });

    return parsedActions;
  }

  /**
   * @param {import("../internal/action-parser.js").ParsedAction} parsedAction
   * @param {Element} element
   */
  addParsedActionToElement(parsedAction, element) {
    if (parsedAction.errors.length > 0) {
      return;
    }

    const {
      controllerFunction,
      controllerName,
      eventName,
      globalTarget,
      eventModifier,
      additionalEventModifiers,
      actionOptions,
    } = parsedAction;

    const _controllerName = /** @type {any} */ (controllerName);
    if (_controllerName instanceof Error) {
      return;
    }

    if (!eventName) {
      return;
    }

    const keymapSchema = this.keymapSchema;
    const modifierSchema = this.modifierSchema;
    const self = this;

    /**
     * @param {Event} evt
     */
    const fn = function (evt) {
      let shouldCallFunction = true;
      let controller = null;

      if (controllerName === "$app") {
        controller = self.state;
      } else if (controllerName === "$form") {
        controller = self.getAssociatedForm(element);
      } else if (controllerName === "$formState") {
        const form = self.getAssociatedForm(element);

        if (form) {
          controller = self._fieldsForForm(form);
        } else {
          console.error(element);
          console.error("No form associated with this element.");
        }
      } else if (controllerName?.startsWith("$")) {
        // TODO: For when we implement "loop" scopes.
      } else if (controllerName) {
        // The controller may not always be at the element level. We need to search for its closest parent controller, we use closest on the target *IN CASE* the controller is defined on the current element.
        controller = self.getClosestController(element, controllerName);
      } else {
        const scopeStr = self.getClosestScopeString(element);
        if (scopeStr?.startsWith("*")) {
          const instance = self.getClosestController(
            element,
            scopeStr.slice(1),
          );
          const name = controllerFunction?.split(".")[0];
          // instance first, then its state
          controller =
            instance && name && name in instance ? instance : instance?.state;
        } else {
          controller = self.resolveScope(element);
        }
      }

      if (eventModifier && evt instanceof KeyboardEvent) {
        // "esc" -> "Escape". Names not in the map, like "a", stay as they are.
        const expected = keymapSchema[eventModifier] ?? eventModifier;

        const keyMatches =
          evt.key === expected || evt.key.toLowerCase() === expected;

        shouldCallFunction =
          keyMatches &&
          additionalEventModifiers.every((modifier) => {
            const name = /** @type {keyof typeof modifierSchema} */ (modifier);
            const prop =
              /** @type {"ctrlKey" | "altKey" | "metaKey" | "shiftKey"} */ (
                modifierSchema[name]
              );
            return evt[prop];
          });
      }

      // This will need to check the keymapSchema to see if it should fire.

      if (shouldCallFunction && controllerFunction) {
        // controller function may contain `.`, so dig for the keys.
        if (controller) {
          let keys = controllerFunction.split(".");
          let scope = controller;

          let fnString = controllerFunction;

          if (keys.length > 1) {
            // @ts-expect-error
            fnString = keys.pop();

            scope = dig(controller, ...keys);
          }

          if (
            typeof scope === "object" &&
            typeof scope[fnString] === "function"
          ) {
            scope[fnString].call(controller, evt);
          }
        }
      }
    };

    let target = element;
    if (globalTarget) {
      // @ts-expect-error
      target = globalThis[globalTarget];

      if (!target) {
        console.log(element);
        console.error(`"${globalTarget}" does not exist on "globalThis"`);
        return;
      }

      if (typeof target.addEventListener !== "function") {
        console.log(element);
        console.error(`${target} does not have an "addEventListener" function`);
        return;
      }
    }

    /**
     * @type {Record<string, boolean>}
     */
    const options = {};
    actionOptions.forEach((option) => {
      if (option.startsWith("!")) {
        options[option.slice(1)] = false;
        return;
      }

      options[option] = true;
    });

    target.addEventListener(eventName, fn, {
      ...options,
      signal: this.abortController?.signal,
    });

    let listeners = this._actionListenerMap.get(element);
    if (!listeners) {
      listeners = new Map();
      this._actionListenerMap.set(element, listeners);
    }

    // Idempotent: if this exact action is somehow already bound, drop the old one.
    const existing = listeners.get(parsedAction.source);
    if (existing) {
      existing.target.removeEventListener(
        existing.eventName,
        existing.fn,
        existing.options,
      );
    }

    listeners.set(parsedAction.source, { target, eventName, fn, options });
  }

  /**
   * Re-checks every target of a controller by querying its subtree.
   * The reconcile paths use the cheaper per-element `_reconcileTargetElement`.
   * @param {Controller} controller
   */
  _reconcileTargets(controller) {
    const Ctor = /** @type {typeof Controller} */ (controller.constructor);

    Ctor.targets.forEach((targetName) => {
      const desired = new Set(
        this.targetsForController(controller, targetName),
      );

      for (const el of desired) {
        this._connectTarget(controller, targetName, el);
      }
      const connected = this._targetConnectionMap
        .get(controller)
        ?.get(targetName);
      for (const el of [...(connected ?? [])]) {
        if (desired.has(el)) continue;
        this._disconnectTarget(controller, targetName, el);
      }
    });
  }

  /**
   * Works out which controllers `el` should currently be a target of, and
   * connects / disconnects the difference.
   * A target belongs to the closest ancestor with a matching controller, as
   * long as that controller is connected and declares the target name.
   * @param {Element} el
   */
  _reconcileTargetElement(el) {
    const owners = this._targetOwners.get(el);
    const binding = this.parseTargetBinding(el);
    if (!binding && !owners) return;

    /** @type {Map<Controller, Set<string>>} */
    const desired = new Map();

    for (const obj of binding) {
      const { controllerName, target: targetName } = obj;
      if (!controllerName || !targetName) {
        continue;
      }

      const ownerEl = el.parentElement?.closest(
        `[${CSS.escape(this.controllerAttribute)}~="${CSS.escape(controllerName)}"]`,
      );
      if (!ownerEl) continue;

      const controller = this.getController(ownerEl, controllerName);
      if (!controller?.isConnected) continue;

      const Ctor = /** @type {typeof Controller} */ (controller.constructor);
      if (!Ctor.targets.includes(targetName)) continue;

      let names = desired.get(controller);
      if (!names) desired.set(controller, (names = new Set()));
      names.add(targetName);
    }

    if (owners) {
      for (const controller of [...owners]) {
        const byName = this._targetConnectionMap.get(controller);
        if (!byName) continue;
        for (const [targetName, set] of byName) {
          if (!set.has(el)) continue;
          if (desired.get(controller)?.has(targetName)) continue;
          this._disconnectTarget(controller, targetName, el);
        }
      }
    }

    for (const [controller, names] of desired) {
      for (const targetName of names) {
        this._connectTarget(controller, targetName, el);
      }
    }
  }

  /**
   * Disconnects `el` from every controller it is currently a target of.
   * @param {Element} el
   */
  _disconnectTargetElement(el) {
    const owners = this._targetOwners.get(el);
    if (!owners) return;
    for (const controller of [...owners]) {
      const byName = this._targetConnectionMap.get(controller);
      if (!byName) continue;
      for (const [targetName, set] of byName) {
        if (set.has(el)) this._disconnectTarget(controller, targetName, el);
      }
    }
    this._targetOwners.delete(el);
  }

  /**
   * Idempotent. Records the connection both ways and fires `[name]TargetConnected`.
   * @param {Controller} controller
   * @param {string} targetName
   * @param {Element} el
   */
  _connectTarget(controller, targetName, el) {
    let byName = this._targetConnectionMap.get(controller);
    if (!byName) {
      byName = new Map();
      this._targetConnectionMap.set(controller, byName);
    }
    let set = byName.get(targetName);
    if (!set) {
      set = new Set();
      byName.set(targetName, set);
    }
    if (set.has(el)) return;
    set.add(el);

    let owners = this._targetOwners.get(el);
    if (!owners) {
      owners = new Set();
      this._targetOwners.set(el, owners);
    }
    owners.add(controller);

    this._fireTargetConnected(controller, targetName, el);
  }

  /**
   * Idempotent. Removes the connection both ways and fires `[name]TargetDisconnected`.
   * @param {Controller} controller
   * @param {string} targetName
   * @param {Element} el
   */
  _disconnectTarget(controller, targetName, el) {
    const byName = this._targetConnectionMap.get(controller);
    const set = byName?.get(targetName);
    if (!byName || !set?.delete(el)) return;

    let stillOwned = false;
    for (const other of byName.values()) {
      if (other.has(el)) {
        stillOwned = true;
        break;
      }
    }
    if (!stillOwned) {
      const owners = this._targetOwners.get(el);
      owners?.delete(controller);
      if (owners?.size === 0) this._targetOwners.delete(el);
    }

    this._fireTargetDisconnected(controller, targetName, el);
  }

  /**
   * @param {Controller} controller
   * @param {string} targetName
   * @param {Element} target
   */
  _fireTargetConnected(controller, targetName, target) {
    const fn = /** @type {any} */ (controller)[`${targetName}TargetConnected`];
    if (typeof fn === "function") fn.call(controller, target);
  }

  /**
   * @param {Controller} controller
   * @param {string} targetName
   * @param {Element} target
   */
  _fireTargetDisconnected(controller, targetName, target) {
    const fn = /** @type {any} */ (controller)[
      `${targetName}TargetDisconnected`
    ];
    if (typeof fn === "function") fn.call(controller, target);
  }

  /**
   * @param {Controller} controller
   */
  _disconnectAllTargets(controller) {
    const byName = this._targetConnectionMap.get(controller);
    if (!byName) return;
    for (const [targetName, set] of byName) {
      for (const target of [...set]) {
        this._disconnectTarget(controller, targetName, target);
      }
    }
  }

  /**
   * @param {(...args: any[]) => any} callback
   */
  _runEffect(callback) {
    const runner = effect(callback, {
      scheduler: () => this.effectScheduler.schedule(runner),
    });
  }

  /**
   * One effect per plugin, so a change only re-runs the bindings that read it.
   * @param {Element} el
   * @param {EffectPlugin[]} [effects] - Defaults to every registered effect.
   */
  _runEffects(el, effects = this._effects) {
    for (const plugin of effects) {
      this._runEffect(() => plugin.run(el));
    }
  }

  /**
   * @param {Element} el
   */
  _effectText(el) {
    const binding = this.getTextBinding(el)?.trim();
    if (!binding) return;

    // Until downflow has rendered this element once, server text is left alone
    // if the key has no value. If we can, we use that text as the value.
    if (!this._seededText.has(el)) {
      if (this.resolveFiltered(el, binding) === undefined) {
        this._seedFromText(el, binding);

        if (this.resolveFiltered(el, binding) === undefined) {
          return;
        }
      }

      this._seededText.add(el);
    }

    const text = this.parseTextBinding(el);

    if (text == null) {
      return;
    }

    if (el.textContent !== text) el.textContent = text;
  }

  /**
   * @param {Element} el
   */
  _effectAttributes(el) {
    const pairs = this._parsePairs(this.getAttributeBinding(el));
    if (!pairs) {
      return;
    }
    for (const [attr, key] of pairs) {
      const value = this.resolveFiltered(el, key);

      if (value === undefined) {
        continue;
      } // Unseeded.
      if (value === null || typeof value === "boolean") {
        // was actually seed
        el.toggleAttribute(attr, Boolean(value));
      } else {
        el.setAttribute(attr, String(value));
      }
    }
  }

  /**
   * @param {Element} el
   * @param {string | null | undefined} [scopeStr]
   */
  resolveScope(el, scopeStr) {
    // Resolved while reconciling this element's bindings; saves two ancestor
    // walks per effect run. Only *which* controller is cached: `.scope` is
    // still read here so effects keep tracking it reactively.
    const info = this._bindingInfo.get(el);

    if (!scopeStr) {
      scopeStr = info ? info.scope : this.getClosestScopeString(el);
    }

    if (!scopeStr || scopeStr === "$app") {
      return /** @type {Application["state"]} */ (this.state);
    }

    if (scopeStr !== "$form" && scopeStr.startsWith("*")) {
      scopeStr = scopeStr.slice(1);

      const controller = info?.controllers.has(scopeStr)
        ? info.controllers.get(scopeStr)
        : this.getClosestController(el, scopeStr);

      return controller ? controller.state : null;
    }

    if (scopeStr !== "$form" && scopeStr !== "$formFields") {
      console.warn(`downflow: unknown scope "${scopeStr}"`, el);
      return null;
    }

    // `$form`
    const form = this.getAssociatedForm(el);

    if (scopeStr === "$form") {
      return form;
    }

    if (scopeStr === "$formFields") {
      if (form) {
        return this._fieldsForForm(form);
      }
    }
  }

  /**
   * @param {Element} el
   */
  _effectProperties(el) {
    const pairs = this._parsePairs(this.getPropertyBinding(el));

    if (!pairs) {
      return;
    }

    for (const [prop, key] of pairs) {
      const value = this.resolveFiltered(el, key);
      if (value === undefined) continue; // This was not seeded

      // @ts-expect-error
      el[prop] = value;
    }
  }

  /**
   * @param {Element} el
   */
  getAssociatedForm(el) {
    if (!el) {
      return null;
    }

    const formAttr = el.getAttribute?.("form");
    const rootNode = /** @type {Element} */ (el.getRootNode() || document);
    const form = /** @type {HTMLFormElement | null} */ (
      formAttr ? rootNode.querySelector(`form#${formAttr}`) : el.closest("form")
    );
    return form;
  }

  /**
   * @param {Element} el
   */
  parseBindings(el) {
    // There are a few ways to define bindings. We can do
    // - `flow-bind="name"`
    // - `flow-bind="*my-controller.name"
    // - `flow-bind="$app.name"
    // - `flow-bind="$app.name"`
    // So we need to be sure we support all the above syntaxes.
    // Start with `flow-bind` attribute. I don't *think* we need to support multiple instances? if we ever do, we can add a `;` delimiter.
    const str = el.getAttribute(this.bindAttribute)?.trim();
    if (!str) return [];

    const { negatives, scopeString, keys } = this._parseReference(str);
    if (
      negatives ||
      str.includes("|") ||
      scopeString === "$form" ||
      keys.length === 0
    ) {
      console.error(`"${str}" is not a supported binding`);
      return [];
    }

    return [{ scopeString, property: keys.join(".") }];
  }

  /**
   * Describes everything an element's bindings depend on (its binding
   * attributes, closest scope, and the identity of every controller they
   * read from) as a string, so we can cheaply tell when they need rebuilding.
   * @param {Element} el
   * @returns {null | { signature: string, info: BindingInfo }}
   */
  _generateSignature(el) {
    if (!el.hasAttributes()) return null;

    let signature = "";
    /** @type {Set<string>} */
    const referenced = new Set();
    /** @type {Set<EffectPlugin>} */
    const matched = new Set();

    for (const name of el.getAttributeNames()) {
      for (const effect of this._effects) {
        if (effect.match(name)) {
          if (signature.length > 0) signature += ">> ";
          signature += name + ">> " + el.getAttribute(name);
          matched.add(effect);

          for (const key of effect.references?.(el) ?? []) {
            const { scopeString } = this._parseReference(key);
            if (scopeString) referenced.add(scopeString);
          }
          break;
        }
      }
    }

    if (signature.length === 0) return null;

    const scope = this.getClosestScopeString(el);
    // Include the scope itself: switching between "", `$app` and `$form`
    // changes what the bindings read without changing any controller.
    signature += `>> scope:${scope ?? ""}`;
    if (scope) referenced.add(scope);

    /** @type {Map<string, Controller | null | undefined>} */
    const controllers = new Map();
    for (let name of referenced) {
      if (name === "$form" || name === "$app") continue;

      if (name.startsWith("*")) {
        name = name.slice(1);
      }

      const controller = this.getClosestController(el, name);
      controllers.set(name, controller);
      signature += `>> controller:${name} >> ${
        controller ? this._idForController(controller) : "none"
      }`;
    }

    return {
      signature,
      info: {
        scope,
        controllers,
        // Keep registration order so effects run in the same order as before.
        effects: this._effects.filter((effect) => matched.has(effect)),
      },
    };
  }

  /** @param {Element} el */
  _reconcileBindings(el) {
    const result = this._generateSignature(el);

    if (!result) {
      if (this._bindingSignatures.has(el)) this._deleteCachedScopes(el);
      return;
    }

    const { signature, info } = result;

    /**
     * Copy it all into a single string for diff porpoises.
     */
    if (this._bindingSignatures.get(el) === signature) {
      this._bindingInfo.set(el, info);
      return;
    }

    this._deleteCachedScopes(el); // stop the old scope. This doesn't remove anything, this allows us to create a new effect scope to be able to listen for changes.

    // Set before the effects run: their first run uses it too.
    this._bindingInfo.set(el, info);

    const scope = effectScope();
    this.flushChanges(() => {
      scope.run(() => {
        this._runEffects(el, info.effects);
      });
    });
    this._bindingScopes.set(el, scope);
    this._bindingSignatures.set(el, signature);
  }

  /**
   * Deletes stored scopes for an element.
   * @param {Element} el
   */
  _deleteCachedScopes(el) {
    const scope = this._bindingScopes.get(el);
    if (scope) {
      scope.stop();
      this._bindingScopes.delete(el);
    }
    this._bindingSignatures.delete(el);
    this._bindingInfo.delete(el);
  }

  /**
   * @param {Controller} controller
   */
  _idForController(controller) {
    let id = this._controllerIds.get(controller);
    if (id == null) {
      this._controllerSequentialId++;
      id = this._controllerSequentialId;
      this._controllerIds.set(controller, id);
    }
    return id;
  }

  /**
   * "disabled:busy aria-label:label" -> [["disabled", "busy"], ["aria-label", "label"]]
   * @param {string | null | undefined} text
   */
  _parsePairs(text) {
    if (!text) {
      return null;
    }

    return (this.trimFilterWhitespace(text).split(/\s+/) ?? [])
      .filter((pair) => pair.includes(":"))
      .map((pair) => {
        const i = pair.indexOf(":");
        return [pair.slice(0, i), pair.slice(i + 1)];
      });
  }

  /**
   * @param {string} text
   */
  trimFilterWhitespace(text) {
    return text?.replace(/\s*\|\s*/g, "|").trim();
  }
  /**
   * @param {Element} el
   * @param {string} binding - e.g. "name|trim|upcase"
   */
  resolveFiltered(el, binding) {
    const [key, ...filters] = binding.split("|").map((s) => s.trim());

    let value = this.resolveValue(el, key);
    for (const filter of filters) {
      // @ts-expect-error
      const filterFunction = this.filters[filter];
      if (typeof filterFunction === "function") {
        value = filterFunction(value);
      }
    }
    return value;
  }

  /** @param {Element} el */
  _bindingTarget(el) {
    const [binding] = this.parseBindings(el);

    if (!binding) return null;

    const keys = binding.property.split(".");
    const key = /** @type {string} */ (keys.pop());
    const obj = /** @type {any} */ (
      dig_p(this.resolveScope(el, binding.scopeString), ...keys)
    );
    return obj ? { obj, key } : null;
  }

  /** @param {Element} el */
  _effectBind(el) {
    const form = /** @type {HTMLInputElement} */ (el).form;

    if (form && this._resettingForms.has(form)) {
      return;
    }

    const target = this._bindingTarget(el);

    if (!target) return;

    const value = target.obj[target.key];
    if (value === undefined) {
      this._writeState(el); // seed from the HTML
    } else {
      this._writeControl(el, value);
    }
  }

  /** @param {Element} el */
  _writeState(el) {
    const target = this._bindingTarget(el);
    if (!target) return;

    const { obj, key } = target;
    const input = /** @type {HTMLInputElement} */ (el);

    if (input.type === "radio") {
      if (input.checked) {
        obj[key] = input.value;
      }
    } else if (input.type === "checkbox" && Array.isArray(obj[key])) {
      const others = obj[key].filter((v) => v !== input.value);
      obj[key] = input.checked ? [...others, input.value] : others;
    } else {
      obj[key] = this._readFormControl(el);
    }
  }

  /**
   * @param {Element} el
   * @param {unknown} value
   */
  _writeControl(el, value) {
    const input = /** @type {HTMLInputElement} */ (el);

    if (input.type === "radio") {
      input.checked = input.value === String(value);
    } else if (input.type === "checkbox") {
      input.checked = Array.isArray(value)
        ? value.includes(input.value)
        : Boolean(value);
    } else if (el instanceof HTMLSelectElement && el.multiple) {
      for (const option of el.options) {
        option.selected = Array.isArray(value) && value.includes(option.value);
      }
    } else if (input.type !== "file") {
      const next = value == null ? "" : String(value);
      if (input.value !== next) input.value = next; // keeps the cursor in place
    }

    this._syncFormFields(el);
  }

  /** @param {Element} el */
  _syncFormFields(el) {
    const { name, form } = /** @type {HTMLInputElement} */ (el);
    if (name && form)
      this._fieldsForForm(form)[name] = this._readFormControl(el);
  }

  /**
   * @param {HTMLScriptElement} script
   * @param {Object} state
   */
  _applySeed(script, state) {
    const done = this._seededScripts.get(script) ?? new WeakSet();
    if (done.has(state) || !script.textContent?.trim()) {
      return;
    }

    this._seededScripts.set(script, done.add(state));

    try {
      const data = JSON.parse(script.textContent);
      if (!isObject(data)) {
        throw new Error("Expected a JSON object");
      }
      merge(state, data);
    } catch (error) {
      console.error("downflow: invalid flow-state", script, error);
    }
  }

  _applySeeds() {
    for (const _script of this.rootElement.querySelectorAll(SEEDS)) {
      const script = /** @type {HTMLScriptElement} */ (_script);
      const to = script.getAttribute("flow-state");

      if (to === "$app") {
        this._applySeed(script, this.state);
      } else if (to?.startsWith("*")) {
        const controller = this.getClosestController(script, to.slice(1));
        if (controller) {
          this._applySeed(script, controller.state);
        }
      } else {
        console.warn(`downflow: unknown flow-state "${to}"`, script);
      }
    }
  }

  /**
   * @param {Element} el
   * @param {string} binding
   */
  _seedFromText(el, binding) {
    if (binding.startsWith("!") || binding.includes("|")) return;

    const text = el.textContent?.trim();
    if (!text || el.children.length > 0) return;

    const { scopeString, keys } = this._parseReference(binding);
    if ((scopeString || this.getClosestScopeString(el)) === "$formFields")
      return;
    if (keys.some((key) => UNSAFE_KEYS.includes(key))) return;

    const root = this.resolveScope(el, scopeString); // null until a controller is ready
    if (!root) return;

    const path = [...keys];
    const last = path.pop();
    const obj = dig_p(root, ...path);

    // @ts-expect-error
    if (obj && typeof obj === "object" && obj[last] === undefined) {
      // @ts-expect-error
      obj[last] = text;
    }
  }
}

/**
 * @param {NodeList} nodes
 */
function hasElement(nodes) {
  for (const node of nodes) {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
  }
  return false;
}

/**
 * @template {WeakKey} K
 * @template V
 */
class ClearableWeakMap {
  #wm;

  /**
   * @param {Array<[K, V]>} [entries]
   */
  constructor(entries) {
    /**
     * @type {WeakMap<K, V>}
     */
    this.#wm = new WeakMap(entries);
  }

  clear() {
    this.#wm = new WeakMap();
  }

  /**
   * @param {K} key
   */
  delete(key) {
    return this.#wm.delete(key);
  }

  /**
   * @param {K} key
   */
  get(key) {
    return this.#wm.get(key);
  }

  /**
   * @param {K} key
   */
  has(key) {
    return this.#wm.has(key);
  }

  /**
   * @param {K} key
   * @param {V} value
   */
  set(key, value) {
    this.#wm.set(key, value);
    return this;
  }
}
