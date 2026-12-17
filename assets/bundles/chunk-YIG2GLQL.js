import {
  __privateAdd,
  __privateGet,
  __privateSet,
  __privateWrapper,
  __publicField
} from "./chunk-RR3RQRRX.js";

// node_modules/@vue/shared/dist/shared.esm-bundler.js
// @__NO_SIDE_EFFECTS__
function makeMap(str) {
  const map = /* @__PURE__ */ Object.create(null);
  for (const key of str.split(",")) map[key] = 1;
  return (val) => val in map;
}
var EMPTY_OBJ = true ? Object.freeze({}) : {};
var EMPTY_ARR = true ? Object.freeze([]) : [];
var extend = Object.assign;
var hasOwnProperty = Object.prototype.hasOwnProperty;
var hasOwn = (val, key) => hasOwnProperty.call(val, key);
var isArray = Array.isArray;
var isMap = (val) => toTypeString(val) === "[object Map]";
var isString = (val) => typeof val === "string";
var isSymbol = (val) => typeof val === "symbol";
var isObject = (val) => val !== null && typeof val === "object";
var objectToString = Object.prototype.toString;
var toTypeString = (value) => objectToString.call(value);
var toRawType = (value) => {
  return toTypeString(value).slice(8, -1);
};
var isIntegerKey = (key) => isString(key) && key !== "NaN" && key[0] !== "-" && "" + parseInt(key, 10) === key;
var cacheStringFunction = (fn) => {
  const cache = /* @__PURE__ */ Object.create(null);
  return (str) => {
    const hit = cache[str];
    return hit || (cache[str] = fn(str));
  };
};
var camelizeRE = /-\w/g;
var camelize = cacheStringFunction(
  (str) => {
    return str.replace(camelizeRE, (c) => c.slice(1).toUpperCase());
  }
);
var hyphenateRE = /\B([A-Z])/g;
var hyphenate = cacheStringFunction(
  (str) => str.replace(hyphenateRE, "-$1").toLowerCase()
);
var capitalize = cacheStringFunction((str) => {
  return str.charAt(0).toUpperCase() + str.slice(1);
});
var toHandlerKey = cacheStringFunction(
  (str) => {
    const s = str ? `on${capitalize(str)}` : ``;
    return s;
  }
);
var hasChanged = (value, oldValue) => !Object.is(value, oldValue);
var specialBooleanAttrs = `itemscope,allowfullscreen,formnovalidate,ismap,nomodule,novalidate,readonly`;
var isBooleanAttr = /* @__PURE__ */ makeMap(
  specialBooleanAttrs + `,async,autofocus,autoplay,controls,default,defer,disabled,hidden,inert,loop,open,required,reversed,scoped,seamless,checked,muted,multiple,selected`
);

// node_modules/@vue/reactivity/dist/reactivity.esm-bundler.js
function warn(msg, ...args) {
  console.warn(`[Vue warn] ${msg}`, ...args);
}
var activeEffectScope;
var EffectScope = class {
  // TODO isolatedDeclarations "__v_skip"
  constructor(detached = false) {
    this.detached = detached;
    this._active = true;
    this._on = 0;
    this.effects = [];
    this.cleanups = [];
    this._isPaused = false;
    this._warnOnRun = true;
    this.__v_skip = true;
    if (!detached && activeEffectScope) {
      if (activeEffectScope.active) {
        this.parent = activeEffectScope;
        this.index = (activeEffectScope.scopes || (activeEffectScope.scopes = [])).push(
          this
        ) - 1;
      } else {
        this._active = false;
        this._warnOnRun = false;
      }
    }
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = true;
      let i, l;
      if (this.scopes) {
        const scopes = this.scopes.slice();
        for (i = 0, l = scopes.length; i < l; i++) {
          scopes[i].pause();
        }
      }
      for (i = 0, l = this.effects.length; i < l; i++) {
        this.effects[i].pause();
      }
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active) {
      if (this._isPaused) {
        this._isPaused = false;
        let i, l;
        if (this.scopes) {
          const scopes = this.scopes.slice();
          for (i = 0, l = scopes.length; i < l; i++) {
            scopes[i].resume();
          }
        }
        const effects = this.effects.slice();
        for (i = 0, l = effects.length; i < l; i++) {
          effects[i].resume();
        }
      }
    }
  }
  run(fn) {
    if (this._active) {
      const currentEffectScope = activeEffectScope;
      try {
        activeEffectScope = this;
        return fn();
      } finally {
        activeEffectScope = currentEffectScope;
      }
    } else if (this._warnOnRun) {
      warn(`cannot run an inactive effect scope.`);
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    if (++this._on === 1) {
      this.prevScope = activeEffectScope;
      activeEffectScope = this;
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    if (this._on > 0 && --this._on === 0) {
      if (activeEffectScope === this) {
        activeEffectScope = this.prevScope;
      } else {
        let current = activeEffectScope;
        while (current) {
          if (current.prevScope === this) {
            current.prevScope = this.prevScope;
            break;
          }
          current = current.prevScope;
        }
      }
      this.prevScope = void 0;
    }
  }
  stop(fromParent) {
    if (this._active) {
      this._active = false;
      let i, l;
      for (i = 0, l = this.effects.length; i < l; i++) {
        this.effects[i].stop();
      }
      this.effects.length = 0;
      for (i = 0, l = this.cleanups.length; i < l; i++) {
        this.cleanups[i]();
      }
      this.cleanups.length = 0;
      if (this.scopes) {
        const scopes = this.scopes.slice();
        for (i = 0, l = scopes.length; i < l; i++) {
          scopes[i].stop(true);
        }
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !fromParent) {
        const last = this.parent.scopes.pop();
        if (last && last !== this) {
          this.parent.scopes[this.index] = last;
          last.index = this.index;
        }
      }
      this.parent = void 0;
    }
  }
};
function effectScope(detached) {
  return new EffectScope(detached);
}
var activeSub;
var pausedQueueEffects = /* @__PURE__ */ new WeakSet();
var ReactiveEffect = class {
  constructor(fn) {
    this.fn = fn;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 1 | 4;
    this.next = void 0;
    this.cleanup = void 0;
    this.scheduler = void 0;
    if (activeEffectScope) {
      if (activeEffectScope.active) {
        activeEffectScope.effects.push(this);
      } else {
        this.flags &= -2;
      }
    }
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    if (this.flags & 64) {
      this.flags &= -65;
      if (pausedQueueEffects.has(this)) {
        pausedQueueEffects.delete(this);
        this.trigger();
      }
    }
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags & 2 && !(this.flags & 32)) {
      return;
    }
    if (!(this.flags & 8)) {
      batch(this);
    }
  }
  run() {
    if (!(this.flags & 1)) {
      return this.fn();
    }
    this.flags |= 2;
    cleanupEffect(this);
    prepareDeps(this);
    const prevEffect = activeSub;
    const prevShouldTrack = shouldTrack;
    activeSub = this;
    shouldTrack = true;
    try {
      return this.fn();
    } finally {
      if (activeSub !== this) {
        warn(
          "Active effect was not restored correctly - this is likely a Vue internal bug."
        );
      }
      cleanupDeps(this);
      activeSub = prevEffect;
      shouldTrack = prevShouldTrack;
      this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let link = this.deps; link; link = link.nextDep) {
        removeSub(link);
      }
      this.deps = this.depsTail = void 0;
      cleanupEffect(this);
      this.onStop && this.onStop();
      this.flags &= -2;
    }
  }
  trigger() {
    if (this.flags & 64) {
      pausedQueueEffects.add(this);
    } else if (this.scheduler) {
      this.scheduler();
    } else {
      this.runIfDirty();
    }
  }
  /**
   * @internal
   */
  runIfDirty() {
    if (isDirty(this)) {
      this.run();
    }
  }
  get dirty() {
    return isDirty(this);
  }
};
var batchDepth = 0;
var batchedSub;
var batchedComputed;
function batch(sub, isComputed = false) {
  sub.flags |= 8;
  if (isComputed) {
    sub.next = batchedComputed;
    batchedComputed = sub;
    return;
  }
  sub.next = batchedSub;
  batchedSub = sub;
}
function startBatch() {
  batchDepth++;
}
function endBatch() {
  if (--batchDepth > 0) {
    return;
  }
  if (batchedComputed) {
    let e = batchedComputed;
    batchedComputed = void 0;
    while (e) {
      const next = e.next;
      e.next = void 0;
      e.flags &= -9;
      e = next;
    }
  }
  let error;
  while (batchedSub) {
    let e = batchedSub;
    batchedSub = void 0;
    while (e) {
      const next = e.next;
      e.next = void 0;
      e.flags &= -9;
      if (e.flags & 1) {
        try {
          ;
          e.trigger();
        } catch (err) {
          if (!error) error = err;
        }
      }
      e = next;
    }
  }
  if (error) throw error;
}
function prepareDeps(sub) {
  for (let link = sub.deps; link; link = link.nextDep) {
    link.version = -1;
    link.prevActiveLink = link.dep.activeLink;
    link.dep.activeLink = link;
  }
}
function cleanupDeps(sub) {
  let head;
  let tail = sub.depsTail;
  let link = tail;
  while (link) {
    const prev = link.prevDep;
    if (link.version === -1) {
      if (link === tail) tail = prev;
      removeSub(link);
      removeDep(link);
    } else {
      head = link;
    }
    link.dep.activeLink = link.prevActiveLink;
    link.prevActiveLink = void 0;
    link = prev;
  }
  sub.deps = head;
  sub.depsTail = tail;
}
function isDirty(sub) {
  for (let link = sub.deps; link; link = link.nextDep) {
    if (link.dep.version !== link.version || link.dep.computed && (refreshComputed(link.dep.computed) || link.dep.version !== link.version)) {
      return true;
    }
  }
  if (sub._dirty) {
    return true;
  }
  return false;
}
function refreshComputed(computed) {
  if (computed.flags & 4 && !(computed.flags & 16)) {
    return;
  }
  computed.flags &= -17;
  if (computed.globalVersion === globalVersion) {
    return;
  }
  computed.globalVersion = globalVersion;
  if (!computed.isSSR && computed.flags & 128 && (!computed.deps && !computed._dirty || !isDirty(computed))) {
    return;
  }
  computed.flags |= 2;
  const dep = computed.dep;
  const prevSub = activeSub;
  const prevShouldTrack = shouldTrack;
  activeSub = computed;
  shouldTrack = true;
  try {
    prepareDeps(computed);
    const value = computed.fn(computed._value);
    if (dep.version === 0 || hasChanged(value, computed._value)) {
      computed.flags |= 128;
      computed._value = value;
      dep.version++;
    }
  } catch (err) {
    dep.version++;
    throw err;
  } finally {
    activeSub = prevSub;
    shouldTrack = prevShouldTrack;
    cleanupDeps(computed);
    computed.flags &= -3;
  }
}
function removeSub(link, soft = false) {
  const { dep, prevSub, nextSub } = link;
  if (prevSub) {
    prevSub.nextSub = nextSub;
    link.prevSub = void 0;
  }
  if (nextSub) {
    nextSub.prevSub = prevSub;
    link.nextSub = void 0;
  }
  if (dep.subsHead === link) {
    dep.subsHead = nextSub;
  }
  if (dep.subs === link) {
    dep.subs = prevSub;
    if (!prevSub && dep.computed) {
      dep.computed.flags &= -5;
      for (let l = dep.computed.deps; l; l = l.nextDep) {
        removeSub(l, true);
      }
    }
  }
  if (!soft && !--dep.sc && dep.map) {
    dep.map.delete(dep.key);
  }
}
function removeDep(link) {
  const { prevDep, nextDep } = link;
  if (prevDep) {
    prevDep.nextDep = nextDep;
    link.prevDep = void 0;
  }
  if (nextDep) {
    nextDep.prevDep = prevDep;
    link.nextDep = void 0;
  }
}
function effect(fn, options) {
  if (fn.effect instanceof ReactiveEffect) {
    fn = fn.effect.fn;
  }
  const e = new ReactiveEffect(fn);
  if (options) {
    extend(e, options);
  }
  try {
    e.run();
  } catch (err) {
    e.stop();
    throw err;
  }
  const runner = e.run.bind(e);
  runner.effect = e;
  return runner;
}
var shouldTrack = true;
var trackStack = [];
function pauseTracking() {
  trackStack.push(shouldTrack);
  shouldTrack = false;
}
function resetTracking() {
  const last = trackStack.pop();
  shouldTrack = last === void 0 ? true : last;
}
function cleanupEffect(e) {
  const { cleanup } = e;
  e.cleanup = void 0;
  if (cleanup) {
    const prevSub = activeSub;
    activeSub = void 0;
    try {
      cleanup();
    } finally {
      activeSub = prevSub;
    }
  }
}
var globalVersion = 0;
var Link = class {
  constructor(sub, dep) {
    this.sub = sub;
    this.dep = dep;
    this.version = dep.version;
    this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
};
var Dep = class {
  // TODO isolatedDeclarations "__v_skip"
  constructor(computed) {
    this.computed = computed;
    this.version = 0;
    this.activeLink = void 0;
    this.subs = void 0;
    this.map = void 0;
    this.key = void 0;
    this.sc = 0;
    this.__v_skip = true;
    if (true) {
      this.subsHead = void 0;
    }
  }
  track(debugInfo) {
    if (!activeSub || !shouldTrack || activeSub === this.computed) {
      return;
    }
    let link = this.activeLink;
    if (link === void 0 || link.sub !== activeSub) {
      link = this.activeLink = new Link(activeSub, this);
      if (!activeSub.deps) {
        activeSub.deps = activeSub.depsTail = link;
      } else {
        link.prevDep = activeSub.depsTail;
        activeSub.depsTail.nextDep = link;
        activeSub.depsTail = link;
      }
      addSub(link);
    } else if (link.version === -1) {
      link.version = this.version;
      if (link.nextDep) {
        const next = link.nextDep;
        next.prevDep = link.prevDep;
        if (link.prevDep) {
          link.prevDep.nextDep = next;
        }
        link.prevDep = activeSub.depsTail;
        link.nextDep = void 0;
        activeSub.depsTail.nextDep = link;
        activeSub.depsTail = link;
        if (activeSub.deps === link) {
          activeSub.deps = next;
        }
      }
    }
    if (activeSub.onTrack) {
      activeSub.onTrack(
        extend(
          {
            effect: activeSub
          },
          debugInfo
        )
      );
    }
    return link;
  }
  trigger(debugInfo) {
    this.version++;
    globalVersion++;
    this.notify(debugInfo);
  }
  notify(debugInfo) {
    startBatch();
    try {
      if (true) {
        for (let head = this.subsHead; head; head = head.nextSub) {
          if (head.sub.onTrigger && !(head.sub.flags & 8)) {
            head.sub.onTrigger(
              extend(
                {
                  effect: head.sub
                },
                debugInfo
              )
            );
          }
        }
      }
      for (let link = this.subs; link; link = link.prevSub) {
        if (link.sub.notify()) {
          ;
          link.sub.dep.notify();
        }
      }
    } finally {
      endBatch();
    }
  }
};
function addSub(link) {
  link.dep.sc++;
  if (link.sub.flags & 4) {
    const computed = link.dep.computed;
    if (computed && !link.dep.subs) {
      computed.flags |= 4 | 16;
      for (let l = computed.deps; l; l = l.nextDep) {
        addSub(l);
      }
    }
    const currentTail = link.dep.subs;
    if (currentTail !== link) {
      link.prevSub = currentTail;
      if (currentTail) currentTail.nextSub = link;
    }
    if (link.dep.subsHead === void 0) {
      link.dep.subsHead = link;
    }
    link.dep.subs = link;
  }
}
var targetMap = /* @__PURE__ */ new WeakMap();
var ITERATE_KEY = /* @__PURE__ */ Symbol(
  true ? "Object iterate" : ""
);
var MAP_KEY_ITERATE_KEY = /* @__PURE__ */ Symbol(
  true ? "Map keys iterate" : ""
);
var ARRAY_ITERATE_KEY = /* @__PURE__ */ Symbol(
  true ? "Array iterate" : ""
);
function track(target, type, key) {
  if (shouldTrack && activeSub) {
    let depsMap = targetMap.get(target);
    if (!depsMap) {
      targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
    }
    let dep = depsMap.get(key);
    if (!dep) {
      depsMap.set(key, dep = new Dep());
      dep.map = depsMap;
      dep.key = key;
    }
    if (true) {
      dep.track({
        target,
        type,
        key
      });
    } else {
      dep.track();
    }
  }
}
function trigger(target, type, key, newValue, oldValue, oldTarget) {
  const depsMap = targetMap.get(target);
  if (!depsMap) {
    globalVersion++;
    return;
  }
  const run = (dep) => {
    if (dep) {
      if (true) {
        dep.trigger({
          target,
          type,
          key,
          newValue,
          oldValue,
          oldTarget
        });
      } else {
        dep.trigger();
      }
    }
  };
  startBatch();
  if (type === "clear") {
    depsMap.forEach(run);
  } else {
    const targetIsArray = isArray(target);
    const isArrayIndex = targetIsArray && isIntegerKey(key);
    if (targetIsArray && key === "length") {
      const newLength = Number(newValue);
      depsMap.forEach((dep, key2) => {
        if (key2 === "length" || key2 === ARRAY_ITERATE_KEY || !isSymbol(key2) && key2 >= newLength) {
          run(dep);
        }
      });
    } else {
      if (key !== void 0 || depsMap.has(void 0)) {
        run(depsMap.get(key));
      }
      if (isArrayIndex) {
        run(depsMap.get(ARRAY_ITERATE_KEY));
      }
      switch (type) {
        case "add":
          if (!targetIsArray) {
            run(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          } else if (isArrayIndex) {
            run(depsMap.get("length"));
          }
          break;
        case "delete":
          if (!targetIsArray) {
            run(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          }
          break;
        case "set":
          if (isMap(target)) {
            run(depsMap.get(ITERATE_KEY));
          }
          break;
      }
    }
  }
  endBatch();
}
function reactiveReadArray(array) {
  const raw = /* @__PURE__ */ toRaw(array);
  if (raw === array) return raw;
  track(raw, "iterate", ARRAY_ITERATE_KEY);
  return /* @__PURE__ */ isShallow(array) ? raw : raw.map(toReactive);
}
function shallowReadArray(arr) {
  track(arr = /* @__PURE__ */ toRaw(arr), "iterate", ARRAY_ITERATE_KEY);
  return arr;
}
function toWrapped(target, item) {
  if (/* @__PURE__ */ isReadonly(target)) {
    return /* @__PURE__ */ isReactive(target) ? toReadonly(toReactive(item)) : toReadonly(item);
  }
  return toReactive(item);
}
var arrayInstrumentations = {
  __proto__: null,
  [Symbol.iterator]() {
    return iterator(this, Symbol.iterator, (item) => toWrapped(this, item));
  },
  concat(...args) {
    return reactiveReadArray(this).concat(
      ...args.map((x) => isArray(x) ? reactiveReadArray(x) : x)
    );
  },
  entries() {
    return iterator(this, "entries", (value) => {
      value[1] = toWrapped(this, value[1]);
      return value;
    });
  },
  every(fn, thisArg) {
    return apply(this, "every", fn, thisArg, void 0, arguments);
  },
  filter(fn, thisArg) {
    return apply(
      this,
      "filter",
      fn,
      thisArg,
      (v) => v.map((item) => toWrapped(this, item)),
      arguments
    );
  },
  find(fn, thisArg) {
    return apply(
      this,
      "find",
      fn,
      thisArg,
      (item) => toWrapped(this, item),
      arguments
    );
  },
  findIndex(fn, thisArg) {
    return apply(this, "findIndex", fn, thisArg, void 0, arguments);
  },
  findLast(fn, thisArg) {
    return apply(
      this,
      "findLast",
      fn,
      thisArg,
      (item) => toWrapped(this, item),
      arguments
    );
  },
  findLastIndex(fn, thisArg) {
    return apply(this, "findLastIndex", fn, thisArg, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(fn, thisArg) {
    return apply(this, "forEach", fn, thisArg, void 0, arguments);
  },
  includes(...args) {
    return searchProxy(this, "includes", args);
  },
  indexOf(...args) {
    return searchProxy(this, "indexOf", args);
  },
  join(separator) {
    return reactiveReadArray(this).join(separator);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...args) {
    return searchProxy(this, "lastIndexOf", args);
  },
  map(fn, thisArg) {
    return apply(this, "map", fn, thisArg, void 0, arguments);
  },
  pop() {
    return noTracking(this, "pop");
  },
  push(...args) {
    return noTracking(this, "push", args);
  },
  reduce(fn, ...args) {
    return reduce(this, "reduce", fn, args);
  },
  reduceRight(fn, ...args) {
    return reduce(this, "reduceRight", fn, args);
  },
  shift() {
    return noTracking(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(fn, thisArg) {
    return apply(this, "some", fn, thisArg, void 0, arguments);
  },
  splice(...args) {
    return noTracking(this, "splice", args);
  },
  toReversed() {
    return reactiveReadArray(this).toReversed();
  },
  toSorted(comparer) {
    return reactiveReadArray(this).toSorted(comparer);
  },
  toSpliced(...args) {
    return reactiveReadArray(this).toSpliced(...args);
  },
  unshift(...args) {
    return noTracking(this, "unshift", args);
  },
  values() {
    return iterator(this, "values", (item) => toWrapped(this, item));
  }
};
function iterator(self2, method, wrapValue) {
  const arr = shallowReadArray(self2);
  const iter = arr[method]();
  if (arr !== self2 && !/* @__PURE__ */ isShallow(self2)) {
    iter._next = iter.next;
    iter.next = () => {
      const result = iter._next();
      if (!result.done) {
        result.value = wrapValue(result.value);
      }
      return result;
    };
  }
  return iter;
}
var arrayProto = Array.prototype;
function apply(self2, method, fn, thisArg, wrappedRetFn, args) {
  const arr = shallowReadArray(self2);
  const needsWrap = arr !== self2 && !/* @__PURE__ */ isShallow(self2);
  const methodFn = arr[method];
  if (methodFn !== arrayProto[method]) {
    const result2 = methodFn.apply(self2, args);
    return needsWrap ? toReactive(result2) : result2;
  }
  let wrappedFn = fn;
  if (arr !== self2) {
    if (needsWrap) {
      wrappedFn = function(item, index) {
        return fn.call(this, toWrapped(self2, item), index, self2);
      };
    } else if (fn.length > 2) {
      wrappedFn = function(item, index) {
        return fn.call(this, item, index, self2);
      };
    }
  }
  const result = methodFn.call(arr, wrappedFn, thisArg);
  return needsWrap && wrappedRetFn ? wrappedRetFn(result) : result;
}
function reduce(self2, method, fn, args) {
  const arr = shallowReadArray(self2);
  const needsWrap = arr !== self2 && !/* @__PURE__ */ isShallow(self2);
  let wrappedFn = fn;
  let wrapInitialAccumulator = false;
  if (arr !== self2) {
    if (needsWrap) {
      wrapInitialAccumulator = args.length === 0;
      wrappedFn = function(acc, item, index) {
        if (wrapInitialAccumulator) {
          wrapInitialAccumulator = false;
          acc = toWrapped(self2, acc);
        }
        return fn.call(this, acc, toWrapped(self2, item), index, self2);
      };
    } else if (fn.length > 3) {
      wrappedFn = function(acc, item, index) {
        return fn.call(this, acc, item, index, self2);
      };
    }
  }
  const result = arr[method](wrappedFn, ...args);
  return wrapInitialAccumulator ? toWrapped(self2, result) : result;
}
function searchProxy(self2, method, args) {
  const arr = /* @__PURE__ */ toRaw(self2);
  track(arr, "iterate", ARRAY_ITERATE_KEY);
  const res = arr[method](...args);
  if ((res === -1 || res === false) && /* @__PURE__ */ isProxy(args[0])) {
    args[0] = /* @__PURE__ */ toRaw(args[0]);
    return arr[method](...args);
  }
  return res;
}
function noTracking(self2, method, args = []) {
  pauseTracking();
  startBatch();
  const res = (/* @__PURE__ */ toRaw(self2))[method].apply(self2, args);
  endBatch();
  resetTracking();
  return res;
}
var isNonTrackableKeys = /* @__PURE__ */ makeMap(`__proto__,__v_isRef,__isVue`);
var builtInSymbols = new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((key) => key !== "arguments" && key !== "caller").map((key) => Symbol[key]).filter(isSymbol)
);
function hasOwnProperty2(key) {
  if (!isSymbol(key)) key = String(key);
  const obj = /* @__PURE__ */ toRaw(this);
  track(obj, "has", key);
  return obj.hasOwnProperty(key);
}
var BaseReactiveHandler = class {
  constructor(_isReadonly = false, _isShallow = false) {
    this._isReadonly = _isReadonly;
    this._isShallow = _isShallow;
  }
  get(target, key, receiver) {
    if (key === "__v_skip") return target["__v_skip"];
    const isReadonly2 = this._isReadonly, isShallow2 = this._isShallow;
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_isShallow") {
      return isShallow2;
    } else if (key === "__v_raw") {
      if (receiver === (isReadonly2 ? isShallow2 ? shallowReadonlyMap : readonlyMap : isShallow2 ? shallowReactiveMap : reactiveMap).get(target) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(target) === Object.getPrototypeOf(receiver)) {
        return target;
      }
      return;
    }
    const targetIsArray = isArray(target);
    if (!isReadonly2) {
      let fn;
      if (targetIsArray && (fn = arrayInstrumentations[key])) {
        return fn;
      }
      if (key === "hasOwnProperty") {
        return hasOwnProperty2;
      }
    }
    const res = Reflect.get(
      target,
      key,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      /* @__PURE__ */ isRef(target) ? target : receiver
    );
    if (isSymbol(key) ? builtInSymbols.has(key) : isNonTrackableKeys(key)) {
      return res;
    }
    if (!isReadonly2) {
      track(target, "get", key);
    }
    if (isShallow2) {
      return res;
    }
    if (/* @__PURE__ */ isRef(res)) {
      const value = targetIsArray && isIntegerKey(key) ? res : res.value;
      return isReadonly2 && isObject(value) ? /* @__PURE__ */ readonly(value) : value;
    }
    if (isObject(res)) {
      return isReadonly2 ? /* @__PURE__ */ readonly(res) : /* @__PURE__ */ reactive(res);
    }
    return res;
  }
};
var MutableReactiveHandler = class extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(false, isShallow2);
  }
  set(target, key, value, receiver) {
    let oldValue = target[key];
    const isArrayWithIntegerKey = isArray(target) && isIntegerKey(key);
    if (!this._isShallow) {
      const isOldValueReadonly = /* @__PURE__ */ isReadonly(oldValue);
      if (!/* @__PURE__ */ isShallow(value) && !/* @__PURE__ */ isReadonly(value)) {
        oldValue = /* @__PURE__ */ toRaw(oldValue);
        value = /* @__PURE__ */ toRaw(value);
      }
      if (!isArrayWithIntegerKey && /* @__PURE__ */ isRef(oldValue) && !/* @__PURE__ */ isRef(value)) {
        if (isOldValueReadonly) {
          if (true) {
            warn(
              `Set operation on key "${String(key)}" failed: target is readonly.`,
              target[key]
            );
          }
          return true;
        } else {
          oldValue.value = value;
          return true;
        }
      }
    }
    const hadKey = isArrayWithIntegerKey ? Number(key) < target.length : hasOwn(target, key);
    const result = Reflect.set(
      target,
      key,
      value,
      /* @__PURE__ */ isRef(target) ? target : receiver
    );
    if (target === /* @__PURE__ */ toRaw(receiver) && result) {
      if (!hadKey) {
        trigger(target, "add", key, value);
      } else if (hasChanged(value, oldValue)) {
        trigger(target, "set", key, value, oldValue);
      }
    }
    return result;
  }
  deleteProperty(target, key) {
    const hadKey = hasOwn(target, key);
    const oldValue = target[key];
    const result = Reflect.deleteProperty(target, key);
    if (result && hadKey) {
      trigger(target, "delete", key, void 0, oldValue);
    }
    return result;
  }
  has(target, key) {
    const result = Reflect.has(target, key);
    if (!isSymbol(key) || !builtInSymbols.has(key)) {
      track(target, "has", key);
    }
    return result;
  }
  ownKeys(target) {
    track(
      target,
      "iterate",
      isArray(target) ? "length" : ITERATE_KEY
    );
    return Reflect.ownKeys(target);
  }
};
var ReadonlyReactiveHandler = class extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(true, isShallow2);
  }
  set(target, key) {
    if (true) {
      warn(
        `Set operation on key "${String(key)}" failed: target is readonly.`,
        target
      );
    }
    return true;
  }
  deleteProperty(target, key) {
    if (true) {
      warn(
        `Delete operation on key "${String(key)}" failed: target is readonly.`,
        target
      );
    }
    return true;
  }
};
var mutableHandlers = /* @__PURE__ */ new MutableReactiveHandler();
var readonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler();
var toShallow = (value) => value;
var getProto = (v) => Reflect.getPrototypeOf(v);
function createIterableMethod(method, isReadonly2, isShallow2) {
  return function(...args) {
    const target = this["__v_raw"];
    const rawTarget = /* @__PURE__ */ toRaw(target);
    const targetIsMap = isMap(rawTarget);
    const isPair = method === "entries" || method === Symbol.iterator && targetIsMap;
    const isKeyOnly = method === "keys" && targetIsMap;
    const innerIterator = target[method](...args);
    const wrap = isShallow2 ? toShallow : isReadonly2 ? toReadonly : toReactive;
    !isReadonly2 && track(
      rawTarget,
      "iterate",
      isKeyOnly ? MAP_KEY_ITERATE_KEY : ITERATE_KEY
    );
    return extend(
      // inheriting all iterator properties
      Object.create(innerIterator),
      {
        // iterator protocol
        next() {
          const { value, done } = innerIterator.next();
          return done ? { value, done } : {
            value: isPair ? [wrap(value[0]), wrap(value[1])] : wrap(value),
            done
          };
        }
      }
    );
  };
}
function createReadonlyMethod(type) {
  return function(...args) {
    if (true) {
      const key = args[0] ? `on key "${args[0]}" ` : ``;
      warn(
        `${capitalize(type)} operation ${key}failed: target is readonly.`,
        /* @__PURE__ */ toRaw(this)
      );
    }
    return type === "delete" ? false : type === "clear" ? void 0 : this;
  };
}
function createInstrumentations(readonly2, shallow) {
  const instrumentations = {
    get(key) {
      const target = this["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const rawKey = /* @__PURE__ */ toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "get", key);
        }
        track(rawTarget, "get", rawKey);
      }
      const { has } = getProto(rawTarget);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      if (has.call(rawTarget, key)) {
        return wrap(target.get(key));
      } else if (has.call(rawTarget, rawKey)) {
        return wrap(target.get(rawKey));
      } else if (target !== rawTarget) {
        target.get(key);
      }
    },
    get size() {
      const target = this["__v_raw"];
      !readonly2 && track(/* @__PURE__ */ toRaw(target), "iterate", ITERATE_KEY);
      return target.size;
    },
    has(key) {
      const target = this["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const rawKey = /* @__PURE__ */ toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "has", key);
        }
        track(rawTarget, "has", rawKey);
      }
      return key === rawKey ? target.has(key) : target.has(key) || target.has(rawKey);
    },
    forEach(callback, thisArg) {
      const observed = this;
      const target = observed["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      !readonly2 && track(rawTarget, "iterate", ITERATE_KEY);
      return target.forEach((value, key) => {
        return callback.call(thisArg, wrap(value), wrap(key), observed);
      });
    }
  };
  extend(
    instrumentations,
    readonly2 ? {
      add: createReadonlyMethod("add"),
      set: createReadonlyMethod("set"),
      delete: createReadonlyMethod("delete"),
      clear: createReadonlyMethod("clear")
    } : {
      add(value) {
        const target = /* @__PURE__ */ toRaw(this);
        const proto = getProto(target);
        const rawValue = /* @__PURE__ */ toRaw(value);
        const valueToAdd = !shallow && !/* @__PURE__ */ isShallow(value) && !/* @__PURE__ */ isReadonly(value) ? rawValue : value;
        const hadKey = proto.has.call(target, valueToAdd) || hasChanged(value, valueToAdd) && proto.has.call(target, value) || hasChanged(rawValue, valueToAdd) && proto.has.call(target, rawValue);
        if (!hadKey) {
          target.add(valueToAdd);
          trigger(target, "add", valueToAdd, valueToAdd);
        }
        return this;
      },
      set(key, value) {
        if (!shallow && !/* @__PURE__ */ isShallow(value) && !/* @__PURE__ */ isReadonly(value)) {
          value = /* @__PURE__ */ toRaw(value);
        }
        const target = /* @__PURE__ */ toRaw(this);
        const { has, get } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = /* @__PURE__ */ toRaw(key);
          hadKey = has.call(target, key);
        } else if (true) {
          checkIdentityKeys(target, has, key);
        }
        const oldValue = get.call(target, key);
        target.set(key, value);
        if (!hadKey) {
          trigger(target, "add", key, value);
        } else if (hasChanged(value, oldValue)) {
          trigger(target, "set", key, value, oldValue);
        }
        return this;
      },
      delete(key) {
        const target = /* @__PURE__ */ toRaw(this);
        const { has, get } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = /* @__PURE__ */ toRaw(key);
          hadKey = has.call(target, key);
        } else if (true) {
          checkIdentityKeys(target, has, key);
        }
        const oldValue = get ? get.call(target, key) : void 0;
        const result = target.delete(key);
        if (hadKey) {
          trigger(target, "delete", key, void 0, oldValue);
        }
        return result;
      },
      clear() {
        const target = /* @__PURE__ */ toRaw(this);
        const hadItems = target.size !== 0;
        const oldTarget = true ? isMap(target) ? new Map(target) : new Set(target) : void 0;
        const result = target.clear();
        if (hadItems) {
          trigger(
            target,
            "clear",
            void 0,
            void 0,
            oldTarget
          );
        }
        return result;
      }
    }
  );
  const iteratorMethods = [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ];
  iteratorMethods.forEach((method) => {
    instrumentations[method] = createIterableMethod(method, readonly2, shallow);
  });
  return instrumentations;
}
function createInstrumentationGetter(isReadonly2, shallow) {
  const instrumentations = createInstrumentations(isReadonly2, shallow);
  return (target, key, receiver) => {
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_raw") {
      return target;
    }
    return Reflect.get(
      hasOwn(instrumentations, key) && key in target ? instrumentations : target,
      key,
      receiver
    );
  };
}
var mutableCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(false, false)
};
var readonlyCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(true, false)
};
function checkIdentityKeys(target, has, key) {
  const rawKey = /* @__PURE__ */ toRaw(key);
  if (rawKey !== key && has.call(target, rawKey)) {
    const type = toRawType(target);
    warn(
      `Reactive ${type} contains both the raw and reactive versions of the same object${type === `Map` ? ` as keys` : ``}, which can lead to inconsistencies. Avoid differentiating between the raw and reactive versions of an object and only use the reactive version if possible.`
    );
  }
}
var reactiveMap = /* @__PURE__ */ new WeakMap();
var shallowReactiveMap = /* @__PURE__ */ new WeakMap();
var readonlyMap = /* @__PURE__ */ new WeakMap();
var shallowReadonlyMap = /* @__PURE__ */ new WeakMap();
function targetTypeMap(rawType) {
  switch (rawType) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
// @__NO_SIDE_EFFECTS__
function reactive(target) {
  if (/* @__PURE__ */ isReadonly(target)) {
    return target;
  }
  return createReactiveObject(
    target,
    false,
    mutableHandlers,
    mutableCollectionHandlers,
    reactiveMap
  );
}
// @__NO_SIDE_EFFECTS__
function readonly(target) {
  return createReactiveObject(
    target,
    true,
    readonlyHandlers,
    readonlyCollectionHandlers,
    readonlyMap
  );
}
function createReactiveObject(target, isReadonly2, baseHandlers, collectionHandlers, proxyMap) {
  if (!isObject(target)) {
    if (true) {
      warn(
        `value cannot be made ${isReadonly2 ? "readonly" : "reactive"}: ${String(
          target
        )}`
      );
    }
    return target;
  }
  if (target["__v_raw"] && !(isReadonly2 && target["__v_isReactive"])) {
    return target;
  }
  if (target["__v_skip"] || !Object.isExtensible(target)) {
    return target;
  }
  const existingProxy = proxyMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  const targetType = targetTypeMap(toRawType(target));
  if (targetType === 0) {
    return target;
  }
  const proxy = new Proxy(
    target,
    targetType === 2 ? collectionHandlers : baseHandlers
  );
  proxyMap.set(target, proxy);
  return proxy;
}
// @__NO_SIDE_EFFECTS__
function isReactive(value) {
  if (/* @__PURE__ */ isReadonly(value)) {
    return /* @__PURE__ */ isReactive(value["__v_raw"]);
  }
  return !!(value && value["__v_isReactive"]);
}
// @__NO_SIDE_EFFECTS__
function isReadonly(value) {
  return !!(value && value["__v_isReadonly"]);
}
// @__NO_SIDE_EFFECTS__
function isShallow(value) {
  return !!(value && value["__v_isShallow"]);
}
// @__NO_SIDE_EFFECTS__
function isProxy(value) {
  return value ? !!value["__v_raw"] : false;
}
// @__NO_SIDE_EFFECTS__
function toRaw(observed) {
  const raw = observed && observed["__v_raw"];
  return raw ? /* @__PURE__ */ toRaw(raw) : observed;
}
var toReactive = (value) => isObject(value) ? /* @__PURE__ */ reactive(value) : value;
var toReadonly = (value) => isObject(value) ? /* @__PURE__ */ readonly(value) : value;
// @__NO_SIDE_EFFECTS__
function isRef(r) {
  return r ? r["__v_isRef"] === true : false;
}
// @__NO_SIDE_EFFECTS__
function ref(value) {
  return createRef(value, false);
}
function createRef(rawValue, shallow) {
  if (/* @__PURE__ */ isRef(rawValue)) {
    return rawValue;
  }
  return new RefImpl(rawValue, shallow);
}
var RefImpl = class {
  constructor(value, isShallow2) {
    this.dep = new Dep();
    this["__v_isRef"] = true;
    this["__v_isShallow"] = false;
    this._rawValue = isShallow2 ? value : /* @__PURE__ */ toRaw(value);
    this._value = isShallow2 ? value : toReactive(value);
    this["__v_isShallow"] = isShallow2;
  }
  get value() {
    if (true) {
      this.dep.track({
        target: this,
        type: "get",
        key: "value"
      });
    } else {
      this.dep.track();
    }
    return this._value;
  }
  set value(newValue) {
    const oldValue = this._rawValue;
    const useDirectValue = this["__v_isShallow"] || /* @__PURE__ */ isShallow(newValue) || /* @__PURE__ */ isReadonly(newValue);
    newValue = useDirectValue ? newValue : /* @__PURE__ */ toRaw(newValue);
    if (hasChanged(newValue, oldValue)) {
      this._rawValue = newValue;
      this._value = useDirectValue ? newValue : toReactive(newValue);
      if (true) {
        this.dep.trigger({
          target: this,
          type: "set",
          key: "value",
          newValue,
          oldValue
        });
      } else {
        this.dep.trigger();
      }
    }
  }
};

// exports/controller.js
var Controller = class {
  /**
   * @param {object} options
   * @param {HTMLElement} options.element
   * @param {import("./application.js").Application} options.application
   * @param {string} options.controllerName
   */
  constructor({ element, application, controllerName }) {
    const ctor = (
      /** @type {typeof Controller} */
      this.constructor
    );
    if (!Object.hasOwn(ctor, "__finalized__") || !ctor.__finalized__) {
      ctor.__finalized__ = true;
      ctor.targets.forEach((targetName) => {
        Object.defineProperties(ctor.prototype, {
          [`${targetName}Targets`]: {
            get() {
              const targets = this.application.targetsForController(
                this,
                targetName
              );
              return targets;
            }
          },
          [`has${capitalize2(targetName)}Target`]: {
            get() {
              return Boolean(this[`${targetName}Target`]);
            }
          },
          [`${targetName}Target`]: {
            get() {
              return this[`${targetName}Targets`]?.[0] || null;
            }
          }
        });
      });
    }
    this.element = element;
    this.application = application;
    this.controllerName = controllerName;
    this.isConnected = false;
    this._stateRef = ref({});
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
    let form = this.element.form;
    if (form) {
      return form;
    }
    const formAttr = this.element?.getAttribute?.("form");
    if (formAttr) {
      return (
        /** @type {HTMLElement} */
        this.element.getRootNode()?.querySelector?.(`#${formAttr}`)
      );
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
  initialize() {
  }
  // Should we support connect / disconnect shorthand??
  // connect () {}
  connectedCallback() {
  }
  // disconnect() {}
  disconnectedCallback() {
  }
};
/**
 * @type {string[]}
 */
__publicField(Controller, "targets", []);
/**
 * @type {string | null | undefined}
 */
__publicField(Controller, "controllerName");
/**
 * @type {undefined | boolean}
 */
__publicField(Controller, "__finalized__");
function capitalize2(str) {
  return str[0].toUpperCase() + str.slice(1, str.length);
}

// internal/string-scanner.js
var _input, _cursor;
var StringScanner = class {
  /**
   * @param {string} input
   */
  constructor(input) {
    __privateAdd(this, _input);
    __privateAdd(this, _cursor);
    __privateSet(this, _input, input);
    __privateSet(this, _cursor, 0);
  }
  get input() {
    return __privateGet(this, _input);
  }
  get currentCharacter() {
    return this.input[this.cursor];
  }
  /**
   * @return {number}
   */
  get cursor() {
    return __privateGet(this, _cursor);
  }
  /**
   * If cursor is at the end of the string
   */
  get done() {
    return this.cursor >= this.input.length;
  }
  /**
   * Returns the next character, or '' if done without advancing the cursor.
   *
   * @param {number} [distance=1]
   * @return {string} 1 or multiple characters depending on distance.
   */
  peek(distance = 1) {
    let str = "";
    for (let i = 1; i <= distance; i++) {
      const char = this.input[this.cursor + i];
      if (char == null) {
        break;
      } else {
        str += char;
      }
    }
    return str;
  }
  /**
   * Returns the next character[s], or '' if done. Advances the cursor.
   *
   * @param {number} [distance=1]
   * @return {string} characters or ''
   */
  pop(distance = 1) {
    let str = "";
    for (let i = 0; i < distance; i++) {
      str += this.input[__privateGet(this, _cursor)];
      __privateWrapper(this, _cursor)._++;
    }
    return str;
  }
  /**
   * Returns the string match for `regex` starting
   * from the current cursor. Advances cursor if a
   * match is found. Returns `undefined` otherwise.
   *
   * @param {RegExp} regex
   * @return {string|undefined}
   * @throws {Error} given regex global flag not set
   */
  scan(regex) {
    if (!regex.global) {
      throw Error("regex global flag must be set");
    }
    regex.lastIndex = __privateGet(this, _cursor);
    const match = regex.exec(__privateGet(this, _input));
    if (match === null || match.index !== __privateGet(this, _cursor)) {
      return void 0;
    }
    __privateSet(this, _cursor, regex.lastIndex);
    return match[0];
  }
  // ...
};
_input = new WeakMap();
_cursor = new WeakMap();

// internal/action-parser.js
var ActionParser = class {
  /**
   * @param {string} input
   */
  constructor(input) {
    this.input = input;
  }
  /**
   * @return {ParsedAction}
   */
  parse() {
    const obj = {
      eventName: null,
      eventModifier: null,
      additionalEventModifiers: [],
      globalTarget: null,
      controllerName: null,
      controllerFunction: null,
      actionOptions: [],
      errors: [],
      source: this.input
    };
    const scanner = new StringScanner(this.input);
    const ctor = (
      /** @type {typeof ActionParser} */
      this.constructor
    );
    let { eventName, eventModifier, additionalEventModifiers } = this.parseEvent(scanner);
    if (!eventName) {
      obj.errors.push(ctor.NoEventNameError);
      return obj;
    }
    obj.eventName = eventName;
    obj.eventModifier = eventModifier;
    obj.additionalEventModifiers = additionalEventModifiers;
    const globalTarget = this.findGlobalTarget(scanner);
    if (globalTarget) {
      obj.globalTarget = globalTarget;
    }
    const controllerName = this.findControllerName(scanner);
    if (controllerName instanceof Error) {
      obj.errors.push(ctor.NoControllerNameError);
      return obj;
    }
    obj.controllerName = controllerName;
    const controllerFunction = this.findControllerFunction(scanner);
    if (!controllerFunction) {
      obj.errors.push(ctor.NoControllerFunctionError);
      return obj;
    }
    obj.controllerFunction = controllerFunction;
    const actionOptions = this.findActionOptions(scanner);
    obj.actionOptions = actionOptions;
    return obj;
  }
  /**
   * Finds all `actionOptions`, IE: ":!passive", ":!capture", etc
   * @param {StringScanner} scanner
   * @return {Array<string>}
   */
  findActionOptions(scanner) {
    let actionOptions = [];
    while (!scanner.done) {
      const action = this.findActionOption(scanner);
      actionOptions.push(action);
      if (action === "") {
        return actionOptions;
      }
    }
    return actionOptions;
  }
  /**
   * Finds an `actionOption`, IE: ":!passive", ":!capture", etc
   * @param {StringScanner} scanner
   * @return {string}
   */
  findActionOption(scanner) {
    let actionOption = "";
    if (scanner.currentCharacter !== ":") {
      return actionOption;
    }
    scanner.pop();
    while (!scanner.done) {
      if (scanner.peek() === ":") {
        actionOption += scanner.pop();
        return actionOption;
      }
      actionOption += scanner.pop();
    }
    return actionOption;
  }
  /**
   * Finds the `controllerFunction`, IE: "doThing", "doOtherThing", etc
   * @param {StringScanner} scanner
   * @return {string}
   */
  findControllerFunction(scanner) {
    let controllerFunction = "";
    if (scanner.currentCharacter !== "#") {
      return controllerFunction;
    }
    scanner.pop();
    while (!scanner.done) {
      if (scanner.peek() === ":") {
        controllerFunction += scanner.pop();
        return controllerFunction;
      }
      controllerFunction += scanner.pop();
    }
    return controllerFunction;
  }
  /**
   * Finds the `controllerName`, IE: "my-controller"
   * @param {StringScanner} scanner
   * @return {Error | string | null}
   */
  findControllerName(scanner) {
    let controllerName = "";
    if (scanner.currentCharacter + scanner.peek() !== "->" && scanner.currentCharacter !== "#") {
      return Error(`Expected "->" or "#"`);
    }
    if (scanner.currentCharacter === "#") {
      return null;
    } else {
      scanner.pop(2);
    }
    if (scanner.currentCharacter === "*") {
      scanner.pop();
    }
    if (scanner.currentCharacter === "#") {
      return null;
    }
    while (!scanner.done) {
      if (scanner.peek() === "#") {
        controllerName += scanner.pop();
        return controllerName;
      }
      controllerName += scanner.pop();
    }
    return controllerName || null;
  }
  /**
   * Finds the `globalTarget`. Either `@window` or `@document` usually.
   * @param {StringScanner} scanner
   * @return {string | null}
   */
  findGlobalTarget(scanner) {
    let globalTarget = "";
    if (scanner.currentCharacter !== "@") {
      return null;
    }
    scanner.pop();
    while (!scanner.done) {
      if (scanner.peek(2) === "->") {
        globalTarget += scanner.pop();
        return globalTarget;
      }
      if (scanner.peek(1) === "#") {
        globalTarget += scanner.pop();
        return globalTarget;
      }
      globalTarget += scanner.pop();
    }
    return globalTarget || null;
  }
  /**
   * Finds the `eventName`, IE: "click", "scroll", etc
   * @param {StringScanner} scanner
   * @return {EventTokens}
   */
  parseEvent(scanner) {
    let parsedStr = "";
    while (!scanner.done) {
      const nextChar = scanner.peek();
      if (["@", "#"].includes(nextChar) || scanner.peek(2) === "->") {
        parsedStr += scanner.pop();
        break;
      }
      parsedStr += scanner.pop();
    }
    const splitStr = parsedStr.split(/\./);
    const eventName = splitStr[0];
    const modifiers = (splitStr[1] || "").split(/\+/);
    const additionalEventModifiers = [];
    const eventModifier = modifiers.pop() || null;
    if (modifiers.length > 0) {
      modifiers.forEach((modifier) => additionalEventModifiers.push(modifier));
    }
    return {
      eventName,
      eventModifier,
      additionalEventModifiers
    };
  }
};
/**
 * At minimum, an action needs an eventName, controllerFunction, and controllerName
 */
__publicField(ActionParser, "NoEventNameError", "No event name found");
__publicField(ActionParser, "NoControllerFunctionError", "No controller function name found");
__publicField(ActionParser, "NoControllerNameError", "No controller name found");

// exports/effect-scheduler.js
var EffectScheduler = class {
  /**
   * @param {(fn: () => void) => void} [runMutations]
   */
  constructor(runMutations) {
    this.queue = /* @__PURE__ */ new Set();
    this.scheduled = false;
    this.boundFlush = this.flush.bind(this);
    this.runMutations = runMutations || ((callback) => callback());
  }
  flush() {
    this.scheduled = false;
    const jobs = [...this.queue];
    this.queue.clear();
    this.runMutations(() => jobs.forEach((j) => j()));
  }
  /**
   * @param {() => unknown} job
   */
  schedule(job) {
    this.queue.add(job);
    if (!this.scheduled) {
      this.scheduled = true;
      queueMicrotask(this.boundFlush);
    }
  }
};

// exports/application.js
var SEEDS = 'script[type="application/json"][flow-state]';
var UNSAFE_KEYS = ["__proto__", "constructor", "prototype"];
function isObject2(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function merge(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (UNSAFE_KEYS.includes(key)) {
      continue;
    }
    const own = Object.getOwnPropertyDescriptor(target, key);
    if (own?.get && !own.set) {
      continue;
    }
    if (typeof own?.value === "function") {
      continue;
    }
    if (isObject2(value) && isObject2(target[key])) {
      merge(target[key], value);
    } else {
      target[key] = value;
    }
  }
}
function dig(obj, ...args) {
  let current = obj;
  for (const key of args) {
    if (current == null) return void 0;
    current = current[key];
  }
  return current;
}
var CACHE_LIMIT = 2e3;
function cached(map, key, compute) {
  let value = map.get(key);
  if (value === void 0) {
    if (map.size >= CACHE_LIMIT) map.clear();
    value = compute();
    map.set(key, value);
  }
  return value;
}
function dig_p(obj, ...args) {
  let current = obj;
  for (const key of args) {
    if (current == null) {
      return null;
    }
    if (current[key] == null) {
      current[key] = {};
    }
    current = current[key];
  }
  return current;
}
var Application = class {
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
        `The rootElement must be an Element or ShadowRoot. Was given ${options.rootElement}`
      );
    }
    this.rootElement = options.rootElement;
    this.handleMutations = this.handleMutations.bind(this);
    this._controllerIds = new ClearableWeakMap();
    this._controllerSequentialId = 0;
    this._controllerConstructorMap = /* @__PURE__ */ new Map();
    this._actionListenerMap = /* @__PURE__ */ new Map();
    this._controllerInstanceMap = new ClearableWeakMap();
    this._connectedElements = /* @__PURE__ */ new Set();
    this._targetConnectionMap = new ClearableWeakMap();
    this._targetOwners = /* @__PURE__ */ new Map();
    this._bindingSignatures = /* @__PURE__ */ new Map();
    this.started = false;
    this._pauseCount = 0;
    this._pendingRecords = [];
    this._reconcileQueued = false;
    this._textBindingCache = /* @__PURE__ */ new Map();
    this._referenceCache = /* @__PURE__ */ new Map();
    this._actionCache = /* @__PURE__ */ new Map();
    this._seededScripts = /* @__PURE__ */ new WeakMap();
    this._seededText = /* @__PURE__ */ new WeakSet();
    this._bindingInfo = /* @__PURE__ */ new Map();
    this.scopeAttribute = "flow-scope";
    this.bindAttribute = "flow-bind";
    this.controllerAttribute = "flow-controller";
    this.getControllerBinding = (node) => {
      return node.getAttribute?.(this.controllerAttribute);
    };
    this.targetAttribute = "flow-target";
    this.textAttribute = "flow-text";
    this.actionAttribute = "flow-action";
    this.getTargetBinding = (node) => {
      return node.getAttribute?.(this.targetAttribute);
    };
    this.getTextBinding = (node) => {
      return node.getAttribute?.(this.textAttribute);
    };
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
    this.getActionBinding = (node) => {
      return node.getAttribute?.(this.actionAttribute);
    };
    this.getScopeBinding = (node) => {
      return node.getAttribute?.(this.scopeAttribute);
    };
    this.attributeBindingAttribute = "flow-attr";
    this.getAttributeBinding = (node) => {
      return node.getAttribute?.(this.attributeBindingAttribute);
    };
    this.propertyBindingAttribute = "flow-prop";
    this.getPropertyBinding = (node) => {
      return node.getAttribute?.(this.propertyBindingAttribute);
    };
    this.modifierSchema = /** @const */
    {
      ctrl: "ctrlKey",
      alt: "altKey",
      meta: "metaKey",
      shift: "shiftKey"
    };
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
      [`[0-9]`]: /^[0-9]$/
    };
    this.twoWayBindingSchema = {
      "input[type='checkbox']": (element) => {
        return (
          /** @type {HTMLInputElement} */
          element.checked
        );
      },
      "input[type='radio']": (element) => {
        const elements = (
          /** @type {HTMLInputElement} */
          element.form?.elements
        );
        if (!elements) {
          return null;
        }
        return (
          /** @type {HTMLInputElement} */
          Array.from(elements).find((el) => {
            return (
              /** @type {HTMLInputElement} */
              el.name === /** @type {HTMLInputElement} */
              element.name && /** @type {HTMLInputElement} */
              el.checked === true
            );
          })?.value ?? null
        );
      },
      input: (element) => {
        return (
          /** @type {HTMLInputElement} */
          element.value
        );
      },
      select: (
        /** @param {Element} el */
        (el) => {
          const element = (
            /** @type {HTMLSelectElement} */
            el
          );
          if (!element.multiple) {
            return element.value;
          }
          return Array.from(element.selectedOptions, (o) => o.value);
        }
      ),
      default: (element) => {
        return (
          /** @type {HTMLInputElement} */
          element.value
        );
      }
    };
    this._stateRef = ref({});
    this.forms = document.forms;
    this.effectScheduler = new EffectScheduler((fn) => this.flushChanges(fn));
    this._bindingScopes = /* @__PURE__ */ new Map();
    this._formState = /* @__PURE__ */ new WeakMap();
    this._resettingForms = /* @__PURE__ */ new WeakSet();
    this.formEvents = ["change", "input"];
    this.eventUpdateScope = (e) => {
      const target = (
        /** @type {HTMLInputElement | null} */
        e.target
      );
      if (!target) {
        return;
      }
      this._writeState(target);
      this._syncFormFields(target);
    };
    this.filters = {};
    const self2 = this;
    this.eventResetForm = (e) => {
      const form = (
        /** @type {HTMLFormElement} */
        e.target
      );
      this._resettingForms.add(form);
      setTimeout(() => {
        this._resettingForms.delete(form);
        if (!this.started || e.defaultPrevented) return;
        for (const el of form.elements) {
          if (el.hasAttribute(this.bindAttribute)) {
            const input = (
              /** @type {HTMLInputElement} */
              el
            );
            const target = this._bindingTarget(el);
            const noRadioChecked = input.type === "radio" && !Array.from(form.elements).some((other) => {
              const o = (
                /** @type {HTMLInputElement} */
                other
              );
              return o.name === input.name && o.checked;
            });
            if (noRadioChecked && target) target.obj[target.key] = null;
            else this._writeState(el);
          }
          this._syncFormFields(el);
        }
      });
    };
    this._effects = [
      {
        name: "__downflow__text",
        run: (el) => this._effectText(el),
        match(attributeName) {
          return attributeName.includes(self2.textAttribute);
        },
        references: (el) => {
          const b = this.getTextBinding(el);
          return b ? [b.split("|")[0].trim()] : [];
        }
      },
      {
        name: "__downflow__properties",
        run: (el) => self2._effectProperties(el),
        match(attributeName) {
          return attributeName.includes(self2.propertyBindingAttribute);
        },
        references: (el) => {
          const pairs = this._parsePairs(this.getPropertyBinding(el));
          if (!pairs) {
            return [];
          }
          return pairs.map(([, key]) => key);
        }
      },
      {
        name: "__downflow__attributes",
        run: (el) => this._effectAttributes(el),
        match(attributeName) {
          return attributeName.includes(self2.attributeBindingAttribute);
        },
        references: (el) => {
          const pairs = this._parsePairs(this.getAttributeBinding(el));
          if (!pairs) {
            return [];
          }
          return pairs.map(([, key]) => key);
        }
      },
      {
        name: "__downflow__bind",
        run: (el) => this._effectBind(el),
        match: (name) => name === this.bindAttribute,
        references: (el) => {
          const key = el.getAttribute(this.bindAttribute)?.trim();
          return key ? [key] : [];
        }
      }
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
        const structural = records.filter(
          (r) => r.type === "childList" ? hasElement(r.addedNodes) || hasElement(r.removedNodes) : this._isDownflowAttribute(
            /** @type {string} */
            r.attributeName
          )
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
    const parsedBinding = binding.map((str) => {
      return str.split(/\s+/).map((s) => s.replace(/^\*/, ""));
    }).flat(9999);
    if (parsedBinding.length <= 0) {
      return [];
    }
    const controllers = [];
    parsedBinding.forEach((str) => {
      if (str.includes(".")) {
        const parsedStr = str.split(".");
        if (parsedStr[0] && parsedStr[1]) {
          controllers.push({
            controllerName: parsedStr[0],
            target: parsedStr[1]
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
        const el = (
          /** @type {Element & {name: string | null | undefined}} */
          _el
        );
        if (el.name) {
          state[el.name] = this._readFormControl(el);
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
    let controller = null;
    this.walkParentElements(root, (el) => {
      controller = this.getController(el, controllerName);
      if (controller) {
        return true;
      }
    });
    return (
      /** @type {Controller | null | undefined} */
      controller
    );
  }
  /**
   * Search upwards from current node to find closest controller for a given name. This *excludes* the root element.
   * @param {Element} root
   * @param {string} controllerName
   */
  getClosestParentController(root, controllerName) {
    let controller = null;
    this.walkParentElements(root, (el) => {
      if (root === el) {
        return;
      }
      controller = this.getController(el, controllerName);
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
    let controller = null;
    let element = null;
    this.walkParentElements(root, (el) => {
      controller = this.getController(el, controllerName);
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
    let scopeString = null;
    this.walkParentElements(root, (el) => {
      scopeString = this.getScopeBinding(el);
      if (scopeString) {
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
    return cached(
      this._referenceCache,
      key,
      () => this._parseReferenceUncached(key)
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
        `downflow: "$form" is the form element. Read field values with "$formFields.${keys.slice(1).join(".")}"`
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
    this.rootElement = options.rootElement || this.rootElement || document.documentElement;
    this.formEvents.forEach((evt) => {
      this.rootElement.addEventListener(evt, this.eventUpdateScope, {
        signal: this.abortController?.signal
      });
    });
    this.rootElement.addEventListener("reset", this.eventResetForm, {
      signal: this.abortController.signal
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
      attributes: true
    });
  }
  /**
   * @param {string} name
   */
  _isDownflowAttribute(name) {
    return name.startsWith("flow-") || name === this.controllerAttribute || name === this.targetAttribute || name === this.scopeAttribute;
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
    const subtreeRoots = /* @__PURE__ */ new Set();
    const elements = /* @__PURE__ */ new Set();
    const removedRoots = /* @__PURE__ */ new Set();
    for (const record of records) {
      if (record.type === "childList") {
        for (const node of record.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          subtreeRoots.add(
            /** @type {Element} */
            node
          );
        }
        for (const node of record.removedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          removedRoots.add(
            /** @type {Element} */
            node
          );
        }
        continue;
      }
      if (record.type === "attributes") {
        const el = (
          /** @type {Element} */
          record.target
        );
        const name = (
          /** @type {string} */
          record.attributeName
        );
        if (name === this.controllerAttribute || name === this.scopeAttribute) {
          subtreeRoots.add(el);
        } else {
          elements.add(el);
        }
      }
    }
    this.flushChanges(() => {
      this._applySeeds();
      const visited = /* @__PURE__ */ new Set();
      const visit = (el) => {
        if (visited.has(el)) return;
        visited.add(el);
        this._reconcileElement(el);
      };
      for (const subtree of subtreeRoots) {
        if (root.contains(subtree)) this.walkElements(subtree, visit);
      }
      for (const el of elements) {
        if (root.contains(el)) visit(el);
      }
      for (const subtree of removedRoots) {
        if (root.contains(subtree)) continue;
        this.walkElements(subtree, (el) => {
          if (!root.contains(el)) this._teardownElement(el);
        });
      }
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
    this._bindingInfo.delete(el);
    this._syncFormFields(el);
    this._reconcileControllers(el);
    this._reconcileActions(el);
    this._reconcileBindings(el);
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
    const seen = /* @__PURE__ */ new Set();
    this.flushChanges(() => {
      this._applySeeds();
      this.walkElements(root, (el) => {
        seen.add(el);
        this._reconcileElement(el);
      });
      for (const el of this._connectedElements) {
        if (!seen.has(el)) {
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
      binding ? this.parseControllerNamesFromString(binding) : []
    );
    for (const name of desired) {
      this._createControllerInstance(name, el);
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
    let el = (
      /** @type {Element | null} */
      rootNode
    );
    while (el) {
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
      NodeFilter.SHOW_ELEMENT
    );
    let node = treeWalker.currentNode;
    while (node) {
      let el = (
        /** @type {Element} */
        node
      );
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
      ary.push({ controller: inst, name });
    }
    this._syncConnectedElement(element);
    return { map, disconnectedControllers: ary };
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
      map = /* @__PURE__ */ new Map();
      this._controllerInstanceMap.set(el, map);
    }
    let inst = map.get(controllerName);
    if (!inst) {
      const Constructor = this._getConstructor(controllerName);
      if (!Constructor) {
        return;
      }
      inst = new Constructor({
        element: (
          /** @type {HTMLElement} */
          el
        ),
        application: (
          /** @type {Application} */
          this
        ),
        controllerName
      });
      inst.initialize();
      map.set(controllerName, inst);
      for (const _script of el.querySelectorAll(SEEDS)) {
        const script = (
          /** @type {HTMLScriptElement} */
          _script
        );
        const owner = script?.parentElement?.closest(
          `[${this.controllerAttribute}~="${CSS.escape(controllerName)}"]`
        );
        if (owner === el && script.getAttribute("flow-state") === `*${controllerName}`) {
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
    const desired = /* @__PURE__ */ new Set();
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
      }
    );
  }
  /**
   * @param {string} str
   * @return {Array<string>}
   */
  _parseControllersFromTargetAttribute(str) {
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
    return cached(
      this._actionCache,
      str,
      () => this._parseActionsFromStringUncached(str)
    );
  }
  /**
   * @param {string} str
   * @return {Array<import("../internal/action-parser.js").ParsedAction>}
   */
  _parseActionsFromStringUncached(str) {
    const parsedActions = [];
    str.trim().split(/\s+/).forEach((str2) => {
      str2 = str2.trim();
      if (str2) {
        const parsedAction = new ActionParser(str2).parse();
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
      actionOptions
    } = parsedAction;
    const _controllerName = (
      /** @type {any} */
      controllerName
    );
    if (_controllerName instanceof Error) {
      return;
    }
    if (!eventName) {
      return;
    }
    const keymapSchema = this.keymapSchema;
    const modifierSchema = this.modifierSchema;
    const self2 = this;
    const fn = function(evt) {
      let shouldCallFunction = true;
      let controller = null;
      if (controllerName === "$app") {
        controller = self2.state;
      } else if (controllerName === "$form") {
        controller = self2.getAssociatedForm(element);
      } else if (controllerName === "$formState") {
        const form = self2.getAssociatedForm(element);
        if (form) {
          controller = self2._fieldsForForm(form);
        } else {
          console.error(element);
          console.error("No form associated with this element.");
        }
      } else if (controllerName?.startsWith("$")) {
      } else if (controllerName) {
        controller = self2.getClosestController(element, controllerName);
      } else {
        const scopeStr = self2.getClosestScopeString(element);
        if (scopeStr?.startsWith("*")) {
          const instance = self2.getClosestController(
            element,
            scopeStr.slice(1)
          );
          const name = controllerFunction?.split(".")[0];
          controller = instance && name && name in instance ? instance : instance?.state;
        } else {
          controller = self2.resolveScope(element);
        }
      }
      if (eventModifier && evt instanceof KeyboardEvent) {
        const expected = keymapSchema[eventModifier] ?? eventModifier;
        const keyMatches = evt.key === expected || evt.key.toLowerCase() === expected;
        shouldCallFunction = keyMatches && additionalEventModifiers.every((modifier) => {
          const name = (
            /** @type {keyof typeof modifierSchema} */
            modifier
          );
          const prop = (
            /** @type {"ctrlKey" | "altKey" | "metaKey" | "shiftKey"} */
            modifierSchema[name]
          );
          return evt[prop];
        });
      }
      if (shouldCallFunction && controllerFunction) {
        if (controller) {
          let keys = controllerFunction.split(".");
          let scope = controller;
          let fnString = controllerFunction;
          if (keys.length > 1) {
            fnString = keys.pop();
            scope = dig(controller, ...keys);
          }
          if (typeof scope === "object" && typeof scope[fnString] === "function") {
            scope[fnString].call(controller, evt);
          }
        }
      }
    };
    let target = element;
    if (globalTarget) {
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
      signal: this.abortController?.signal
    });
    let listeners = this._actionListenerMap.get(element);
    if (!listeners) {
      listeners = /* @__PURE__ */ new Map();
      this._actionListenerMap.set(element, listeners);
    }
    const existing = listeners.get(parsedAction.source);
    if (existing) {
      existing.target.removeEventListener(
        existing.eventName,
        existing.fn,
        existing.options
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
    const Ctor = (
      /** @type {typeof Controller} */
      controller.constructor
    );
    Ctor.targets.forEach((targetName) => {
      const desired = new Set(
        this.targetsForController(controller, targetName)
      );
      for (const el of desired) {
        this._connectTarget(controller, targetName, el);
      }
      const connected = this._targetConnectionMap.get(controller)?.get(targetName);
      for (const el of [...connected ?? []]) {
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
    const desired = /* @__PURE__ */ new Map();
    for (const obj of binding) {
      const { controllerName, target: targetName } = obj;
      if (!controllerName || !targetName) {
        continue;
      }
      const ownerEl = el.parentElement?.closest(
        `[${CSS.escape(this.controllerAttribute)}~="${CSS.escape(controllerName)}"]`
      );
      if (!ownerEl) continue;
      const controller = this.getController(ownerEl, controllerName);
      if (!controller?.isConnected) continue;
      const Ctor = (
        /** @type {typeof Controller} */
        controller.constructor
      );
      if (!Ctor.targets.includes(targetName)) continue;
      let names = desired.get(controller);
      if (!names) desired.set(controller, names = /* @__PURE__ */ new Set());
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
      byName = /* @__PURE__ */ new Map();
      this._targetConnectionMap.set(controller, byName);
    }
    let set = byName.get(targetName);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      byName.set(targetName, set);
    }
    if (set.has(el)) return;
    set.add(el);
    let owners = this._targetOwners.get(el);
    if (!owners) {
      owners = /* @__PURE__ */ new Set();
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
    const fn = (
      /** @type {any} */
      controller[`${targetName}TargetConnected`]
    );
    if (typeof fn === "function") fn.call(controller, target);
  }
  /**
   * @param {Controller} controller
   * @param {string} targetName
   * @param {Element} target
   */
  _fireTargetDisconnected(controller, targetName, target) {
    const fn = (
      /** @type {any} */
      controller[`${targetName}TargetDisconnected`]
    );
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
      scheduler: () => this.effectScheduler.schedule(runner)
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
    if (!this._seededText.has(el)) {
      if (this.resolveFiltered(el, binding) === void 0) {
        this._seedFromText(el, binding);
        if (this.resolveFiltered(el, binding) === void 0) {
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
      if (value === void 0) {
        continue;
      }
      if (value === null || typeof value === "boolean") {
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
    const info = this._bindingInfo.get(el);
    if (!scopeStr) {
      scopeStr = info ? info.scope : this.getClosestScopeString(el);
    }
    if (!scopeStr || scopeStr === "$app") {
      return (
        /** @type {Application["state"]} */
        this.state
      );
    }
    if (scopeStr !== "$form" && scopeStr.startsWith("*")) {
      scopeStr = scopeStr.slice(1);
      const controller = info?.controllers.has(scopeStr) ? info.controllers.get(scopeStr) : this.getClosestController(el, scopeStr);
      return controller ? controller.state : null;
    }
    if (scopeStr !== "$form" && scopeStr !== "$formFields") {
      console.warn(`downflow: unknown scope "${scopeStr}"`, el);
      return null;
    }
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
      if (value === void 0) continue;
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
    const rootNode = (
      /** @type {Element} */
      el.getRootNode() || document
    );
    const form = (
      /** @type {HTMLFormElement | null} */
      formAttr ? rootNode.querySelector(`form#${formAttr}`) : el.closest("form")
    );
    return form;
  }
  /**
   * @param {Element} el
   */
  parseBindings(el) {
    const str = el.getAttribute(this.bindAttribute)?.trim();
    if (!str) return [];
    const { negatives, scopeString, keys } = this._parseReference(str);
    if (negatives || str.includes("|") || scopeString === "$form" || keys.length === 0) {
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
    const referenced = /* @__PURE__ */ new Set();
    const matched = /* @__PURE__ */ new Set();
    for (const name of el.getAttributeNames()) {
      for (const effect2 of this._effects) {
        if (effect2.match(name)) {
          if (signature.length > 0) signature += ">> ";
          signature += name + ">> " + el.getAttribute(name);
          matched.add(effect2);
          for (const key of effect2.references?.(el) ?? []) {
            const { scopeString } = this._parseReference(key);
            if (scopeString) referenced.add(scopeString);
          }
          break;
        }
      }
    }
    if (signature.length === 0) return null;
    const scope = this.getClosestScopeString(el);
    signature += `>> scope:${scope ?? ""}`;
    if (scope) referenced.add(scope);
    const controllers = /* @__PURE__ */ new Map();
    for (let name of referenced) {
      if (name === "$form" || name === "$app") continue;
      if (name.startsWith("*")) {
        name = name.slice(1);
      }
      const controller = this.getClosestController(el, name);
      controllers.set(name, controller);
      signature += `>> controller:${name} >> ${controller ? this._idForController(controller) : "none"}`;
    }
    return {
      signature,
      info: {
        scope,
        controllers,
        // Keep registration order so effects run in the same order as before.
        effects: this._effects.filter((effect2) => matched.has(effect2))
      }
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
    if (this._bindingSignatures.get(el) === signature) {
      this._bindingInfo.set(el, info);
      return;
    }
    this._deleteCachedScopes(el);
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
    return (this.trimFilterWhitespace(text).split(/\s+/) ?? []).filter((pair) => pair.includes(":")).map((pair) => {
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
    const key = (
      /** @type {string} */
      keys.pop()
    );
    const obj = (
      /** @type {any} */
      dig_p(this.resolveScope(el, binding.scopeString), ...keys)
    );
    return obj ? { obj, key } : null;
  }
  /** @param {Element} el */
  _effectBind(el) {
    const form = (
      /** @type {HTMLInputElement} */
      el.form
    );
    if (form && this._resettingForms.has(form)) {
      return;
    }
    const target = this._bindingTarget(el);
    if (!target) return;
    const value = target.obj[target.key];
    if (value === void 0) {
      this._writeState(el);
    } else {
      this._writeControl(el, value);
    }
  }
  /** @param {Element} el */
  _writeState(el) {
    const target = this._bindingTarget(el);
    if (!target) return;
    const { obj, key } = target;
    const input = (
      /** @type {HTMLInputElement} */
      el
    );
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
    const input = (
      /** @type {HTMLInputElement} */
      el
    );
    if (input.type === "radio") {
      input.checked = input.value === String(value);
    } else if (input.type === "checkbox") {
      input.checked = Array.isArray(value) ? value.includes(input.value) : Boolean(value);
    } else if (el instanceof HTMLSelectElement && el.multiple) {
      for (const option of el.options) {
        option.selected = Array.isArray(value) && value.includes(option.value);
      }
    } else if (input.type !== "file") {
      const next = value == null ? "" : String(value);
      if (input.value !== next) input.value = next;
    }
    this._syncFormFields(el);
  }
  /** @param {Element} el */
  _syncFormFields(el) {
    const { name, form } = (
      /** @type {HTMLInputElement} */
      el
    );
    if (name && form)
      this._fieldsForForm(form)[name] = this._readFormControl(el);
  }
  /**
   * @param {HTMLScriptElement} script
   * @param {Object} state
   */
  _applySeed(script, state) {
    const done = this._seededScripts.get(script) ?? /* @__PURE__ */ new WeakSet();
    if (done.has(state) || !script.textContent?.trim()) {
      return;
    }
    this._seededScripts.set(script, done.add(state));
    try {
      const data = JSON.parse(script.textContent);
      if (!isObject2(data)) {
        throw new Error("Expected a JSON object");
      }
      merge(state, data);
    } catch (error) {
      console.error("downflow: invalid flow-state", script, error);
    }
  }
  _applySeeds() {
    for (const _script of this.rootElement.querySelectorAll(SEEDS)) {
      const script = (
        /** @type {HTMLScriptElement} */
        _script
      );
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
    const root = this.resolveScope(el, scopeString);
    if (!root) return;
    const path = [...keys];
    const last = path.pop();
    const obj = dig_p(root, ...path);
    if (obj && typeof obj === "object" && obj[last] === void 0) {
      obj[last] = text;
    }
  }
};
function hasElement(nodes) {
  for (const node of nodes) {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
  }
  return false;
}
var _wm;
var ClearableWeakMap = class {
  /**
   * @param {Array<[K, V]>} [entries]
   */
  constructor(entries) {
    __privateAdd(this, _wm);
    __privateSet(this, _wm, new WeakMap(entries));
  }
  clear() {
    __privateSet(this, _wm, /* @__PURE__ */ new WeakMap());
  }
  /**
   * @param {K} key
   */
  delete(key) {
    return __privateGet(this, _wm).delete(key);
  }
  /**
   * @param {K} key
   */
  get(key) {
    return __privateGet(this, _wm).get(key);
  }
  /**
   * @param {K} key
   */
  has(key) {
    return __privateGet(this, _wm).has(key);
  }
  /**
   * @param {K} key
   * @param {V} value
   */
  set(key, value) {
    __privateGet(this, _wm).set(key, value);
    return this;
  }
};
_wm = new WeakMap();

export {
  Controller,
  Application
};
/*! Bundled license information:

@vue/shared/dist/shared.esm-bundler.js:
  (**
  * @vue/shared v3.5.40
  * (c) 2018-present Yuxi (Evan) You and Vue contributors
  * @license MIT
  **)

@vue/reactivity/dist/reactivity.esm-bundler.js:
  (**
  * @vue/reactivity v3.5.40
  * (c) 2018-present Yuxi (Evan) You and Vue contributors
  * @license MIT
  **)
*/
//# sourceMappingURL=chunk-YIG2GLQL.js.map
