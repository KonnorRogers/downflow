import { ref, isRef } from "@vue/reactivity";

/**
 * The base class for creating oil controllers.
 */
export class Controller {
  /**
   * @type {string[]}
   */
  static targets = [];

  /**
   * @type {string | null | undefined}
   */
  static controllerName;

  /**
   * @type {undefined | boolean}
   */
  static __finalized__;

  /**
   * @param {object} options
   * @param {HTMLElement} options.element
   * @param {import("./application.js").Application} options.application
   * @param {string} options.controllerName
   */
  constructor({ element, application, controllerName }) {
    const ctor = /** @type {typeof Controller} */ (this.constructor);
    // use Object.hasOwn() to not mess with subclasses.
    if (!Object.hasOwn(ctor, "__finalized__") || !ctor.__finalized__) {
      ctor.__finalized__ = true;
      ctor.targets.forEach((targetName) => {
        // Make sure target calls are accessible in the constructor.
        Object.defineProperties(ctor.prototype, {
          [`${targetName}Targets`]: {
            get() {
              const targets = this.application.targetsForController(
                this,
                targetName,
              );
              return targets;
            },
          },
          [`has${capitalize(targetName)}Target`]: {
            get() {
              return Boolean(this[`${targetName}Target`]);
            },
          },
          [`${targetName}Target`]: {
            get() {
              return this[`${targetName}Targets`]?.[0] || null;
            },
          },
        });
      });
    }

    /**
     * @type {Element}
     */
    this.element = element;

    /**
     * @type {import("./application.js").Application}
     */
    this.application = application;

    /**
     * @type {string}
     */
    this.controllerName = controllerName;

    /**
     * @type {boolean}
     */
    this.isConnected = false;

    this._stateRef = ref({});

    /**
     * Controller level filters in case you don't want to pollute the main `application`.
     * TODO: Should we do this? This could get cumbersome and dumb.
     */
    // this.filters = {}
  }

  get state() {
    return this._stateRef.value;
  }

  set state(obj) {
    if (isRef(obj)) {
      this._stateRef.value = obj.value;
      return;
    }

    this._stateRef.value = obj;
  }

  /**
   * Finds the closest form element.
   * @returns {HTMLFormElement | null}
   */
  get form() {
    // @ts-expect-error this will only work when attached to an element that is a form control IE: button, input, etc.
    let form = this.element.form;
    if (form) {
      return form;
    }

    const formAttr = this.element?.getAttribute?.("form");

    if (formAttr) {
      return /** @type {HTMLElement} */ (
        this.element.getRootNode()
      )?.querySelector?.(`#${formAttr}`);
    }

    return this.element.closest("form") || null;
  }

  get formData() {
    const form = this.form;

    if (!form) {
      return null;
    }

    return new FormData(form);
  }

  get formState() {
    const form = this.form;
    if (form) {
      return this.application._fieldsForForm(this.form);
    }

    return null;
  }

  initialize() {}
  // Should we support connect / disconnect shorthand??
  // connect () {}
  connectedCallback() {}
  // disconnect() {}
  disconnectedCallback() {}
}

/**
 * @param {string} str
 * @return {string}
 */
function capitalize(str) {
  return str[0].toUpperCase() + str.slice(1, str.length);
}
