(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/jquery/dist/jquery.js
  var require_jquery = __commonJS({
    "node_modules/jquery/dist/jquery.js"(exports, module) {
      (function(global, factory) {
        "use strict";
        if (typeof module === "object" && typeof module.exports === "object") {
          module.exports = global.document ? factory(global, true) : function(w) {
            if (!w.document) {
              throw new Error("jQuery requires a window with a document");
            }
            return factory(w);
          };
        } else {
          factory(global);
        }
      })(typeof window !== "undefined" ? window : exports, function(window2, noGlobal) {
        "use strict";
        var arr = [];
        var getProto = Object.getPrototypeOf;
        var slice = arr.slice;
        var flat = arr.flat ? function(array) {
          return arr.flat.call(array);
        } : function(array) {
          return arr.concat.apply([], array);
        };
        var push = arr.push;
        var indexOf = arr.indexOf;
        var class2type = {};
        var toString = class2type.toString;
        var hasOwn = class2type.hasOwnProperty;
        var fnToString = hasOwn.toString;
        var ObjectFunctionString = fnToString.call(Object);
        var support = {};
        var isFunction = function isFunction2(obj) {
          return typeof obj === "function" && typeof obj.nodeType !== "number" && typeof obj.item !== "function";
        };
        var isWindow = function isWindow2(obj) {
          return obj != null && obj === obj.window;
        };
        var document = window2.document;
        var preservedScriptAttributes = {
          type: true,
          src: true,
          nonce: true,
          noModule: true
        };
        function DOMEval(code, node, doc) {
          doc = doc || document;
          var i, val, script = doc.createElement("script");
          script.text = code;
          if (node) {
            for (i in preservedScriptAttributes) {
              val = node[i] || node.getAttribute && node.getAttribute(i);
              if (val) {
                script.setAttribute(i, val);
              }
            }
          }
          doc.head.appendChild(script).parentNode.removeChild(script);
        }
        function toType(obj) {
          if (obj == null) {
            return obj + "";
          }
          return typeof obj === "object" || typeof obj === "function" ? class2type[toString.call(obj)] || "object" : typeof obj;
        }
        var version = "3.7.1", rhtmlSuffix = /HTML$/i, jQuery2 = function(selector, context) {
          return new jQuery2.fn.init(selector, context);
        };
        jQuery2.fn = jQuery2.prototype = {
          // The current version of jQuery being used
          jquery: version,
          constructor: jQuery2,
          // The default length of a jQuery object is 0
          length: 0,
          toArray: function() {
            return slice.call(this);
          },
          // Get the Nth element in the matched element set OR
          // Get the whole matched element set as a clean array
          get: function(num) {
            if (num == null) {
              return slice.call(this);
            }
            return num < 0 ? this[num + this.length] : this[num];
          },
          // Take an array of elements and push it onto the stack
          // (returning the new matched element set)
          pushStack: function(elems) {
            var ret = jQuery2.merge(this.constructor(), elems);
            ret.prevObject = this;
            return ret;
          },
          // Execute a callback for every element in the matched set.
          each: function(callback) {
            return jQuery2.each(this, callback);
          },
          map: function(callback) {
            return this.pushStack(jQuery2.map(this, function(elem, i) {
              return callback.call(elem, i, elem);
            }));
          },
          slice: function() {
            return this.pushStack(slice.apply(this, arguments));
          },
          first: function() {
            return this.eq(0);
          },
          last: function() {
            return this.eq(-1);
          },
          even: function() {
            return this.pushStack(jQuery2.grep(this, function(_elem, i) {
              return (i + 1) % 2;
            }));
          },
          odd: function() {
            return this.pushStack(jQuery2.grep(this, function(_elem, i) {
              return i % 2;
            }));
          },
          eq: function(i) {
            var len = this.length, j = +i + (i < 0 ? len : 0);
            return this.pushStack(j >= 0 && j < len ? [this[j]] : []);
          },
          end: function() {
            return this.prevObject || this.constructor();
          },
          // For internal use only.
          // Behaves like an Array's method, not like a jQuery method.
          push,
          sort: arr.sort,
          splice: arr.splice
        };
        jQuery2.extend = jQuery2.fn.extend = function() {
          var options, name, src, copy, copyIsArray, clone, target = arguments[0] || {}, i = 1, length = arguments.length, deep = false;
          if (typeof target === "boolean") {
            deep = target;
            target = arguments[i] || {};
            i++;
          }
          if (typeof target !== "object" && !isFunction(target)) {
            target = {};
          }
          if (i === length) {
            target = this;
            i--;
          }
          for (; i < length; i++) {
            if ((options = arguments[i]) != null) {
              for (name in options) {
                copy = options[name];
                if (name === "__proto__" || target === copy) {
                  continue;
                }
                if (deep && copy && (jQuery2.isPlainObject(copy) || (copyIsArray = Array.isArray(copy)))) {
                  src = target[name];
                  if (copyIsArray && !Array.isArray(src)) {
                    clone = [];
                  } else if (!copyIsArray && !jQuery2.isPlainObject(src)) {
                    clone = {};
                  } else {
                    clone = src;
                  }
                  copyIsArray = false;
                  target[name] = jQuery2.extend(deep, clone, copy);
                } else if (copy !== void 0) {
                  target[name] = copy;
                }
              }
            }
          }
          return target;
        };
        jQuery2.extend({
          // Unique for each copy of jQuery on the page
          expando: "jQuery" + (version + Math.random()).replace(/\D/g, ""),
          // Assume jQuery is ready without the ready module
          isReady: true,
          error: function(msg) {
            throw new Error(msg);
          },
          noop: function() {
          },
          isPlainObject: function(obj) {
            var proto, Ctor;
            if (!obj || toString.call(obj) !== "[object Object]") {
              return false;
            }
            proto = getProto(obj);
            if (!proto) {
              return true;
            }
            Ctor = hasOwn.call(proto, "constructor") && proto.constructor;
            return typeof Ctor === "function" && fnToString.call(Ctor) === ObjectFunctionString;
          },
          isEmptyObject: function(obj) {
            var name;
            for (name in obj) {
              return false;
            }
            return true;
          },
          // Evaluates a script in a provided context; falls back to the global one
          // if not specified.
          globalEval: function(code, options, doc) {
            DOMEval(code, { nonce: options && options.nonce }, doc);
          },
          each: function(obj, callback) {
            var length, i = 0;
            if (isArrayLike(obj)) {
              length = obj.length;
              for (; i < length; i++) {
                if (callback.call(obj[i], i, obj[i]) === false) {
                  break;
                }
              }
            } else {
              for (i in obj) {
                if (callback.call(obj[i], i, obj[i]) === false) {
                  break;
                }
              }
            }
            return obj;
          },
          // Retrieve the text value of an array of DOM nodes
          text: function(elem) {
            var node, ret = "", i = 0, nodeType = elem.nodeType;
            if (!nodeType) {
              while (node = elem[i++]) {
                ret += jQuery2.text(node);
              }
            }
            if (nodeType === 1 || nodeType === 11) {
              return elem.textContent;
            }
            if (nodeType === 9) {
              return elem.documentElement.textContent;
            }
            if (nodeType === 3 || nodeType === 4) {
              return elem.nodeValue;
            }
            return ret;
          },
          // results is for internal usage only
          makeArray: function(arr2, results) {
            var ret = results || [];
            if (arr2 != null) {
              if (isArrayLike(Object(arr2))) {
                jQuery2.merge(
                  ret,
                  typeof arr2 === "string" ? [arr2] : arr2
                );
              } else {
                push.call(ret, arr2);
              }
            }
            return ret;
          },
          inArray: function(elem, arr2, i) {
            return arr2 == null ? -1 : indexOf.call(arr2, elem, i);
          },
          isXMLDoc: function(elem) {
            var namespace = elem && elem.namespaceURI, docElem = elem && (elem.ownerDocument || elem).documentElement;
            return !rhtmlSuffix.test(namespace || docElem && docElem.nodeName || "HTML");
          },
          // Support: Android <=4.0 only, PhantomJS 1 only
          // push.apply(_, arraylike) throws on ancient WebKit
          merge: function(first, second) {
            var len = +second.length, j = 0, i = first.length;
            for (; j < len; j++) {
              first[i++] = second[j];
            }
            first.length = i;
            return first;
          },
          grep: function(elems, callback, invert) {
            var callbackInverse, matches = [], i = 0, length = elems.length, callbackExpect = !invert;
            for (; i < length; i++) {
              callbackInverse = !callback(elems[i], i);
              if (callbackInverse !== callbackExpect) {
                matches.push(elems[i]);
              }
            }
            return matches;
          },
          // arg is for internal usage only
          map: function(elems, callback, arg) {
            var length, value, i = 0, ret = [];
            if (isArrayLike(elems)) {
              length = elems.length;
              for (; i < length; i++) {
                value = callback(elems[i], i, arg);
                if (value != null) {
                  ret.push(value);
                }
              }
            } else {
              for (i in elems) {
                value = callback(elems[i], i, arg);
                if (value != null) {
                  ret.push(value);
                }
              }
            }
            return flat(ret);
          },
          // A global GUID counter for objects
          guid: 1,
          // jQuery.support is not used in Core but other projects attach their
          // properties to it so it needs to exist.
          support
        });
        if (typeof Symbol === "function") {
          jQuery2.fn[Symbol.iterator] = arr[Symbol.iterator];
        }
        jQuery2.each(
          "Boolean Number String Function Array Date RegExp Object Error Symbol".split(" "),
          function(_i, name) {
            class2type["[object " + name + "]"] = name.toLowerCase();
          }
        );
        function isArrayLike(obj) {
          var length = !!obj && "length" in obj && obj.length, type = toType(obj);
          if (isFunction(obj) || isWindow(obj)) {
            return false;
          }
          return type === "array" || length === 0 || typeof length === "number" && length > 0 && length - 1 in obj;
        }
        function nodeName(elem, name) {
          return elem.nodeName && elem.nodeName.toLowerCase() === name.toLowerCase();
        }
        var pop = arr.pop;
        var sort = arr.sort;
        var splice = arr.splice;
        var whitespace = "[\\x20\\t\\r\\n\\f]";
        var rtrimCSS = new RegExp(
          "^" + whitespace + "+|((?:^|[^\\\\])(?:\\\\.)*)" + whitespace + "+$",
          "g"
        );
        jQuery2.contains = function(a, b) {
          var bup = b && b.parentNode;
          return a === bup || !!(bup && bup.nodeType === 1 && // Support: IE 9 - 11+
          // IE doesn't have `contains` on SVG.
          (a.contains ? a.contains(bup) : a.compareDocumentPosition && a.compareDocumentPosition(bup) & 16));
        };
        var rcssescape = /([\0-\x1f\x7f]|^-?\d)|^-$|[^\x80-\uFFFF\w-]/g;
        function fcssescape(ch, asCodePoint) {
          if (asCodePoint) {
            if (ch === "\0") {
              return "\uFFFD";
            }
            return ch.slice(0, -1) + "\\" + ch.charCodeAt(ch.length - 1).toString(16) + " ";
          }
          return "\\" + ch;
        }
        jQuery2.escapeSelector = function(sel) {
          return (sel + "").replace(rcssescape, fcssescape);
        };
        var preferredDoc = document, pushNative = push;
        (function() {
          var i, Expr, outermostContext, sortInput, hasDuplicate, push2 = pushNative, document2, documentElement2, documentIsHTML, rbuggyQSA, matches, expando = jQuery2.expando, dirruns = 0, done = 0, classCache = createCache(), tokenCache = createCache(), compilerCache = createCache(), nonnativeSelectorCache = createCache(), sortOrder = function(a, b) {
            if (a === b) {
              hasDuplicate = true;
            }
            return 0;
          }, booleans = "checked|selected|async|autofocus|autoplay|controls|defer|disabled|hidden|ismap|loop|multiple|open|readonly|required|scoped", identifier = "(?:\\\\[\\da-fA-F]{1,6}" + whitespace + "?|\\\\[^\\r\\n\\f]|[\\w-]|[^\0-\\x7f])+", attributes = "\\[" + whitespace + "*(" + identifier + ")(?:" + whitespace + // Operator (capture 2)
          "*([*^$|!~]?=)" + whitespace + // "Attribute values must be CSS identifiers [capture 5] or strings [capture 3 or capture 4]"
          `*(?:'((?:\\\\.|[^\\\\'])*)'|"((?:\\\\.|[^\\\\"])*)"|(` + identifier + "))|)" + whitespace + "*\\]", pseudos = ":(" + identifier + `)(?:\\((('((?:\\\\.|[^\\\\'])*)'|"((?:\\\\.|[^\\\\"])*)")|((?:\\\\.|[^\\\\()[\\]]|` + attributes + ")*)|.*)\\)|)", rwhitespace = new RegExp(whitespace + "+", "g"), rcomma = new RegExp("^" + whitespace + "*," + whitespace + "*"), rleadingCombinator = new RegExp("^" + whitespace + "*([>+~]|" + whitespace + ")" + whitespace + "*"), rdescend = new RegExp(whitespace + "|>"), rpseudo = new RegExp(pseudos), ridentifier = new RegExp("^" + identifier + "$"), matchExpr = {
            ID: new RegExp("^#(" + identifier + ")"),
            CLASS: new RegExp("^\\.(" + identifier + ")"),
            TAG: new RegExp("^(" + identifier + "|[*])"),
            ATTR: new RegExp("^" + attributes),
            PSEUDO: new RegExp("^" + pseudos),
            CHILD: new RegExp(
              "^:(only|first|last|nth|nth-last)-(child|of-type)(?:\\(" + whitespace + "*(even|odd|(([+-]|)(\\d*)n|)" + whitespace + "*(?:([+-]|)" + whitespace + "*(\\d+)|))" + whitespace + "*\\)|)",
              "i"
            ),
            bool: new RegExp("^(?:" + booleans + ")$", "i"),
            // For use in libraries implementing .is()
            // We use this for POS matching in `select`
            needsContext: new RegExp("^" + whitespace + "*[>+~]|:(even|odd|eq|gt|lt|nth|first|last)(?:\\(" + whitespace + "*((?:-\\d)?\\d*)" + whitespace + "*\\)|)(?=[^-]|$)", "i")
          }, rinputs = /^(?:input|select|textarea|button)$/i, rheader = /^h\d$/i, rquickExpr2 = /^(?:#([\w-]+)|(\w+)|\.([\w-]+))$/, rsibling = /[+~]/, runescape = new RegExp("\\\\[\\da-fA-F]{1,6}" + whitespace + "?|\\\\([^\\r\\n\\f])", "g"), funescape = function(escape, nonHex) {
            var high = "0x" + escape.slice(1) - 65536;
            if (nonHex) {
              return nonHex;
            }
            return high < 0 ? String.fromCharCode(high + 65536) : String.fromCharCode(high >> 10 | 55296, high & 1023 | 56320);
          }, unloadHandler = function() {
            setDocument();
          }, inDisabledFieldset = addCombinator(
            function(elem) {
              return elem.disabled === true && nodeName(elem, "fieldset");
            },
            { dir: "parentNode", next: "legend" }
          );
          function safeActiveElement() {
            try {
              return document2.activeElement;
            } catch (err) {
            }
          }
          try {
            push2.apply(
              arr = slice.call(preferredDoc.childNodes),
              preferredDoc.childNodes
            );
            arr[preferredDoc.childNodes.length].nodeType;
          } catch (e) {
            push2 = {
              apply: function(target, els) {
                pushNative.apply(target, slice.call(els));
              },
              call: function(target) {
                pushNative.apply(target, slice.call(arguments, 1));
              }
            };
          }
          function find(selector, context, results, seed) {
            var m, i2, elem, nid, match, groups, newSelector, newContext = context && context.ownerDocument, nodeType = context ? context.nodeType : 9;
            results = results || [];
            if (typeof selector !== "string" || !selector || nodeType !== 1 && nodeType !== 9 && nodeType !== 11) {
              return results;
            }
            if (!seed) {
              setDocument(context);
              context = context || document2;
              if (documentIsHTML) {
                if (nodeType !== 11 && (match = rquickExpr2.exec(selector))) {
                  if (m = match[1]) {
                    if (nodeType === 9) {
                      if (elem = context.getElementById(m)) {
                        if (elem.id === m) {
                          push2.call(results, elem);
                          return results;
                        }
                      } else {
                        return results;
                      }
                    } else {
                      if (newContext && (elem = newContext.getElementById(m)) && find.contains(context, elem) && elem.id === m) {
                        push2.call(results, elem);
                        return results;
                      }
                    }
                  } else if (match[2]) {
                    push2.apply(results, context.getElementsByTagName(selector));
                    return results;
                  } else if ((m = match[3]) && context.getElementsByClassName) {
                    push2.apply(results, context.getElementsByClassName(m));
                    return results;
                  }
                }
                if (!nonnativeSelectorCache[selector + " "] && (!rbuggyQSA || !rbuggyQSA.test(selector))) {
                  newSelector = selector;
                  newContext = context;
                  if (nodeType === 1 && (rdescend.test(selector) || rleadingCombinator.test(selector))) {
                    newContext = rsibling.test(selector) && testContext(context.parentNode) || context;
                    if (newContext != context || !support.scope) {
                      if (nid = context.getAttribute("id")) {
                        nid = jQuery2.escapeSelector(nid);
                      } else {
                        context.setAttribute("id", nid = expando);
                      }
                    }
                    groups = tokenize(selector);
                    i2 = groups.length;
                    while (i2--) {
                      groups[i2] = (nid ? "#" + nid : ":scope") + " " + toSelector(groups[i2]);
                    }
                    newSelector = groups.join(",");
                  }
                  try {
                    push2.apply(
                      results,
                      newContext.querySelectorAll(newSelector)
                    );
                    return results;
                  } catch (qsaError) {
                    nonnativeSelectorCache(selector, true);
                  } finally {
                    if (nid === expando) {
                      context.removeAttribute("id");
                    }
                  }
                }
              }
            }
            return select(selector.replace(rtrimCSS, "$1"), context, results, seed);
          }
          function createCache() {
            var keys = [];
            function cache(key, value) {
              if (keys.push(key + " ") > Expr.cacheLength) {
                delete cache[keys.shift()];
              }
              return cache[key + " "] = value;
            }
            return cache;
          }
          function markFunction(fn) {
            fn[expando] = true;
            return fn;
          }
          function assert(fn) {
            var el = document2.createElement("fieldset");
            try {
              return !!fn(el);
            } catch (e) {
              return false;
            } finally {
              if (el.parentNode) {
                el.parentNode.removeChild(el);
              }
              el = null;
            }
          }
          function createInputPseudo(type) {
            return function(elem) {
              return nodeName(elem, "input") && elem.type === type;
            };
          }
          function createButtonPseudo(type) {
            return function(elem) {
              return (nodeName(elem, "input") || nodeName(elem, "button")) && elem.type === type;
            };
          }
          function createDisabledPseudo(disabled) {
            return function(elem) {
              if ("form" in elem) {
                if (elem.parentNode && elem.disabled === false) {
                  if ("label" in elem) {
                    if ("label" in elem.parentNode) {
                      return elem.parentNode.disabled === disabled;
                    } else {
                      return elem.disabled === disabled;
                    }
                  }
                  return elem.isDisabled === disabled || // Where there is no isDisabled, check manually
                  elem.isDisabled !== !disabled && inDisabledFieldset(elem) === disabled;
                }
                return elem.disabled === disabled;
              } else if ("label" in elem) {
                return elem.disabled === disabled;
              }
              return false;
            };
          }
          function createPositionalPseudo(fn) {
            return markFunction(function(argument) {
              argument = +argument;
              return markFunction(function(seed, matches2) {
                var j, matchIndexes = fn([], seed.length, argument), i2 = matchIndexes.length;
                while (i2--) {
                  if (seed[j = matchIndexes[i2]]) {
                    seed[j] = !(matches2[j] = seed[j]);
                  }
                }
              });
            });
          }
          function testContext(context) {
            return context && typeof context.getElementsByTagName !== "undefined" && context;
          }
          function setDocument(node) {
            var subWindow, doc = node ? node.ownerDocument || node : preferredDoc;
            if (doc == document2 || doc.nodeType !== 9 || !doc.documentElement) {
              return document2;
            }
            document2 = doc;
            documentElement2 = document2.documentElement;
            documentIsHTML = !jQuery2.isXMLDoc(document2);
            matches = documentElement2.matches || documentElement2.webkitMatchesSelector || documentElement2.msMatchesSelector;
            if (documentElement2.msMatchesSelector && // Support: IE 11+, Edge 17 - 18+
            // IE/Edge sometimes throw a "Permission denied" error when strict-comparing
            // two documents; shallow comparisons work.
            // eslint-disable-next-line eqeqeq
            preferredDoc != document2 && (subWindow = document2.defaultView) && subWindow.top !== subWindow) {
              subWindow.addEventListener("unload", unloadHandler);
            }
            support.getById = assert(function(el) {
              documentElement2.appendChild(el).id = jQuery2.expando;
              return !document2.getElementsByName || !document2.getElementsByName(jQuery2.expando).length;
            });
            support.disconnectedMatch = assert(function(el) {
              return matches.call(el, "*");
            });
            support.scope = assert(function() {
              return document2.querySelectorAll(":scope");
            });
            support.cssHas = assert(function() {
              try {
                document2.querySelector(":has(*,:jqfake)");
                return false;
              } catch (e) {
                return true;
              }
            });
            if (support.getById) {
              Expr.filter.ID = function(id) {
                var attrId = id.replace(runescape, funescape);
                return function(elem) {
                  return elem.getAttribute("id") === attrId;
                };
              };
              Expr.find.ID = function(id, context) {
                if (typeof context.getElementById !== "undefined" && documentIsHTML) {
                  var elem = context.getElementById(id);
                  return elem ? [elem] : [];
                }
              };
            } else {
              Expr.filter.ID = function(id) {
                var attrId = id.replace(runescape, funescape);
                return function(elem) {
                  var node2 = typeof elem.getAttributeNode !== "undefined" && elem.getAttributeNode("id");
                  return node2 && node2.value === attrId;
                };
              };
              Expr.find.ID = function(id, context) {
                if (typeof context.getElementById !== "undefined" && documentIsHTML) {
                  var node2, i2, elems, elem = context.getElementById(id);
                  if (elem) {
                    node2 = elem.getAttributeNode("id");
                    if (node2 && node2.value === id) {
                      return [elem];
                    }
                    elems = context.getElementsByName(id);
                    i2 = 0;
                    while (elem = elems[i2++]) {
                      node2 = elem.getAttributeNode("id");
                      if (node2 && node2.value === id) {
                        return [elem];
                      }
                    }
                  }
                  return [];
                }
              };
            }
            Expr.find.TAG = function(tag, context) {
              if (typeof context.getElementsByTagName !== "undefined") {
                return context.getElementsByTagName(tag);
              } else {
                return context.querySelectorAll(tag);
              }
            };
            Expr.find.CLASS = function(className, context) {
              if (typeof context.getElementsByClassName !== "undefined" && documentIsHTML) {
                return context.getElementsByClassName(className);
              }
            };
            rbuggyQSA = [];
            assert(function(el) {
              var input;
              documentElement2.appendChild(el).innerHTML = "<a id='" + expando + "' href='' disabled='disabled'></a><select id='" + expando + "-\r\\' disabled='disabled'><option selected=''></option></select>";
              if (!el.querySelectorAll("[selected]").length) {
                rbuggyQSA.push("\\[" + whitespace + "*(?:value|" + booleans + ")");
              }
              if (!el.querySelectorAll("[id~=" + expando + "-]").length) {
                rbuggyQSA.push("~=");
              }
              if (!el.querySelectorAll("a#" + expando + "+*").length) {
                rbuggyQSA.push(".#.+[+~]");
              }
              if (!el.querySelectorAll(":checked").length) {
                rbuggyQSA.push(":checked");
              }
              input = document2.createElement("input");
              input.setAttribute("type", "hidden");
              el.appendChild(input).setAttribute("name", "D");
              documentElement2.appendChild(el).disabled = true;
              if (el.querySelectorAll(":disabled").length !== 2) {
                rbuggyQSA.push(":enabled", ":disabled");
              }
              input = document2.createElement("input");
              input.setAttribute("name", "");
              el.appendChild(input);
              if (!el.querySelectorAll("[name='']").length) {
                rbuggyQSA.push("\\[" + whitespace + "*name" + whitespace + "*=" + whitespace + `*(?:''|"")`);
              }
            });
            if (!support.cssHas) {
              rbuggyQSA.push(":has");
            }
            rbuggyQSA = rbuggyQSA.length && new RegExp(rbuggyQSA.join("|"));
            sortOrder = function(a, b) {
              if (a === b) {
                hasDuplicate = true;
                return 0;
              }
              var compare = !a.compareDocumentPosition - !b.compareDocumentPosition;
              if (compare) {
                return compare;
              }
              compare = (a.ownerDocument || a) == (b.ownerDocument || b) ? a.compareDocumentPosition(b) : (
                // Otherwise we know they are disconnected
                1
              );
              if (compare & 1 || !support.sortDetached && b.compareDocumentPosition(a) === compare) {
                if (a === document2 || a.ownerDocument == preferredDoc && find.contains(preferredDoc, a)) {
                  return -1;
                }
                if (b === document2 || b.ownerDocument == preferredDoc && find.contains(preferredDoc, b)) {
                  return 1;
                }
                return sortInput ? indexOf.call(sortInput, a) - indexOf.call(sortInput, b) : 0;
              }
              return compare & 4 ? -1 : 1;
            };
            return document2;
          }
          find.matches = function(expr, elements) {
            return find(expr, null, null, elements);
          };
          find.matchesSelector = function(elem, expr) {
            setDocument(elem);
            if (documentIsHTML && !nonnativeSelectorCache[expr + " "] && (!rbuggyQSA || !rbuggyQSA.test(expr))) {
              try {
                var ret = matches.call(elem, expr);
                if (ret || support.disconnectedMatch || // As well, disconnected nodes are said to be in a document
                // fragment in IE 9
                elem.document && elem.document.nodeType !== 11) {
                  return ret;
                }
              } catch (e) {
                nonnativeSelectorCache(expr, true);
              }
            }
            return find(expr, document2, null, [elem]).length > 0;
          };
          find.contains = function(context, elem) {
            if ((context.ownerDocument || context) != document2) {
              setDocument(context);
            }
            return jQuery2.contains(context, elem);
          };
          find.attr = function(elem, name) {
            if ((elem.ownerDocument || elem) != document2) {
              setDocument(elem);
            }
            var fn = Expr.attrHandle[name.toLowerCase()], val = fn && hasOwn.call(Expr.attrHandle, name.toLowerCase()) ? fn(elem, name, !documentIsHTML) : void 0;
            if (val !== void 0) {
              return val;
            }
            return elem.getAttribute(name);
          };
          find.error = function(msg) {
            throw new Error("Syntax error, unrecognized expression: " + msg);
          };
          jQuery2.uniqueSort = function(results) {
            var elem, duplicates = [], j = 0, i2 = 0;
            hasDuplicate = !support.sortStable;
            sortInput = !support.sortStable && slice.call(results, 0);
            sort.call(results, sortOrder);
            if (hasDuplicate) {
              while (elem = results[i2++]) {
                if (elem === results[i2]) {
                  j = duplicates.push(i2);
                }
              }
              while (j--) {
                splice.call(results, duplicates[j], 1);
              }
            }
            sortInput = null;
            return results;
          };
          jQuery2.fn.uniqueSort = function() {
            return this.pushStack(jQuery2.uniqueSort(slice.apply(this)));
          };
          Expr = jQuery2.expr = {
            // Can be adjusted by the user
            cacheLength: 50,
            createPseudo: markFunction,
            match: matchExpr,
            attrHandle: {},
            find: {},
            relative: {
              ">": { dir: "parentNode", first: true },
              " ": { dir: "parentNode" },
              "+": { dir: "previousSibling", first: true },
              "~": { dir: "previousSibling" }
            },
            preFilter: {
              ATTR: function(match) {
                match[1] = match[1].replace(runescape, funescape);
                match[3] = (match[3] || match[4] || match[5] || "").replace(runescape, funescape);
                if (match[2] === "~=") {
                  match[3] = " " + match[3] + " ";
                }
                return match.slice(0, 4);
              },
              CHILD: function(match) {
                match[1] = match[1].toLowerCase();
                if (match[1].slice(0, 3) === "nth") {
                  if (!match[3]) {
                    find.error(match[0]);
                  }
                  match[4] = +(match[4] ? match[5] + (match[6] || 1) : 2 * (match[3] === "even" || match[3] === "odd"));
                  match[5] = +(match[7] + match[8] || match[3] === "odd");
                } else if (match[3]) {
                  find.error(match[0]);
                }
                return match;
              },
              PSEUDO: function(match) {
                var excess, unquoted = !match[6] && match[2];
                if (matchExpr.CHILD.test(match[0])) {
                  return null;
                }
                if (match[3]) {
                  match[2] = match[4] || match[5] || "";
                } else if (unquoted && rpseudo.test(unquoted) && // Get excess from tokenize (recursively)
                (excess = tokenize(unquoted, true)) && // advance to the next closing parenthesis
                (excess = unquoted.indexOf(")", unquoted.length - excess) - unquoted.length)) {
                  match[0] = match[0].slice(0, excess);
                  match[2] = unquoted.slice(0, excess);
                }
                return match.slice(0, 3);
              }
            },
            filter: {
              TAG: function(nodeNameSelector) {
                var expectedNodeName = nodeNameSelector.replace(runescape, funescape).toLowerCase();
                return nodeNameSelector === "*" ? function() {
                  return true;
                } : function(elem) {
                  return nodeName(elem, expectedNodeName);
                };
              },
              CLASS: function(className) {
                var pattern = classCache[className + " "];
                return pattern || (pattern = new RegExp("(^|" + whitespace + ")" + className + "(" + whitespace + "|$)")) && classCache(className, function(elem) {
                  return pattern.test(
                    typeof elem.className === "string" && elem.className || typeof elem.getAttribute !== "undefined" && elem.getAttribute("class") || ""
                  );
                });
              },
              ATTR: function(name, operator, check) {
                return function(elem) {
                  var result = find.attr(elem, name);
                  if (result == null) {
                    return operator === "!=";
                  }
                  if (!operator) {
                    return true;
                  }
                  result += "";
                  if (operator === "=") {
                    return result === check;
                  }
                  if (operator === "!=") {
                    return result !== check;
                  }
                  if (operator === "^=") {
                    return check && result.indexOf(check) === 0;
                  }
                  if (operator === "*=") {
                    return check && result.indexOf(check) > -1;
                  }
                  if (operator === "$=") {
                    return check && result.slice(-check.length) === check;
                  }
                  if (operator === "~=") {
                    return (" " + result.replace(rwhitespace, " ") + " ").indexOf(check) > -1;
                  }
                  if (operator === "|=") {
                    return result === check || result.slice(0, check.length + 1) === check + "-";
                  }
                  return false;
                };
              },
              CHILD: function(type, what, _argument, first, last) {
                var simple = type.slice(0, 3) !== "nth", forward = type.slice(-4) !== "last", ofType = what === "of-type";
                return first === 1 && last === 0 ? (
                  // Shortcut for :nth-*(n)
                  function(elem) {
                    return !!elem.parentNode;
                  }
                ) : function(elem, _context, xml) {
                  var cache, outerCache, node, nodeIndex, start, dir2 = simple !== forward ? "nextSibling" : "previousSibling", parent = elem.parentNode, name = ofType && elem.nodeName.toLowerCase(), useCache = !xml && !ofType, diff = false;
                  if (parent) {
                    if (simple) {
                      while (dir2) {
                        node = elem;
                        while (node = node[dir2]) {
                          if (ofType ? nodeName(node, name) : node.nodeType === 1) {
                            return false;
                          }
                        }
                        start = dir2 = type === "only" && !start && "nextSibling";
                      }
                      return true;
                    }
                    start = [forward ? parent.firstChild : parent.lastChild];
                    if (forward && useCache) {
                      outerCache = parent[expando] || (parent[expando] = {});
                      cache = outerCache[type] || [];
                      nodeIndex = cache[0] === dirruns && cache[1];
                      diff = nodeIndex && cache[2];
                      node = nodeIndex && parent.childNodes[nodeIndex];
                      while (node = ++nodeIndex && node && node[dir2] || // Fallback to seeking `elem` from the start
                      (diff = nodeIndex = 0) || start.pop()) {
                        if (node.nodeType === 1 && ++diff && node === elem) {
                          outerCache[type] = [dirruns, nodeIndex, diff];
                          break;
                        }
                      }
                    } else {
                      if (useCache) {
                        outerCache = elem[expando] || (elem[expando] = {});
                        cache = outerCache[type] || [];
                        nodeIndex = cache[0] === dirruns && cache[1];
                        diff = nodeIndex;
                      }
                      if (diff === false) {
                        while (node = ++nodeIndex && node && node[dir2] || (diff = nodeIndex = 0) || start.pop()) {
                          if ((ofType ? nodeName(node, name) : node.nodeType === 1) && ++diff) {
                            if (useCache) {
                              outerCache = node[expando] || (node[expando] = {});
                              outerCache[type] = [dirruns, diff];
                            }
                            if (node === elem) {
                              break;
                            }
                          }
                        }
                      }
                    }
                    diff -= last;
                    return diff === first || diff % first === 0 && diff / first >= 0;
                  }
                };
              },
              PSEUDO: function(pseudo, argument) {
                var args, fn = Expr.pseudos[pseudo] || Expr.setFilters[pseudo.toLowerCase()] || find.error("unsupported pseudo: " + pseudo);
                if (fn[expando]) {
                  return fn(argument);
                }
                if (fn.length > 1) {
                  args = [pseudo, pseudo, "", argument];
                  return Expr.setFilters.hasOwnProperty(pseudo.toLowerCase()) ? markFunction(function(seed, matches2) {
                    var idx, matched = fn(seed, argument), i2 = matched.length;
                    while (i2--) {
                      idx = indexOf.call(seed, matched[i2]);
                      seed[idx] = !(matches2[idx] = matched[i2]);
                    }
                  }) : function(elem) {
                    return fn(elem, 0, args);
                  };
                }
                return fn;
              }
            },
            pseudos: {
              // Potentially complex pseudos
              not: markFunction(function(selector) {
                var input = [], results = [], matcher = compile(selector.replace(rtrimCSS, "$1"));
                return matcher[expando] ? markFunction(function(seed, matches2, _context, xml) {
                  var elem, unmatched = matcher(seed, null, xml, []), i2 = seed.length;
                  while (i2--) {
                    if (elem = unmatched[i2]) {
                      seed[i2] = !(matches2[i2] = elem);
                    }
                  }
                }) : function(elem, _context, xml) {
                  input[0] = elem;
                  matcher(input, null, xml, results);
                  input[0] = null;
                  return !results.pop();
                };
              }),
              has: markFunction(function(selector) {
                return function(elem) {
                  return find(selector, elem).length > 0;
                };
              }),
              contains: markFunction(function(text) {
                text = text.replace(runescape, funescape);
                return function(elem) {
                  return (elem.textContent || jQuery2.text(elem)).indexOf(text) > -1;
                };
              }),
              // "Whether an element is represented by a :lang() selector
              // is based solely on the element's language value
              // being equal to the identifier C,
              // or beginning with the identifier C immediately followed by "-".
              // The matching of C against the element's language value is performed case-insensitively.
              // The identifier C does not have to be a valid language name."
              // https://www.w3.org/TR/selectors/#lang-pseudo
              lang: markFunction(function(lang) {
                if (!ridentifier.test(lang || "")) {
                  find.error("unsupported lang: " + lang);
                }
                lang = lang.replace(runescape, funescape).toLowerCase();
                return function(elem) {
                  var elemLang;
                  do {
                    if (elemLang = documentIsHTML ? elem.lang : elem.getAttribute("xml:lang") || elem.getAttribute("lang")) {
                      elemLang = elemLang.toLowerCase();
                      return elemLang === lang || elemLang.indexOf(lang + "-") === 0;
                    }
                  } while ((elem = elem.parentNode) && elem.nodeType === 1);
                  return false;
                };
              }),
              // Miscellaneous
              target: function(elem) {
                var hash = window2.location && window2.location.hash;
                return hash && hash.slice(1) === elem.id;
              },
              root: function(elem) {
                return elem === documentElement2;
              },
              focus: function(elem) {
                return elem === safeActiveElement() && document2.hasFocus() && !!(elem.type || elem.href || ~elem.tabIndex);
              },
              // Boolean properties
              enabled: createDisabledPseudo(false),
              disabled: createDisabledPseudo(true),
              checked: function(elem) {
                return nodeName(elem, "input") && !!elem.checked || nodeName(elem, "option") && !!elem.selected;
              },
              selected: function(elem) {
                if (elem.parentNode) {
                  elem.parentNode.selectedIndex;
                }
                return elem.selected === true;
              },
              // Contents
              empty: function(elem) {
                for (elem = elem.firstChild; elem; elem = elem.nextSibling) {
                  if (elem.nodeType < 6) {
                    return false;
                  }
                }
                return true;
              },
              parent: function(elem) {
                return !Expr.pseudos.empty(elem);
              },
              // Element/input types
              header: function(elem) {
                return rheader.test(elem.nodeName);
              },
              input: function(elem) {
                return rinputs.test(elem.nodeName);
              },
              button: function(elem) {
                return nodeName(elem, "input") && elem.type === "button" || nodeName(elem, "button");
              },
              text: function(elem) {
                var attr;
                return nodeName(elem, "input") && elem.type === "text" && // Support: IE <10 only
                // New HTML5 attribute values (e.g., "search") appear
                // with elem.type === "text"
                ((attr = elem.getAttribute("type")) == null || attr.toLowerCase() === "text");
              },
              // Position-in-collection
              first: createPositionalPseudo(function() {
                return [0];
              }),
              last: createPositionalPseudo(function(_matchIndexes, length) {
                return [length - 1];
              }),
              eq: createPositionalPseudo(function(_matchIndexes, length, argument) {
                return [argument < 0 ? argument + length : argument];
              }),
              even: createPositionalPseudo(function(matchIndexes, length) {
                var i2 = 0;
                for (; i2 < length; i2 += 2) {
                  matchIndexes.push(i2);
                }
                return matchIndexes;
              }),
              odd: createPositionalPseudo(function(matchIndexes, length) {
                var i2 = 1;
                for (; i2 < length; i2 += 2) {
                  matchIndexes.push(i2);
                }
                return matchIndexes;
              }),
              lt: createPositionalPseudo(function(matchIndexes, length, argument) {
                var i2;
                if (argument < 0) {
                  i2 = argument + length;
                } else if (argument > length) {
                  i2 = length;
                } else {
                  i2 = argument;
                }
                for (; --i2 >= 0; ) {
                  matchIndexes.push(i2);
                }
                return matchIndexes;
              }),
              gt: createPositionalPseudo(function(matchIndexes, length, argument) {
                var i2 = argument < 0 ? argument + length : argument;
                for (; ++i2 < length; ) {
                  matchIndexes.push(i2);
                }
                return matchIndexes;
              })
            }
          };
          Expr.pseudos.nth = Expr.pseudos.eq;
          for (i in { radio: true, checkbox: true, file: true, password: true, image: true }) {
            Expr.pseudos[i] = createInputPseudo(i);
          }
          for (i in { submit: true, reset: true }) {
            Expr.pseudos[i] = createButtonPseudo(i);
          }
          function setFilters() {
          }
          setFilters.prototype = Expr.filters = Expr.pseudos;
          Expr.setFilters = new setFilters();
          function tokenize(selector, parseOnly) {
            var matched, match, tokens, type, soFar, groups, preFilters, cached = tokenCache[selector + " "];
            if (cached) {
              return parseOnly ? 0 : cached.slice(0);
            }
            soFar = selector;
            groups = [];
            preFilters = Expr.preFilter;
            while (soFar) {
              if (!matched || (match = rcomma.exec(soFar))) {
                if (match) {
                  soFar = soFar.slice(match[0].length) || soFar;
                }
                groups.push(tokens = []);
              }
              matched = false;
              if (match = rleadingCombinator.exec(soFar)) {
                matched = match.shift();
                tokens.push({
                  value: matched,
                  // Cast descendant combinators to space
                  type: match[0].replace(rtrimCSS, " ")
                });
                soFar = soFar.slice(matched.length);
              }
              for (type in Expr.filter) {
                if ((match = matchExpr[type].exec(soFar)) && (!preFilters[type] || (match = preFilters[type](match)))) {
                  matched = match.shift();
                  tokens.push({
                    value: matched,
                    type,
                    matches: match
                  });
                  soFar = soFar.slice(matched.length);
                }
              }
              if (!matched) {
                break;
              }
            }
            if (parseOnly) {
              return soFar.length;
            }
            return soFar ? find.error(selector) : (
              // Cache the tokens
              tokenCache(selector, groups).slice(0)
            );
          }
          function toSelector(tokens) {
            var i2 = 0, len = tokens.length, selector = "";
            for (; i2 < len; i2++) {
              selector += tokens[i2].value;
            }
            return selector;
          }
          function addCombinator(matcher, combinator, base) {
            var dir2 = combinator.dir, skip = combinator.next, key = skip || dir2, checkNonElements = base && key === "parentNode", doneName = done++;
            return combinator.first ? (
              // Check against closest ancestor/preceding element
              function(elem, context, xml) {
                while (elem = elem[dir2]) {
                  if (elem.nodeType === 1 || checkNonElements) {
                    return matcher(elem, context, xml);
                  }
                }
                return false;
              }
            ) : (
              // Check against all ancestor/preceding elements
              function(elem, context, xml) {
                var oldCache, outerCache, newCache = [dirruns, doneName];
                if (xml) {
                  while (elem = elem[dir2]) {
                    if (elem.nodeType === 1 || checkNonElements) {
                      if (matcher(elem, context, xml)) {
                        return true;
                      }
                    }
                  }
                } else {
                  while (elem = elem[dir2]) {
                    if (elem.nodeType === 1 || checkNonElements) {
                      outerCache = elem[expando] || (elem[expando] = {});
                      if (skip && nodeName(elem, skip)) {
                        elem = elem[dir2] || elem;
                      } else if ((oldCache = outerCache[key]) && oldCache[0] === dirruns && oldCache[1] === doneName) {
                        return newCache[2] = oldCache[2];
                      } else {
                        outerCache[key] = newCache;
                        if (newCache[2] = matcher(elem, context, xml)) {
                          return true;
                        }
                      }
                    }
                  }
                }
                return false;
              }
            );
          }
          function elementMatcher(matchers) {
            return matchers.length > 1 ? function(elem, context, xml) {
              var i2 = matchers.length;
              while (i2--) {
                if (!matchers[i2](elem, context, xml)) {
                  return false;
                }
              }
              return true;
            } : matchers[0];
          }
          function multipleContexts(selector, contexts, results) {
            var i2 = 0, len = contexts.length;
            for (; i2 < len; i2++) {
              find(selector, contexts[i2], results);
            }
            return results;
          }
          function condense(unmatched, map, filter, context, xml) {
            var elem, newUnmatched = [], i2 = 0, len = unmatched.length, mapped = map != null;
            for (; i2 < len; i2++) {
              if (elem = unmatched[i2]) {
                if (!filter || filter(elem, context, xml)) {
                  newUnmatched.push(elem);
                  if (mapped) {
                    map.push(i2);
                  }
                }
              }
            }
            return newUnmatched;
          }
          function setMatcher(preFilter, selector, matcher, postFilter, postFinder, postSelector) {
            if (postFilter && !postFilter[expando]) {
              postFilter = setMatcher(postFilter);
            }
            if (postFinder && !postFinder[expando]) {
              postFinder = setMatcher(postFinder, postSelector);
            }
            return markFunction(function(seed, results, context, xml) {
              var temp, i2, elem, matcherOut, preMap = [], postMap = [], preexisting = results.length, elems = seed || multipleContexts(
                selector || "*",
                context.nodeType ? [context] : context,
                []
              ), matcherIn = preFilter && (seed || !selector) ? condense(elems, preMap, preFilter, context, xml) : elems;
              if (matcher) {
                matcherOut = postFinder || (seed ? preFilter : preexisting || postFilter) ? (
                  // ...intermediate processing is necessary
                  []
                ) : (
                  // ...otherwise use results directly
                  results
                );
                matcher(matcherIn, matcherOut, context, xml);
              } else {
                matcherOut = matcherIn;
              }
              if (postFilter) {
                temp = condense(matcherOut, postMap);
                postFilter(temp, [], context, xml);
                i2 = temp.length;
                while (i2--) {
                  if (elem = temp[i2]) {
                    matcherOut[postMap[i2]] = !(matcherIn[postMap[i2]] = elem);
                  }
                }
              }
              if (seed) {
                if (postFinder || preFilter) {
                  if (postFinder) {
                    temp = [];
                    i2 = matcherOut.length;
                    while (i2--) {
                      if (elem = matcherOut[i2]) {
                        temp.push(matcherIn[i2] = elem);
                      }
                    }
                    postFinder(null, matcherOut = [], temp, xml);
                  }
                  i2 = matcherOut.length;
                  while (i2--) {
                    if ((elem = matcherOut[i2]) && (temp = postFinder ? indexOf.call(seed, elem) : preMap[i2]) > -1) {
                      seed[temp] = !(results[temp] = elem);
                    }
                  }
                }
              } else {
                matcherOut = condense(
                  matcherOut === results ? matcherOut.splice(preexisting, matcherOut.length) : matcherOut
                );
                if (postFinder) {
                  postFinder(null, results, matcherOut, xml);
                } else {
                  push2.apply(results, matcherOut);
                }
              }
            });
          }
          function matcherFromTokens(tokens) {
            var checkContext, matcher, j, len = tokens.length, leadingRelative = Expr.relative[tokens[0].type], implicitRelative = leadingRelative || Expr.relative[" "], i2 = leadingRelative ? 1 : 0, matchContext = addCombinator(function(elem) {
              return elem === checkContext;
            }, implicitRelative, true), matchAnyContext = addCombinator(function(elem) {
              return indexOf.call(checkContext, elem) > -1;
            }, implicitRelative, true), matchers = [function(elem, context, xml) {
              var ret = !leadingRelative && (xml || context != outermostContext) || ((checkContext = context).nodeType ? matchContext(elem, context, xml) : matchAnyContext(elem, context, xml));
              checkContext = null;
              return ret;
            }];
            for (; i2 < len; i2++) {
              if (matcher = Expr.relative[tokens[i2].type]) {
                matchers = [addCombinator(elementMatcher(matchers), matcher)];
              } else {
                matcher = Expr.filter[tokens[i2].type].apply(null, tokens[i2].matches);
                if (matcher[expando]) {
                  j = ++i2;
                  for (; j < len; j++) {
                    if (Expr.relative[tokens[j].type]) {
                      break;
                    }
                  }
                  return setMatcher(
                    i2 > 1 && elementMatcher(matchers),
                    i2 > 1 && toSelector(
                      // If the preceding token was a descendant combinator, insert an implicit any-element `*`
                      tokens.slice(0, i2 - 1).concat({ value: tokens[i2 - 2].type === " " ? "*" : "" })
                    ).replace(rtrimCSS, "$1"),
                    matcher,
                    i2 < j && matcherFromTokens(tokens.slice(i2, j)),
                    j < len && matcherFromTokens(tokens = tokens.slice(j)),
                    j < len && toSelector(tokens)
                  );
                }
                matchers.push(matcher);
              }
            }
            return elementMatcher(matchers);
          }
          function matcherFromGroupMatchers(elementMatchers, setMatchers) {
            var bySet = setMatchers.length > 0, byElement = elementMatchers.length > 0, superMatcher = function(seed, context, xml, results, outermost) {
              var elem, j, matcher, matchedCount = 0, i2 = "0", unmatched = seed && [], setMatched = [], contextBackup = outermostContext, elems = seed || byElement && Expr.find.TAG("*", outermost), dirrunsUnique = dirruns += contextBackup == null ? 1 : Math.random() || 0.1, len = elems.length;
              if (outermost) {
                outermostContext = context == document2 || context || outermost;
              }
              for (; i2 !== len && (elem = elems[i2]) != null; i2++) {
                if (byElement && elem) {
                  j = 0;
                  if (!context && elem.ownerDocument != document2) {
                    setDocument(elem);
                    xml = !documentIsHTML;
                  }
                  while (matcher = elementMatchers[j++]) {
                    if (matcher(elem, context || document2, xml)) {
                      push2.call(results, elem);
                      break;
                    }
                  }
                  if (outermost) {
                    dirruns = dirrunsUnique;
                  }
                }
                if (bySet) {
                  if (elem = !matcher && elem) {
                    matchedCount--;
                  }
                  if (seed) {
                    unmatched.push(elem);
                  }
                }
              }
              matchedCount += i2;
              if (bySet && i2 !== matchedCount) {
                j = 0;
                while (matcher = setMatchers[j++]) {
                  matcher(unmatched, setMatched, context, xml);
                }
                if (seed) {
                  if (matchedCount > 0) {
                    while (i2--) {
                      if (!(unmatched[i2] || setMatched[i2])) {
                        setMatched[i2] = pop.call(results);
                      }
                    }
                  }
                  setMatched = condense(setMatched);
                }
                push2.apply(results, setMatched);
                if (outermost && !seed && setMatched.length > 0 && matchedCount + setMatchers.length > 1) {
                  jQuery2.uniqueSort(results);
                }
              }
              if (outermost) {
                dirruns = dirrunsUnique;
                outermostContext = contextBackup;
              }
              return unmatched;
            };
            return bySet ? markFunction(superMatcher) : superMatcher;
          }
          function compile(selector, match) {
            var i2, setMatchers = [], elementMatchers = [], cached = compilerCache[selector + " "];
            if (!cached) {
              if (!match) {
                match = tokenize(selector);
              }
              i2 = match.length;
              while (i2--) {
                cached = matcherFromTokens(match[i2]);
                if (cached[expando]) {
                  setMatchers.push(cached);
                } else {
                  elementMatchers.push(cached);
                }
              }
              cached = compilerCache(
                selector,
                matcherFromGroupMatchers(elementMatchers, setMatchers)
              );
              cached.selector = selector;
            }
            return cached;
          }
          function select(selector, context, results, seed) {
            var i2, tokens, token, type, find2, compiled = typeof selector === "function" && selector, match = !seed && tokenize(selector = compiled.selector || selector);
            results = results || [];
            if (match.length === 1) {
              tokens = match[0] = match[0].slice(0);
              if (tokens.length > 2 && (token = tokens[0]).type === "ID" && context.nodeType === 9 && documentIsHTML && Expr.relative[tokens[1].type]) {
                context = (Expr.find.ID(
                  token.matches[0].replace(runescape, funescape),
                  context
                ) || [])[0];
                if (!context) {
                  return results;
                } else if (compiled) {
                  context = context.parentNode;
                }
                selector = selector.slice(tokens.shift().value.length);
              }
              i2 = matchExpr.needsContext.test(selector) ? 0 : tokens.length;
              while (i2--) {
                token = tokens[i2];
                if (Expr.relative[type = token.type]) {
                  break;
                }
                if (find2 = Expr.find[type]) {
                  if (seed = find2(
                    token.matches[0].replace(runescape, funescape),
                    rsibling.test(tokens[0].type) && testContext(context.parentNode) || context
                  )) {
                    tokens.splice(i2, 1);
                    selector = seed.length && toSelector(tokens);
                    if (!selector) {
                      push2.apply(results, seed);
                      return results;
                    }
                    break;
                  }
                }
              }
            }
            (compiled || compile(selector, match))(
              seed,
              context,
              !documentIsHTML,
              results,
              !context || rsibling.test(selector) && testContext(context.parentNode) || context
            );
            return results;
          }
          support.sortStable = expando.split("").sort(sortOrder).join("") === expando;
          setDocument();
          support.sortDetached = assert(function(el) {
            return el.compareDocumentPosition(document2.createElement("fieldset")) & 1;
          });
          jQuery2.find = find;
          jQuery2.expr[":"] = jQuery2.expr.pseudos;
          jQuery2.unique = jQuery2.uniqueSort;
          find.compile = compile;
          find.select = select;
          find.setDocument = setDocument;
          find.tokenize = tokenize;
          find.escape = jQuery2.escapeSelector;
          find.getText = jQuery2.text;
          find.isXML = jQuery2.isXMLDoc;
          find.selectors = jQuery2.expr;
          find.support = jQuery2.support;
          find.uniqueSort = jQuery2.uniqueSort;
        })();
        var dir = function(elem, dir2, until) {
          var matched = [], truncate = until !== void 0;
          while ((elem = elem[dir2]) && elem.nodeType !== 9) {
            if (elem.nodeType === 1) {
              if (truncate && jQuery2(elem).is(until)) {
                break;
              }
              matched.push(elem);
            }
          }
          return matched;
        };
        var siblings = function(n, elem) {
          var matched = [];
          for (; n; n = n.nextSibling) {
            if (n.nodeType === 1 && n !== elem) {
              matched.push(n);
            }
          }
          return matched;
        };
        var rneedsContext = jQuery2.expr.match.needsContext;
        var rsingleTag = /^<([a-z][^\/\0>:\x20\t\r\n\f]*)[\x20\t\r\n\f]*\/?>(?:<\/\1>|)$/i;
        function winnow(elements, qualifier, not) {
          if (isFunction(qualifier)) {
            return jQuery2.grep(elements, function(elem, i) {
              return !!qualifier.call(elem, i, elem) !== not;
            });
          }
          if (qualifier.nodeType) {
            return jQuery2.grep(elements, function(elem) {
              return elem === qualifier !== not;
            });
          }
          if (typeof qualifier !== "string") {
            return jQuery2.grep(elements, function(elem) {
              return indexOf.call(qualifier, elem) > -1 !== not;
            });
          }
          return jQuery2.filter(qualifier, elements, not);
        }
        jQuery2.filter = function(expr, elems, not) {
          var elem = elems[0];
          if (not) {
            expr = ":not(" + expr + ")";
          }
          if (elems.length === 1 && elem.nodeType === 1) {
            return jQuery2.find.matchesSelector(elem, expr) ? [elem] : [];
          }
          return jQuery2.find.matches(expr, jQuery2.grep(elems, function(elem2) {
            return elem2.nodeType === 1;
          }));
        };
        jQuery2.fn.extend({
          find: function(selector) {
            var i, ret, len = this.length, self = this;
            if (typeof selector !== "string") {
              return this.pushStack(jQuery2(selector).filter(function() {
                for (i = 0; i < len; i++) {
                  if (jQuery2.contains(self[i], this)) {
                    return true;
                  }
                }
              }));
            }
            ret = this.pushStack([]);
            for (i = 0; i < len; i++) {
              jQuery2.find(selector, self[i], ret);
            }
            return len > 1 ? jQuery2.uniqueSort(ret) : ret;
          },
          filter: function(selector) {
            return this.pushStack(winnow(this, selector || [], false));
          },
          not: function(selector) {
            return this.pushStack(winnow(this, selector || [], true));
          },
          is: function(selector) {
            return !!winnow(
              this,
              // If this is a positional/relative selector, check membership in the returned set
              // so $("p:first").is("p:last") won't return true for a doc with two "p".
              typeof selector === "string" && rneedsContext.test(selector) ? jQuery2(selector) : selector || [],
              false
            ).length;
          }
        });
        var rootjQuery, rquickExpr = /^(?:\s*(<[\w\W]+>)[^>]*|#([\w-]+))$/, init = jQuery2.fn.init = function(selector, context, root) {
          var match, elem;
          if (!selector) {
            return this;
          }
          root = root || rootjQuery;
          if (typeof selector === "string") {
            if (selector[0] === "<" && selector[selector.length - 1] === ">" && selector.length >= 3) {
              match = [null, selector, null];
            } else {
              match = rquickExpr.exec(selector);
            }
            if (match && (match[1] || !context)) {
              if (match[1]) {
                context = context instanceof jQuery2 ? context[0] : context;
                jQuery2.merge(this, jQuery2.parseHTML(
                  match[1],
                  context && context.nodeType ? context.ownerDocument || context : document,
                  true
                ));
                if (rsingleTag.test(match[1]) && jQuery2.isPlainObject(context)) {
                  for (match in context) {
                    if (isFunction(this[match])) {
                      this[match](context[match]);
                    } else {
                      this.attr(match, context[match]);
                    }
                  }
                }
                return this;
              } else {
                elem = document.getElementById(match[2]);
                if (elem) {
                  this[0] = elem;
                  this.length = 1;
                }
                return this;
              }
            } else if (!context || context.jquery) {
              return (context || root).find(selector);
            } else {
              return this.constructor(context).find(selector);
            }
          } else if (selector.nodeType) {
            this[0] = selector;
            this.length = 1;
            return this;
          } else if (isFunction(selector)) {
            return root.ready !== void 0 ? root.ready(selector) : (
              // Execute immediately if ready is not present
              selector(jQuery2)
            );
          }
          return jQuery2.makeArray(selector, this);
        };
        init.prototype = jQuery2.fn;
        rootjQuery = jQuery2(document);
        var rparentsprev = /^(?:parents|prev(?:Until|All))/, guaranteedUnique = {
          children: true,
          contents: true,
          next: true,
          prev: true
        };
        jQuery2.fn.extend({
          has: function(target) {
            var targets = jQuery2(target, this), l = targets.length;
            return this.filter(function() {
              var i = 0;
              for (; i < l; i++) {
                if (jQuery2.contains(this, targets[i])) {
                  return true;
                }
              }
            });
          },
          closest: function(selectors, context) {
            var cur, i = 0, l = this.length, matched = [], targets = typeof selectors !== "string" && jQuery2(selectors);
            if (!rneedsContext.test(selectors)) {
              for (; i < l; i++) {
                for (cur = this[i]; cur && cur !== context; cur = cur.parentNode) {
                  if (cur.nodeType < 11 && (targets ? targets.index(cur) > -1 : (
                    // Don't pass non-elements to jQuery#find
                    cur.nodeType === 1 && jQuery2.find.matchesSelector(cur, selectors)
                  ))) {
                    matched.push(cur);
                    break;
                  }
                }
              }
            }
            return this.pushStack(matched.length > 1 ? jQuery2.uniqueSort(matched) : matched);
          },
          // Determine the position of an element within the set
          index: function(elem) {
            if (!elem) {
              return this[0] && this[0].parentNode ? this.first().prevAll().length : -1;
            }
            if (typeof elem === "string") {
              return indexOf.call(jQuery2(elem), this[0]);
            }
            return indexOf.call(
              this,
              // If it receives a jQuery object, the first element is used
              elem.jquery ? elem[0] : elem
            );
          },
          add: function(selector, context) {
            return this.pushStack(
              jQuery2.uniqueSort(
                jQuery2.merge(this.get(), jQuery2(selector, context))
              )
            );
          },
          addBack: function(selector) {
            return this.add(
              selector == null ? this.prevObject : this.prevObject.filter(selector)
            );
          }
        });
        function sibling(cur, dir2) {
          while ((cur = cur[dir2]) && cur.nodeType !== 1) {
          }
          return cur;
        }
        jQuery2.each({
          parent: function(elem) {
            var parent = elem.parentNode;
            return parent && parent.nodeType !== 11 ? parent : null;
          },
          parents: function(elem) {
            return dir(elem, "parentNode");
          },
          parentsUntil: function(elem, _i, until) {
            return dir(elem, "parentNode", until);
          },
          next: function(elem) {
            return sibling(elem, "nextSibling");
          },
          prev: function(elem) {
            return sibling(elem, "previousSibling");
          },
          nextAll: function(elem) {
            return dir(elem, "nextSibling");
          },
          prevAll: function(elem) {
            return dir(elem, "previousSibling");
          },
          nextUntil: function(elem, _i, until) {
            return dir(elem, "nextSibling", until);
          },
          prevUntil: function(elem, _i, until) {
            return dir(elem, "previousSibling", until);
          },
          siblings: function(elem) {
            return siblings((elem.parentNode || {}).firstChild, elem);
          },
          children: function(elem) {
            return siblings(elem.firstChild);
          },
          contents: function(elem) {
            if (elem.contentDocument != null && // Support: IE 11+
            // <object> elements with no `data` attribute has an object
            // `contentDocument` with a `null` prototype.
            getProto(elem.contentDocument)) {
              return elem.contentDocument;
            }
            if (nodeName(elem, "template")) {
              elem = elem.content || elem;
            }
            return jQuery2.merge([], elem.childNodes);
          }
        }, function(name, fn) {
          jQuery2.fn[name] = function(until, selector) {
            var matched = jQuery2.map(this, fn, until);
            if (name.slice(-5) !== "Until") {
              selector = until;
            }
            if (selector && typeof selector === "string") {
              matched = jQuery2.filter(selector, matched);
            }
            if (this.length > 1) {
              if (!guaranteedUnique[name]) {
                jQuery2.uniqueSort(matched);
              }
              if (rparentsprev.test(name)) {
                matched.reverse();
              }
            }
            return this.pushStack(matched);
          };
        });
        var rnothtmlwhite = /[^\x20\t\r\n\f]+/g;
        function createOptions(options) {
          var object = {};
          jQuery2.each(options.match(rnothtmlwhite) || [], function(_, flag) {
            object[flag] = true;
          });
          return object;
        }
        jQuery2.Callbacks = function(options) {
          options = typeof options === "string" ? createOptions(options) : jQuery2.extend({}, options);
          var firing, memory, fired, locked, list = [], queue = [], firingIndex = -1, fire = function() {
            locked = locked || options.once;
            fired = firing = true;
            for (; queue.length; firingIndex = -1) {
              memory = queue.shift();
              while (++firingIndex < list.length) {
                if (list[firingIndex].apply(memory[0], memory[1]) === false && options.stopOnFalse) {
                  firingIndex = list.length;
                  memory = false;
                }
              }
            }
            if (!options.memory) {
              memory = false;
            }
            firing = false;
            if (locked) {
              if (memory) {
                list = [];
              } else {
                list = "";
              }
            }
          }, self = {
            // Add a callback or a collection of callbacks to the list
            add: function() {
              if (list) {
                if (memory && !firing) {
                  firingIndex = list.length - 1;
                  queue.push(memory);
                }
                (function add(args) {
                  jQuery2.each(args, function(_, arg) {
                    if (isFunction(arg)) {
                      if (!options.unique || !self.has(arg)) {
                        list.push(arg);
                      }
                    } else if (arg && arg.length && toType(arg) !== "string") {
                      add(arg);
                    }
                  });
                })(arguments);
                if (memory && !firing) {
                  fire();
                }
              }
              return this;
            },
            // Remove a callback from the list
            remove: function() {
              jQuery2.each(arguments, function(_, arg) {
                var index;
                while ((index = jQuery2.inArray(arg, list, index)) > -1) {
                  list.splice(index, 1);
                  if (index <= firingIndex) {
                    firingIndex--;
                  }
                }
              });
              return this;
            },
            // Check if a given callback is in the list.
            // If no argument is given, return whether or not list has callbacks attached.
            has: function(fn) {
              return fn ? jQuery2.inArray(fn, list) > -1 : list.length > 0;
            },
            // Remove all callbacks from the list
            empty: function() {
              if (list) {
                list = [];
              }
              return this;
            },
            // Disable .fire and .add
            // Abort any current/pending executions
            // Clear all callbacks and values
            disable: function() {
              locked = queue = [];
              list = memory = "";
              return this;
            },
            disabled: function() {
              return !list;
            },
            // Disable .fire
            // Also disable .add unless we have memory (since it would have no effect)
            // Abort any pending executions
            lock: function() {
              locked = queue = [];
              if (!memory && !firing) {
                list = memory = "";
              }
              return this;
            },
            locked: function() {
              return !!locked;
            },
            // Call all callbacks with the given context and arguments
            fireWith: function(context, args) {
              if (!locked) {
                args = args || [];
                args = [context, args.slice ? args.slice() : args];
                queue.push(args);
                if (!firing) {
                  fire();
                }
              }
              return this;
            },
            // Call all the callbacks with the given arguments
            fire: function() {
              self.fireWith(this, arguments);
              return this;
            },
            // To know if the callbacks have already been called at least once
            fired: function() {
              return !!fired;
            }
          };
          return self;
        };
        function Identity(v) {
          return v;
        }
        function Thrower(ex) {
          throw ex;
        }
        function adoptValue(value, resolve, reject, noValue) {
          var method;
          try {
            if (value && isFunction(method = value.promise)) {
              method.call(value).done(resolve).fail(reject);
            } else if (value && isFunction(method = value.then)) {
              method.call(value, resolve, reject);
            } else {
              resolve.apply(void 0, [value].slice(noValue));
            }
          } catch (value2) {
            reject.apply(void 0, [value2]);
          }
        }
        jQuery2.extend({
          Deferred: function(func) {
            var tuples = [
              // action, add listener, callbacks,
              // ... .then handlers, argument index, [final state]
              [
                "notify",
                "progress",
                jQuery2.Callbacks("memory"),
                jQuery2.Callbacks("memory"),
                2
              ],
              [
                "resolve",
                "done",
                jQuery2.Callbacks("once memory"),
                jQuery2.Callbacks("once memory"),
                0,
                "resolved"
              ],
              [
                "reject",
                "fail",
                jQuery2.Callbacks("once memory"),
                jQuery2.Callbacks("once memory"),
                1,
                "rejected"
              ]
            ], state = "pending", promise = {
              state: function() {
                return state;
              },
              always: function() {
                deferred.done(arguments).fail(arguments);
                return this;
              },
              "catch": function(fn) {
                return promise.then(null, fn);
              },
              // Keep pipe for back-compat
              pipe: function() {
                var fns = arguments;
                return jQuery2.Deferred(function(newDefer) {
                  jQuery2.each(tuples, function(_i, tuple) {
                    var fn = isFunction(fns[tuple[4]]) && fns[tuple[4]];
                    deferred[tuple[1]](function() {
                      var returned = fn && fn.apply(this, arguments);
                      if (returned && isFunction(returned.promise)) {
                        returned.promise().progress(newDefer.notify).done(newDefer.resolve).fail(newDefer.reject);
                      } else {
                        newDefer[tuple[0] + "With"](
                          this,
                          fn ? [returned] : arguments
                        );
                      }
                    });
                  });
                  fns = null;
                }).promise();
              },
              then: function(onFulfilled, onRejected, onProgress) {
                var maxDepth = 0;
                function resolve(depth, deferred2, handler, special) {
                  return function() {
                    var that = this, args = arguments, mightThrow = function() {
                      var returned, then;
                      if (depth < maxDepth) {
                        return;
                      }
                      returned = handler.apply(that, args);
                      if (returned === deferred2.promise()) {
                        throw new TypeError("Thenable self-resolution");
                      }
                      then = returned && // Support: Promises/A+ section 2.3.4
                      // https://promisesaplus.com/#point-64
                      // Only check objects and functions for thenability
                      (typeof returned === "object" || typeof returned === "function") && returned.then;
                      if (isFunction(then)) {
                        if (special) {
                          then.call(
                            returned,
                            resolve(maxDepth, deferred2, Identity, special),
                            resolve(maxDepth, deferred2, Thrower, special)
                          );
                        } else {
                          maxDepth++;
                          then.call(
                            returned,
                            resolve(maxDepth, deferred2, Identity, special),
                            resolve(maxDepth, deferred2, Thrower, special),
                            resolve(
                              maxDepth,
                              deferred2,
                              Identity,
                              deferred2.notifyWith
                            )
                          );
                        }
                      } else {
                        if (handler !== Identity) {
                          that = void 0;
                          args = [returned];
                        }
                        (special || deferred2.resolveWith)(that, args);
                      }
                    }, process = special ? mightThrow : function() {
                      try {
                        mightThrow();
                      } catch (e) {
                        if (jQuery2.Deferred.exceptionHook) {
                          jQuery2.Deferred.exceptionHook(
                            e,
                            process.error
                          );
                        }
                        if (depth + 1 >= maxDepth) {
                          if (handler !== Thrower) {
                            that = void 0;
                            args = [e];
                          }
                          deferred2.rejectWith(that, args);
                        }
                      }
                    };
                    if (depth) {
                      process();
                    } else {
                      if (jQuery2.Deferred.getErrorHook) {
                        process.error = jQuery2.Deferred.getErrorHook();
                      } else if (jQuery2.Deferred.getStackHook) {
                        process.error = jQuery2.Deferred.getStackHook();
                      }
                      window2.setTimeout(process);
                    }
                  };
                }
                return jQuery2.Deferred(function(newDefer) {
                  tuples[0][3].add(
                    resolve(
                      0,
                      newDefer,
                      isFunction(onProgress) ? onProgress : Identity,
                      newDefer.notifyWith
                    )
                  );
                  tuples[1][3].add(
                    resolve(
                      0,
                      newDefer,
                      isFunction(onFulfilled) ? onFulfilled : Identity
                    )
                  );
                  tuples[2][3].add(
                    resolve(
                      0,
                      newDefer,
                      isFunction(onRejected) ? onRejected : Thrower
                    )
                  );
                }).promise();
              },
              // Get a promise for this deferred
              // If obj is provided, the promise aspect is added to the object
              promise: function(obj) {
                return obj != null ? jQuery2.extend(obj, promise) : promise;
              }
            }, deferred = {};
            jQuery2.each(tuples, function(i, tuple) {
              var list = tuple[2], stateString = tuple[5];
              promise[tuple[1]] = list.add;
              if (stateString) {
                list.add(
                  function() {
                    state = stateString;
                  },
                  // rejected_callbacks.disable
                  // fulfilled_callbacks.disable
                  tuples[3 - i][2].disable,
                  // rejected_handlers.disable
                  // fulfilled_handlers.disable
                  tuples[3 - i][3].disable,
                  // progress_callbacks.lock
                  tuples[0][2].lock,
                  // progress_handlers.lock
                  tuples[0][3].lock
                );
              }
              list.add(tuple[3].fire);
              deferred[tuple[0]] = function() {
                deferred[tuple[0] + "With"](this === deferred ? void 0 : this, arguments);
                return this;
              };
              deferred[tuple[0] + "With"] = list.fireWith;
            });
            promise.promise(deferred);
            if (func) {
              func.call(deferred, deferred);
            }
            return deferred;
          },
          // Deferred helper
          when: function(singleValue) {
            var remaining = arguments.length, i = remaining, resolveContexts = Array(i), resolveValues = slice.call(arguments), primary = jQuery2.Deferred(), updateFunc = function(i2) {
              return function(value) {
                resolveContexts[i2] = this;
                resolveValues[i2] = arguments.length > 1 ? slice.call(arguments) : value;
                if (!--remaining) {
                  primary.resolveWith(resolveContexts, resolveValues);
                }
              };
            };
            if (remaining <= 1) {
              adoptValue(
                singleValue,
                primary.done(updateFunc(i)).resolve,
                primary.reject,
                !remaining
              );
              if (primary.state() === "pending" || isFunction(resolveValues[i] && resolveValues[i].then)) {
                return primary.then();
              }
            }
            while (i--) {
              adoptValue(resolveValues[i], updateFunc(i), primary.reject);
            }
            return primary.promise();
          }
        });
        var rerrorNames = /^(Eval|Internal|Range|Reference|Syntax|Type|URI)Error$/;
        jQuery2.Deferred.exceptionHook = function(error, asyncError) {
          if (window2.console && window2.console.warn && error && rerrorNames.test(error.name)) {
            window2.console.warn(
              "jQuery.Deferred exception: " + error.message,
              error.stack,
              asyncError
            );
          }
        };
        jQuery2.readyException = function(error) {
          window2.setTimeout(function() {
            throw error;
          });
        };
        var readyList = jQuery2.Deferred();
        jQuery2.fn.ready = function(fn) {
          readyList.then(fn).catch(function(error) {
            jQuery2.readyException(error);
          });
          return this;
        };
        jQuery2.extend({
          // Is the DOM ready to be used? Set to true once it occurs.
          isReady: false,
          // A counter to track how many items to wait for before
          // the ready event fires. See trac-6781
          readyWait: 1,
          // Handle when the DOM is ready
          ready: function(wait) {
            if (wait === true ? --jQuery2.readyWait : jQuery2.isReady) {
              return;
            }
            jQuery2.isReady = true;
            if (wait !== true && --jQuery2.readyWait > 0) {
              return;
            }
            readyList.resolveWith(document, [jQuery2]);
          }
        });
        jQuery2.ready.then = readyList.then;
        function completed() {
          document.removeEventListener("DOMContentLoaded", completed);
          window2.removeEventListener("load", completed);
          jQuery2.ready();
        }
        if (document.readyState === "complete" || document.readyState !== "loading" && !document.documentElement.doScroll) {
          window2.setTimeout(jQuery2.ready);
        } else {
          document.addEventListener("DOMContentLoaded", completed);
          window2.addEventListener("load", completed);
        }
        var access = function(elems, fn, key, value, chainable, emptyGet, raw) {
          var i = 0, len = elems.length, bulk = key == null;
          if (toType(key) === "object") {
            chainable = true;
            for (i in key) {
              access(elems, fn, i, key[i], true, emptyGet, raw);
            }
          } else if (value !== void 0) {
            chainable = true;
            if (!isFunction(value)) {
              raw = true;
            }
            if (bulk) {
              if (raw) {
                fn.call(elems, value);
                fn = null;
              } else {
                bulk = fn;
                fn = function(elem, _key, value2) {
                  return bulk.call(jQuery2(elem), value2);
                };
              }
            }
            if (fn) {
              for (; i < len; i++) {
                fn(
                  elems[i],
                  key,
                  raw ? value : value.call(elems[i], i, fn(elems[i], key))
                );
              }
            }
          }
          if (chainable) {
            return elems;
          }
          if (bulk) {
            return fn.call(elems);
          }
          return len ? fn(elems[0], key) : emptyGet;
        };
        var rmsPrefix = /^-ms-/, rdashAlpha = /-([a-z])/g;
        function fcamelCase(_all, letter) {
          return letter.toUpperCase();
        }
        function camelCase(string) {
          return string.replace(rmsPrefix, "ms-").replace(rdashAlpha, fcamelCase);
        }
        var acceptData = function(owner) {
          return owner.nodeType === 1 || owner.nodeType === 9 || !+owner.nodeType;
        };
        function Data() {
          this.expando = jQuery2.expando + Data.uid++;
        }
        Data.uid = 1;
        Data.prototype = {
          cache: function(owner) {
            var value = owner[this.expando];
            if (!value) {
              value = {};
              if (acceptData(owner)) {
                if (owner.nodeType) {
                  owner[this.expando] = value;
                } else {
                  Object.defineProperty(owner, this.expando, {
                    value,
                    configurable: true
                  });
                }
              }
            }
            return value;
          },
          set: function(owner, data, value) {
            var prop, cache = this.cache(owner);
            if (typeof data === "string") {
              cache[camelCase(data)] = value;
            } else {
              for (prop in data) {
                cache[camelCase(prop)] = data[prop];
              }
            }
            return cache;
          },
          get: function(owner, key) {
            return key === void 0 ? this.cache(owner) : (
              // Always use camelCase key (gh-2257)
              owner[this.expando] && owner[this.expando][camelCase(key)]
            );
          },
          access: function(owner, key, value) {
            if (key === void 0 || key && typeof key === "string" && value === void 0) {
              return this.get(owner, key);
            }
            this.set(owner, key, value);
            return value !== void 0 ? value : key;
          },
          remove: function(owner, key) {
            var i, cache = owner[this.expando];
            if (cache === void 0) {
              return;
            }
            if (key !== void 0) {
              if (Array.isArray(key)) {
                key = key.map(camelCase);
              } else {
                key = camelCase(key);
                key = key in cache ? [key] : key.match(rnothtmlwhite) || [];
              }
              i = key.length;
              while (i--) {
                delete cache[key[i]];
              }
            }
            if (key === void 0 || jQuery2.isEmptyObject(cache)) {
              if (owner.nodeType) {
                owner[this.expando] = void 0;
              } else {
                delete owner[this.expando];
              }
            }
          },
          hasData: function(owner) {
            var cache = owner[this.expando];
            return cache !== void 0 && !jQuery2.isEmptyObject(cache);
          }
        };
        var dataPriv = new Data();
        var dataUser = new Data();
        var rbrace = /^(?:\{[\w\W]*\}|\[[\w\W]*\])$/, rmultiDash = /[A-Z]/g;
        function getData(data) {
          if (data === "true") {
            return true;
          }
          if (data === "false") {
            return false;
          }
          if (data === "null") {
            return null;
          }
          if (data === +data + "") {
            return +data;
          }
          if (rbrace.test(data)) {
            return JSON.parse(data);
          }
          return data;
        }
        function dataAttr(elem, key, data) {
          var name;
          if (data === void 0 && elem.nodeType === 1) {
            name = "data-" + key.replace(rmultiDash, "-$&").toLowerCase();
            data = elem.getAttribute(name);
            if (typeof data === "string") {
              try {
                data = getData(data);
              } catch (e) {
              }
              dataUser.set(elem, key, data);
            } else {
              data = void 0;
            }
          }
          return data;
        }
        jQuery2.extend({
          hasData: function(elem) {
            return dataUser.hasData(elem) || dataPriv.hasData(elem);
          },
          data: function(elem, name, data) {
            return dataUser.access(elem, name, data);
          },
          removeData: function(elem, name) {
            dataUser.remove(elem, name);
          },
          // TODO: Now that all calls to _data and _removeData have been replaced
          // with direct calls to dataPriv methods, these can be deprecated.
          _data: function(elem, name, data) {
            return dataPriv.access(elem, name, data);
          },
          _removeData: function(elem, name) {
            dataPriv.remove(elem, name);
          }
        });
        jQuery2.fn.extend({
          data: function(key, value) {
            var i, name, data, elem = this[0], attrs = elem && elem.attributes;
            if (key === void 0) {
              if (this.length) {
                data = dataUser.get(elem);
                if (elem.nodeType === 1 && !dataPriv.get(elem, "hasDataAttrs")) {
                  i = attrs.length;
                  while (i--) {
                    if (attrs[i]) {
                      name = attrs[i].name;
                      if (name.indexOf("data-") === 0) {
                        name = camelCase(name.slice(5));
                        dataAttr(elem, name, data[name]);
                      }
                    }
                  }
                  dataPriv.set(elem, "hasDataAttrs", true);
                }
              }
              return data;
            }
            if (typeof key === "object") {
              return this.each(function() {
                dataUser.set(this, key);
              });
            }
            return access(this, function(value2) {
              var data2;
              if (elem && value2 === void 0) {
                data2 = dataUser.get(elem, key);
                if (data2 !== void 0) {
                  return data2;
                }
                data2 = dataAttr(elem, key);
                if (data2 !== void 0) {
                  return data2;
                }
                return;
              }
              this.each(function() {
                dataUser.set(this, key, value2);
              });
            }, null, value, arguments.length > 1, null, true);
          },
          removeData: function(key) {
            return this.each(function() {
              dataUser.remove(this, key);
            });
          }
        });
        jQuery2.extend({
          queue: function(elem, type, data) {
            var queue;
            if (elem) {
              type = (type || "fx") + "queue";
              queue = dataPriv.get(elem, type);
              if (data) {
                if (!queue || Array.isArray(data)) {
                  queue = dataPriv.access(elem, type, jQuery2.makeArray(data));
                } else {
                  queue.push(data);
                }
              }
              return queue || [];
            }
          },
          dequeue: function(elem, type) {
            type = type || "fx";
            var queue = jQuery2.queue(elem, type), startLength = queue.length, fn = queue.shift(), hooks = jQuery2._queueHooks(elem, type), next = function() {
              jQuery2.dequeue(elem, type);
            };
            if (fn === "inprogress") {
              fn = queue.shift();
              startLength--;
            }
            if (fn) {
              if (type === "fx") {
                queue.unshift("inprogress");
              }
              delete hooks.stop;
              fn.call(elem, next, hooks);
            }
            if (!startLength && hooks) {
              hooks.empty.fire();
            }
          },
          // Not public - generate a queueHooks object, or return the current one
          _queueHooks: function(elem, type) {
            var key = type + "queueHooks";
            return dataPriv.get(elem, key) || dataPriv.access(elem, key, {
              empty: jQuery2.Callbacks("once memory").add(function() {
                dataPriv.remove(elem, [type + "queue", key]);
              })
            });
          }
        });
        jQuery2.fn.extend({
          queue: function(type, data) {
            var setter = 2;
            if (typeof type !== "string") {
              data = type;
              type = "fx";
              setter--;
            }
            if (arguments.length < setter) {
              return jQuery2.queue(this[0], type);
            }
            return data === void 0 ? this : this.each(function() {
              var queue = jQuery2.queue(this, type, data);
              jQuery2._queueHooks(this, type);
              if (type === "fx" && queue[0] !== "inprogress") {
                jQuery2.dequeue(this, type);
              }
            });
          },
          dequeue: function(type) {
            return this.each(function() {
              jQuery2.dequeue(this, type);
            });
          },
          clearQueue: function(type) {
            return this.queue(type || "fx", []);
          },
          // Get a promise resolved when queues of a certain type
          // are emptied (fx is the type by default)
          promise: function(type, obj) {
            var tmp, count = 1, defer = jQuery2.Deferred(), elements = this, i = this.length, resolve = function() {
              if (!--count) {
                defer.resolveWith(elements, [elements]);
              }
            };
            if (typeof type !== "string") {
              obj = type;
              type = void 0;
            }
            type = type || "fx";
            while (i--) {
              tmp = dataPriv.get(elements[i], type + "queueHooks");
              if (tmp && tmp.empty) {
                count++;
                tmp.empty.add(resolve);
              }
            }
            resolve();
            return defer.promise(obj);
          }
        });
        var pnum = /[+-]?(?:\d*\.|)\d+(?:[eE][+-]?\d+|)/.source;
        var rcssNum = new RegExp("^(?:([+-])=|)(" + pnum + ")([a-z%]*)$", "i");
        var cssExpand = ["Top", "Right", "Bottom", "Left"];
        var documentElement = document.documentElement;
        var isAttached = function(elem) {
          return jQuery2.contains(elem.ownerDocument, elem);
        }, composed = { composed: true };
        if (documentElement.getRootNode) {
          isAttached = function(elem) {
            return jQuery2.contains(elem.ownerDocument, elem) || elem.getRootNode(composed) === elem.ownerDocument;
          };
        }
        var isHiddenWithinTree = function(elem, el) {
          elem = el || elem;
          return elem.style.display === "none" || elem.style.display === "" && // Otherwise, check computed style
          // Support: Firefox <=43 - 45
          // Disconnected elements can have computed display: none, so first confirm that elem is
          // in the document.
          isAttached(elem) && jQuery2.css(elem, "display") === "none";
        };
        function adjustCSS(elem, prop, valueParts, tween) {
          var adjusted, scale, maxIterations = 20, currentValue = tween ? function() {
            return tween.cur();
          } : function() {
            return jQuery2.css(elem, prop, "");
          }, initial = currentValue(), unit = valueParts && valueParts[3] || (jQuery2.cssNumber[prop] ? "" : "px"), initialInUnit = elem.nodeType && (jQuery2.cssNumber[prop] || unit !== "px" && +initial) && rcssNum.exec(jQuery2.css(elem, prop));
          if (initialInUnit && initialInUnit[3] !== unit) {
            initial = initial / 2;
            unit = unit || initialInUnit[3];
            initialInUnit = +initial || 1;
            while (maxIterations--) {
              jQuery2.style(elem, prop, initialInUnit + unit);
              if ((1 - scale) * (1 - (scale = currentValue() / initial || 0.5)) <= 0) {
                maxIterations = 0;
              }
              initialInUnit = initialInUnit / scale;
            }
            initialInUnit = initialInUnit * 2;
            jQuery2.style(elem, prop, initialInUnit + unit);
            valueParts = valueParts || [];
          }
          if (valueParts) {
            initialInUnit = +initialInUnit || +initial || 0;
            adjusted = valueParts[1] ? initialInUnit + (valueParts[1] + 1) * valueParts[2] : +valueParts[2];
            if (tween) {
              tween.unit = unit;
              tween.start = initialInUnit;
              tween.end = adjusted;
            }
          }
          return adjusted;
        }
        var defaultDisplayMap = {};
        function getDefaultDisplay(elem) {
          var temp, doc = elem.ownerDocument, nodeName2 = elem.nodeName, display = defaultDisplayMap[nodeName2];
          if (display) {
            return display;
          }
          temp = doc.body.appendChild(doc.createElement(nodeName2));
          display = jQuery2.css(temp, "display");
          temp.parentNode.removeChild(temp);
          if (display === "none") {
            display = "block";
          }
          defaultDisplayMap[nodeName2] = display;
          return display;
        }
        function showHide(elements, show) {
          var display, elem, values = [], index = 0, length = elements.length;
          for (; index < length; index++) {
            elem = elements[index];
            if (!elem.style) {
              continue;
            }
            display = elem.style.display;
            if (show) {
              if (display === "none") {
                values[index] = dataPriv.get(elem, "display") || null;
                if (!values[index]) {
                  elem.style.display = "";
                }
              }
              if (elem.style.display === "" && isHiddenWithinTree(elem)) {
                values[index] = getDefaultDisplay(elem);
              }
            } else {
              if (display !== "none") {
                values[index] = "none";
                dataPriv.set(elem, "display", display);
              }
            }
          }
          for (index = 0; index < length; index++) {
            if (values[index] != null) {
              elements[index].style.display = values[index];
            }
          }
          return elements;
        }
        jQuery2.fn.extend({
          show: function() {
            return showHide(this, true);
          },
          hide: function() {
            return showHide(this);
          },
          toggle: function(state) {
            if (typeof state === "boolean") {
              return state ? this.show() : this.hide();
            }
            return this.each(function() {
              if (isHiddenWithinTree(this)) {
                jQuery2(this).show();
              } else {
                jQuery2(this).hide();
              }
            });
          }
        });
        var rcheckableType = /^(?:checkbox|radio)$/i;
        var rtagName = /<([a-z][^\/\0>\x20\t\r\n\f]*)/i;
        var rscriptType = /^$|^module$|\/(?:java|ecma)script/i;
        (function() {
          var fragment = document.createDocumentFragment(), div = fragment.appendChild(document.createElement("div")), input = document.createElement("input");
          input.setAttribute("type", "radio");
          input.setAttribute("checked", "checked");
          input.setAttribute("name", "t");
          div.appendChild(input);
          support.checkClone = div.cloneNode(true).cloneNode(true).lastChild.checked;
          div.innerHTML = "<textarea>x</textarea>";
          support.noCloneChecked = !!div.cloneNode(true).lastChild.defaultValue;
          div.innerHTML = "<option></option>";
          support.option = !!div.lastChild;
        })();
        var wrapMap = {
          // XHTML parsers do not magically insert elements in the
          // same way that tag soup parsers do. So we cannot shorten
          // this by omitting <tbody> or other required elements.
          thead: [1, "<table>", "</table>"],
          col: [2, "<table><colgroup>", "</colgroup></table>"],
          tr: [2, "<table><tbody>", "</tbody></table>"],
          td: [3, "<table><tbody><tr>", "</tr></tbody></table>"],
          _default: [0, "", ""]
        };
        wrapMap.tbody = wrapMap.tfoot = wrapMap.colgroup = wrapMap.caption = wrapMap.thead;
        wrapMap.th = wrapMap.td;
        if (!support.option) {
          wrapMap.optgroup = wrapMap.option = [1, "<select multiple='multiple'>", "</select>"];
        }
        function getAll(context, tag) {
          var ret;
          if (typeof context.getElementsByTagName !== "undefined") {
            ret = context.getElementsByTagName(tag || "*");
          } else if (typeof context.querySelectorAll !== "undefined") {
            ret = context.querySelectorAll(tag || "*");
          } else {
            ret = [];
          }
          if (tag === void 0 || tag && nodeName(context, tag)) {
            return jQuery2.merge([context], ret);
          }
          return ret;
        }
        function setGlobalEval(elems, refElements) {
          var i = 0, l = elems.length;
          for (; i < l; i++) {
            dataPriv.set(
              elems[i],
              "globalEval",
              !refElements || dataPriv.get(refElements[i], "globalEval")
            );
          }
        }
        var rhtml = /<|&#?\w+;/;
        function buildFragment(elems, context, scripts, selection, ignored) {
          var elem, tmp, tag, wrap, attached, j, fragment = context.createDocumentFragment(), nodes = [], i = 0, l = elems.length;
          for (; i < l; i++) {
            elem = elems[i];
            if (elem || elem === 0) {
              if (toType(elem) === "object") {
                jQuery2.merge(nodes, elem.nodeType ? [elem] : elem);
              } else if (!rhtml.test(elem)) {
                nodes.push(context.createTextNode(elem));
              } else {
                tmp = tmp || fragment.appendChild(context.createElement("div"));
                tag = (rtagName.exec(elem) || ["", ""])[1].toLowerCase();
                wrap = wrapMap[tag] || wrapMap._default;
                tmp.innerHTML = wrap[1] + jQuery2.htmlPrefilter(elem) + wrap[2];
                j = wrap[0];
                while (j--) {
                  tmp = tmp.lastChild;
                }
                jQuery2.merge(nodes, tmp.childNodes);
                tmp = fragment.firstChild;
                tmp.textContent = "";
              }
            }
          }
          fragment.textContent = "";
          i = 0;
          while (elem = nodes[i++]) {
            if (selection && jQuery2.inArray(elem, selection) > -1) {
              if (ignored) {
                ignored.push(elem);
              }
              continue;
            }
            attached = isAttached(elem);
            tmp = getAll(fragment.appendChild(elem), "script");
            if (attached) {
              setGlobalEval(tmp);
            }
            if (scripts) {
              j = 0;
              while (elem = tmp[j++]) {
                if (rscriptType.test(elem.type || "")) {
                  scripts.push(elem);
                }
              }
            }
          }
          return fragment;
        }
        var rtypenamespace = /^([^.]*)(?:\.(.+)|)/;
        function returnTrue() {
          return true;
        }
        function returnFalse() {
          return false;
        }
        function on(elem, types, selector, data, fn, one) {
          var origFn, type;
          if (typeof types === "object") {
            if (typeof selector !== "string") {
              data = data || selector;
              selector = void 0;
            }
            for (type in types) {
              on(elem, type, selector, data, types[type], one);
            }
            return elem;
          }
          if (data == null && fn == null) {
            fn = selector;
            data = selector = void 0;
          } else if (fn == null) {
            if (typeof selector === "string") {
              fn = data;
              data = void 0;
            } else {
              fn = data;
              data = selector;
              selector = void 0;
            }
          }
          if (fn === false) {
            fn = returnFalse;
          } else if (!fn) {
            return elem;
          }
          if (one === 1) {
            origFn = fn;
            fn = function(event) {
              jQuery2().off(event);
              return origFn.apply(this, arguments);
            };
            fn.guid = origFn.guid || (origFn.guid = jQuery2.guid++);
          }
          return elem.each(function() {
            jQuery2.event.add(this, types, fn, data, selector);
          });
        }
        jQuery2.event = {
          global: {},
          add: function(elem, types, handler, data, selector) {
            var handleObjIn, eventHandle, tmp, events, t, handleObj, special, handlers, type, namespaces, origType, elemData = dataPriv.get(elem);
            if (!acceptData(elem)) {
              return;
            }
            if (handler.handler) {
              handleObjIn = handler;
              handler = handleObjIn.handler;
              selector = handleObjIn.selector;
            }
            if (selector) {
              jQuery2.find.matchesSelector(documentElement, selector);
            }
            if (!handler.guid) {
              handler.guid = jQuery2.guid++;
            }
            if (!(events = elemData.events)) {
              events = elemData.events = /* @__PURE__ */ Object.create(null);
            }
            if (!(eventHandle = elemData.handle)) {
              eventHandle = elemData.handle = function(e) {
                return typeof jQuery2 !== "undefined" && jQuery2.event.triggered !== e.type ? jQuery2.event.dispatch.apply(elem, arguments) : void 0;
              };
            }
            types = (types || "").match(rnothtmlwhite) || [""];
            t = types.length;
            while (t--) {
              tmp = rtypenamespace.exec(types[t]) || [];
              type = origType = tmp[1];
              namespaces = (tmp[2] || "").split(".").sort();
              if (!type) {
                continue;
              }
              special = jQuery2.event.special[type] || {};
              type = (selector ? special.delegateType : special.bindType) || type;
              special = jQuery2.event.special[type] || {};
              handleObj = jQuery2.extend({
                type,
                origType,
                data,
                handler,
                guid: handler.guid,
                selector,
                needsContext: selector && jQuery2.expr.match.needsContext.test(selector),
                namespace: namespaces.join(".")
              }, handleObjIn);
              if (!(handlers = events[type])) {
                handlers = events[type] = [];
                handlers.delegateCount = 0;
                if (!special.setup || special.setup.call(elem, data, namespaces, eventHandle) === false) {
                  if (elem.addEventListener) {
                    elem.addEventListener(type, eventHandle);
                  }
                }
              }
              if (special.add) {
                special.add.call(elem, handleObj);
                if (!handleObj.handler.guid) {
                  handleObj.handler.guid = handler.guid;
                }
              }
              if (selector) {
                handlers.splice(handlers.delegateCount++, 0, handleObj);
              } else {
                handlers.push(handleObj);
              }
              jQuery2.event.global[type] = true;
            }
          },
          // Detach an event or set of events from an element
          remove: function(elem, types, handler, selector, mappedTypes) {
            var j, origCount, tmp, events, t, handleObj, special, handlers, type, namespaces, origType, elemData = dataPriv.hasData(elem) && dataPriv.get(elem);
            if (!elemData || !(events = elemData.events)) {
              return;
            }
            types = (types || "").match(rnothtmlwhite) || [""];
            t = types.length;
            while (t--) {
              tmp = rtypenamespace.exec(types[t]) || [];
              type = origType = tmp[1];
              namespaces = (tmp[2] || "").split(".").sort();
              if (!type) {
                for (type in events) {
                  jQuery2.event.remove(elem, type + types[t], handler, selector, true);
                }
                continue;
              }
              special = jQuery2.event.special[type] || {};
              type = (selector ? special.delegateType : special.bindType) || type;
              handlers = events[type] || [];
              tmp = tmp[2] && new RegExp("(^|\\.)" + namespaces.join("\\.(?:.*\\.|)") + "(\\.|$)");
              origCount = j = handlers.length;
              while (j--) {
                handleObj = handlers[j];
                if ((mappedTypes || origType === handleObj.origType) && (!handler || handler.guid === handleObj.guid) && (!tmp || tmp.test(handleObj.namespace)) && (!selector || selector === handleObj.selector || selector === "**" && handleObj.selector)) {
                  handlers.splice(j, 1);
                  if (handleObj.selector) {
                    handlers.delegateCount--;
                  }
                  if (special.remove) {
                    special.remove.call(elem, handleObj);
                  }
                }
              }
              if (origCount && !handlers.length) {
                if (!special.teardown || special.teardown.call(elem, namespaces, elemData.handle) === false) {
                  jQuery2.removeEvent(elem, type, elemData.handle);
                }
                delete events[type];
              }
            }
            if (jQuery2.isEmptyObject(events)) {
              dataPriv.remove(elem, "handle events");
            }
          },
          dispatch: function(nativeEvent) {
            var i, j, ret, matched, handleObj, handlerQueue, args = new Array(arguments.length), event = jQuery2.event.fix(nativeEvent), handlers = (dataPriv.get(this, "events") || /* @__PURE__ */ Object.create(null))[event.type] || [], special = jQuery2.event.special[event.type] || {};
            args[0] = event;
            for (i = 1; i < arguments.length; i++) {
              args[i] = arguments[i];
            }
            event.delegateTarget = this;
            if (special.preDispatch && special.preDispatch.call(this, event) === false) {
              return;
            }
            handlerQueue = jQuery2.event.handlers.call(this, event, handlers);
            i = 0;
            while ((matched = handlerQueue[i++]) && !event.isPropagationStopped()) {
              event.currentTarget = matched.elem;
              j = 0;
              while ((handleObj = matched.handlers[j++]) && !event.isImmediatePropagationStopped()) {
                if (!event.rnamespace || handleObj.namespace === false || event.rnamespace.test(handleObj.namespace)) {
                  event.handleObj = handleObj;
                  event.data = handleObj.data;
                  ret = ((jQuery2.event.special[handleObj.origType] || {}).handle || handleObj.handler).apply(matched.elem, args);
                  if (ret !== void 0) {
                    if ((event.result = ret) === false) {
                      event.preventDefault();
                      event.stopPropagation();
                    }
                  }
                }
              }
            }
            if (special.postDispatch) {
              special.postDispatch.call(this, event);
            }
            return event.result;
          },
          handlers: function(event, handlers) {
            var i, handleObj, sel, matchedHandlers, matchedSelectors, handlerQueue = [], delegateCount = handlers.delegateCount, cur = event.target;
            if (delegateCount && // Support: IE <=9
            // Black-hole SVG <use> instance trees (trac-13180)
            cur.nodeType && // Support: Firefox <=42
            // Suppress spec-violating clicks indicating a non-primary pointer button (trac-3861)
            // https://www.w3.org/TR/DOM-Level-3-Events/#event-type-click
            // Support: IE 11 only
            // ...but not arrow key "clicks" of radio inputs, which can have `button` -1 (gh-2343)
            !(event.type === "click" && event.button >= 1)) {
              for (; cur !== this; cur = cur.parentNode || this) {
                if (cur.nodeType === 1 && !(event.type === "click" && cur.disabled === true)) {
                  matchedHandlers = [];
                  matchedSelectors = {};
                  for (i = 0; i < delegateCount; i++) {
                    handleObj = handlers[i];
                    sel = handleObj.selector + " ";
                    if (matchedSelectors[sel] === void 0) {
                      matchedSelectors[sel] = handleObj.needsContext ? jQuery2(sel, this).index(cur) > -1 : jQuery2.find(sel, this, null, [cur]).length;
                    }
                    if (matchedSelectors[sel]) {
                      matchedHandlers.push(handleObj);
                    }
                  }
                  if (matchedHandlers.length) {
                    handlerQueue.push({ elem: cur, handlers: matchedHandlers });
                  }
                }
              }
            }
            cur = this;
            if (delegateCount < handlers.length) {
              handlerQueue.push({ elem: cur, handlers: handlers.slice(delegateCount) });
            }
            return handlerQueue;
          },
          addProp: function(name, hook) {
            Object.defineProperty(jQuery2.Event.prototype, name, {
              enumerable: true,
              configurable: true,
              get: isFunction(hook) ? function() {
                if (this.originalEvent) {
                  return hook(this.originalEvent);
                }
              } : function() {
                if (this.originalEvent) {
                  return this.originalEvent[name];
                }
              },
              set: function(value) {
                Object.defineProperty(this, name, {
                  enumerable: true,
                  configurable: true,
                  writable: true,
                  value
                });
              }
            });
          },
          fix: function(originalEvent) {
            return originalEvent[jQuery2.expando] ? originalEvent : new jQuery2.Event(originalEvent);
          },
          special: {
            load: {
              // Prevent triggered image.load events from bubbling to window.load
              noBubble: true
            },
            click: {
              // Utilize native event to ensure correct state for checkable inputs
              setup: function(data) {
                var el = this || data;
                if (rcheckableType.test(el.type) && el.click && nodeName(el, "input")) {
                  leverageNative(el, "click", true);
                }
                return false;
              },
              trigger: function(data) {
                var el = this || data;
                if (rcheckableType.test(el.type) && el.click && nodeName(el, "input")) {
                  leverageNative(el, "click");
                }
                return true;
              },
              // For cross-browser consistency, suppress native .click() on links
              // Also prevent it if we're currently inside a leveraged native-event stack
              _default: function(event) {
                var target = event.target;
                return rcheckableType.test(target.type) && target.click && nodeName(target, "input") && dataPriv.get(target, "click") || nodeName(target, "a");
              }
            },
            beforeunload: {
              postDispatch: function(event) {
                if (event.result !== void 0 && event.originalEvent) {
                  event.originalEvent.returnValue = event.result;
                }
              }
            }
          }
        };
        function leverageNative(el, type, isSetup) {
          if (!isSetup) {
            if (dataPriv.get(el, type) === void 0) {
              jQuery2.event.add(el, type, returnTrue);
            }
            return;
          }
          dataPriv.set(el, type, false);
          jQuery2.event.add(el, type, {
            namespace: false,
            handler: function(event) {
              var result, saved = dataPriv.get(this, type);
              if (event.isTrigger & 1 && this[type]) {
                if (!saved) {
                  saved = slice.call(arguments);
                  dataPriv.set(this, type, saved);
                  this[type]();
                  result = dataPriv.get(this, type);
                  dataPriv.set(this, type, false);
                  if (saved !== result) {
                    event.stopImmediatePropagation();
                    event.preventDefault();
                    return result;
                  }
                } else if ((jQuery2.event.special[type] || {}).delegateType) {
                  event.stopPropagation();
                }
              } else if (saved) {
                dataPriv.set(this, type, jQuery2.event.trigger(
                  saved[0],
                  saved.slice(1),
                  this
                ));
                event.stopPropagation();
                event.isImmediatePropagationStopped = returnTrue;
              }
            }
          });
        }
        jQuery2.removeEvent = function(elem, type, handle) {
          if (elem.removeEventListener) {
            elem.removeEventListener(type, handle);
          }
        };
        jQuery2.Event = function(src, props) {
          if (!(this instanceof jQuery2.Event)) {
            return new jQuery2.Event(src, props);
          }
          if (src && src.type) {
            this.originalEvent = src;
            this.type = src.type;
            this.isDefaultPrevented = src.defaultPrevented || src.defaultPrevented === void 0 && // Support: Android <=2.3 only
            src.returnValue === false ? returnTrue : returnFalse;
            this.target = src.target && src.target.nodeType === 3 ? src.target.parentNode : src.target;
            this.currentTarget = src.currentTarget;
            this.relatedTarget = src.relatedTarget;
          } else {
            this.type = src;
          }
          if (props) {
            jQuery2.extend(this, props);
          }
          this.timeStamp = src && src.timeStamp || Date.now();
          this[jQuery2.expando] = true;
        };
        jQuery2.Event.prototype = {
          constructor: jQuery2.Event,
          isDefaultPrevented: returnFalse,
          isPropagationStopped: returnFalse,
          isImmediatePropagationStopped: returnFalse,
          isSimulated: false,
          preventDefault: function() {
            var e = this.originalEvent;
            this.isDefaultPrevented = returnTrue;
            if (e && !this.isSimulated) {
              e.preventDefault();
            }
          },
          stopPropagation: function() {
            var e = this.originalEvent;
            this.isPropagationStopped = returnTrue;
            if (e && !this.isSimulated) {
              e.stopPropagation();
            }
          },
          stopImmediatePropagation: function() {
            var e = this.originalEvent;
            this.isImmediatePropagationStopped = returnTrue;
            if (e && !this.isSimulated) {
              e.stopImmediatePropagation();
            }
            this.stopPropagation();
          }
        };
        jQuery2.each({
          altKey: true,
          bubbles: true,
          cancelable: true,
          changedTouches: true,
          ctrlKey: true,
          detail: true,
          eventPhase: true,
          metaKey: true,
          pageX: true,
          pageY: true,
          shiftKey: true,
          view: true,
          "char": true,
          code: true,
          charCode: true,
          key: true,
          keyCode: true,
          button: true,
          buttons: true,
          clientX: true,
          clientY: true,
          offsetX: true,
          offsetY: true,
          pointerId: true,
          pointerType: true,
          screenX: true,
          screenY: true,
          targetTouches: true,
          toElement: true,
          touches: true,
          which: true
        }, jQuery2.event.addProp);
        jQuery2.each({ focus: "focusin", blur: "focusout" }, function(type, delegateType) {
          function focusMappedHandler(nativeEvent) {
            if (document.documentMode) {
              var handle = dataPriv.get(this, "handle"), event = jQuery2.event.fix(nativeEvent);
              event.type = nativeEvent.type === "focusin" ? "focus" : "blur";
              event.isSimulated = true;
              handle(nativeEvent);
              if (event.target === event.currentTarget) {
                handle(event);
              }
            } else {
              jQuery2.event.simulate(
                delegateType,
                nativeEvent.target,
                jQuery2.event.fix(nativeEvent)
              );
            }
          }
          jQuery2.event.special[type] = {
            // Utilize native event if possible so blur/focus sequence is correct
            setup: function() {
              var attaches;
              leverageNative(this, type, true);
              if (document.documentMode) {
                attaches = dataPriv.get(this, delegateType);
                if (!attaches) {
                  this.addEventListener(delegateType, focusMappedHandler);
                }
                dataPriv.set(this, delegateType, (attaches || 0) + 1);
              } else {
                return false;
              }
            },
            trigger: function() {
              leverageNative(this, type);
              return true;
            },
            teardown: function() {
              var attaches;
              if (document.documentMode) {
                attaches = dataPriv.get(this, delegateType) - 1;
                if (!attaches) {
                  this.removeEventListener(delegateType, focusMappedHandler);
                  dataPriv.remove(this, delegateType);
                } else {
                  dataPriv.set(this, delegateType, attaches);
                }
              } else {
                return false;
              }
            },
            // Suppress native focus or blur if we're currently inside
            // a leveraged native-event stack
            _default: function(event) {
              return dataPriv.get(event.target, type);
            },
            delegateType
          };
          jQuery2.event.special[delegateType] = {
            setup: function() {
              var doc = this.ownerDocument || this.document || this, dataHolder = document.documentMode ? this : doc, attaches = dataPriv.get(dataHolder, delegateType);
              if (!attaches) {
                if (document.documentMode) {
                  this.addEventListener(delegateType, focusMappedHandler);
                } else {
                  doc.addEventListener(type, focusMappedHandler, true);
                }
              }
              dataPriv.set(dataHolder, delegateType, (attaches || 0) + 1);
            },
            teardown: function() {
              var doc = this.ownerDocument || this.document || this, dataHolder = document.documentMode ? this : doc, attaches = dataPriv.get(dataHolder, delegateType) - 1;
              if (!attaches) {
                if (document.documentMode) {
                  this.removeEventListener(delegateType, focusMappedHandler);
                } else {
                  doc.removeEventListener(type, focusMappedHandler, true);
                }
                dataPriv.remove(dataHolder, delegateType);
              } else {
                dataPriv.set(dataHolder, delegateType, attaches);
              }
            }
          };
        });
        jQuery2.each({
          mouseenter: "mouseover",
          mouseleave: "mouseout",
          pointerenter: "pointerover",
          pointerleave: "pointerout"
        }, function(orig, fix) {
          jQuery2.event.special[orig] = {
            delegateType: fix,
            bindType: fix,
            handle: function(event) {
              var ret, target = this, related = event.relatedTarget, handleObj = event.handleObj;
              if (!related || related !== target && !jQuery2.contains(target, related)) {
                event.type = handleObj.origType;
                ret = handleObj.handler.apply(this, arguments);
                event.type = fix;
              }
              return ret;
            }
          };
        });
        jQuery2.fn.extend({
          on: function(types, selector, data, fn) {
            return on(this, types, selector, data, fn);
          },
          one: function(types, selector, data, fn) {
            return on(this, types, selector, data, fn, 1);
          },
          off: function(types, selector, fn) {
            var handleObj, type;
            if (types && types.preventDefault && types.handleObj) {
              handleObj = types.handleObj;
              jQuery2(types.delegateTarget).off(
                handleObj.namespace ? handleObj.origType + "." + handleObj.namespace : handleObj.origType,
                handleObj.selector,
                handleObj.handler
              );
              return this;
            }
            if (typeof types === "object") {
              for (type in types) {
                this.off(type, selector, types[type]);
              }
              return this;
            }
            if (selector === false || typeof selector === "function") {
              fn = selector;
              selector = void 0;
            }
            if (fn === false) {
              fn = returnFalse;
            }
            return this.each(function() {
              jQuery2.event.remove(this, types, fn, selector);
            });
          }
        });
        var rnoInnerhtml = /<script|<style|<link/i, rchecked = /checked\s*(?:[^=]|=\s*.checked.)/i, rcleanScript = /^\s*<!\[CDATA\[|\]\]>\s*$/g;
        function manipulationTarget(elem, content) {
          if (nodeName(elem, "table") && nodeName(content.nodeType !== 11 ? content : content.firstChild, "tr")) {
            return jQuery2(elem).children("tbody")[0] || elem;
          }
          return elem;
        }
        function disableScript(elem) {
          elem.type = (elem.getAttribute("type") !== null) + "/" + elem.type;
          return elem;
        }
        function restoreScript(elem) {
          if ((elem.type || "").slice(0, 5) === "true/") {
            elem.type = elem.type.slice(5);
          } else {
            elem.removeAttribute("type");
          }
          return elem;
        }
        function cloneCopyEvent(src, dest) {
          var i, l, type, pdataOld, udataOld, udataCur, events;
          if (dest.nodeType !== 1) {
            return;
          }
          if (dataPriv.hasData(src)) {
            pdataOld = dataPriv.get(src);
            events = pdataOld.events;
            if (events) {
              dataPriv.remove(dest, "handle events");
              for (type in events) {
                for (i = 0, l = events[type].length; i < l; i++) {
                  jQuery2.event.add(dest, type, events[type][i]);
                }
              }
            }
          }
          if (dataUser.hasData(src)) {
            udataOld = dataUser.access(src);
            udataCur = jQuery2.extend({}, udataOld);
            dataUser.set(dest, udataCur);
          }
        }
        function fixInput(src, dest) {
          var nodeName2 = dest.nodeName.toLowerCase();
          if (nodeName2 === "input" && rcheckableType.test(src.type)) {
            dest.checked = src.checked;
          } else if (nodeName2 === "input" || nodeName2 === "textarea") {
            dest.defaultValue = src.defaultValue;
          }
        }
        function domManip(collection, args, callback, ignored) {
          args = flat(args);
          var fragment, first, scripts, hasScripts, node, doc, i = 0, l = collection.length, iNoClone = l - 1, value = args[0], valueIsFunction = isFunction(value);
          if (valueIsFunction || l > 1 && typeof value === "string" && !support.checkClone && rchecked.test(value)) {
            return collection.each(function(index) {
              var self = collection.eq(index);
              if (valueIsFunction) {
                args[0] = value.call(this, index, self.html());
              }
              domManip(self, args, callback, ignored);
            });
          }
          if (l) {
            fragment = buildFragment(args, collection[0].ownerDocument, false, collection, ignored);
            first = fragment.firstChild;
            if (fragment.childNodes.length === 1) {
              fragment = first;
            }
            if (first || ignored) {
              scripts = jQuery2.map(getAll(fragment, "script"), disableScript);
              hasScripts = scripts.length;
              for (; i < l; i++) {
                node = fragment;
                if (i !== iNoClone) {
                  node = jQuery2.clone(node, true, true);
                  if (hasScripts) {
                    jQuery2.merge(scripts, getAll(node, "script"));
                  }
                }
                callback.call(collection[i], node, i);
              }
              if (hasScripts) {
                doc = scripts[scripts.length - 1].ownerDocument;
                jQuery2.map(scripts, restoreScript);
                for (i = 0; i < hasScripts; i++) {
                  node = scripts[i];
                  if (rscriptType.test(node.type || "") && !dataPriv.access(node, "globalEval") && jQuery2.contains(doc, node)) {
                    if (node.src && (node.type || "").toLowerCase() !== "module") {
                      if (jQuery2._evalUrl && !node.noModule) {
                        jQuery2._evalUrl(node.src, {
                          nonce: node.nonce || node.getAttribute("nonce")
                        }, doc);
                      }
                    } else {
                      DOMEval(node.textContent.replace(rcleanScript, ""), node, doc);
                    }
                  }
                }
              }
            }
          }
          return collection;
        }
        function remove(elem, selector, keepData) {
          var node, nodes = selector ? jQuery2.filter(selector, elem) : elem, i = 0;
          for (; (node = nodes[i]) != null; i++) {
            if (!keepData && node.nodeType === 1) {
              jQuery2.cleanData(getAll(node));
            }
            if (node.parentNode) {
              if (keepData && isAttached(node)) {
                setGlobalEval(getAll(node, "script"));
              }
              node.parentNode.removeChild(node);
            }
          }
          return elem;
        }
        jQuery2.extend({
          htmlPrefilter: function(html) {
            return html;
          },
          clone: function(elem, dataAndEvents, deepDataAndEvents) {
            var i, l, srcElements, destElements, clone = elem.cloneNode(true), inPage = isAttached(elem);
            if (!support.noCloneChecked && (elem.nodeType === 1 || elem.nodeType === 11) && !jQuery2.isXMLDoc(elem)) {
              destElements = getAll(clone);
              srcElements = getAll(elem);
              for (i = 0, l = srcElements.length; i < l; i++) {
                fixInput(srcElements[i], destElements[i]);
              }
            }
            if (dataAndEvents) {
              if (deepDataAndEvents) {
                srcElements = srcElements || getAll(elem);
                destElements = destElements || getAll(clone);
                for (i = 0, l = srcElements.length; i < l; i++) {
                  cloneCopyEvent(srcElements[i], destElements[i]);
                }
              } else {
                cloneCopyEvent(elem, clone);
              }
            }
            destElements = getAll(clone, "script");
            if (destElements.length > 0) {
              setGlobalEval(destElements, !inPage && getAll(elem, "script"));
            }
            return clone;
          },
          cleanData: function(elems) {
            var data, elem, type, special = jQuery2.event.special, i = 0;
            for (; (elem = elems[i]) !== void 0; i++) {
              if (acceptData(elem)) {
                if (data = elem[dataPriv.expando]) {
                  if (data.events) {
                    for (type in data.events) {
                      if (special[type]) {
                        jQuery2.event.remove(elem, type);
                      } else {
                        jQuery2.removeEvent(elem, type, data.handle);
                      }
                    }
                  }
                  elem[dataPriv.expando] = void 0;
                }
                if (elem[dataUser.expando]) {
                  elem[dataUser.expando] = void 0;
                }
              }
            }
          }
        });
        jQuery2.fn.extend({
          detach: function(selector) {
            return remove(this, selector, true);
          },
          remove: function(selector) {
            return remove(this, selector);
          },
          text: function(value) {
            return access(this, function(value2) {
              return value2 === void 0 ? jQuery2.text(this) : this.empty().each(function() {
                if (this.nodeType === 1 || this.nodeType === 11 || this.nodeType === 9) {
                  this.textContent = value2;
                }
              });
            }, null, value, arguments.length);
          },
          append: function() {
            return domManip(this, arguments, function(elem) {
              if (this.nodeType === 1 || this.nodeType === 11 || this.nodeType === 9) {
                var target = manipulationTarget(this, elem);
                target.appendChild(elem);
              }
            });
          },
          prepend: function() {
            return domManip(this, arguments, function(elem) {
              if (this.nodeType === 1 || this.nodeType === 11 || this.nodeType === 9) {
                var target = manipulationTarget(this, elem);
                target.insertBefore(elem, target.firstChild);
              }
            });
          },
          before: function() {
            return domManip(this, arguments, function(elem) {
              if (this.parentNode) {
                this.parentNode.insertBefore(elem, this);
              }
            });
          },
          after: function() {
            return domManip(this, arguments, function(elem) {
              if (this.parentNode) {
                this.parentNode.insertBefore(elem, this.nextSibling);
              }
            });
          },
          empty: function() {
            var elem, i = 0;
            for (; (elem = this[i]) != null; i++) {
              if (elem.nodeType === 1) {
                jQuery2.cleanData(getAll(elem, false));
                elem.textContent = "";
              }
            }
            return this;
          },
          clone: function(dataAndEvents, deepDataAndEvents) {
            dataAndEvents = dataAndEvents == null ? false : dataAndEvents;
            deepDataAndEvents = deepDataAndEvents == null ? dataAndEvents : deepDataAndEvents;
            return this.map(function() {
              return jQuery2.clone(this, dataAndEvents, deepDataAndEvents);
            });
          },
          html: function(value) {
            return access(this, function(value2) {
              var elem = this[0] || {}, i = 0, l = this.length;
              if (value2 === void 0 && elem.nodeType === 1) {
                return elem.innerHTML;
              }
              if (typeof value2 === "string" && !rnoInnerhtml.test(value2) && !wrapMap[(rtagName.exec(value2) || ["", ""])[1].toLowerCase()]) {
                value2 = jQuery2.htmlPrefilter(value2);
                try {
                  for (; i < l; i++) {
                    elem = this[i] || {};
                    if (elem.nodeType === 1) {
                      jQuery2.cleanData(getAll(elem, false));
                      elem.innerHTML = value2;
                    }
                  }
                  elem = 0;
                } catch (e) {
                }
              }
              if (elem) {
                this.empty().append(value2);
              }
            }, null, value, arguments.length);
          },
          replaceWith: function() {
            var ignored = [];
            return domManip(this, arguments, function(elem) {
              var parent = this.parentNode;
              if (jQuery2.inArray(this, ignored) < 0) {
                jQuery2.cleanData(getAll(this));
                if (parent) {
                  parent.replaceChild(elem, this);
                }
              }
            }, ignored);
          }
        });
        jQuery2.each({
          appendTo: "append",
          prependTo: "prepend",
          insertBefore: "before",
          insertAfter: "after",
          replaceAll: "replaceWith"
        }, function(name, original) {
          jQuery2.fn[name] = function(selector) {
            var elems, ret = [], insert = jQuery2(selector), last = insert.length - 1, i = 0;
            for (; i <= last; i++) {
              elems = i === last ? this : this.clone(true);
              jQuery2(insert[i])[original](elems);
              push.apply(ret, elems.get());
            }
            return this.pushStack(ret);
          };
        });
        var rnumnonpx = new RegExp("^(" + pnum + ")(?!px)[a-z%]+$", "i");
        var rcustomProp = /^--/;
        var getStyles = function(elem) {
          var view = elem.ownerDocument.defaultView;
          if (!view || !view.opener) {
            view = window2;
          }
          return view.getComputedStyle(elem);
        };
        var swap = function(elem, options, callback) {
          var ret, name, old = {};
          for (name in options) {
            old[name] = elem.style[name];
            elem.style[name] = options[name];
          }
          ret = callback.call(elem);
          for (name in options) {
            elem.style[name] = old[name];
          }
          return ret;
        };
        var rboxStyle = new RegExp(cssExpand.join("|"), "i");
        (function() {
          function computeStyleTests() {
            if (!div) {
              return;
            }
            container.style.cssText = "position:absolute;left:-11111px;width:60px;margin-top:1px;padding:0;border:0";
            div.style.cssText = "position:relative;display:block;box-sizing:border-box;overflow:scroll;margin:auto;border:1px;padding:1px;width:60%;top:1%";
            documentElement.appendChild(container).appendChild(div);
            var divStyle = window2.getComputedStyle(div);
            pixelPositionVal = divStyle.top !== "1%";
            reliableMarginLeftVal = roundPixelMeasures(divStyle.marginLeft) === 12;
            div.style.right = "60%";
            pixelBoxStylesVal = roundPixelMeasures(divStyle.right) === 36;
            boxSizingReliableVal = roundPixelMeasures(divStyle.width) === 36;
            div.style.position = "absolute";
            scrollboxSizeVal = roundPixelMeasures(div.offsetWidth / 3) === 12;
            documentElement.removeChild(container);
            div = null;
          }
          function roundPixelMeasures(measure) {
            return Math.round(parseFloat(measure));
          }
          var pixelPositionVal, boxSizingReliableVal, scrollboxSizeVal, pixelBoxStylesVal, reliableTrDimensionsVal, reliableMarginLeftVal, container = document.createElement("div"), div = document.createElement("div");
          if (!div.style) {
            return;
          }
          div.style.backgroundClip = "content-box";
          div.cloneNode(true).style.backgroundClip = "";
          support.clearCloneStyle = div.style.backgroundClip === "content-box";
          jQuery2.extend(support, {
            boxSizingReliable: function() {
              computeStyleTests();
              return boxSizingReliableVal;
            },
            pixelBoxStyles: function() {
              computeStyleTests();
              return pixelBoxStylesVal;
            },
            pixelPosition: function() {
              computeStyleTests();
              return pixelPositionVal;
            },
            reliableMarginLeft: function() {
              computeStyleTests();
              return reliableMarginLeftVal;
            },
            scrollboxSize: function() {
              computeStyleTests();
              return scrollboxSizeVal;
            },
            // Support: IE 9 - 11+, Edge 15 - 18+
            // IE/Edge misreport `getComputedStyle` of table rows with width/height
            // set in CSS while `offset*` properties report correct values.
            // Behavior in IE 9 is more subtle than in newer versions & it passes
            // some versions of this test; make sure not to make it pass there!
            //
            // Support: Firefox 70+
            // Only Firefox includes border widths
            // in computed dimensions. (gh-4529)
            reliableTrDimensions: function() {
              var table, tr, trChild, trStyle;
              if (reliableTrDimensionsVal == null) {
                table = document.createElement("table");
                tr = document.createElement("tr");
                trChild = document.createElement("div");
                table.style.cssText = "position:absolute;left:-11111px;border-collapse:separate";
                tr.style.cssText = "box-sizing:content-box;border:1px solid";
                tr.style.height = "1px";
                trChild.style.height = "9px";
                trChild.style.display = "block";
                documentElement.appendChild(table).appendChild(tr).appendChild(trChild);
                trStyle = window2.getComputedStyle(tr);
                reliableTrDimensionsVal = parseInt(trStyle.height, 10) + parseInt(trStyle.borderTopWidth, 10) + parseInt(trStyle.borderBottomWidth, 10) === tr.offsetHeight;
                documentElement.removeChild(table);
              }
              return reliableTrDimensionsVal;
            }
          });
        })();
        function curCSS(elem, name, computed) {
          var width, minWidth, maxWidth, ret, isCustomProp = rcustomProp.test(name), style = elem.style;
          computed = computed || getStyles(elem);
          if (computed) {
            ret = computed.getPropertyValue(name) || computed[name];
            if (isCustomProp && ret) {
              ret = ret.replace(rtrimCSS, "$1") || void 0;
            }
            if (ret === "" && !isAttached(elem)) {
              ret = jQuery2.style(elem, name);
            }
            if (!support.pixelBoxStyles() && rnumnonpx.test(ret) && rboxStyle.test(name)) {
              width = style.width;
              minWidth = style.minWidth;
              maxWidth = style.maxWidth;
              style.minWidth = style.maxWidth = style.width = ret;
              ret = computed.width;
              style.width = width;
              style.minWidth = minWidth;
              style.maxWidth = maxWidth;
            }
          }
          return ret !== void 0 ? (
            // Support: IE <=9 - 11 only
            // IE returns zIndex value as an integer.
            ret + ""
          ) : ret;
        }
        function addGetHookIf(conditionFn, hookFn) {
          return {
            get: function() {
              if (conditionFn()) {
                delete this.get;
                return;
              }
              return (this.get = hookFn).apply(this, arguments);
            }
          };
        }
        var cssPrefixes = ["Webkit", "Moz", "ms"], emptyStyle = document.createElement("div").style, vendorProps = {};
        function vendorPropName(name) {
          var capName = name[0].toUpperCase() + name.slice(1), i = cssPrefixes.length;
          while (i--) {
            name = cssPrefixes[i] + capName;
            if (name in emptyStyle) {
              return name;
            }
          }
        }
        function finalPropName(name) {
          var final = jQuery2.cssProps[name] || vendorProps[name];
          if (final) {
            return final;
          }
          if (name in emptyStyle) {
            return name;
          }
          return vendorProps[name] = vendorPropName(name) || name;
        }
        var rdisplayswap = /^(none|table(?!-c[ea]).+)/, cssShow = { position: "absolute", visibility: "hidden", display: "block" }, cssNormalTransform = {
          letterSpacing: "0",
          fontWeight: "400"
        };
        function setPositiveNumber(_elem, value, subtract) {
          var matches = rcssNum.exec(value);
          return matches ? (
            // Guard against undefined "subtract", e.g., when used as in cssHooks
            Math.max(0, matches[2] - (subtract || 0)) + (matches[3] || "px")
          ) : value;
        }
        function boxModelAdjustment(elem, dimension, box, isBorderBox, styles, computedVal) {
          var i = dimension === "width" ? 1 : 0, extra = 0, delta = 0, marginDelta = 0;
          if (box === (isBorderBox ? "border" : "content")) {
            return 0;
          }
          for (; i < 4; i += 2) {
            if (box === "margin") {
              marginDelta += jQuery2.css(elem, box + cssExpand[i], true, styles);
            }
            if (!isBorderBox) {
              delta += jQuery2.css(elem, "padding" + cssExpand[i], true, styles);
              if (box !== "padding") {
                delta += jQuery2.css(elem, "border" + cssExpand[i] + "Width", true, styles);
              } else {
                extra += jQuery2.css(elem, "border" + cssExpand[i] + "Width", true, styles);
              }
            } else {
              if (box === "content") {
                delta -= jQuery2.css(elem, "padding" + cssExpand[i], true, styles);
              }
              if (box !== "margin") {
                delta -= jQuery2.css(elem, "border" + cssExpand[i] + "Width", true, styles);
              }
            }
          }
          if (!isBorderBox && computedVal >= 0) {
            delta += Math.max(0, Math.ceil(
              elem["offset" + dimension[0].toUpperCase() + dimension.slice(1)] - computedVal - delta - extra - 0.5
              // If offsetWidth/offsetHeight is unknown, then we can't determine content-box scroll gutter
              // Use an explicit zero to avoid NaN (gh-3964)
            )) || 0;
          }
          return delta + marginDelta;
        }
        function getWidthOrHeight(elem, dimension, extra) {
          var styles = getStyles(elem), boxSizingNeeded = !support.boxSizingReliable() || extra, isBorderBox = boxSizingNeeded && jQuery2.css(elem, "boxSizing", false, styles) === "border-box", valueIsBorderBox = isBorderBox, val = curCSS(elem, dimension, styles), offsetProp = "offset" + dimension[0].toUpperCase() + dimension.slice(1);
          if (rnumnonpx.test(val)) {
            if (!extra) {
              return val;
            }
            val = "auto";
          }
          if ((!support.boxSizingReliable() && isBorderBox || // Support: IE 10 - 11+, Edge 15 - 18+
          // IE/Edge misreport `getComputedStyle` of table rows with width/height
          // set in CSS while `offset*` properties report correct values.
          // Interestingly, in some cases IE 9 doesn't suffer from this issue.
          !support.reliableTrDimensions() && nodeName(elem, "tr") || // Fall back to offsetWidth/offsetHeight when value is "auto"
          // This happens for inline elements with no explicit setting (gh-3571)
          val === "auto" || // Support: Android <=4.1 - 4.3 only
          // Also use offsetWidth/offsetHeight for misreported inline dimensions (gh-3602)
          !parseFloat(val) && jQuery2.css(elem, "display", false, styles) === "inline") && // Make sure the element is visible & connected
          elem.getClientRects().length) {
            isBorderBox = jQuery2.css(elem, "boxSizing", false, styles) === "border-box";
            valueIsBorderBox = offsetProp in elem;
            if (valueIsBorderBox) {
              val = elem[offsetProp];
            }
          }
          val = parseFloat(val) || 0;
          return val + boxModelAdjustment(
            elem,
            dimension,
            extra || (isBorderBox ? "border" : "content"),
            valueIsBorderBox,
            styles,
            // Provide the current computed size to request scroll gutter calculation (gh-3589)
            val
          ) + "px";
        }
        jQuery2.extend({
          // Add in style property hooks for overriding the default
          // behavior of getting and setting a style property
          cssHooks: {
            opacity: {
              get: function(elem, computed) {
                if (computed) {
                  var ret = curCSS(elem, "opacity");
                  return ret === "" ? "1" : ret;
                }
              }
            }
          },
          // Don't automatically add "px" to these possibly-unitless properties
          cssNumber: {
            animationIterationCount: true,
            aspectRatio: true,
            borderImageSlice: true,
            columnCount: true,
            flexGrow: true,
            flexShrink: true,
            fontWeight: true,
            gridArea: true,
            gridColumn: true,
            gridColumnEnd: true,
            gridColumnStart: true,
            gridRow: true,
            gridRowEnd: true,
            gridRowStart: true,
            lineHeight: true,
            opacity: true,
            order: true,
            orphans: true,
            scale: true,
            widows: true,
            zIndex: true,
            zoom: true,
            // SVG-related
            fillOpacity: true,
            floodOpacity: true,
            stopOpacity: true,
            strokeMiterlimit: true,
            strokeOpacity: true
          },
          // Add in properties whose names you wish to fix before
          // setting or getting the value
          cssProps: {},
          // Get and set the style property on a DOM Node
          style: function(elem, name, value, extra) {
            if (!elem || elem.nodeType === 3 || elem.nodeType === 8 || !elem.style) {
              return;
            }
            var ret, type, hooks, origName = camelCase(name), isCustomProp = rcustomProp.test(name), style = elem.style;
            if (!isCustomProp) {
              name = finalPropName(origName);
            }
            hooks = jQuery2.cssHooks[name] || jQuery2.cssHooks[origName];
            if (value !== void 0) {
              type = typeof value;
              if (type === "string" && (ret = rcssNum.exec(value)) && ret[1]) {
                value = adjustCSS(elem, name, ret);
                type = "number";
              }
              if (value == null || value !== value) {
                return;
              }
              if (type === "number" && !isCustomProp) {
                value += ret && ret[3] || (jQuery2.cssNumber[origName] ? "" : "px");
              }
              if (!support.clearCloneStyle && value === "" && name.indexOf("background") === 0) {
                style[name] = "inherit";
              }
              if (!hooks || !("set" in hooks) || (value = hooks.set(elem, value, extra)) !== void 0) {
                if (isCustomProp) {
                  style.setProperty(name, value);
                } else {
                  style[name] = value;
                }
              }
            } else {
              if (hooks && "get" in hooks && (ret = hooks.get(elem, false, extra)) !== void 0) {
                return ret;
              }
              return style[name];
            }
          },
          css: function(elem, name, extra, styles) {
            var val, num, hooks, origName = camelCase(name), isCustomProp = rcustomProp.test(name);
            if (!isCustomProp) {
              name = finalPropName(origName);
            }
            hooks = jQuery2.cssHooks[name] || jQuery2.cssHooks[origName];
            if (hooks && "get" in hooks) {
              val = hooks.get(elem, true, extra);
            }
            if (val === void 0) {
              val = curCSS(elem, name, styles);
            }
            if (val === "normal" && name in cssNormalTransform) {
              val = cssNormalTransform[name];
            }
            if (extra === "" || extra) {
              num = parseFloat(val);
              return extra === true || isFinite(num) ? num || 0 : val;
            }
            return val;
          }
        });
        jQuery2.each(["height", "width"], function(_i, dimension) {
          jQuery2.cssHooks[dimension] = {
            get: function(elem, computed, extra) {
              if (computed) {
                return rdisplayswap.test(jQuery2.css(elem, "display")) && // Support: Safari 8+
                // Table columns in Safari have non-zero offsetWidth & zero
                // getBoundingClientRect().width unless display is changed.
                // Support: IE <=11 only
                // Running getBoundingClientRect on a disconnected node
                // in IE throws an error.
                (!elem.getClientRects().length || !elem.getBoundingClientRect().width) ? swap(elem, cssShow, function() {
                  return getWidthOrHeight(elem, dimension, extra);
                }) : getWidthOrHeight(elem, dimension, extra);
              }
            },
            set: function(elem, value, extra) {
              var matches, styles = getStyles(elem), scrollboxSizeBuggy = !support.scrollboxSize() && styles.position === "absolute", boxSizingNeeded = scrollboxSizeBuggy || extra, isBorderBox = boxSizingNeeded && jQuery2.css(elem, "boxSizing", false, styles) === "border-box", subtract = extra ? boxModelAdjustment(
                elem,
                dimension,
                extra,
                isBorderBox,
                styles
              ) : 0;
              if (isBorderBox && scrollboxSizeBuggy) {
                subtract -= Math.ceil(
                  elem["offset" + dimension[0].toUpperCase() + dimension.slice(1)] - parseFloat(styles[dimension]) - boxModelAdjustment(elem, dimension, "border", false, styles) - 0.5
                );
              }
              if (subtract && (matches = rcssNum.exec(value)) && (matches[3] || "px") !== "px") {
                elem.style[dimension] = value;
                value = jQuery2.css(elem, dimension);
              }
              return setPositiveNumber(elem, value, subtract);
            }
          };
        });
        jQuery2.cssHooks.marginLeft = addGetHookIf(
          support.reliableMarginLeft,
          function(elem, computed) {
            if (computed) {
              return (parseFloat(curCSS(elem, "marginLeft")) || elem.getBoundingClientRect().left - swap(elem, { marginLeft: 0 }, function() {
                return elem.getBoundingClientRect().left;
              })) + "px";
            }
          }
        );
        jQuery2.each({
          margin: "",
          padding: "",
          border: "Width"
        }, function(prefix, suffix) {
          jQuery2.cssHooks[prefix + suffix] = {
            expand: function(value) {
              var i = 0, expanded = {}, parts = typeof value === "string" ? value.split(" ") : [value];
              for (; i < 4; i++) {
                expanded[prefix + cssExpand[i] + suffix] = parts[i] || parts[i - 2] || parts[0];
              }
              return expanded;
            }
          };
          if (prefix !== "margin") {
            jQuery2.cssHooks[prefix + suffix].set = setPositiveNumber;
          }
        });
        jQuery2.fn.extend({
          css: function(name, value) {
            return access(this, function(elem, name2, value2) {
              var styles, len, map = {}, i = 0;
              if (Array.isArray(name2)) {
                styles = getStyles(elem);
                len = name2.length;
                for (; i < len; i++) {
                  map[name2[i]] = jQuery2.css(elem, name2[i], false, styles);
                }
                return map;
              }
              return value2 !== void 0 ? jQuery2.style(elem, name2, value2) : jQuery2.css(elem, name2);
            }, name, value, arguments.length > 1);
          }
        });
        function Tween(elem, options, prop, end, easing) {
          return new Tween.prototype.init(elem, options, prop, end, easing);
        }
        jQuery2.Tween = Tween;
        Tween.prototype = {
          constructor: Tween,
          init: function(elem, options, prop, end, easing, unit) {
            this.elem = elem;
            this.prop = prop;
            this.easing = easing || jQuery2.easing._default;
            this.options = options;
            this.start = this.now = this.cur();
            this.end = end;
            this.unit = unit || (jQuery2.cssNumber[prop] ? "" : "px");
          },
          cur: function() {
            var hooks = Tween.propHooks[this.prop];
            return hooks && hooks.get ? hooks.get(this) : Tween.propHooks._default.get(this);
          },
          run: function(percent) {
            var eased, hooks = Tween.propHooks[this.prop];
            if (this.options.duration) {
              this.pos = eased = jQuery2.easing[this.easing](
                percent,
                this.options.duration * percent,
                0,
                1,
                this.options.duration
              );
            } else {
              this.pos = eased = percent;
            }
            this.now = (this.end - this.start) * eased + this.start;
            if (this.options.step) {
              this.options.step.call(this.elem, this.now, this);
            }
            if (hooks && hooks.set) {
              hooks.set(this);
            } else {
              Tween.propHooks._default.set(this);
            }
            return this;
          }
        };
        Tween.prototype.init.prototype = Tween.prototype;
        Tween.propHooks = {
          _default: {
            get: function(tween) {
              var result;
              if (tween.elem.nodeType !== 1 || tween.elem[tween.prop] != null && tween.elem.style[tween.prop] == null) {
                return tween.elem[tween.prop];
              }
              result = jQuery2.css(tween.elem, tween.prop, "");
              return !result || result === "auto" ? 0 : result;
            },
            set: function(tween) {
              if (jQuery2.fx.step[tween.prop]) {
                jQuery2.fx.step[tween.prop](tween);
              } else if (tween.elem.nodeType === 1 && (jQuery2.cssHooks[tween.prop] || tween.elem.style[finalPropName(tween.prop)] != null)) {
                jQuery2.style(tween.elem, tween.prop, tween.now + tween.unit);
              } else {
                tween.elem[tween.prop] = tween.now;
              }
            }
          }
        };
        Tween.propHooks.scrollTop = Tween.propHooks.scrollLeft = {
          set: function(tween) {
            if (tween.elem.nodeType && tween.elem.parentNode) {
              tween.elem[tween.prop] = tween.now;
            }
          }
        };
        jQuery2.easing = {
          linear: function(p) {
            return p;
          },
          swing: function(p) {
            return 0.5 - Math.cos(p * Math.PI) / 2;
          },
          _default: "swing"
        };
        jQuery2.fx = Tween.prototype.init;
        jQuery2.fx.step = {};
        var fxNow, inProgress, rfxtypes = /^(?:toggle|show|hide)$/, rrun = /queueHooks$/;
        function schedule() {
          if (inProgress) {
            if (document.hidden === false && window2.requestAnimationFrame) {
              window2.requestAnimationFrame(schedule);
            } else {
              window2.setTimeout(schedule, jQuery2.fx.interval);
            }
            jQuery2.fx.tick();
          }
        }
        function createFxNow() {
          window2.setTimeout(function() {
            fxNow = void 0;
          });
          return fxNow = Date.now();
        }
        function genFx(type, includeWidth) {
          var which, i = 0, attrs = { height: type };
          includeWidth = includeWidth ? 1 : 0;
          for (; i < 4; i += 2 - includeWidth) {
            which = cssExpand[i];
            attrs["margin" + which] = attrs["padding" + which] = type;
          }
          if (includeWidth) {
            attrs.opacity = attrs.width = type;
          }
          return attrs;
        }
        function createTween(value, prop, animation) {
          var tween, collection = (Animation.tweeners[prop] || []).concat(Animation.tweeners["*"]), index = 0, length = collection.length;
          for (; index < length; index++) {
            if (tween = collection[index].call(animation, prop, value)) {
              return tween;
            }
          }
        }
        function defaultPrefilter(elem, props, opts) {
          var prop, value, toggle, hooks, oldfire, propTween, restoreDisplay, display, isBox = "width" in props || "height" in props, anim = this, orig = {}, style = elem.style, hidden = elem.nodeType && isHiddenWithinTree(elem), dataShow = dataPriv.get(elem, "fxshow");
          if (!opts.queue) {
            hooks = jQuery2._queueHooks(elem, "fx");
            if (hooks.unqueued == null) {
              hooks.unqueued = 0;
              oldfire = hooks.empty.fire;
              hooks.empty.fire = function() {
                if (!hooks.unqueued) {
                  oldfire();
                }
              };
            }
            hooks.unqueued++;
            anim.always(function() {
              anim.always(function() {
                hooks.unqueued--;
                if (!jQuery2.queue(elem, "fx").length) {
                  hooks.empty.fire();
                }
              });
            });
          }
          for (prop in props) {
            value = props[prop];
            if (rfxtypes.test(value)) {
              delete props[prop];
              toggle = toggle || value === "toggle";
              if (value === (hidden ? "hide" : "show")) {
                if (value === "show" && dataShow && dataShow[prop] !== void 0) {
                  hidden = true;
                } else {
                  continue;
                }
              }
              orig[prop] = dataShow && dataShow[prop] || jQuery2.style(elem, prop);
            }
          }
          propTween = !jQuery2.isEmptyObject(props);
          if (!propTween && jQuery2.isEmptyObject(orig)) {
            return;
          }
          if (isBox && elem.nodeType === 1) {
            opts.overflow = [style.overflow, style.overflowX, style.overflowY];
            restoreDisplay = dataShow && dataShow.display;
            if (restoreDisplay == null) {
              restoreDisplay = dataPriv.get(elem, "display");
            }
            display = jQuery2.css(elem, "display");
            if (display === "none") {
              if (restoreDisplay) {
                display = restoreDisplay;
              } else {
                showHide([elem], true);
                restoreDisplay = elem.style.display || restoreDisplay;
                display = jQuery2.css(elem, "display");
                showHide([elem]);
              }
            }
            if (display === "inline" || display === "inline-block" && restoreDisplay != null) {
              if (jQuery2.css(elem, "float") === "none") {
                if (!propTween) {
                  anim.done(function() {
                    style.display = restoreDisplay;
                  });
                  if (restoreDisplay == null) {
                    display = style.display;
                    restoreDisplay = display === "none" ? "" : display;
                  }
                }
                style.display = "inline-block";
              }
            }
          }
          if (opts.overflow) {
            style.overflow = "hidden";
            anim.always(function() {
              style.overflow = opts.overflow[0];
              style.overflowX = opts.overflow[1];
              style.overflowY = opts.overflow[2];
            });
          }
          propTween = false;
          for (prop in orig) {
            if (!propTween) {
              if (dataShow) {
                if ("hidden" in dataShow) {
                  hidden = dataShow.hidden;
                }
              } else {
                dataShow = dataPriv.access(elem, "fxshow", { display: restoreDisplay });
              }
              if (toggle) {
                dataShow.hidden = !hidden;
              }
              if (hidden) {
                showHide([elem], true);
              }
              anim.done(function() {
                if (!hidden) {
                  showHide([elem]);
                }
                dataPriv.remove(elem, "fxshow");
                for (prop in orig) {
                  jQuery2.style(elem, prop, orig[prop]);
                }
              });
            }
            propTween = createTween(hidden ? dataShow[prop] : 0, prop, anim);
            if (!(prop in dataShow)) {
              dataShow[prop] = propTween.start;
              if (hidden) {
                propTween.end = propTween.start;
                propTween.start = 0;
              }
            }
          }
        }
        function propFilter(props, specialEasing) {
          var index, name, easing, value, hooks;
          for (index in props) {
            name = camelCase(index);
            easing = specialEasing[name];
            value = props[index];
            if (Array.isArray(value)) {
              easing = value[1];
              value = props[index] = value[0];
            }
            if (index !== name) {
              props[name] = value;
              delete props[index];
            }
            hooks = jQuery2.cssHooks[name];
            if (hooks && "expand" in hooks) {
              value = hooks.expand(value);
              delete props[name];
              for (index in value) {
                if (!(index in props)) {
                  props[index] = value[index];
                  specialEasing[index] = easing;
                }
              }
            } else {
              specialEasing[name] = easing;
            }
          }
        }
        function Animation(elem, properties, options) {
          var result, stopped, index = 0, length = Animation.prefilters.length, deferred = jQuery2.Deferred().always(function() {
            delete tick.elem;
          }), tick = function() {
            if (stopped) {
              return false;
            }
            var currentTime = fxNow || createFxNow(), remaining = Math.max(0, animation.startTime + animation.duration - currentTime), temp = remaining / animation.duration || 0, percent = 1 - temp, index2 = 0, length2 = animation.tweens.length;
            for (; index2 < length2; index2++) {
              animation.tweens[index2].run(percent);
            }
            deferred.notifyWith(elem, [animation, percent, remaining]);
            if (percent < 1 && length2) {
              return remaining;
            }
            if (!length2) {
              deferred.notifyWith(elem, [animation, 1, 0]);
            }
            deferred.resolveWith(elem, [animation]);
            return false;
          }, animation = deferred.promise({
            elem,
            props: jQuery2.extend({}, properties),
            opts: jQuery2.extend(true, {
              specialEasing: {},
              easing: jQuery2.easing._default
            }, options),
            originalProperties: properties,
            originalOptions: options,
            startTime: fxNow || createFxNow(),
            duration: options.duration,
            tweens: [],
            createTween: function(prop, end) {
              var tween = jQuery2.Tween(
                elem,
                animation.opts,
                prop,
                end,
                animation.opts.specialEasing[prop] || animation.opts.easing
              );
              animation.tweens.push(tween);
              return tween;
            },
            stop: function(gotoEnd) {
              var index2 = 0, length2 = gotoEnd ? animation.tweens.length : 0;
              if (stopped) {
                return this;
              }
              stopped = true;
              for (; index2 < length2; index2++) {
                animation.tweens[index2].run(1);
              }
              if (gotoEnd) {
                deferred.notifyWith(elem, [animation, 1, 0]);
                deferred.resolveWith(elem, [animation, gotoEnd]);
              } else {
                deferred.rejectWith(elem, [animation, gotoEnd]);
              }
              return this;
            }
          }), props = animation.props;
          propFilter(props, animation.opts.specialEasing);
          for (; index < length; index++) {
            result = Animation.prefilters[index].call(animation, elem, props, animation.opts);
            if (result) {
              if (isFunction(result.stop)) {
                jQuery2._queueHooks(animation.elem, animation.opts.queue).stop = result.stop.bind(result);
              }
              return result;
            }
          }
          jQuery2.map(props, createTween, animation);
          if (isFunction(animation.opts.start)) {
            animation.opts.start.call(elem, animation);
          }
          animation.progress(animation.opts.progress).done(animation.opts.done, animation.opts.complete).fail(animation.opts.fail).always(animation.opts.always);
          jQuery2.fx.timer(
            jQuery2.extend(tick, {
              elem,
              anim: animation,
              queue: animation.opts.queue
            })
          );
          return animation;
        }
        jQuery2.Animation = jQuery2.extend(Animation, {
          tweeners: {
            "*": [function(prop, value) {
              var tween = this.createTween(prop, value);
              adjustCSS(tween.elem, prop, rcssNum.exec(value), tween);
              return tween;
            }]
          },
          tweener: function(props, callback) {
            if (isFunction(props)) {
              callback = props;
              props = ["*"];
            } else {
              props = props.match(rnothtmlwhite);
            }
            var prop, index = 0, length = props.length;
            for (; index < length; index++) {
              prop = props[index];
              Animation.tweeners[prop] = Animation.tweeners[prop] || [];
              Animation.tweeners[prop].unshift(callback);
            }
          },
          prefilters: [defaultPrefilter],
          prefilter: function(callback, prepend) {
            if (prepend) {
              Animation.prefilters.unshift(callback);
            } else {
              Animation.prefilters.push(callback);
            }
          }
        });
        jQuery2.speed = function(speed, easing, fn) {
          var opt = speed && typeof speed === "object" ? jQuery2.extend({}, speed) : {
            complete: fn || !fn && easing || isFunction(speed) && speed,
            duration: speed,
            easing: fn && easing || easing && !isFunction(easing) && easing
          };
          if (jQuery2.fx.off) {
            opt.duration = 0;
          } else {
            if (typeof opt.duration !== "number") {
              if (opt.duration in jQuery2.fx.speeds) {
                opt.duration = jQuery2.fx.speeds[opt.duration];
              } else {
                opt.duration = jQuery2.fx.speeds._default;
              }
            }
          }
          if (opt.queue == null || opt.queue === true) {
            opt.queue = "fx";
          }
          opt.old = opt.complete;
          opt.complete = function() {
            if (isFunction(opt.old)) {
              opt.old.call(this);
            }
            if (opt.queue) {
              jQuery2.dequeue(this, opt.queue);
            }
          };
          return opt;
        };
        jQuery2.fn.extend({
          fadeTo: function(speed, to, easing, callback) {
            return this.filter(isHiddenWithinTree).css("opacity", 0).show().end().animate({ opacity: to }, speed, easing, callback);
          },
          animate: function(prop, speed, easing, callback) {
            var empty = jQuery2.isEmptyObject(prop), optall = jQuery2.speed(speed, easing, callback), doAnimation = function() {
              var anim = Animation(this, jQuery2.extend({}, prop), optall);
              if (empty || dataPriv.get(this, "finish")) {
                anim.stop(true);
              }
            };
            doAnimation.finish = doAnimation;
            return empty || optall.queue === false ? this.each(doAnimation) : this.queue(optall.queue, doAnimation);
          },
          stop: function(type, clearQueue, gotoEnd) {
            var stopQueue = function(hooks) {
              var stop = hooks.stop;
              delete hooks.stop;
              stop(gotoEnd);
            };
            if (typeof type !== "string") {
              gotoEnd = clearQueue;
              clearQueue = type;
              type = void 0;
            }
            if (clearQueue) {
              this.queue(type || "fx", []);
            }
            return this.each(function() {
              var dequeue = true, index = type != null && type + "queueHooks", timers = jQuery2.timers, data = dataPriv.get(this);
              if (index) {
                if (data[index] && data[index].stop) {
                  stopQueue(data[index]);
                }
              } else {
                for (index in data) {
                  if (data[index] && data[index].stop && rrun.test(index)) {
                    stopQueue(data[index]);
                  }
                }
              }
              for (index = timers.length; index--; ) {
                if (timers[index].elem === this && (type == null || timers[index].queue === type)) {
                  timers[index].anim.stop(gotoEnd);
                  dequeue = false;
                  timers.splice(index, 1);
                }
              }
              if (dequeue || !gotoEnd) {
                jQuery2.dequeue(this, type);
              }
            });
          },
          finish: function(type) {
            if (type !== false) {
              type = type || "fx";
            }
            return this.each(function() {
              var index, data = dataPriv.get(this), queue = data[type + "queue"], hooks = data[type + "queueHooks"], timers = jQuery2.timers, length = queue ? queue.length : 0;
              data.finish = true;
              jQuery2.queue(this, type, []);
              if (hooks && hooks.stop) {
                hooks.stop.call(this, true);
              }
              for (index = timers.length; index--; ) {
                if (timers[index].elem === this && timers[index].queue === type) {
                  timers[index].anim.stop(true);
                  timers.splice(index, 1);
                }
              }
              for (index = 0; index < length; index++) {
                if (queue[index] && queue[index].finish) {
                  queue[index].finish.call(this);
                }
              }
              delete data.finish;
            });
          }
        });
        jQuery2.each(["toggle", "show", "hide"], function(_i, name) {
          var cssFn = jQuery2.fn[name];
          jQuery2.fn[name] = function(speed, easing, callback) {
            return speed == null || typeof speed === "boolean" ? cssFn.apply(this, arguments) : this.animate(genFx(name, true), speed, easing, callback);
          };
        });
        jQuery2.each({
          slideDown: genFx("show"),
          slideUp: genFx("hide"),
          slideToggle: genFx("toggle"),
          fadeIn: { opacity: "show" },
          fadeOut: { opacity: "hide" },
          fadeToggle: { opacity: "toggle" }
        }, function(name, props) {
          jQuery2.fn[name] = function(speed, easing, callback) {
            return this.animate(props, speed, easing, callback);
          };
        });
        jQuery2.timers = [];
        jQuery2.fx.tick = function() {
          var timer, i = 0, timers = jQuery2.timers;
          fxNow = Date.now();
          for (; i < timers.length; i++) {
            timer = timers[i];
            if (!timer() && timers[i] === timer) {
              timers.splice(i--, 1);
            }
          }
          if (!timers.length) {
            jQuery2.fx.stop();
          }
          fxNow = void 0;
        };
        jQuery2.fx.timer = function(timer) {
          jQuery2.timers.push(timer);
          jQuery2.fx.start();
        };
        jQuery2.fx.interval = 13;
        jQuery2.fx.start = function() {
          if (inProgress) {
            return;
          }
          inProgress = true;
          schedule();
        };
        jQuery2.fx.stop = function() {
          inProgress = null;
        };
        jQuery2.fx.speeds = {
          slow: 600,
          fast: 200,
          // Default speed
          _default: 400
        };
        jQuery2.fn.delay = function(time, type) {
          time = jQuery2.fx ? jQuery2.fx.speeds[time] || time : time;
          type = type || "fx";
          return this.queue(type, function(next, hooks) {
            var timeout = window2.setTimeout(next, time);
            hooks.stop = function() {
              window2.clearTimeout(timeout);
            };
          });
        };
        (function() {
          var input = document.createElement("input"), select = document.createElement("select"), opt = select.appendChild(document.createElement("option"));
          input.type = "checkbox";
          support.checkOn = input.value !== "";
          support.optSelected = opt.selected;
          input = document.createElement("input");
          input.value = "t";
          input.type = "radio";
          support.radioValue = input.value === "t";
        })();
        var boolHook, attrHandle = jQuery2.expr.attrHandle;
        jQuery2.fn.extend({
          attr: function(name, value) {
            return access(this, jQuery2.attr, name, value, arguments.length > 1);
          },
          removeAttr: function(name) {
            return this.each(function() {
              jQuery2.removeAttr(this, name);
            });
          }
        });
        jQuery2.extend({
          attr: function(elem, name, value) {
            var ret, hooks, nType = elem.nodeType;
            if (nType === 3 || nType === 8 || nType === 2) {
              return;
            }
            if (typeof elem.getAttribute === "undefined") {
              return jQuery2.prop(elem, name, value);
            }
            if (nType !== 1 || !jQuery2.isXMLDoc(elem)) {
              hooks = jQuery2.attrHooks[name.toLowerCase()] || (jQuery2.expr.match.bool.test(name) ? boolHook : void 0);
            }
            if (value !== void 0) {
              if (value === null) {
                jQuery2.removeAttr(elem, name);
                return;
              }
              if (hooks && "set" in hooks && (ret = hooks.set(elem, value, name)) !== void 0) {
                return ret;
              }
              elem.setAttribute(name, value + "");
              return value;
            }
            if (hooks && "get" in hooks && (ret = hooks.get(elem, name)) !== null) {
              return ret;
            }
            ret = jQuery2.find.attr(elem, name);
            return ret == null ? void 0 : ret;
          },
          attrHooks: {
            type: {
              set: function(elem, value) {
                if (!support.radioValue && value === "radio" && nodeName(elem, "input")) {
                  var val = elem.value;
                  elem.setAttribute("type", value);
                  if (val) {
                    elem.value = val;
                  }
                  return value;
                }
              }
            }
          },
          removeAttr: function(elem, value) {
            var name, i = 0, attrNames = value && value.match(rnothtmlwhite);
            if (attrNames && elem.nodeType === 1) {
              while (name = attrNames[i++]) {
                elem.removeAttribute(name);
              }
            }
          }
        });
        boolHook = {
          set: function(elem, value, name) {
            if (value === false) {
              jQuery2.removeAttr(elem, name);
            } else {
              elem.setAttribute(name, name);
            }
            return name;
          }
        };
        jQuery2.each(jQuery2.expr.match.bool.source.match(/\w+/g), function(_i, name) {
          var getter = attrHandle[name] || jQuery2.find.attr;
          attrHandle[name] = function(elem, name2, isXML) {
            var ret, handle, lowercaseName = name2.toLowerCase();
            if (!isXML) {
              handle = attrHandle[lowercaseName];
              attrHandle[lowercaseName] = ret;
              ret = getter(elem, name2, isXML) != null ? lowercaseName : null;
              attrHandle[lowercaseName] = handle;
            }
            return ret;
          };
        });
        var rfocusable = /^(?:input|select|textarea|button)$/i, rclickable = /^(?:a|area)$/i;
        jQuery2.fn.extend({
          prop: function(name, value) {
            return access(this, jQuery2.prop, name, value, arguments.length > 1);
          },
          removeProp: function(name) {
            return this.each(function() {
              delete this[jQuery2.propFix[name] || name];
            });
          }
        });
        jQuery2.extend({
          prop: function(elem, name, value) {
            var ret, hooks, nType = elem.nodeType;
            if (nType === 3 || nType === 8 || nType === 2) {
              return;
            }
            if (nType !== 1 || !jQuery2.isXMLDoc(elem)) {
              name = jQuery2.propFix[name] || name;
              hooks = jQuery2.propHooks[name];
            }
            if (value !== void 0) {
              if (hooks && "set" in hooks && (ret = hooks.set(elem, value, name)) !== void 0) {
                return ret;
              }
              return elem[name] = value;
            }
            if (hooks && "get" in hooks && (ret = hooks.get(elem, name)) !== null) {
              return ret;
            }
            return elem[name];
          },
          propHooks: {
            tabIndex: {
              get: function(elem) {
                var tabindex = jQuery2.find.attr(elem, "tabindex");
                if (tabindex) {
                  return parseInt(tabindex, 10);
                }
                if (rfocusable.test(elem.nodeName) || rclickable.test(elem.nodeName) && elem.href) {
                  return 0;
                }
                return -1;
              }
            }
          },
          propFix: {
            "for": "htmlFor",
            "class": "className"
          }
        });
        if (!support.optSelected) {
          jQuery2.propHooks.selected = {
            get: function(elem) {
              var parent = elem.parentNode;
              if (parent && parent.parentNode) {
                parent.parentNode.selectedIndex;
              }
              return null;
            },
            set: function(elem) {
              var parent = elem.parentNode;
              if (parent) {
                parent.selectedIndex;
                if (parent.parentNode) {
                  parent.parentNode.selectedIndex;
                }
              }
            }
          };
        }
        jQuery2.each([
          "tabIndex",
          "readOnly",
          "maxLength",
          "cellSpacing",
          "cellPadding",
          "rowSpan",
          "colSpan",
          "useMap",
          "frameBorder",
          "contentEditable"
        ], function() {
          jQuery2.propFix[this.toLowerCase()] = this;
        });
        function stripAndCollapse(value) {
          var tokens = value.match(rnothtmlwhite) || [];
          return tokens.join(" ");
        }
        function getClass(elem) {
          return elem.getAttribute && elem.getAttribute("class") || "";
        }
        function classesToArray(value) {
          if (Array.isArray(value)) {
            return value;
          }
          if (typeof value === "string") {
            return value.match(rnothtmlwhite) || [];
          }
          return [];
        }
        jQuery2.fn.extend({
          addClass: function(value) {
            var classNames, cur, curValue, className, i, finalValue;
            if (isFunction(value)) {
              return this.each(function(j) {
                jQuery2(this).addClass(value.call(this, j, getClass(this)));
              });
            }
            classNames = classesToArray(value);
            if (classNames.length) {
              return this.each(function() {
                curValue = getClass(this);
                cur = this.nodeType === 1 && " " + stripAndCollapse(curValue) + " ";
                if (cur) {
                  for (i = 0; i < classNames.length; i++) {
                    className = classNames[i];
                    if (cur.indexOf(" " + className + " ") < 0) {
                      cur += className + " ";
                    }
                  }
                  finalValue = stripAndCollapse(cur);
                  if (curValue !== finalValue) {
                    this.setAttribute("class", finalValue);
                  }
                }
              });
            }
            return this;
          },
          removeClass: function(value) {
            var classNames, cur, curValue, className, i, finalValue;
            if (isFunction(value)) {
              return this.each(function(j) {
                jQuery2(this).removeClass(value.call(this, j, getClass(this)));
              });
            }
            if (!arguments.length) {
              return this.attr("class", "");
            }
            classNames = classesToArray(value);
            if (classNames.length) {
              return this.each(function() {
                curValue = getClass(this);
                cur = this.nodeType === 1 && " " + stripAndCollapse(curValue) + " ";
                if (cur) {
                  for (i = 0; i < classNames.length; i++) {
                    className = classNames[i];
                    while (cur.indexOf(" " + className + " ") > -1) {
                      cur = cur.replace(" " + className + " ", " ");
                    }
                  }
                  finalValue = stripAndCollapse(cur);
                  if (curValue !== finalValue) {
                    this.setAttribute("class", finalValue);
                  }
                }
              });
            }
            return this;
          },
          toggleClass: function(value, stateVal) {
            var classNames, className, i, self, type = typeof value, isValidValue = type === "string" || Array.isArray(value);
            if (isFunction(value)) {
              return this.each(function(i2) {
                jQuery2(this).toggleClass(
                  value.call(this, i2, getClass(this), stateVal),
                  stateVal
                );
              });
            }
            if (typeof stateVal === "boolean" && isValidValue) {
              return stateVal ? this.addClass(value) : this.removeClass(value);
            }
            classNames = classesToArray(value);
            return this.each(function() {
              if (isValidValue) {
                self = jQuery2(this);
                for (i = 0; i < classNames.length; i++) {
                  className = classNames[i];
                  if (self.hasClass(className)) {
                    self.removeClass(className);
                  } else {
                    self.addClass(className);
                  }
                }
              } else if (value === void 0 || type === "boolean") {
                className = getClass(this);
                if (className) {
                  dataPriv.set(this, "__className__", className);
                }
                if (this.setAttribute) {
                  this.setAttribute(
                    "class",
                    className || value === false ? "" : dataPriv.get(this, "__className__") || ""
                  );
                }
              }
            });
          },
          hasClass: function(selector) {
            var className, elem, i = 0;
            className = " " + selector + " ";
            while (elem = this[i++]) {
              if (elem.nodeType === 1 && (" " + stripAndCollapse(getClass(elem)) + " ").indexOf(className) > -1) {
                return true;
              }
            }
            return false;
          }
        });
        var rreturn = /\r/g;
        jQuery2.fn.extend({
          val: function(value) {
            var hooks, ret, valueIsFunction, elem = this[0];
            if (!arguments.length) {
              if (elem) {
                hooks = jQuery2.valHooks[elem.type] || jQuery2.valHooks[elem.nodeName.toLowerCase()];
                if (hooks && "get" in hooks && (ret = hooks.get(elem, "value")) !== void 0) {
                  return ret;
                }
                ret = elem.value;
                if (typeof ret === "string") {
                  return ret.replace(rreturn, "");
                }
                return ret == null ? "" : ret;
              }
              return;
            }
            valueIsFunction = isFunction(value);
            return this.each(function(i) {
              var val;
              if (this.nodeType !== 1) {
                return;
              }
              if (valueIsFunction) {
                val = value.call(this, i, jQuery2(this).val());
              } else {
                val = value;
              }
              if (val == null) {
                val = "";
              } else if (typeof val === "number") {
                val += "";
              } else if (Array.isArray(val)) {
                val = jQuery2.map(val, function(value2) {
                  return value2 == null ? "" : value2 + "";
                });
              }
              hooks = jQuery2.valHooks[this.type] || jQuery2.valHooks[this.nodeName.toLowerCase()];
              if (!hooks || !("set" in hooks) || hooks.set(this, val, "value") === void 0) {
                this.value = val;
              }
            });
          }
        });
        jQuery2.extend({
          valHooks: {
            option: {
              get: function(elem) {
                var val = jQuery2.find.attr(elem, "value");
                return val != null ? val : (
                  // Support: IE <=10 - 11 only
                  // option.text throws exceptions (trac-14686, trac-14858)
                  // Strip and collapse whitespace
                  // https://html.spec.whatwg.org/#strip-and-collapse-whitespace
                  stripAndCollapse(jQuery2.text(elem))
                );
              }
            },
            select: {
              get: function(elem) {
                var value, option, i, options = elem.options, index = elem.selectedIndex, one = elem.type === "select-one", values = one ? null : [], max = one ? index + 1 : options.length;
                if (index < 0) {
                  i = max;
                } else {
                  i = one ? index : 0;
                }
                for (; i < max; i++) {
                  option = options[i];
                  if ((option.selected || i === index) && // Don't return options that are disabled or in a disabled optgroup
                  !option.disabled && (!option.parentNode.disabled || !nodeName(option.parentNode, "optgroup"))) {
                    value = jQuery2(option).val();
                    if (one) {
                      return value;
                    }
                    values.push(value);
                  }
                }
                return values;
              },
              set: function(elem, value) {
                var optionSet, option, options = elem.options, values = jQuery2.makeArray(value), i = options.length;
                while (i--) {
                  option = options[i];
                  if (option.selected = jQuery2.inArray(jQuery2.valHooks.option.get(option), values) > -1) {
                    optionSet = true;
                  }
                }
                if (!optionSet) {
                  elem.selectedIndex = -1;
                }
                return values;
              }
            }
          }
        });
        jQuery2.each(["radio", "checkbox"], function() {
          jQuery2.valHooks[this] = {
            set: function(elem, value) {
              if (Array.isArray(value)) {
                return elem.checked = jQuery2.inArray(jQuery2(elem).val(), value) > -1;
              }
            }
          };
          if (!support.checkOn) {
            jQuery2.valHooks[this].get = function(elem) {
              return elem.getAttribute("value") === null ? "on" : elem.value;
            };
          }
        });
        var location = window2.location;
        var nonce = { guid: Date.now() };
        var rquery = /\?/;
        jQuery2.parseXML = function(data) {
          var xml, parserErrorElem;
          if (!data || typeof data !== "string") {
            return null;
          }
          try {
            xml = new window2.DOMParser().parseFromString(data, "text/xml");
          } catch (e) {
          }
          parserErrorElem = xml && xml.getElementsByTagName("parsererror")[0];
          if (!xml || parserErrorElem) {
            jQuery2.error("Invalid XML: " + (parserErrorElem ? jQuery2.map(parserErrorElem.childNodes, function(el) {
              return el.textContent;
            }).join("\n") : data));
          }
          return xml;
        };
        var rfocusMorph = /^(?:focusinfocus|focusoutblur)$/, stopPropagationCallback = function(e) {
          e.stopPropagation();
        };
        jQuery2.extend(jQuery2.event, {
          trigger: function(event, data, elem, onlyHandlers) {
            var i, cur, tmp, bubbleType, ontype, handle, special, lastElement, eventPath = [elem || document], type = hasOwn.call(event, "type") ? event.type : event, namespaces = hasOwn.call(event, "namespace") ? event.namespace.split(".") : [];
            cur = lastElement = tmp = elem = elem || document;
            if (elem.nodeType === 3 || elem.nodeType === 8) {
              return;
            }
            if (rfocusMorph.test(type + jQuery2.event.triggered)) {
              return;
            }
            if (type.indexOf(".") > -1) {
              namespaces = type.split(".");
              type = namespaces.shift();
              namespaces.sort();
            }
            ontype = type.indexOf(":") < 0 && "on" + type;
            event = event[jQuery2.expando] ? event : new jQuery2.Event(type, typeof event === "object" && event);
            event.isTrigger = onlyHandlers ? 2 : 3;
            event.namespace = namespaces.join(".");
            event.rnamespace = event.namespace ? new RegExp("(^|\\.)" + namespaces.join("\\.(?:.*\\.|)") + "(\\.|$)") : null;
            event.result = void 0;
            if (!event.target) {
              event.target = elem;
            }
            data = data == null ? [event] : jQuery2.makeArray(data, [event]);
            special = jQuery2.event.special[type] || {};
            if (!onlyHandlers && special.trigger && special.trigger.apply(elem, data) === false) {
              return;
            }
            if (!onlyHandlers && !special.noBubble && !isWindow(elem)) {
              bubbleType = special.delegateType || type;
              if (!rfocusMorph.test(bubbleType + type)) {
                cur = cur.parentNode;
              }
              for (; cur; cur = cur.parentNode) {
                eventPath.push(cur);
                tmp = cur;
              }
              if (tmp === (elem.ownerDocument || document)) {
                eventPath.push(tmp.defaultView || tmp.parentWindow || window2);
              }
            }
            i = 0;
            while ((cur = eventPath[i++]) && !event.isPropagationStopped()) {
              lastElement = cur;
              event.type = i > 1 ? bubbleType : special.bindType || type;
              handle = (dataPriv.get(cur, "events") || /* @__PURE__ */ Object.create(null))[event.type] && dataPriv.get(cur, "handle");
              if (handle) {
                handle.apply(cur, data);
              }
              handle = ontype && cur[ontype];
              if (handle && handle.apply && acceptData(cur)) {
                event.result = handle.apply(cur, data);
                if (event.result === false) {
                  event.preventDefault();
                }
              }
            }
            event.type = type;
            if (!onlyHandlers && !event.isDefaultPrevented()) {
              if ((!special._default || special._default.apply(eventPath.pop(), data) === false) && acceptData(elem)) {
                if (ontype && isFunction(elem[type]) && !isWindow(elem)) {
                  tmp = elem[ontype];
                  if (tmp) {
                    elem[ontype] = null;
                  }
                  jQuery2.event.triggered = type;
                  if (event.isPropagationStopped()) {
                    lastElement.addEventListener(type, stopPropagationCallback);
                  }
                  elem[type]();
                  if (event.isPropagationStopped()) {
                    lastElement.removeEventListener(type, stopPropagationCallback);
                  }
                  jQuery2.event.triggered = void 0;
                  if (tmp) {
                    elem[ontype] = tmp;
                  }
                }
              }
            }
            return event.result;
          },
          // Piggyback on a donor event to simulate a different one
          // Used only for `focus(in | out)` events
          simulate: function(type, elem, event) {
            var e = jQuery2.extend(
              new jQuery2.Event(),
              event,
              {
                type,
                isSimulated: true
              }
            );
            jQuery2.event.trigger(e, null, elem);
          }
        });
        jQuery2.fn.extend({
          trigger: function(type, data) {
            return this.each(function() {
              jQuery2.event.trigger(type, data, this);
            });
          },
          triggerHandler: function(type, data) {
            var elem = this[0];
            if (elem) {
              return jQuery2.event.trigger(type, data, elem, true);
            }
          }
        });
        var rbracket = /\[\]$/, rCRLF = /\r?\n/g, rsubmitterTypes = /^(?:submit|button|image|reset|file)$/i, rsubmittable = /^(?:input|select|textarea|keygen)/i;
        function buildParams(prefix, obj, traditional, add) {
          var name;
          if (Array.isArray(obj)) {
            jQuery2.each(obj, function(i, v) {
              if (traditional || rbracket.test(prefix)) {
                add(prefix, v);
              } else {
                buildParams(
                  prefix + "[" + (typeof v === "object" && v != null ? i : "") + "]",
                  v,
                  traditional,
                  add
                );
              }
            });
          } else if (!traditional && toType(obj) === "object") {
            for (name in obj) {
              buildParams(prefix + "[" + name + "]", obj[name], traditional, add);
            }
          } else {
            add(prefix, obj);
          }
        }
        jQuery2.param = function(a, traditional) {
          var prefix, s = [], add = function(key, valueOrFunction) {
            var value = isFunction(valueOrFunction) ? valueOrFunction() : valueOrFunction;
            s[s.length] = encodeURIComponent(key) + "=" + encodeURIComponent(value == null ? "" : value);
          };
          if (a == null) {
            return "";
          }
          if (Array.isArray(a) || a.jquery && !jQuery2.isPlainObject(a)) {
            jQuery2.each(a, function() {
              add(this.name, this.value);
            });
          } else {
            for (prefix in a) {
              buildParams(prefix, a[prefix], traditional, add);
            }
          }
          return s.join("&");
        };
        jQuery2.fn.extend({
          serialize: function() {
            return jQuery2.param(this.serializeArray());
          },
          serializeArray: function() {
            return this.map(function() {
              var elements = jQuery2.prop(this, "elements");
              return elements ? jQuery2.makeArray(elements) : this;
            }).filter(function() {
              var type = this.type;
              return this.name && !jQuery2(this).is(":disabled") && rsubmittable.test(this.nodeName) && !rsubmitterTypes.test(type) && (this.checked || !rcheckableType.test(type));
            }).map(function(_i, elem) {
              var val = jQuery2(this).val();
              if (val == null) {
                return null;
              }
              if (Array.isArray(val)) {
                return jQuery2.map(val, function(val2) {
                  return { name: elem.name, value: val2.replace(rCRLF, "\r\n") };
                });
              }
              return { name: elem.name, value: val.replace(rCRLF, "\r\n") };
            }).get();
          }
        });
        var r20 = /%20/g, rhash = /#.*$/, rantiCache = /([?&])_=[^&]*/, rheaders = /^(.*?):[ \t]*([^\r\n]*)$/mg, rlocalProtocol = /^(?:about|app|app-storage|.+-extension|file|res|widget):$/, rnoContent = /^(?:GET|HEAD)$/, rprotocol = /^\/\//, prefilters = {}, transports = {}, allTypes = "*/".concat("*"), originAnchor = document.createElement("a");
        originAnchor.href = location.href;
        function addToPrefiltersOrTransports(structure) {
          return function(dataTypeExpression, func) {
            if (typeof dataTypeExpression !== "string") {
              func = dataTypeExpression;
              dataTypeExpression = "*";
            }
            var dataType, i = 0, dataTypes = dataTypeExpression.toLowerCase().match(rnothtmlwhite) || [];
            if (isFunction(func)) {
              while (dataType = dataTypes[i++]) {
                if (dataType[0] === "+") {
                  dataType = dataType.slice(1) || "*";
                  (structure[dataType] = structure[dataType] || []).unshift(func);
                } else {
                  (structure[dataType] = structure[dataType] || []).push(func);
                }
              }
            }
          };
        }
        function inspectPrefiltersOrTransports(structure, options, originalOptions, jqXHR) {
          var inspected = {}, seekingTransport = structure === transports;
          function inspect(dataType) {
            var selected;
            inspected[dataType] = true;
            jQuery2.each(structure[dataType] || [], function(_, prefilterOrFactory) {
              var dataTypeOrTransport = prefilterOrFactory(options, originalOptions, jqXHR);
              if (typeof dataTypeOrTransport === "string" && !seekingTransport && !inspected[dataTypeOrTransport]) {
                options.dataTypes.unshift(dataTypeOrTransport);
                inspect(dataTypeOrTransport);
                return false;
              } else if (seekingTransport) {
                return !(selected = dataTypeOrTransport);
              }
            });
            return selected;
          }
          return inspect(options.dataTypes[0]) || !inspected["*"] && inspect("*");
        }
        function ajaxExtend(target, src) {
          var key, deep, flatOptions = jQuery2.ajaxSettings.flatOptions || {};
          for (key in src) {
            if (src[key] !== void 0) {
              (flatOptions[key] ? target : deep || (deep = {}))[key] = src[key];
            }
          }
          if (deep) {
            jQuery2.extend(true, target, deep);
          }
          return target;
        }
        function ajaxHandleResponses(s, jqXHR, responses) {
          var ct, type, finalDataType, firstDataType, contents = s.contents, dataTypes = s.dataTypes;
          while (dataTypes[0] === "*") {
            dataTypes.shift();
            if (ct === void 0) {
              ct = s.mimeType || jqXHR.getResponseHeader("Content-Type");
            }
          }
          if (ct) {
            for (type in contents) {
              if (contents[type] && contents[type].test(ct)) {
                dataTypes.unshift(type);
                break;
              }
            }
          }
          if (dataTypes[0] in responses) {
            finalDataType = dataTypes[0];
          } else {
            for (type in responses) {
              if (!dataTypes[0] || s.converters[type + " " + dataTypes[0]]) {
                finalDataType = type;
                break;
              }
              if (!firstDataType) {
                firstDataType = type;
              }
            }
            finalDataType = finalDataType || firstDataType;
          }
          if (finalDataType) {
            if (finalDataType !== dataTypes[0]) {
              dataTypes.unshift(finalDataType);
            }
            return responses[finalDataType];
          }
        }
        function ajaxConvert(s, response, jqXHR, isSuccess) {
          var conv2, current, conv, tmp, prev, converters = {}, dataTypes = s.dataTypes.slice();
          if (dataTypes[1]) {
            for (conv in s.converters) {
              converters[conv.toLowerCase()] = s.converters[conv];
            }
          }
          current = dataTypes.shift();
          while (current) {
            if (s.responseFields[current]) {
              jqXHR[s.responseFields[current]] = response;
            }
            if (!prev && isSuccess && s.dataFilter) {
              response = s.dataFilter(response, s.dataType);
            }
            prev = current;
            current = dataTypes.shift();
            if (current) {
              if (current === "*") {
                current = prev;
              } else if (prev !== "*" && prev !== current) {
                conv = converters[prev + " " + current] || converters["* " + current];
                if (!conv) {
                  for (conv2 in converters) {
                    tmp = conv2.split(" ");
                    if (tmp[1] === current) {
                      conv = converters[prev + " " + tmp[0]] || converters["* " + tmp[0]];
                      if (conv) {
                        if (conv === true) {
                          conv = converters[conv2];
                        } else if (converters[conv2] !== true) {
                          current = tmp[0];
                          dataTypes.unshift(tmp[1]);
                        }
                        break;
                      }
                    }
                  }
                }
                if (conv !== true) {
                  if (conv && s.throws) {
                    response = conv(response);
                  } else {
                    try {
                      response = conv(response);
                    } catch (e) {
                      return {
                        state: "parsererror",
                        error: conv ? e : "No conversion from " + prev + " to " + current
                      };
                    }
                  }
                }
              }
            }
          }
          return { state: "success", data: response };
        }
        jQuery2.extend({
          // Counter for holding the number of active queries
          active: 0,
          // Last-Modified header cache for next request
          lastModified: {},
          etag: {},
          ajaxSettings: {
            url: location.href,
            type: "GET",
            isLocal: rlocalProtocol.test(location.protocol),
            global: true,
            processData: true,
            async: true,
            contentType: "application/x-www-form-urlencoded; charset=UTF-8",
            /*
            timeout: 0,
            data: null,
            dataType: null,
            username: null,
            password: null,
            cache: null,
            throws: false,
            traditional: false,
            headers: {},
            */
            accepts: {
              "*": allTypes,
              text: "text/plain",
              html: "text/html",
              xml: "application/xml, text/xml",
              json: "application/json, text/javascript"
            },
            contents: {
              xml: /\bxml\b/,
              html: /\bhtml/,
              json: /\bjson\b/
            },
            responseFields: {
              xml: "responseXML",
              text: "responseText",
              json: "responseJSON"
            },
            // Data converters
            // Keys separate source (or catchall "*") and destination types with a single space
            converters: {
              // Convert anything to text
              "* text": String,
              // Text to html (true = no transformation)
              "text html": true,
              // Evaluate text as a json expression
              "text json": JSON.parse,
              // Parse text as xml
              "text xml": jQuery2.parseXML
            },
            // For options that shouldn't be deep extended:
            // you can add your own custom options here if
            // and when you create one that shouldn't be
            // deep extended (see ajaxExtend)
            flatOptions: {
              url: true,
              context: true
            }
          },
          // Creates a full fledged settings object into target
          // with both ajaxSettings and settings fields.
          // If target is omitted, writes into ajaxSettings.
          ajaxSetup: function(target, settings) {
            return settings ? (
              // Building a settings object
              ajaxExtend(ajaxExtend(target, jQuery2.ajaxSettings), settings)
            ) : (
              // Extending ajaxSettings
              ajaxExtend(jQuery2.ajaxSettings, target)
            );
          },
          ajaxPrefilter: addToPrefiltersOrTransports(prefilters),
          ajaxTransport: addToPrefiltersOrTransports(transports),
          // Main method
          ajax: function(url, options) {
            if (typeof url === "object") {
              options = url;
              url = void 0;
            }
            options = options || {};
            var transport, cacheURL, responseHeadersString, responseHeaders, timeoutTimer, urlAnchor, completed2, fireGlobals, i, uncached, s = jQuery2.ajaxSetup({}, options), callbackContext = s.context || s, globalEventContext = s.context && (callbackContext.nodeType || callbackContext.jquery) ? jQuery2(callbackContext) : jQuery2.event, deferred = jQuery2.Deferred(), completeDeferred = jQuery2.Callbacks("once memory"), statusCode = s.statusCode || {}, requestHeaders = {}, requestHeadersNames = {}, strAbort = "canceled", jqXHR = {
              readyState: 0,
              // Builds headers hashtable if needed
              getResponseHeader: function(key) {
                var match;
                if (completed2) {
                  if (!responseHeaders) {
                    responseHeaders = {};
                    while (match = rheaders.exec(responseHeadersString)) {
                      responseHeaders[match[1].toLowerCase() + " "] = (responseHeaders[match[1].toLowerCase() + " "] || []).concat(match[2]);
                    }
                  }
                  match = responseHeaders[key.toLowerCase() + " "];
                }
                return match == null ? null : match.join(", ");
              },
              // Raw string
              getAllResponseHeaders: function() {
                return completed2 ? responseHeadersString : null;
              },
              // Caches the header
              setRequestHeader: function(name, value) {
                if (completed2 == null) {
                  name = requestHeadersNames[name.toLowerCase()] = requestHeadersNames[name.toLowerCase()] || name;
                  requestHeaders[name] = value;
                }
                return this;
              },
              // Overrides response content-type header
              overrideMimeType: function(type) {
                if (completed2 == null) {
                  s.mimeType = type;
                }
                return this;
              },
              // Status-dependent callbacks
              statusCode: function(map) {
                var code;
                if (map) {
                  if (completed2) {
                    jqXHR.always(map[jqXHR.status]);
                  } else {
                    for (code in map) {
                      statusCode[code] = [statusCode[code], map[code]];
                    }
                  }
                }
                return this;
              },
              // Cancel the request
              abort: function(statusText) {
                var finalText = statusText || strAbort;
                if (transport) {
                  transport.abort(finalText);
                }
                done(0, finalText);
                return this;
              }
            };
            deferred.promise(jqXHR);
            s.url = ((url || s.url || location.href) + "").replace(rprotocol, location.protocol + "//");
            s.type = options.method || options.type || s.method || s.type;
            s.dataTypes = (s.dataType || "*").toLowerCase().match(rnothtmlwhite) || [""];
            if (s.crossDomain == null) {
              urlAnchor = document.createElement("a");
              try {
                urlAnchor.href = s.url;
                urlAnchor.href = urlAnchor.href;
                s.crossDomain = originAnchor.protocol + "//" + originAnchor.host !== urlAnchor.protocol + "//" + urlAnchor.host;
              } catch (e) {
                s.crossDomain = true;
              }
            }
            if (s.data && s.processData && typeof s.data !== "string") {
              s.data = jQuery2.param(s.data, s.traditional);
            }
            inspectPrefiltersOrTransports(prefilters, s, options, jqXHR);
            if (completed2) {
              return jqXHR;
            }
            fireGlobals = jQuery2.event && s.global;
            if (fireGlobals && jQuery2.active++ === 0) {
              jQuery2.event.trigger("ajaxStart");
            }
            s.type = s.type.toUpperCase();
            s.hasContent = !rnoContent.test(s.type);
            cacheURL = s.url.replace(rhash, "");
            if (!s.hasContent) {
              uncached = s.url.slice(cacheURL.length);
              if (s.data && (s.processData || typeof s.data === "string")) {
                cacheURL += (rquery.test(cacheURL) ? "&" : "?") + s.data;
                delete s.data;
              }
              if (s.cache === false) {
                cacheURL = cacheURL.replace(rantiCache, "$1");
                uncached = (rquery.test(cacheURL) ? "&" : "?") + "_=" + nonce.guid++ + uncached;
              }
              s.url = cacheURL + uncached;
            } else if (s.data && s.processData && (s.contentType || "").indexOf("application/x-www-form-urlencoded") === 0) {
              s.data = s.data.replace(r20, "+");
            }
            if (s.ifModified) {
              if (jQuery2.lastModified[cacheURL]) {
                jqXHR.setRequestHeader("If-Modified-Since", jQuery2.lastModified[cacheURL]);
              }
              if (jQuery2.etag[cacheURL]) {
                jqXHR.setRequestHeader("If-None-Match", jQuery2.etag[cacheURL]);
              }
            }
            if (s.data && s.hasContent && s.contentType !== false || options.contentType) {
              jqXHR.setRequestHeader("Content-Type", s.contentType);
            }
            jqXHR.setRequestHeader(
              "Accept",
              s.dataTypes[0] && s.accepts[s.dataTypes[0]] ? s.accepts[s.dataTypes[0]] + (s.dataTypes[0] !== "*" ? ", " + allTypes + "; q=0.01" : "") : s.accepts["*"]
            );
            for (i in s.headers) {
              jqXHR.setRequestHeader(i, s.headers[i]);
            }
            if (s.beforeSend && (s.beforeSend.call(callbackContext, jqXHR, s) === false || completed2)) {
              return jqXHR.abort();
            }
            strAbort = "abort";
            completeDeferred.add(s.complete);
            jqXHR.done(s.success);
            jqXHR.fail(s.error);
            transport = inspectPrefiltersOrTransports(transports, s, options, jqXHR);
            if (!transport) {
              done(-1, "No Transport");
            } else {
              jqXHR.readyState = 1;
              if (fireGlobals) {
                globalEventContext.trigger("ajaxSend", [jqXHR, s]);
              }
              if (completed2) {
                return jqXHR;
              }
              if (s.async && s.timeout > 0) {
                timeoutTimer = window2.setTimeout(function() {
                  jqXHR.abort("timeout");
                }, s.timeout);
              }
              try {
                completed2 = false;
                transport.send(requestHeaders, done);
              } catch (e) {
                if (completed2) {
                  throw e;
                }
                done(-1, e);
              }
            }
            function done(status, nativeStatusText, responses, headers) {
              var isSuccess, success, error, response, modified, statusText = nativeStatusText;
              if (completed2) {
                return;
              }
              completed2 = true;
              if (timeoutTimer) {
                window2.clearTimeout(timeoutTimer);
              }
              transport = void 0;
              responseHeadersString = headers || "";
              jqXHR.readyState = status > 0 ? 4 : 0;
              isSuccess = status >= 200 && status < 300 || status === 304;
              if (responses) {
                response = ajaxHandleResponses(s, jqXHR, responses);
              }
              if (!isSuccess && jQuery2.inArray("script", s.dataTypes) > -1 && jQuery2.inArray("json", s.dataTypes) < 0) {
                s.converters["text script"] = function() {
                };
              }
              response = ajaxConvert(s, response, jqXHR, isSuccess);
              if (isSuccess) {
                if (s.ifModified) {
                  modified = jqXHR.getResponseHeader("Last-Modified");
                  if (modified) {
                    jQuery2.lastModified[cacheURL] = modified;
                  }
                  modified = jqXHR.getResponseHeader("etag");
                  if (modified) {
                    jQuery2.etag[cacheURL] = modified;
                  }
                }
                if (status === 204 || s.type === "HEAD") {
                  statusText = "nocontent";
                } else if (status === 304) {
                  statusText = "notmodified";
                } else {
                  statusText = response.state;
                  success = response.data;
                  error = response.error;
                  isSuccess = !error;
                }
              } else {
                error = statusText;
                if (status || !statusText) {
                  statusText = "error";
                  if (status < 0) {
                    status = 0;
                  }
                }
              }
              jqXHR.status = status;
              jqXHR.statusText = (nativeStatusText || statusText) + "";
              if (isSuccess) {
                deferred.resolveWith(callbackContext, [success, statusText, jqXHR]);
              } else {
                deferred.rejectWith(callbackContext, [jqXHR, statusText, error]);
              }
              jqXHR.statusCode(statusCode);
              statusCode = void 0;
              if (fireGlobals) {
                globalEventContext.trigger(
                  isSuccess ? "ajaxSuccess" : "ajaxError",
                  [jqXHR, s, isSuccess ? success : error]
                );
              }
              completeDeferred.fireWith(callbackContext, [jqXHR, statusText]);
              if (fireGlobals) {
                globalEventContext.trigger("ajaxComplete", [jqXHR, s]);
                if (!--jQuery2.active) {
                  jQuery2.event.trigger("ajaxStop");
                }
              }
            }
            return jqXHR;
          },
          getJSON: function(url, data, callback) {
            return jQuery2.get(url, data, callback, "json");
          },
          getScript: function(url, callback) {
            return jQuery2.get(url, void 0, callback, "script");
          }
        });
        jQuery2.each(["get", "post"], function(_i, method) {
          jQuery2[method] = function(url, data, callback, type) {
            if (isFunction(data)) {
              type = type || callback;
              callback = data;
              data = void 0;
            }
            return jQuery2.ajax(jQuery2.extend({
              url,
              type: method,
              dataType: type,
              data,
              success: callback
            }, jQuery2.isPlainObject(url) && url));
          };
        });
        jQuery2.ajaxPrefilter(function(s) {
          var i;
          for (i in s.headers) {
            if (i.toLowerCase() === "content-type") {
              s.contentType = s.headers[i] || "";
            }
          }
        });
        jQuery2._evalUrl = function(url, options, doc) {
          return jQuery2.ajax({
            url,
            // Make this explicit, since user can override this through ajaxSetup (trac-11264)
            type: "GET",
            dataType: "script",
            cache: true,
            async: false,
            global: false,
            // Only evaluate the response if it is successful (gh-4126)
            // dataFilter is not invoked for failure responses, so using it instead
            // of the default converter is kludgy but it works.
            converters: {
              "text script": function() {
              }
            },
            dataFilter: function(response) {
              jQuery2.globalEval(response, options, doc);
            }
          });
        };
        jQuery2.fn.extend({
          wrapAll: function(html) {
            var wrap;
            if (this[0]) {
              if (isFunction(html)) {
                html = html.call(this[0]);
              }
              wrap = jQuery2(html, this[0].ownerDocument).eq(0).clone(true);
              if (this[0].parentNode) {
                wrap.insertBefore(this[0]);
              }
              wrap.map(function() {
                var elem = this;
                while (elem.firstElementChild) {
                  elem = elem.firstElementChild;
                }
                return elem;
              }).append(this);
            }
            return this;
          },
          wrapInner: function(html) {
            if (isFunction(html)) {
              return this.each(function(i) {
                jQuery2(this).wrapInner(html.call(this, i));
              });
            }
            return this.each(function() {
              var self = jQuery2(this), contents = self.contents();
              if (contents.length) {
                contents.wrapAll(html);
              } else {
                self.append(html);
              }
            });
          },
          wrap: function(html) {
            var htmlIsFunction = isFunction(html);
            return this.each(function(i) {
              jQuery2(this).wrapAll(htmlIsFunction ? html.call(this, i) : html);
            });
          },
          unwrap: function(selector) {
            this.parent(selector).not("body").each(function() {
              jQuery2(this).replaceWith(this.childNodes);
            });
            return this;
          }
        });
        jQuery2.expr.pseudos.hidden = function(elem) {
          return !jQuery2.expr.pseudos.visible(elem);
        };
        jQuery2.expr.pseudos.visible = function(elem) {
          return !!(elem.offsetWidth || elem.offsetHeight || elem.getClientRects().length);
        };
        jQuery2.ajaxSettings.xhr = function() {
          try {
            return new window2.XMLHttpRequest();
          } catch (e) {
          }
        };
        var xhrSuccessStatus = {
          // File protocol always yields status code 0, assume 200
          0: 200,
          // Support: IE <=9 only
          // trac-1450: sometimes IE returns 1223 when it should be 204
          1223: 204
        }, xhrSupported = jQuery2.ajaxSettings.xhr();
        support.cors = !!xhrSupported && "withCredentials" in xhrSupported;
        support.ajax = xhrSupported = !!xhrSupported;
        jQuery2.ajaxTransport(function(options) {
          var callback, errorCallback;
          if (support.cors || xhrSupported && !options.crossDomain) {
            return {
              send: function(headers, complete) {
                var i, xhr = options.xhr();
                xhr.open(
                  options.type,
                  options.url,
                  options.async,
                  options.username,
                  options.password
                );
                if (options.xhrFields) {
                  for (i in options.xhrFields) {
                    xhr[i] = options.xhrFields[i];
                  }
                }
                if (options.mimeType && xhr.overrideMimeType) {
                  xhr.overrideMimeType(options.mimeType);
                }
                if (!options.crossDomain && !headers["X-Requested-With"]) {
                  headers["X-Requested-With"] = "XMLHttpRequest";
                }
                for (i in headers) {
                  xhr.setRequestHeader(i, headers[i]);
                }
                callback = function(type) {
                  return function() {
                    if (callback) {
                      callback = errorCallback = xhr.onload = xhr.onerror = xhr.onabort = xhr.ontimeout = xhr.onreadystatechange = null;
                      if (type === "abort") {
                        xhr.abort();
                      } else if (type === "error") {
                        if (typeof xhr.status !== "number") {
                          complete(0, "error");
                        } else {
                          complete(
                            // File: protocol always yields status 0; see trac-8605, trac-14207
                            xhr.status,
                            xhr.statusText
                          );
                        }
                      } else {
                        complete(
                          xhrSuccessStatus[xhr.status] || xhr.status,
                          xhr.statusText,
                          // Support: IE <=9 only
                          // IE9 has no XHR2 but throws on binary (trac-11426)
                          // For XHR2 non-text, let the caller handle it (gh-2498)
                          (xhr.responseType || "text") !== "text" || typeof xhr.responseText !== "string" ? { binary: xhr.response } : { text: xhr.responseText },
                          xhr.getAllResponseHeaders()
                        );
                      }
                    }
                  };
                };
                xhr.onload = callback();
                errorCallback = xhr.onerror = xhr.ontimeout = callback("error");
                if (xhr.onabort !== void 0) {
                  xhr.onabort = errorCallback;
                } else {
                  xhr.onreadystatechange = function() {
                    if (xhr.readyState === 4) {
                      window2.setTimeout(function() {
                        if (callback) {
                          errorCallback();
                        }
                      });
                    }
                  };
                }
                callback = callback("abort");
                try {
                  xhr.send(options.hasContent && options.data || null);
                } catch (e) {
                  if (callback) {
                    throw e;
                  }
                }
              },
              abort: function() {
                if (callback) {
                  callback();
                }
              }
            };
          }
        });
        jQuery2.ajaxPrefilter(function(s) {
          if (s.crossDomain) {
            s.contents.script = false;
          }
        });
        jQuery2.ajaxSetup({
          accepts: {
            script: "text/javascript, application/javascript, application/ecmascript, application/x-ecmascript"
          },
          contents: {
            script: /\b(?:java|ecma)script\b/
          },
          converters: {
            "text script": function(text) {
              jQuery2.globalEval(text);
              return text;
            }
          }
        });
        jQuery2.ajaxPrefilter("script", function(s) {
          if (s.cache === void 0) {
            s.cache = false;
          }
          if (s.crossDomain) {
            s.type = "GET";
          }
        });
        jQuery2.ajaxTransport("script", function(s) {
          if (s.crossDomain || s.scriptAttrs) {
            var script, callback;
            return {
              send: function(_, complete) {
                script = jQuery2("<script>").attr(s.scriptAttrs || {}).prop({ charset: s.scriptCharset, src: s.url }).on("load error", callback = function(evt) {
                  script.remove();
                  callback = null;
                  if (evt) {
                    complete(evt.type === "error" ? 404 : 200, evt.type);
                  }
                });
                document.head.appendChild(script[0]);
              },
              abort: function() {
                if (callback) {
                  callback();
                }
              }
            };
          }
        });
        var oldCallbacks = [], rjsonp = /(=)\?(?=&|$)|\?\?/;
        jQuery2.ajaxSetup({
          jsonp: "callback",
          jsonpCallback: function() {
            var callback = oldCallbacks.pop() || jQuery2.expando + "_" + nonce.guid++;
            this[callback] = true;
            return callback;
          }
        });
        jQuery2.ajaxPrefilter("json jsonp", function(s, originalSettings, jqXHR) {
          var callbackName, overwritten, responseContainer, jsonProp = s.jsonp !== false && (rjsonp.test(s.url) ? "url" : typeof s.data === "string" && (s.contentType || "").indexOf("application/x-www-form-urlencoded") === 0 && rjsonp.test(s.data) && "data");
          if (jsonProp || s.dataTypes[0] === "jsonp") {
            callbackName = s.jsonpCallback = isFunction(s.jsonpCallback) ? s.jsonpCallback() : s.jsonpCallback;
            if (jsonProp) {
              s[jsonProp] = s[jsonProp].replace(rjsonp, "$1" + callbackName);
            } else if (s.jsonp !== false) {
              s.url += (rquery.test(s.url) ? "&" : "?") + s.jsonp + "=" + callbackName;
            }
            s.converters["script json"] = function() {
              if (!responseContainer) {
                jQuery2.error(callbackName + " was not called");
              }
              return responseContainer[0];
            };
            s.dataTypes[0] = "json";
            overwritten = window2[callbackName];
            window2[callbackName] = function() {
              responseContainer = arguments;
            };
            jqXHR.always(function() {
              if (overwritten === void 0) {
                jQuery2(window2).removeProp(callbackName);
              } else {
                window2[callbackName] = overwritten;
              }
              if (s[callbackName]) {
                s.jsonpCallback = originalSettings.jsonpCallback;
                oldCallbacks.push(callbackName);
              }
              if (responseContainer && isFunction(overwritten)) {
                overwritten(responseContainer[0]);
              }
              responseContainer = overwritten = void 0;
            });
            return "script";
          }
        });
        support.createHTMLDocument = (function() {
          var body = document.implementation.createHTMLDocument("").body;
          body.innerHTML = "<form></form><form></form>";
          return body.childNodes.length === 2;
        })();
        jQuery2.parseHTML = function(data, context, keepScripts) {
          if (typeof data !== "string") {
            return [];
          }
          if (typeof context === "boolean") {
            keepScripts = context;
            context = false;
          }
          var base, parsed, scripts;
          if (!context) {
            if (support.createHTMLDocument) {
              context = document.implementation.createHTMLDocument("");
              base = context.createElement("base");
              base.href = document.location.href;
              context.head.appendChild(base);
            } else {
              context = document;
            }
          }
          parsed = rsingleTag.exec(data);
          scripts = !keepScripts && [];
          if (parsed) {
            return [context.createElement(parsed[1])];
          }
          parsed = buildFragment([data], context, scripts);
          if (scripts && scripts.length) {
            jQuery2(scripts).remove();
          }
          return jQuery2.merge([], parsed.childNodes);
        };
        jQuery2.fn.load = function(url, params, callback) {
          var selector, type, response, self = this, off = url.indexOf(" ");
          if (off > -1) {
            selector = stripAndCollapse(url.slice(off));
            url = url.slice(0, off);
          }
          if (isFunction(params)) {
            callback = params;
            params = void 0;
          } else if (params && typeof params === "object") {
            type = "POST";
          }
          if (self.length > 0) {
            jQuery2.ajax({
              url,
              // If "type" variable is undefined, then "GET" method will be used.
              // Make value of this field explicit since
              // user can override it through ajaxSetup method
              type: type || "GET",
              dataType: "html",
              data: params
            }).done(function(responseText) {
              response = arguments;
              self.html(selector ? (
                // If a selector was specified, locate the right elements in a dummy div
                // Exclude scripts to avoid IE 'Permission Denied' errors
                jQuery2("<div>").append(jQuery2.parseHTML(responseText)).find(selector)
              ) : (
                // Otherwise use the full result
                responseText
              ));
            }).always(callback && function(jqXHR, status) {
              self.each(function() {
                callback.apply(this, response || [jqXHR.responseText, status, jqXHR]);
              });
            });
          }
          return this;
        };
        jQuery2.expr.pseudos.animated = function(elem) {
          return jQuery2.grep(jQuery2.timers, function(fn) {
            return elem === fn.elem;
          }).length;
        };
        jQuery2.offset = {
          setOffset: function(elem, options, i) {
            var curPosition, curLeft, curCSSTop, curTop, curOffset, curCSSLeft, calculatePosition, position = jQuery2.css(elem, "position"), curElem = jQuery2(elem), props = {};
            if (position === "static") {
              elem.style.position = "relative";
            }
            curOffset = curElem.offset();
            curCSSTop = jQuery2.css(elem, "top");
            curCSSLeft = jQuery2.css(elem, "left");
            calculatePosition = (position === "absolute" || position === "fixed") && (curCSSTop + curCSSLeft).indexOf("auto") > -1;
            if (calculatePosition) {
              curPosition = curElem.position();
              curTop = curPosition.top;
              curLeft = curPosition.left;
            } else {
              curTop = parseFloat(curCSSTop) || 0;
              curLeft = parseFloat(curCSSLeft) || 0;
            }
            if (isFunction(options)) {
              options = options.call(elem, i, jQuery2.extend({}, curOffset));
            }
            if (options.top != null) {
              props.top = options.top - curOffset.top + curTop;
            }
            if (options.left != null) {
              props.left = options.left - curOffset.left + curLeft;
            }
            if ("using" in options) {
              options.using.call(elem, props);
            } else {
              curElem.css(props);
            }
          }
        };
        jQuery2.fn.extend({
          // offset() relates an element's border box to the document origin
          offset: function(options) {
            if (arguments.length) {
              return options === void 0 ? this : this.each(function(i) {
                jQuery2.offset.setOffset(this, options, i);
              });
            }
            var rect, win, elem = this[0];
            if (!elem) {
              return;
            }
            if (!elem.getClientRects().length) {
              return { top: 0, left: 0 };
            }
            rect = elem.getBoundingClientRect();
            win = elem.ownerDocument.defaultView;
            return {
              top: rect.top + win.pageYOffset,
              left: rect.left + win.pageXOffset
            };
          },
          // position() relates an element's margin box to its offset parent's padding box
          // This corresponds to the behavior of CSS absolute positioning
          position: function() {
            if (!this[0]) {
              return;
            }
            var offsetParent, offset, doc, elem = this[0], parentOffset = { top: 0, left: 0 };
            if (jQuery2.css(elem, "position") === "fixed") {
              offset = elem.getBoundingClientRect();
            } else {
              offset = this.offset();
              doc = elem.ownerDocument;
              offsetParent = elem.offsetParent || doc.documentElement;
              while (offsetParent && (offsetParent === doc.body || offsetParent === doc.documentElement) && jQuery2.css(offsetParent, "position") === "static") {
                offsetParent = offsetParent.parentNode;
              }
              if (offsetParent && offsetParent !== elem && offsetParent.nodeType === 1) {
                parentOffset = jQuery2(offsetParent).offset();
                parentOffset.top += jQuery2.css(offsetParent, "borderTopWidth", true);
                parentOffset.left += jQuery2.css(offsetParent, "borderLeftWidth", true);
              }
            }
            return {
              top: offset.top - parentOffset.top - jQuery2.css(elem, "marginTop", true),
              left: offset.left - parentOffset.left - jQuery2.css(elem, "marginLeft", true)
            };
          },
          // This method will return documentElement in the following cases:
          // 1) For the element inside the iframe without offsetParent, this method will return
          //    documentElement of the parent window
          // 2) For the hidden or detached element
          // 3) For body or html element, i.e. in case of the html node - it will return itself
          //
          // but those exceptions were never presented as a real life use-cases
          // and might be considered as more preferable results.
          //
          // This logic, however, is not guaranteed and can change at any point in the future
          offsetParent: function() {
            return this.map(function() {
              var offsetParent = this.offsetParent;
              while (offsetParent && jQuery2.css(offsetParent, "position") === "static") {
                offsetParent = offsetParent.offsetParent;
              }
              return offsetParent || documentElement;
            });
          }
        });
        jQuery2.each({ scrollLeft: "pageXOffset", scrollTop: "pageYOffset" }, function(method, prop) {
          var top = "pageYOffset" === prop;
          jQuery2.fn[method] = function(val) {
            return access(this, function(elem, method2, val2) {
              var win;
              if (isWindow(elem)) {
                win = elem;
              } else if (elem.nodeType === 9) {
                win = elem.defaultView;
              }
              if (val2 === void 0) {
                return win ? win[prop] : elem[method2];
              }
              if (win) {
                win.scrollTo(
                  !top ? val2 : win.pageXOffset,
                  top ? val2 : win.pageYOffset
                );
              } else {
                elem[method2] = val2;
              }
            }, method, val, arguments.length);
          };
        });
        jQuery2.each(["top", "left"], function(_i, prop) {
          jQuery2.cssHooks[prop] = addGetHookIf(
            support.pixelPosition,
            function(elem, computed) {
              if (computed) {
                computed = curCSS(elem, prop);
                return rnumnonpx.test(computed) ? jQuery2(elem).position()[prop] + "px" : computed;
              }
            }
          );
        });
        jQuery2.each({ Height: "height", Width: "width" }, function(name, type) {
          jQuery2.each({
            padding: "inner" + name,
            content: type,
            "": "outer" + name
          }, function(defaultExtra, funcName) {
            jQuery2.fn[funcName] = function(margin, value) {
              var chainable = arguments.length && (defaultExtra || typeof margin !== "boolean"), extra = defaultExtra || (margin === true || value === true ? "margin" : "border");
              return access(this, function(elem, type2, value2) {
                var doc;
                if (isWindow(elem)) {
                  return funcName.indexOf("outer") === 0 ? elem["inner" + name] : elem.document.documentElement["client" + name];
                }
                if (elem.nodeType === 9) {
                  doc = elem.documentElement;
                  return Math.max(
                    elem.body["scroll" + name],
                    doc["scroll" + name],
                    elem.body["offset" + name],
                    doc["offset" + name],
                    doc["client" + name]
                  );
                }
                return value2 === void 0 ? (
                  // Get width or height on the element, requesting but not forcing parseFloat
                  jQuery2.css(elem, type2, extra)
                ) : (
                  // Set width or height on the element
                  jQuery2.style(elem, type2, value2, extra)
                );
              }, type, chainable ? margin : void 0, chainable);
            };
          });
        });
        jQuery2.each([
          "ajaxStart",
          "ajaxStop",
          "ajaxComplete",
          "ajaxError",
          "ajaxSuccess",
          "ajaxSend"
        ], function(_i, type) {
          jQuery2.fn[type] = function(fn) {
            return this.on(type, fn);
          };
        });
        jQuery2.fn.extend({
          bind: function(types, data, fn) {
            return this.on(types, null, data, fn);
          },
          unbind: function(types, fn) {
            return this.off(types, null, fn);
          },
          delegate: function(selector, types, data, fn) {
            return this.on(types, selector, data, fn);
          },
          undelegate: function(selector, types, fn) {
            return arguments.length === 1 ? this.off(selector, "**") : this.off(types, selector || "**", fn);
          },
          hover: function(fnOver, fnOut) {
            return this.on("mouseenter", fnOver).on("mouseleave", fnOut || fnOver);
          }
        });
        jQuery2.each(
          "blur focus focusin focusout resize scroll click dblclick mousedown mouseup mousemove mouseover mouseout mouseenter mouseleave change select submit keydown keypress keyup contextmenu".split(" "),
          function(_i, name) {
            jQuery2.fn[name] = function(data, fn) {
              return arguments.length > 0 ? this.on(name, null, data, fn) : this.trigger(name);
            };
          }
        );
        var rtrim = /^[\s\uFEFF\xA0]+|([^\s\uFEFF\xA0])[\s\uFEFF\xA0]+$/g;
        jQuery2.proxy = function(fn, context) {
          var tmp, args, proxy;
          if (typeof context === "string") {
            tmp = fn[context];
            context = fn;
            fn = tmp;
          }
          if (!isFunction(fn)) {
            return void 0;
          }
          args = slice.call(arguments, 2);
          proxy = function() {
            return fn.apply(context || this, args.concat(slice.call(arguments)));
          };
          proxy.guid = fn.guid = fn.guid || jQuery2.guid++;
          return proxy;
        };
        jQuery2.holdReady = function(hold) {
          if (hold) {
            jQuery2.readyWait++;
          } else {
            jQuery2.ready(true);
          }
        };
        jQuery2.isArray = Array.isArray;
        jQuery2.parseJSON = JSON.parse;
        jQuery2.nodeName = nodeName;
        jQuery2.isFunction = isFunction;
        jQuery2.isWindow = isWindow;
        jQuery2.camelCase = camelCase;
        jQuery2.type = toType;
        jQuery2.now = Date.now;
        jQuery2.isNumeric = function(obj) {
          var type = jQuery2.type(obj);
          return (type === "number" || type === "string") && // parseFloat NaNs numeric-cast false positives ("")
          // ...but misinterprets leading-number strings, particularly hex literals ("0x...")
          // subtraction forces infinities to NaN
          !isNaN(obj - parseFloat(obj));
        };
        jQuery2.trim = function(text) {
          return text == null ? "" : (text + "").replace(rtrim, "$1");
        };
        if (typeof define === "function" && define.amd) {
          define("jquery", [], function() {
            return jQuery2;
          });
        }
        var _jQuery = window2.jQuery, _$ = window2.$;
        jQuery2.noConflict = function(deep) {
          if (window2.$ === jQuery2) {
            window2.$ = _$;
          }
          if (deep && window2.jQuery === jQuery2) {
            window2.jQuery = _jQuery;
          }
          return jQuery2;
        };
        if (typeof noGlobal === "undefined") {
          window2.jQuery = window2.$ = jQuery2;
        }
        return jQuery2;
      });
    }
  });

  // node_modules/jstree/dist/jstree.js
  var require_jstree = __commonJS({
    "node_modules/jstree/dist/jstree.js"(exports, module) {
      (function(factory) {
        "use strict";
        if (typeof define === "function" && define.amd) {
          define(["jquery"], factory);
        } else if (typeof module !== "undefined" && module.exports) {
          module.exports = factory(require_jquery());
        } else {
          factory(jQuery);
        }
      })(function($2, undefined2) {
        "use strict";
        if ($2.jstree) {
          return;
        }
        var instance_counter = 0, ccp_node = false, ccp_mode = false, ccp_inst = false, themes_loaded = [], src = $2("script:last").attr("src"), document = window.document;
        var setImmediate = window.setImmediate;
        var Promise2 = window.Promise;
        if (!setImmediate && Promise2) {
          setImmediate = function(cb, arg) {
            Promise2.resolve(arg).then(cb);
          };
        }
        $2.jstree = {
          /**
           * specifies the jstree version in use
           * @name $.jstree.version
           */
          version: "3.3.17",
          /**
           * holds all the default options used when creating new instances
           * @name $.jstree.defaults
           */
          defaults: {
            /**
             * configure which plugins will be active on an instance. Should be an array of strings, where each element is a plugin name. The default is `[]`
             * @name $.jstree.defaults.plugins
             */
            plugins: []
          },
          /**
           * stores all loaded jstree plugins (used internally)
           * @name $.jstree.plugins
           */
          plugins: {},
          path: src && src.indexOf("/") !== -1 ? src.replace(/\/[^\/]+$/, "") : "",
          idregex: /[\\:&!^|()\[\]<>@*'+~#";.,=\- \/${}%?`]/g,
          root: "#"
        };
        $2.jstree.create = function(el, options) {
          var tmp = new $2.jstree.core(++instance_counter), opt = options;
          options = $2.extend(true, {}, $2.jstree.defaults, options);
          if (opt && opt.plugins) {
            options.plugins = opt.plugins;
          }
          $2.each(options.plugins, function(i, k) {
            if (i !== "core") {
              tmp = tmp.plugin(k, options[k]);
            }
          });
          $2(el).data("jstree", tmp);
          tmp.init(el, options);
          return tmp;
        };
        $2.jstree.destroy = function() {
          $2(".jstree:jstree").jstree("destroy");
          $2(document).off(".jstree");
        };
        $2.jstree.core = function(id) {
          this._id = id;
          this._cnt = 0;
          this._wrk = null;
          this._data = {
            core: {
              themes: {
                name: false,
                dots: false,
                icons: false,
                ellipsis: false
              },
              selected: [],
              last_error: {},
              working: false,
              worker_queue: [],
              focused: null
            }
          };
        };
        $2.jstree.reference = function(needle) {
          var tmp = null, obj = null;
          if (needle && needle.id && (!needle.tagName || !needle.nodeType)) {
            needle = needle.id;
          }
          if (!obj || !obj.length) {
            try {
              obj = $2(needle);
            } catch (ignore) {
            }
          }
          if (!obj || !obj.length) {
            try {
              obj = $2("#" + needle.replace($2.jstree.idregex, "\\$&"));
            } catch (ignore) {
            }
          }
          if (obj && obj.length && (obj = obj.closest(".jstree")).length && (obj = obj.data("jstree"))) {
            tmp = obj;
          } else {
            $2(".jstree").each(function() {
              var inst = $2(this).data("jstree");
              if (inst && inst._model.data[needle]) {
                tmp = inst;
                return false;
              }
            });
          }
          return tmp;
        };
        $2.fn.jstree = function(arg) {
          var is_method = typeof arg === "string", args = Array.prototype.slice.call(arguments, 1), result = null;
          if (arg === true && !this.length) {
            return false;
          }
          this.each(function() {
            var instance = $2.jstree.reference(this), method = is_method && instance ? instance[arg] : null;
            result = is_method && method ? method.apply(instance, args) : null;
            if (!instance && !is_method && (arg === undefined2 || $2.isPlainObject(arg))) {
              $2.jstree.create(this, arg);
            }
            if (instance && !is_method || arg === true) {
              result = instance || false;
            }
            if (result !== null && result !== undefined2) {
              return false;
            }
          });
          return result !== null && result !== undefined2 ? result : this;
        };
        $2.expr.pseudos.jstree = $2.expr.createPseudo(function(search) {
          return function(a) {
            return $2(a).hasClass("jstree") && $2(a).data("jstree") !== undefined2;
          };
        });
        $2.jstree.defaults.core = {
          /**
           * data configuration
           *
           * If left as `false` the HTML inside the jstree container element is used to populate the tree (that should be an unordered list with list items).
           *
           * You can also pass in a HTML string or a JSON array here.
           *
           * It is possible to pass in a standard jQuery-like AJAX config and jstree will automatically determine if the response is JSON or HTML and use that to populate the tree.
           * In addition to the standard jQuery ajax options here you can supply functions for `data` and `url`, the functions will be run in the current instance's scope and a param will be passed indicating which node is being loaded, the return value of those functions will be used.
           *
           * The last option is to specify a function, that function will receive the node being loaded as argument and a second param which is a function which should be called with the result.
           *
           * __Examples__
           *
           *	// AJAX
           *	$('#tree').jstree({
           *		'core' : {
           *			'data' : {
           *				'url' : '/get/children/',
           *				'data' : function (node) {
           *					return { 'id' : node.id };
           *				}
           *			}
           *		});
           *
           *	// direct data
           *	$('#tree').jstree({
           *		'core' : {
           *			'data' : [
           *				'Simple root node',
           *				{
           *					'id' : 'node_2',
           *					'text' : 'Root node with options',
           *					'state' : { 'opened' : true, 'selected' : true },
           *					'children' : [ { 'text' : 'Child 1' }, 'Child 2']
           *				}
           *			]
           *		}
           *	});
           *
           *	// function
           *	$('#tree').jstree({
           *		'core' : {
           *			'data' : function (obj, callback) {
           *				callback.call(this, ['Root 1', 'Root 2']);
           *			}
           *		});
           *
           * @name $.jstree.defaults.core.data
           */
          data: false,
          /**
           * configure the various strings used throughout the tree
           *
           * You can use an object where the key is the string you need to replace and the value is your replacement.
           * Another option is to specify a function which will be called with an argument of the needed string and should return the replacement.
           * If left as `false` no replacement is made.
           *
           * __Examples__
           *
           *	$('#tree').jstree({
           *		'core' : {
           *			'strings' : {
           *				'Loading ...' : 'Please wait ...'
           *			}
           *		}
           *	});
           *
           * @name $.jstree.defaults.core.strings
           */
          strings: false,
          /**
           * determines what happens when a user tries to modify the structure of the tree
           * If left as `false` all operations like create, rename, delete, move or copy are prevented.
           * You can set this to `true` to allow all interactions or use a function to have better control.
           *
           * __Examples__
           *
           *	$('#tree').jstree({
           *		'core' : {
           *			'check_callback' : function (operation, node, node_parent, node_position, more) {
           *				// operation can be 'create_node', 'rename_node', 'delete_node', 'move_node', 'copy_node' or 'edit'
           *				// in case of 'rename_node' node_position is filled with the new node name
           *				return operation === 'rename_node' ? true : false;
           *			}
           *		}
           *	});
           *
           * @name $.jstree.defaults.core.check_callback
           */
          check_callback: false,
          /**
           * a callback called with a single object parameter in the instance's scope when something goes wrong (operation prevented, ajax failed, etc)
           * @name $.jstree.defaults.core.error
           */
          error: $2.noop,
          /**
           * the open / close animation duration in milliseconds - set this to `false` to disable the animation (default is `200`)
           * @name $.jstree.defaults.core.animation
           */
          animation: 200,
          /**
           * a boolean indicating if multiple nodes can be selected
           * @name $.jstree.defaults.core.multiple
           */
          multiple: true,
          /**
           * theme configuration object
           * @name $.jstree.defaults.core.themes
           */
          themes: {
            /**
             * the name of the theme to use (if left as `false` the default theme is used)
             * @name $.jstree.defaults.core.themes.name
             */
            name: false,
            /**
             * the URL of the theme's CSS file, leave this as `false` if you have manually included the theme CSS (recommended). You can set this to `true` too which will try to autoload the theme.
             * @name $.jstree.defaults.core.themes.url
             */
            url: false,
            /**
             * the location of all jstree themes - only used if `url` is set to `true`
             * @name $.jstree.defaults.core.themes.dir
             */
            dir: false,
            /**
             * a boolean indicating if connecting dots are shown
             * @name $.jstree.defaults.core.themes.dots
             */
            dots: true,
            /**
             * a boolean indicating if node icons are shown
             * @name $.jstree.defaults.core.themes.icons
             */
            icons: true,
            /**
             * a boolean indicating if node ellipsis should be shown - this only works with a fixed with on the container
             * @name $.jstree.defaults.core.themes.ellipsis
             */
            ellipsis: false,
            /**
             * a boolean indicating if the tree background is striped
             * @name $.jstree.defaults.core.themes.stripes
             */
            stripes: false,
            /**
             * a string (or boolean `false`) specifying the theme variant to use (if the theme supports variants)
             * @name $.jstree.defaults.core.themes.variant
             */
            variant: false,
            /**
             * a boolean specifying if a reponsive version of the theme should kick in on smaller screens (if the theme supports it). Defaults to `false`.
             * @name $.jstree.defaults.core.themes.responsive
             */
            responsive: false
          },
          /**
           * if left as `true` all parents of all selected nodes will be opened once the tree loads (so that all selected nodes are visible to the user)
           * @name $.jstree.defaults.core.expand_selected_onload
           */
          expand_selected_onload: true,
          /**
           * if left as `true` web workers will be used to parse incoming JSON data where possible, so that the UI will not be blocked by large requests. Workers are however about 30% slower. Defaults to `true`
           * @name $.jstree.defaults.core.worker
           */
          worker: true,
          /**
           * Force node text to plain text (and escape HTML). Defaults to `false`
           * @name $.jstree.defaults.core.force_text
           */
          force_text: false,
          /**
           * Should the node be toggled if the text is double clicked. Defaults to `true`
           * @name $.jstree.defaults.core.dblclick_toggle
           */
          dblclick_toggle: true,
          /**
           * Should the loaded nodes be part of the state. Defaults to `false`
           * @name $.jstree.defaults.core.loaded_state
           */
          loaded_state: false,
          /**
           * Should the last active node be focused when the tree container is blurred and the focused again. This helps working with screen readers. Defaults to `true`
           * @name $.jstree.defaults.core.restore_focus
           */
          restore_focus: true,
          /**
           * Force to compute and set "aria-setsize" and "aria-posinset" explicitly for each treeitem. 
           * Some browsers may compute incorrect elements position and produce wrong announcements for screen readers. Defaults to `false`
           * @name $.jstree.defaults.core.compute_elements_positions
           */
          compute_elements_positions: false,
          /**
           * Default keyboard shortcuts (an object where each key is the button name or combo - like 'enter', 'ctrl-space', 'p', etc and the value is the function to execute in the instance's scope)
           * @name $.jstree.defaults.core.keyboard
           */
          keyboard: {
            "ctrl-space": function(e) {
              e.type = "click";
              $2(e.currentTarget).trigger(e);
            },
            "enter": function(e) {
              e.type = "click";
              $2(e.currentTarget).trigger(e);
            },
            "left": function(e) {
              e.preventDefault();
              if (this.is_open(e.currentTarget)) {
                this.close_node(e.currentTarget);
              } else {
                var o = this.get_parent(e.currentTarget);
                if (o && o.id !== $2.jstree.root) {
                  this.get_node(o, true).children(".jstree-anchor").trigger("focus");
                }
              }
            },
            "up": function(e) {
              e.preventDefault();
              var o = this.get_prev_dom(e.currentTarget);
              if (o && o.length) {
                o.children(".jstree-anchor").trigger("focus");
              }
            },
            "right": function(e) {
              e.preventDefault();
              if (this.is_closed(e.currentTarget)) {
                this.open_node(e.currentTarget, function(o2) {
                  this.get_node(o2, true).children(".jstree-anchor").trigger("focus");
                });
              } else if (this.is_open(e.currentTarget)) {
                var o = this.get_node(e.currentTarget, true).children(".jstree-children")[0];
                if (o) {
                  $2(this._firstChild(o)).children(".jstree-anchor").trigger("focus");
                }
              }
            },
            "down": function(e) {
              e.preventDefault();
              var o = this.get_next_dom(e.currentTarget);
              if (o && o.length) {
                o.children(".jstree-anchor").trigger("focus");
              }
            },
            "*": function(e) {
              this.open_all();
            },
            "home": function(e) {
              e.preventDefault();
              var o = this._firstChild(this.get_container_ul()[0]);
              if (o) {
                $2(o).children(".jstree-anchor").filter(":visible").trigger("focus");
              }
            },
            "end": function(e) {
              e.preventDefault();
              this.element.find(".jstree-anchor").filter(":visible").last().trigger("focus");
            },
            "f2": function(e) {
              e.preventDefault();
              this.edit(e.currentTarget);
            }
          },
          /**
          * Should reselecting an already selected node trigger the select and changed callbacks
          * @name $.jstree.defaults.core.allow_reselect
          */
          allow_reselect: false
        };
        $2.jstree.core.prototype = {
          /**
           * used to decorate an instance with a plugin. Used internally.
           * @private
           * @name plugin(deco [, opts])
           * @param  {String} deco the plugin to decorate with
           * @param  {Object} opts options for the plugin
           * @return {jsTree}
           */
          plugin: function(deco, opts) {
            var Child = $2.jstree.plugins[deco];
            if (Child) {
              this._data[deco] = {};
              Child.prototype = this;
              return new Child(opts, this);
            }
            return this;
          },
          /**
           * initialize the instance. Used internally.
           * @private
           * @name init(el, optons)
           * @param {DOMElement|jQuery|String} el the element we are transforming
           * @param {Object} options options for this instance
           * @trigger init.jstree, loading.jstree, loaded.jstree, ready.jstree, changed.jstree
           */
          init: function(el, options) {
            this._model = {
              data: {},
              changed: [],
              force_full_redraw: false,
              redraw_timeout: false,
              default_state: {
                loaded: true,
                opened: false,
                selected: false,
                disabled: false
              }
            };
            this._model.data[$2.jstree.root] = {
              id: $2.jstree.root,
              parent: null,
              parents: [],
              children: [],
              children_d: [],
              state: { loaded: false }
            };
            this.element = $2(el).addClass("jstree jstree-" + this._id);
            this.settings = options;
            this._data.core.ready = false;
            this._data.core.loaded = false;
            this._data.core.rtl = this.element.css("direction") === "rtl";
            this.element[this._data.core.rtl ? "addClass" : "removeClass"]("jstree-rtl");
            this.element.attr("role", "tree");
            if (this.settings.core.multiple) {
              this.element.attr("aria-multiselectable", true);
            }
            if (!this.element.attr("tabindex")) {
              this.element.attr("tabindex", "0");
            }
            this.bind();
            this.trigger("init");
            this._data.core.original_container_html = this.element.find(" > ul > li").clone(true);
            this._data.core.original_container_html.find("li").addBack().contents().filter(function() {
              return this.nodeType === 3 && (!this.nodeValue || /^\s+$/.test(this.nodeValue));
            }).remove();
            this.element.html("<ul class='jstree-container-ul jstree-children' role='group'><li id='j" + this._id + "_loading' class='jstree-initial-node jstree-loading jstree-leaf jstree-last' role='none'><i class='jstree-icon jstree-ocl'></i><a class='jstree-anchor' role='treeitem' href='#'><i class='jstree-icon jstree-themeicon-hidden'></i>" + this.get_string("Loading ...") + "</a></li></ul>");
            this.element.attr("aria-activedescendant", "j" + this._id + "_loading");
            this._data.core.li_height = this.get_container_ul().children("li").first().outerHeight() || 24;
            this._data.core.node = this._create_prototype_node();
            this.trigger("loading");
            this.load_node($2.jstree.root);
          },
          /**
           * destroy an instance
           * @name destroy()
           * @param  {Boolean} keep_html if not set to `true` the container will be emptied, otherwise the current DOM elements will be kept intact
           */
          destroy: function(keep_html) {
            this.trigger("destroy");
            if (this._wrk) {
              try {
                window.URL.revokeObjectURL(this._wrk);
                this._wrk = null;
              } catch (ignore) {
              }
            }
            if (!keep_html) {
              this.element.empty();
            }
            this.teardown();
          },
          /**
           * Create a prototype node
           * @name _create_prototype_node()
           * @return {DOMElement}
           */
          _create_prototype_node: function() {
            var _node = document.createElement("LI"), _temp1, _temp2;
            _node.setAttribute("role", "none");
            _temp1 = document.createElement("I");
            _temp1.className = "jstree-icon jstree-ocl";
            _temp1.setAttribute("role", "presentation");
            _node.appendChild(_temp1);
            _temp1 = document.createElement("A");
            _temp1.className = "jstree-anchor";
            _temp1.setAttribute("href", "#");
            _temp1.setAttribute("tabindex", "-1");
            _temp1.setAttribute("role", "treeitem");
            _temp2 = document.createElement("I");
            _temp2.className = "jstree-icon jstree-themeicon";
            _temp2.setAttribute("role", "presentation");
            _temp1.appendChild(_temp2);
            _node.appendChild(_temp1);
            _temp1 = _temp2 = null;
            return _node;
          },
          _kbevent_to_func: function(e) {
            var keys = {
              8: "Backspace",
              9: "Tab",
              13: "Enter",
              19: "Pause",
              27: "Esc",
              32: "Space",
              33: "PageUp",
              34: "PageDown",
              35: "End",
              36: "Home",
              37: "Left",
              38: "Up",
              39: "Right",
              40: "Down",
              44: "Print",
              45: "Insert",
              46: "Delete",
              96: "Numpad0",
              97: "Numpad1",
              98: "Numpad2",
              99: "Numpad3",
              100: "Numpad4",
              101: "Numpad5",
              102: "Numpad6",
              103: "Numpad7",
              104: "Numpad8",
              105: "Numpad9",
              "-13": "NumpadEnter",
              112: "F1",
              113: "F2",
              114: "F3",
              115: "F4",
              116: "F5",
              117: "F6",
              118: "F7",
              119: "F8",
              120: "F9",
              121: "F10",
              122: "F11",
              123: "F12",
              144: "Numlock",
              145: "Scrolllock",
              16: "Shift",
              17: "Ctrl",
              18: "Alt",
              48: "0",
              49: "1",
              50: "2",
              51: "3",
              52: "4",
              53: "5",
              54: "6",
              55: "7",
              56: "8",
              57: "9",
              59: ";",
              61: "=",
              65: "a",
              66: "b",
              67: "c",
              68: "d",
              69: "e",
              70: "f",
              71: "g",
              72: "h",
              73: "i",
              74: "j",
              75: "k",
              76: "l",
              77: "m",
              78: "n",
              79: "o",
              80: "p",
              81: "q",
              82: "r",
              83: "s",
              84: "t",
              85: "u",
              86: "v",
              87: "w",
              88: "x",
              89: "y",
              90: "z",
              107: "+",
              109: "-",
              110: ".",
              186: ";",
              187: "=",
              188: ",",
              189: "-",
              190: ".",
              191: "/",
              192: "`",
              219: "[",
              220: "\\",
              221: "]",
              222: "'",
              111: "/",
              106: "*",
              173: "-"
            };
            var parts = [];
            if (e.ctrlKey) {
              parts.push("ctrl");
            }
            if (e.altKey) {
              parts.push("alt");
            }
            if (e.shiftKey) {
              parts.push("shift");
            }
            parts.push(keys[e.which] ? keys[e.which].toLowerCase() : e.which);
            parts = parts.sort().join("-").toLowerCase();
            if (parts === "shift-shift" || parts === "ctrl-ctrl" || parts === "alt-alt") {
              return null;
            }
            var kb = this.settings.core.keyboard, i, tmp;
            for (i in kb) {
              if (kb.hasOwnProperty(i)) {
                tmp = i;
                if (tmp !== "-" && tmp !== "+") {
                  tmp = tmp.replace("--", "-MINUS").replace("+-", "-MINUS").replace("++", "-PLUS").replace("-+", "-PLUS");
                  tmp = tmp.split(/-|\+/).sort().join("-").replace("MINUS", "-").replace("PLUS", "+").toLowerCase();
                }
                if (tmp === parts) {
                  return kb[i];
                }
              }
            }
            return null;
          },
          /**
           * part of the destroying of an instance. Used internally.
           * @private
           * @name teardown()
           */
          teardown: function() {
            this.unbind();
            this.element.removeClass("jstree").removeData("jstree").find("[class^='jstree']").addBack().attr("class", function() {
              return this.className.replace(/jstree[^ ]*|$/ig, "");
            });
            this.element = null;
          },
          /**
           * bind all events. Used internally.
           * @private
           * @name bind()
           */
          bind: function() {
            var word = "", tout = null, was_click = 0;
            this.element.on("dblclick.jstree", function(e) {
              if (e.target.tagName && e.target.tagName.toLowerCase() === "input") {
                return true;
              }
              if (document.selection && document.selection.empty) {
                document.selection.empty();
              } else {
                if (window.getSelection) {
                  var sel = window.getSelection();
                  try {
                    sel.removeAllRanges();
                    sel.collapse();
                  } catch (ignore) {
                  }
                }
              }
            }).on("mousedown.jstree", function(e) {
              if (e.target === this.element[0]) {
                e.preventDefault();
                was_click = +/* @__PURE__ */ new Date();
              }
            }.bind(this)).on("mousedown.jstree", ".jstree-ocl", function(e) {
              e.preventDefault();
            }).on("click.jstree", ".jstree-ocl", function(e) {
              this.toggle_node(e.target);
            }.bind(this)).on("dblclick.jstree", ".jstree-anchor", function(e) {
              if (e.target.tagName && e.target.tagName.toLowerCase() === "input") {
                return true;
              }
              if (this.settings.core.dblclick_toggle) {
                this.toggle_node(e.target);
              }
            }.bind(this)).on("click.jstree", ".jstree-anchor", function(e) {
              e.preventDefault();
              if (e.currentTarget !== document.activeElement) {
                $2(e.currentTarget).trigger("focus");
              }
              this.activate_node(e.currentTarget, e);
            }.bind(this)).on("keydown.jstree", ".jstree-anchor", function(e) {
              if (e.target.tagName && e.target.tagName.toLowerCase() === "input") {
                return true;
              }
              if (this._data.core.rtl) {
                if (e.which === 37) {
                  e.which = 39;
                } else if (e.which === 39) {
                  e.which = 37;
                }
              }
              var f = this._kbevent_to_func(e);
              if (f) {
                var r = f.call(this, e);
                if (r === false || r === true) {
                  return r;
                }
              }
            }.bind(this)).on("load_node.jstree", function(e, data) {
              if (data.status) {
                if (data.node.id === $2.jstree.root && !this._data.core.loaded) {
                  this._data.core.loaded = true;
                  if (this._firstChild(this.get_container_ul()[0])) {
                    this.element.attr("aria-activedescendant", this._firstChild(this.get_container_ul()[0]).id);
                  }
                  this.trigger("loaded");
                }
                if (!this._data.core.ready) {
                  setTimeout(function() {
                    if (this.element && !this.get_container_ul().find(".jstree-loading").length) {
                      this._data.core.ready = true;
                      if (this._data.core.selected.length) {
                        if (this.settings.core.expand_selected_onload) {
                          var tmp = [], i, j;
                          for (i = 0, j = this._data.core.selected.length; i < j; i++) {
                            tmp = tmp.concat(this._model.data[this._data.core.selected[i]].parents);
                          }
                          tmp = $2.vakata.array_unique(tmp);
                          for (i = 0, j = tmp.length; i < j; i++) {
                            this.open_node(tmp[i], false, 0);
                          }
                        }
                        this.trigger("changed", { "action": "ready", "selected": this._data.core.selected });
                      }
                      this.trigger("ready");
                    }
                  }.bind(this), 0);
                }
              }
            }.bind(this)).on("keypress.jstree", function(e) {
              if (e.target.tagName && e.target.tagName.toLowerCase() === "input") {
                return true;
              }
              if (tout) {
                clearTimeout(tout);
              }
              tout = setTimeout(function() {
                word = "";
              }, 500);
              var chr = String.fromCharCode(e.which).toLowerCase(), col = this.element.find(".jstree-anchor").filter(":visible"), ind = col.index(document.activeElement) || 0, end = false;
              word += chr;
              if (word.length > 1) {
                col.slice(ind).each(function(i, v) {
                  if ($2(v).text().toLowerCase().indexOf(word) === 0) {
                    $2(v).trigger("focus");
                    end = true;
                    return false;
                  }
                }.bind(this));
                if (end) {
                  return;
                }
                col.slice(0, ind).each(function(i, v) {
                  if ($2(v).text().toLowerCase().indexOf(word) === 0) {
                    $2(v).trigger("focus");
                    end = true;
                    return false;
                  }
                }.bind(this));
                if (end) {
                  return;
                }
              }
              if (new RegExp("^" + chr.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&") + "+$").test(word)) {
                col.slice(ind + 1).each(function(i, v) {
                  if ($2(v).text().toLowerCase().charAt(0) === chr) {
                    $2(v).trigger("focus");
                    end = true;
                    return false;
                  }
                }.bind(this));
                if (end) {
                  return;
                }
                col.slice(0, ind + 1).each(function(i, v) {
                  if ($2(v).text().toLowerCase().charAt(0) === chr) {
                    $2(v).trigger("focus");
                    end = true;
                    return false;
                  }
                }.bind(this));
                if (end) {
                  return;
                }
              }
            }.bind(this)).on("init.jstree", function() {
              var s = this.settings.core.themes;
              this._data.core.themes.dots = s.dots;
              this._data.core.themes.stripes = s.stripes;
              this._data.core.themes.icons = s.icons;
              this._data.core.themes.ellipsis = s.ellipsis;
              this.set_theme(s.name || "default", s.url);
              this.set_theme_variant(s.variant);
            }.bind(this)).on("loading.jstree", function() {
              this[this._data.core.themes.dots ? "show_dots" : "hide_dots"]();
              this[this._data.core.themes.icons ? "show_icons" : "hide_icons"]();
              this[this._data.core.themes.stripes ? "show_stripes" : "hide_stripes"]();
              this[this._data.core.themes.ellipsis ? "show_ellipsis" : "hide_ellipsis"]();
            }.bind(this)).on("blur.jstree", ".jstree-anchor", function(e) {
              this._data.core.focused = null;
              $2(e.currentTarget).filter(".jstree-hovered").trigger("mouseleave");
              this.element.attr("tabindex", "0");
              $2(e.currentTarget).attr("tabindex", "-1");
            }.bind(this)).on("focus.jstree", ".jstree-anchor", function(e) {
              var tmp = this.get_node(e.currentTarget);
              if (tmp && (tmp.id || tmp.id === 0)) {
                this._data.core.focused = tmp.id;
              }
              this.element.find(".jstree-hovered").not(e.currentTarget).trigger("mouseleave");
              $2(e.currentTarget).trigger("mouseenter");
              this.element.attr("tabindex", "-1");
              $2(e.currentTarget).attr("tabindex", "0");
            }.bind(this)).on("focus.jstree", function() {
              if (+/* @__PURE__ */ new Date() - was_click > 500 && !this._data.core.focused && this.settings.core.restore_focus) {
                was_click = 0;
                var act = this.get_node(this.element.attr("aria-activedescendant"), true);
                if (act) {
                  act.find("> .jstree-anchor").trigger("focus");
                }
              }
            }.bind(this)).on("mouseenter.jstree", ".jstree-anchor", function(e) {
              this.hover_node(e.currentTarget);
            }.bind(this)).on("mouseleave.jstree", ".jstree-anchor", function(e) {
              this.dehover_node(e.currentTarget);
            }.bind(this));
          },
          /**
           * part of the destroying of an instance. Used internally.
           * @private
           * @name unbind()
           */
          unbind: function() {
            this.element.off(".jstree");
            $2(document).off(".jstree-" + this._id);
          },
          /**
           * trigger an event. Used internally.
           * @private
           * @name trigger(ev [, data])
           * @param  {String} ev the name of the event to trigger
           * @param  {Object} data additional data to pass with the event
           */
          trigger: function(ev, data) {
            if (!data) {
              data = {};
            }
            data.instance = this;
            this.element.triggerHandler(ev.replace(".jstree", "") + ".jstree", data);
          },
          /**
           * returns the jQuery extended instance container
           * @name get_container()
           * @return {jQuery}
           */
          get_container: function() {
            return this.element;
          },
          /**
           * returns the jQuery extended main UL node inside the instance container. Used internally.
           * @private
           * @name get_container_ul()
           * @return {jQuery}
           */
          get_container_ul: function() {
            return this.element.children(".jstree-children").first();
          },
          /**
           * gets string replacements (localization). Used internally.
           * @private
           * @name get_string(key)
           * @param  {String} key
           * @return {String}
           */
          get_string: function(key) {
            var a = this.settings.core.strings;
            if ($2.vakata.is_function(a)) {
              return a.call(this, key);
            }
            if (a && a[key]) {
              return a[key];
            }
            return key;
          },
          /**
           * gets the first child of a DOM node. Used internally.
           * @private
           * @name _firstChild(dom)
           * @param  {DOMElement} dom
           * @return {DOMElement}
           */
          _firstChild: function(dom) {
            dom = dom ? dom.firstChild : null;
            while (dom !== null && dom.nodeType !== 1) {
              dom = dom.nextSibling;
            }
            return dom;
          },
          /**
           * gets the next sibling of a DOM node. Used internally.
           * @private
           * @name _nextSibling(dom)
           * @param  {DOMElement} dom
           * @return {DOMElement}
           */
          _nextSibling: function(dom) {
            dom = dom ? dom.nextSibling : null;
            while (dom !== null && dom.nodeType !== 1) {
              dom = dom.nextSibling;
            }
            return dom;
          },
          /**
           * gets the previous sibling of a DOM node. Used internally.
           * @private
           * @name _previousSibling(dom)
           * @param  {DOMElement} dom
           * @return {DOMElement}
           */
          _previousSibling: function(dom) {
            dom = dom ? dom.previousSibling : null;
            while (dom !== null && dom.nodeType !== 1) {
              dom = dom.previousSibling;
            }
            return dom;
          },
          /**
           * get the JSON representation of a node (or the actual jQuery extended DOM node) by using any input (child DOM element, ID string, selector, etc)
           * @name get_node(obj [, as_dom])
           * @param  {mixed} obj
           * @param  {Boolean} as_dom
           * @return {Object|jQuery}
           */
          get_node: function(obj, as_dom) {
            if (obj && (obj.id || obj.id === 0)) {
              obj = obj.id;
            }
            if (obj instanceof $2 && obj.length && obj[0].id) {
              obj = obj[0].id;
            }
            var dom;
            try {
              if (this._model.data[obj]) {
                obj = this._model.data[obj];
              } else if (typeof obj === "string" && this._model.data[obj.replace(/^#/, "")]) {
                obj = this._model.data[obj.replace(/^#/, "")];
              } else if (typeof obj === "string" && (dom = $2("#" + obj.replace($2.jstree.idregex, "\\$&"), this.element)).length && this._model.data[dom.closest(".jstree-node").attr("id")]) {
                obj = this._model.data[dom.closest(".jstree-node").attr("id")];
              } else if ((dom = this.element.find(obj)).length && this._model.data[dom.closest(".jstree-node").attr("id")]) {
                obj = this._model.data[dom.closest(".jstree-node").attr("id")];
              } else if ((dom = this.element.find(obj)).length && dom.hasClass("jstree")) {
                obj = this._model.data[$2.jstree.root];
              } else {
                return false;
              }
              if (as_dom) {
                obj = obj.id === $2.jstree.root ? this.element : $2("#" + obj.id.replace($2.jstree.idregex, "\\$&"), this.element);
              }
              return obj;
            } catch (ex) {
              return false;
            }
          },
          /**
           * get the path to a node, either consisting of node texts, or of node IDs, optionally glued together (otherwise an array)
           * @name get_path(obj [, glue, ids])
           * @param  {mixed} obj the node
           * @param  {String} glue if you want the path as a string - pass the glue here (for example '/'), if a falsy value is supplied here, an array is returned
           * @param  {Boolean} ids if set to true build the path using ID, otherwise node text is used
           * @return {mixed}
           */
          get_path: function(obj, glue, ids) {
            obj = obj.parents ? obj : this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root || !obj.parents) {
              return false;
            }
            var i, j, p = [];
            p.push(ids ? obj.id : obj.text);
            for (i = 0, j = obj.parents.length; i < j; i++) {
              p.push(ids ? obj.parents[i] : this.get_text(obj.parents[i]));
            }
            p = p.reverse().slice(1);
            return glue ? p.join(glue) : p;
          },
          /**
           * get the next visible node that is below the `obj` node. If `strict` is set to `true` only sibling nodes are returned.
           * @name get_next_dom(obj [, strict])
           * @param  {mixed} obj
           * @param  {Boolean} strict
           * @return {jQuery}
           */
          get_next_dom: function(obj, strict) {
            var tmp;
            obj = this.get_node(obj, true);
            if (obj[0] === this.element[0]) {
              tmp = this._firstChild(this.get_container_ul()[0]);
              while (tmp && tmp.offsetHeight === 0) {
                tmp = this._nextSibling(tmp);
              }
              return tmp ? $2(tmp) : false;
            }
            if (!obj || !obj.length) {
              return false;
            }
            if (strict) {
              tmp = obj[0];
              do {
                tmp = this._nextSibling(tmp);
              } while (tmp && tmp.offsetHeight === 0);
              return tmp ? $2(tmp) : false;
            }
            if (obj.hasClass("jstree-open")) {
              tmp = this._firstChild(obj.children(".jstree-children")[0]);
              while (tmp && tmp.offsetHeight === 0) {
                tmp = this._nextSibling(tmp);
              }
              if (tmp !== null) {
                return $2(tmp);
              }
            }
            tmp = obj[0];
            do {
              tmp = this._nextSibling(tmp);
            } while (tmp && tmp.offsetHeight === 0);
            if (tmp !== null) {
              return $2(tmp);
            }
            return obj.parentsUntil(".jstree", ".jstree-node").nextAll(".jstree-node:visible").first();
          },
          /**
           * get the previous visible node that is above the `obj` node. If `strict` is set to `true` only sibling nodes are returned.
           * @name get_prev_dom(obj [, strict])
           * @param  {mixed} obj
           * @param  {Boolean} strict
           * @return {jQuery}
           */
          get_prev_dom: function(obj, strict) {
            var tmp;
            obj = this.get_node(obj, true);
            if (obj[0] === this.element[0]) {
              tmp = this.get_container_ul()[0].lastChild;
              while (tmp && tmp.offsetHeight === 0) {
                tmp = this._previousSibling(tmp);
              }
              return tmp ? $2(tmp) : false;
            }
            if (!obj || !obj.length) {
              return false;
            }
            if (strict) {
              tmp = obj[0];
              do {
                tmp = this._previousSibling(tmp);
              } while (tmp && tmp.offsetHeight === 0);
              return tmp ? $2(tmp) : false;
            }
            tmp = obj[0];
            do {
              tmp = this._previousSibling(tmp);
            } while (tmp && tmp.offsetHeight === 0);
            if (tmp !== null) {
              obj = $2(tmp);
              while (obj.hasClass("jstree-open")) {
                obj = obj.children(".jstree-children").first().children(".jstree-node:visible:last");
              }
              return obj;
            }
            tmp = obj[0].parentNode.parentNode;
            return tmp && tmp.className && tmp.className.indexOf("jstree-node") !== -1 ? $2(tmp) : false;
          },
          /**
           * get the parent ID of a node
           * @name get_parent(obj)
           * @param  {mixed} obj
           * @return {String}
           */
          get_parent: function(obj) {
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            return obj.parent;
          },
          /**
           * get a jQuery collection of all the children of a node (node must be rendered), returns false on error
           * @name get_children_dom(obj)
           * @param  {mixed} obj
           * @return {jQuery}
           */
          get_children_dom: function(obj) {
            obj = this.get_node(obj, true);
            if (obj[0] === this.element[0]) {
              return this.get_container_ul().children(".jstree-node");
            }
            if (!obj || !obj.length) {
              return false;
            }
            return obj.children(".jstree-children").children(".jstree-node");
          },
          /**
           * checks if a node has children
           * @name is_parent(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_parent: function(obj) {
            obj = this.get_node(obj);
            return obj && (obj.state.loaded === false || obj.children.length > 0);
          },
          /**
           * checks if a node is loaded (its children are available)
           * @name is_loaded(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_loaded: function(obj) {
            obj = this.get_node(obj);
            return obj && obj.state.loaded;
          },
          /**
           * check if a node is currently loading (fetching children)
           * @name is_loading(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_loading: function(obj) {
            obj = this.get_node(obj);
            return obj && obj.state && obj.state.loading;
          },
          /**
           * check if a node is opened
           * @name is_open(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_open: function(obj) {
            obj = this.get_node(obj);
            return obj && obj.state.opened;
          },
          /**
           * check if a node is in a closed state
           * @name is_closed(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_closed: function(obj) {
            obj = this.get_node(obj);
            return obj && this.is_parent(obj) && !obj.state.opened;
          },
          /**
           * check if a node has no children
           * @name is_leaf(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_leaf: function(obj) {
            return !this.is_parent(obj);
          },
          /**
           * loads a node (fetches its children using the `core.data` setting). Multiple nodes can be passed to by using an array.
           * @name load_node(obj [, callback])
           * @param  {mixed} obj
           * @param  {function} callback a function to be executed once loading is complete, the function is executed in the instance's scope and receives two arguments - the node and a boolean status
           * @return {Boolean}
           * @trigger load_node.jstree
           */
          load_node: function(obj, callback) {
            var dom = this.get_node(obj, true), k, l, i, j, c;
            if ($2.vakata.is_array(obj)) {
              this._load_nodes(obj.slice(), callback);
              return true;
            }
            obj = this.get_node(obj);
            if (!obj) {
              if (callback) {
                callback.call(this, obj, false);
              }
              return false;
            }
            if (obj.state.loaded) {
              obj.state.loaded = false;
              for (i = 0, j = obj.parents.length; i < j; i++) {
                this._model.data[obj.parents[i]].children_d = $2.vakata.array_filter(this._model.data[obj.parents[i]].children_d, function(v) {
                  return $2.inArray(v, obj.children_d) === -1;
                });
              }
              for (k = 0, l = obj.children_d.length; k < l; k++) {
                if (this._model.data[obj.children_d[k]].state.selected) {
                  c = true;
                }
                delete this._model.data[obj.children_d[k]];
              }
              if (c) {
                this._data.core.selected = $2.vakata.array_filter(this._data.core.selected, function(v) {
                  return $2.inArray(v, obj.children_d) === -1;
                });
              }
              obj.children = [];
              obj.children_d = [];
              if (c) {
                this.trigger("changed", { "action": "load_node", "node": obj, "selected": this._data.core.selected });
              }
            }
            obj.state.failed = false;
            obj.state.loading = true;
            if (obj.id !== $2.jstree.root) {
              dom.children(".jstree-anchor").attr("aria-busy", true);
            } else {
              dom.attr("aria-busy", true);
            }
            dom.addClass("jstree-loading");
            this._load_node(obj, function(status) {
              obj = this._model.data[obj.id];
              obj.state.loading = false;
              obj.state.loaded = status;
              obj.state.failed = !obj.state.loaded;
              var dom2 = this.get_node(obj, true), i2 = 0, j2 = 0, m = this._model.data, has_children = false;
              for (i2 = 0, j2 = obj.children.length; i2 < j2; i2++) {
                if (m[obj.children[i2]] && !m[obj.children[i2]].state.hidden) {
                  has_children = true;
                  break;
                }
              }
              if (obj.state.loaded && dom2 && dom2.length) {
                dom2.removeClass("jstree-closed jstree-open jstree-leaf");
                if (!has_children) {
                  dom2.addClass("jstree-leaf");
                } else {
                  if (obj.id !== "#") {
                    dom2.addClass(obj.state.opened ? "jstree-open" : "jstree-closed");
                  }
                }
              }
              if (obj.id !== $2.jstree.root) {
                dom2.children(".jstree-anchor").attr("aria-busy", false);
              } else {
                dom2.attr("aria-busy", false);
              }
              dom2.removeClass("jstree-loading");
              this.trigger("load_node", { "node": obj, "status": status });
              if (callback) {
                callback.call(this, obj, status);
              }
            }.bind(this));
            return true;
          },
          /**
           * load an array of nodes (will also load unavailable nodes as soon as they appear in the structure). Used internally.
           * @private
           * @name _load_nodes(nodes [, callback])
           * @param  {array} nodes
           * @param  {function} callback a function to be executed once loading is complete, the function is executed in the instance's scope and receives one argument - the array passed to _load_nodes
           */
          _load_nodes: function(nodes, callback, is_callback, force_reload) {
            var r = true, c = function() {
              this._load_nodes(nodes, callback, true);
            }, m = this._model.data, i, j, tmp = [];
            for (i = 0, j = nodes.length; i < j; i++) {
              if (m[nodes[i]] && (!m[nodes[i]].state.loaded && !m[nodes[i]].state.failed || !is_callback && force_reload)) {
                if (!this.is_loading(nodes[i])) {
                  this.load_node(nodes[i], c);
                }
                r = false;
              }
            }
            if (r) {
              for (i = 0, j = nodes.length; i < j; i++) {
                if (m[nodes[i]] && m[nodes[i]].state.loaded) {
                  tmp.push(nodes[i]);
                }
              }
              if (callback && !callback.done) {
                callback.call(this, tmp);
                callback.done = true;
              }
            }
          },
          /**
           * loads all unloaded nodes
           * @name load_all([obj, callback])
           * @param {mixed} obj the node to load recursively, omit to load all nodes in the tree
           * @param {function} callback a function to be executed once loading all the nodes is complete,
           * @trigger load_all.jstree
           */
          load_all: function(obj, callback) {
            if (!obj) {
              obj = $2.jstree.root;
            }
            obj = this.get_node(obj);
            if (!obj) {
              return false;
            }
            var to_load = [], m = this._model.data, c = m[obj.id].children_d, i, j;
            if (obj.state && !obj.state.loaded) {
              to_load.push(obj.id);
            }
            for (i = 0, j = c.length; i < j; i++) {
              if (m[c[i]] && m[c[i]].state && !m[c[i]].state.loaded) {
                to_load.push(c[i]);
              }
            }
            if (to_load.length) {
              this._load_nodes(to_load, function() {
                this.load_all(obj, callback);
              });
            } else {
              if (callback) {
                callback.call(this, obj);
              }
              this.trigger("load_all", { "node": obj });
            }
          },
          /**
           * handles the actual loading of a node. Used only internally.
           * @private
           * @name _load_node(obj [, callback])
           * @param  {mixed} obj
           * @param  {function} callback a function to be executed once loading is complete, the function is executed in the instance's scope and receives one argument - a boolean status
           * @return {Boolean}
           */
          _load_node: function(obj, callback) {
            var s = this.settings.core.data, t;
            var notTextOrCommentNode = function notTextOrCommentNode2() {
              return this.nodeType !== 3 && this.nodeType !== 8;
            };
            if (!s) {
              if (obj.id === $2.jstree.root) {
                return this._append_html_data(obj, this._data.core.original_container_html.clone(true), function(status) {
                  callback.call(this, status);
                });
              } else {
                return callback.call(this, false);
              }
            }
            if ($2.vakata.is_function(s)) {
              return s.call(this, obj, function(d) {
                if (d === false) {
                  callback.call(this, false);
                } else {
                  this[typeof d === "string" ? "_append_html_data" : "_append_json_data"](obj, typeof d === "string" ? $2($2.parseHTML(d)).filter(notTextOrCommentNode) : d, function(status) {
                    callback.call(this, status);
                  });
                }
              }.bind(this));
            }
            if (typeof s === "object") {
              if (s.url) {
                s = $2.extend(true, {}, s);
                if ($2.vakata.is_function(s.url)) {
                  s.url = s.url.call(this, obj);
                }
                if ($2.vakata.is_function(s.data)) {
                  s.data = s.data.call(this, obj);
                }
                return $2.ajax(s).done(function(d, t2, x) {
                  var type = x.getResponseHeader("Content-Type");
                  if (type && type.indexOf("json") !== -1 || typeof d === "object") {
                    return this._append_json_data(obj, d, function(status) {
                      callback.call(this, status);
                    });
                  }
                  if (type && type.indexOf("html") !== -1 || typeof d === "string") {
                    return this._append_html_data(obj, $2($2.parseHTML(d)).filter(notTextOrCommentNode), function(status) {
                      callback.call(this, status);
                    });
                  }
                  this._data.core.last_error = { "error": "ajax", "plugin": "core", "id": "core_04", "reason": "Could not load node", "data": JSON.stringify({ "id": obj.id, "xhr": x }) };
                  this.settings.core.error.call(this, this._data.core.last_error);
                  return callback.call(this, false);
                }.bind(this)).fail(function(f) {
                  this._data.core.last_error = { "error": "ajax", "plugin": "core", "id": "core_04", "reason": "Could not load node", "data": JSON.stringify({ "id": obj.id, "xhr": f }) };
                  callback.call(this, false);
                  this.settings.core.error.call(this, this._data.core.last_error);
                }.bind(this));
              }
              if ($2.vakata.is_array(s)) {
                t = $2.extend(true, [], s);
              } else if ($2.isPlainObject(s)) {
                t = $2.extend(true, {}, s);
              } else {
                t = s;
              }
              if (obj.id === $2.jstree.root) {
                return this._append_json_data(obj, t, function(status) {
                  callback.call(this, status);
                });
              } else {
                this._data.core.last_error = { "error": "nodata", "plugin": "core", "id": "core_05", "reason": "Could not load node", "data": JSON.stringify({ "id": obj.id }) };
                this.settings.core.error.call(this, this._data.core.last_error);
                return callback.call(this, false);
              }
            }
            if (typeof s === "string") {
              if (obj.id === $2.jstree.root) {
                return this._append_html_data(obj, $2($2.parseHTML(s)).filter(notTextOrCommentNode), function(status) {
                  callback.call(this, status);
                });
              } else {
                this._data.core.last_error = { "error": "nodata", "plugin": "core", "id": "core_06", "reason": "Could not load node", "data": JSON.stringify({ "id": obj.id }) };
                this.settings.core.error.call(this, this._data.core.last_error);
                return callback.call(this, false);
              }
            }
            return callback.call(this, false);
          },
          /**
           * adds a node to the list of nodes to redraw. Used only internally.
           * @private
           * @name _node_changed(obj [, callback])
           * @param  {mixed} obj
           */
          _node_changed: function(obj) {
            obj = this.get_node(obj);
            if (obj && $2.inArray(obj.id, this._model.changed) === -1) {
              this._model.changed.push(obj.id);
            }
          },
          /**
           * appends HTML content to the tree. Used internally.
           * @private
           * @name _append_html_data(obj, data)
           * @param  {mixed} obj the node to append to
           * @param  {String} data the HTML string to parse and append
           * @trigger model.jstree, changed.jstree
           */
          _append_html_data: function(dom, data, cb) {
            dom = this.get_node(dom);
            dom.children = [];
            dom.children_d = [];
            var dat = data.is("ul") ? data.children() : data, par = dom.id, chd = [], dpc = [], m = this._model.data, p = m[par], s = this._data.core.selected.length, tmp, i, j;
            dat.each(function(i2, v) {
              tmp = this._parse_model_from_html($2(v), par, p.parents.concat());
              if (tmp) {
                chd.push(tmp);
                dpc.push(tmp);
                if (m[tmp].children_d.length) {
                  dpc = dpc.concat(m[tmp].children_d);
                }
              }
            }.bind(this));
            p.children = chd;
            p.children_d = dpc;
            for (i = 0, j = p.parents.length; i < j; i++) {
              m[p.parents[i]].children_d = m[p.parents[i]].children_d.concat(dpc);
            }
            this.trigger("model", { "nodes": dpc, "parent": par });
            if (par !== $2.jstree.root) {
              this._node_changed(par);
              this.redraw();
            } else {
              this.get_container_ul().children(".jstree-initial-node").remove();
              this.redraw(true);
            }
            if (this._data.core.selected.length !== s) {
              this.trigger("changed", { "action": "model", "selected": this._data.core.selected });
            }
            cb.call(this, true);
          },
          /**
           * appends JSON content to the tree. Used internally.
           * @private
           * @name _append_json_data(obj, data)
           * @param  {mixed} obj the node to append to
           * @param  {String} data the JSON object to parse and append
           * @param  {Boolean} force_processing internal param - do not set
           * @trigger model.jstree, changed.jstree
           */
          _append_json_data: function(dom, data, cb, force_processing) {
            if (this.element === null) {
              return;
            }
            dom = this.get_node(dom);
            dom.children = [];
            dom.children_d = [];
            if (data.d) {
              data = data.d;
              if (typeof data === "string") {
                data = JSON.parse(data);
              }
            }
            if (!$2.vakata.is_array(data)) {
              data = [data];
            }
            var w = null, args = {
              "df": this._model.default_state,
              "dat": data,
              "par": dom.id,
              "m": this._model.data,
              "t_id": this._id,
              "t_cnt": this._cnt,
              "sel": this._data.core.selected
            }, inst = this, func = function(data2, undefined3) {
              if (data2.data) {
                data2 = data2.data;
              }
              var dat = data2.dat, par = data2.par, chd = [], dpc = [], add = [], df = data2.df, t_id = data2.t_id, t_cnt = data2.t_cnt, m = data2.m, p = m[par], sel = data2.sel, tmp, i, j, rslt2, parse_flat = function(d, p2, ps) {
                if (!ps) {
                  ps = [];
                } else {
                  ps = ps.concat();
                }
                if (p2) {
                  ps.unshift(p2);
                }
                var tid = d.id.toString(), i2, j2, c, e, tmp2 = {
                  id: tid,
                  text: d.text || "",
                  icon: d.icon !== undefined3 ? d.icon : true,
                  parent: p2,
                  parents: ps,
                  children: d.children || [],
                  children_d: d.children_d || [],
                  data: d.data,
                  state: {},
                  li_attr: { id: false },
                  a_attr: { href: "#" },
                  original: false
                };
                for (i2 in df) {
                  if (df.hasOwnProperty(i2)) {
                    tmp2.state[i2] = df[i2];
                  }
                }
                if (d && d.data && d.data.jstree && d.data.jstree.icon) {
                  tmp2.icon = d.data.jstree.icon;
                }
                if (tmp2.icon === undefined3 || tmp2.icon === null || tmp2.icon === "") {
                  tmp2.icon = true;
                }
                if (d && d.data) {
                  tmp2.data = d.data;
                  if (d.data.jstree) {
                    for (i2 in d.data.jstree) {
                      if (d.data.jstree.hasOwnProperty(i2)) {
                        tmp2.state[i2] = d.data.jstree[i2];
                      }
                    }
                  }
                }
                if (d && typeof d.state === "object") {
                  for (i2 in d.state) {
                    if (d.state.hasOwnProperty(i2)) {
                      tmp2.state[i2] = d.state[i2];
                    }
                  }
                }
                if (d && typeof d.li_attr === "object") {
                  for (i2 in d.li_attr) {
                    if (d.li_attr.hasOwnProperty(i2)) {
                      tmp2.li_attr[i2] = d.li_attr[i2];
                    }
                  }
                }
                if (!tmp2.li_attr.id) {
                  tmp2.li_attr.id = tid;
                }
                if (d && typeof d.a_attr === "object") {
                  for (i2 in d.a_attr) {
                    if (d.a_attr.hasOwnProperty(i2)) {
                      tmp2.a_attr[i2] = d.a_attr[i2];
                    }
                  }
                }
                if (d && d.children && d.children === true) {
                  tmp2.state.loaded = false;
                  tmp2.children = [];
                  tmp2.children_d = [];
                }
                m[tmp2.id] = tmp2;
                for (i2 = 0, j2 = tmp2.children.length; i2 < j2; i2++) {
                  c = parse_flat(m[tmp2.children[i2]], tmp2.id, ps);
                  e = m[c];
                  tmp2.children_d.push(c);
                  if (e.children_d.length) {
                    tmp2.children_d = tmp2.children_d.concat(e.children_d);
                  }
                }
                delete d.data;
                delete d.children;
                m[tmp2.id].original = d;
                if (tmp2.state.selected) {
                  add.push(tmp2.id);
                }
                return tmp2.id;
              }, parse_nest = function(d, p2, ps) {
                if (!ps) {
                  ps = [];
                } else {
                  ps = ps.concat();
                }
                if (p2) {
                  ps.unshift(p2);
                }
                var tid = false, i2, j2, c, e, tmp2;
                do {
                  tid = "j" + t_id + "_" + ++t_cnt;
                } while (m[tid]);
                tmp2 = {
                  id: false,
                  text: typeof d === "string" ? d : "",
                  icon: typeof d === "object" && d.icon !== undefined3 ? d.icon : true,
                  parent: p2,
                  parents: ps,
                  children: [],
                  children_d: [],
                  data: null,
                  state: {},
                  li_attr: { id: false },
                  a_attr: { href: "#" },
                  original: false
                };
                for (i2 in df) {
                  if (df.hasOwnProperty(i2)) {
                    tmp2.state[i2] = df[i2];
                  }
                }
                if (d && (d.id || d.id === 0)) {
                  tmp2.id = d.id.toString();
                }
                if (d && d.text) {
                  tmp2.text = d.text;
                }
                if (d && d.data && d.data.jstree && d.data.jstree.icon) {
                  tmp2.icon = d.data.jstree.icon;
                }
                if (tmp2.icon === undefined3 || tmp2.icon === null || tmp2.icon === "") {
                  tmp2.icon = true;
                }
                if (d && d.data) {
                  tmp2.data = d.data;
                  if (d.data.jstree) {
                    for (i2 in d.data.jstree) {
                      if (d.data.jstree.hasOwnProperty(i2)) {
                        tmp2.state[i2] = d.data.jstree[i2];
                      }
                    }
                  }
                }
                if (d && typeof d.state === "object") {
                  for (i2 in d.state) {
                    if (d.state.hasOwnProperty(i2)) {
                      tmp2.state[i2] = d.state[i2];
                    }
                  }
                }
                if (d && typeof d.li_attr === "object") {
                  for (i2 in d.li_attr) {
                    if (d.li_attr.hasOwnProperty(i2)) {
                      tmp2.li_attr[i2] = d.li_attr[i2];
                    }
                  }
                }
                if (tmp2.li_attr.id && !(tmp2.id || tmp2.id === 0)) {
                  tmp2.id = tmp2.li_attr.id.toString();
                }
                if (!(tmp2.id || tmp2.id === 0)) {
                  tmp2.id = tid;
                }
                if (!tmp2.li_attr.id) {
                  tmp2.li_attr.id = tmp2.id;
                }
                if (d && typeof d.a_attr === "object") {
                  for (i2 in d.a_attr) {
                    if (d.a_attr.hasOwnProperty(i2)) {
                      tmp2.a_attr[i2] = d.a_attr[i2];
                    }
                  }
                }
                if (d && d.children && d.children.length) {
                  for (i2 = 0, j2 = d.children.length; i2 < j2; i2++) {
                    c = parse_nest(d.children[i2], tmp2.id, ps);
                    e = m[c];
                    tmp2.children.push(c);
                    if (e.children_d.length) {
                      tmp2.children_d = tmp2.children_d.concat(e.children_d);
                    }
                  }
                  tmp2.children_d = tmp2.children_d.concat(tmp2.children);
                }
                if (d && d.children && d.children === true) {
                  tmp2.state.loaded = false;
                  tmp2.children = [];
                  tmp2.children_d = [];
                }
                delete d.data;
                delete d.children;
                tmp2.original = d;
                m[tmp2.id] = tmp2;
                if (tmp2.state.selected) {
                  add.push(tmp2.id);
                }
                return tmp2.id;
              };
              if (dat.length && dat[0].id !== undefined3 && dat[0].parent !== undefined3) {
                for (i = 0, j = dat.length; i < j; i++) {
                  if (!dat[i].children) {
                    dat[i].children = [];
                  }
                  if (!dat[i].state) {
                    dat[i].state = {};
                  }
                  m[dat[i].id.toString()] = dat[i];
                }
                for (i = 0, j = dat.length; i < j; i++) {
                  if (!m[dat[i].parent.toString()]) {
                    if (typeof inst !== "undefined") {
                      inst._data.core.last_error = { "error": "parse", "plugin": "core", "id": "core_07", "reason": "Node with invalid parent", "data": JSON.stringify({ "id": dat[i].id.toString(), "parent": dat[i].parent.toString() }) };
                      inst.settings.core.error.call(inst, inst._data.core.last_error);
                    }
                    continue;
                  }
                  m[dat[i].parent.toString()].children.push(dat[i].id.toString());
                  p.children_d.push(dat[i].id.toString());
                }
                for (i = 0, j = p.children.length; i < j; i++) {
                  tmp = parse_flat(m[p.children[i]], par, p.parents.concat());
                  dpc.push(tmp);
                  if (m[tmp].children_d.length) {
                    dpc = dpc.concat(m[tmp].children_d);
                  }
                }
                for (i = 0, j = p.parents.length; i < j; i++) {
                  m[p.parents[i]].children_d = m[p.parents[i]].children_d.concat(dpc);
                }
                rslt2 = {
                  "cnt": t_cnt,
                  "mod": m,
                  "sel": sel,
                  "par": par,
                  "dpc": dpc,
                  "add": add
                };
              } else {
                for (i = 0, j = dat.length; i < j; i++) {
                  tmp = parse_nest(dat[i], par, p.parents.concat());
                  if (tmp) {
                    chd.push(tmp);
                    dpc.push(tmp);
                    if (m[tmp].children_d.length) {
                      dpc = dpc.concat(m[tmp].children_d);
                    }
                  }
                }
                p.children = chd;
                p.children_d = dpc;
                for (i = 0, j = p.parents.length; i < j; i++) {
                  m[p.parents[i]].children_d = m[p.parents[i]].children_d.concat(dpc);
                }
                rslt2 = {
                  "cnt": t_cnt,
                  "mod": m,
                  "sel": sel,
                  "par": par,
                  "dpc": dpc,
                  "add": add
                };
              }
              if (typeof window === "undefined" || typeof window.document === "undefined") {
                postMessage(rslt2);
              } else {
                return rslt2;
              }
            }, rslt = function(rslt2, worker) {
              if (this.element === null) {
                return;
              }
              this._cnt = rslt2.cnt;
              var i, m = this._model.data;
              for (i in m) {
                if (m.hasOwnProperty(i) && m[i].state && m[i].state.loading && rslt2.mod[i]) {
                  rslt2.mod[i].state.loading = true;
                }
              }
              this._model.data = rslt2.mod;
              if (worker) {
                var j, a = rslt2.add, r = rslt2.sel, s = this._data.core.selected.slice();
                m = this._model.data;
                if (r.length !== s.length || $2.vakata.array_unique(r.concat(s)).length !== r.length) {
                  for (i = 0, j = r.length; i < j; i++) {
                    if ($2.inArray(r[i], a) === -1 && $2.inArray(r[i], s) === -1) {
                      m[r[i]].state.selected = false;
                    }
                  }
                  for (i = 0, j = s.length; i < j; i++) {
                    if ($2.inArray(s[i], r) === -1) {
                      m[s[i]].state.selected = true;
                    }
                  }
                }
              }
              if (rslt2.add.length) {
                this._data.core.selected = this._data.core.selected.concat(rslt2.add);
              }
              this.trigger("model", { "nodes": rslt2.dpc, "parent": rslt2.par });
              if (rslt2.par !== $2.jstree.root) {
                this._node_changed(rslt2.par);
                this.redraw();
              } else {
                this.redraw(true);
              }
              if (rslt2.add.length) {
                this.trigger("changed", { "action": "model", "selected": this._data.core.selected });
              }
              if (!worker && setImmediate) {
                setImmediate(function() {
                  cb.call(inst, true);
                });
              } else {
                cb.call(inst, true);
              }
            };
            if (this.settings.core.worker && window.Blob && window.URL && window.Worker) {
              try {
                if (this._wrk === null) {
                  this._wrk = window.URL.createObjectURL(
                    new window.Blob(
                      ["self.onmessage = " + func.toString()],
                      { type: "text/javascript" }
                    )
                  );
                }
                if (!this._data.core.working || force_processing) {
                  this._data.core.working = true;
                  w = new window.Worker(this._wrk);
                  w.onmessage = function(e) {
                    rslt.call(this, e.data, true);
                    try {
                      w.terminate();
                      w = null;
                    } catch (ignore) {
                    }
                    if (this._data.core.worker_queue.length) {
                      this._append_json_data.apply(this, this._data.core.worker_queue.shift());
                    } else {
                      this._data.core.working = false;
                    }
                  }.bind(this);
                  w.onerror = function(e) {
                    rslt.call(this, func(args), false);
                    if (this._data.core.worker_queue.length) {
                      this._append_json_data.apply(this, this._data.core.worker_queue.shift());
                    } else {
                      this._data.core.working = false;
                    }
                  }.bind(this);
                  if (!args.par) {
                    if (this._data.core.worker_queue.length) {
                      this._append_json_data.apply(this, this._data.core.worker_queue.shift());
                    } else {
                      this._data.core.working = false;
                    }
                  } else {
                    w.postMessage(args);
                  }
                } else {
                  this._data.core.worker_queue.push([dom, data, cb, true]);
                }
              } catch (e) {
                rslt.call(this, func(args), false);
                if (this._data.core.worker_queue.length) {
                  this._append_json_data.apply(this, this._data.core.worker_queue.shift());
                } else {
                  this._data.core.working = false;
                }
              }
            } else {
              rslt.call(this, func(args), false);
            }
          },
          /**
           * parses a node from a jQuery object and appends them to the in memory tree model. Used internally.
           * @private
           * @name _parse_model_from_html(d [, p, ps])
           * @param  {jQuery} d the jQuery object to parse
           * @param  {String} p the parent ID
           * @param  {Array} ps list of all parents
           * @return {String} the ID of the object added to the model
           */
          _parse_model_from_html: function(d, p, ps) {
            if (!ps) {
              ps = [];
            } else {
              ps = [].concat(ps);
            }
            if (p) {
              ps.unshift(p);
            }
            var c, e, m = this._model.data, data = {
              id: false,
              text: false,
              icon: true,
              parent: p,
              parents: ps,
              children: [],
              children_d: [],
              data: null,
              state: {},
              li_attr: { id: false },
              a_attr: { href: "#" },
              original: false
            }, i, tmp, tid;
            for (i in this._model.default_state) {
              if (this._model.default_state.hasOwnProperty(i)) {
                data.state[i] = this._model.default_state[i];
              }
            }
            tmp = $2.vakata.attributes(d, true);
            $2.each(tmp, function(i2, v) {
              v = $2.vakata.trim(v);
              if (!v.length) {
                return true;
              }
              data.li_attr[i2] = v;
              if (i2 === "id") {
                data.id = v.toString();
              }
            });
            tmp = d.children("a").first();
            if (tmp.length) {
              tmp = $2.vakata.attributes(tmp, true);
              $2.each(tmp, function(i2, v) {
                v = $2.vakata.trim(v);
                if (v.length) {
                  data.a_attr[i2] = v;
                }
              });
            }
            tmp = d.children("a").first().length ? d.children("a").first().clone() : d.clone();
            tmp.children("ins, i, ul").remove();
            tmp = tmp.html();
            tmp = $2("<div></div>").html(tmp);
            data.text = this.settings.core.force_text ? tmp.text() : tmp.html();
            tmp = d.data();
            data.data = tmp ? $2.extend(true, {}, tmp) : null;
            data.state.opened = d.hasClass("jstree-open");
            data.state.selected = d.children("a").hasClass("jstree-clicked");
            data.state.disabled = d.children("a").hasClass("jstree-disabled");
            if (data.data && data.data.jstree) {
              for (i in data.data.jstree) {
                if (data.data.jstree.hasOwnProperty(i)) {
                  data.state[i] = data.data.jstree[i];
                }
              }
            }
            tmp = d.children("a").children(".jstree-themeicon");
            if (tmp.length) {
              data.icon = tmp.hasClass("jstree-themeicon-hidden") ? false : tmp.attr("rel");
            }
            if (data.state.icon !== undefined2) {
              data.icon = data.state.icon;
            }
            if (data.icon === undefined2 || data.icon === null || data.icon === "") {
              data.icon = true;
            }
            tmp = d.children("ul").children("li");
            do {
              tid = "j" + this._id + "_" + ++this._cnt;
            } while (m[tid]);
            data.id = data.li_attr.id ? data.li_attr.id.toString() : tid;
            if (tmp.length) {
              tmp.each(function(i2, v) {
                c = this._parse_model_from_html($2(v), data.id, ps);
                e = this._model.data[c];
                data.children.push(c);
                if (e.children_d.length) {
                  data.children_d = data.children_d.concat(e.children_d);
                }
              }.bind(this));
              data.children_d = data.children_d.concat(data.children);
            } else {
              if (d.hasClass("jstree-closed")) {
                data.state.loaded = false;
              }
            }
            if (data.li_attr["class"]) {
              data.li_attr["class"] = data.li_attr["class"].replace("jstree-closed", "").replace("jstree-open", "");
            }
            if (data.a_attr["class"]) {
              data.a_attr["class"] = data.a_attr["class"].replace("jstree-clicked", "").replace("jstree-disabled", "");
            }
            m[data.id] = data;
            if (data.state.selected) {
              this._data.core.selected.push(data.id);
            }
            return data.id;
          },
          /**
           * parses a node from a JSON object (used when dealing with flat data, which has no nesting of children, but has id and parent properties) and appends it to the in memory tree model. Used internally.
           * @private
           * @name _parse_model_from_flat_json(d [, p, ps])
           * @param  {Object} d the JSON object to parse
           * @param  {String} p the parent ID
           * @param  {Array} ps list of all parents
           * @return {String} the ID of the object added to the model
           */
          _parse_model_from_flat_json: function(d, p, ps) {
            if (!ps) {
              ps = [];
            } else {
              ps = ps.concat();
            }
            if (p) {
              ps.unshift(p);
            }
            var tid = d.id.toString(), m = this._model.data, df = this._model.default_state, i, j, c, e, tmp = {
              id: tid,
              text: d.text || "",
              icon: d.icon !== undefined2 ? d.icon : true,
              parent: p,
              parents: ps,
              children: d.children || [],
              children_d: d.children_d || [],
              data: d.data,
              state: {},
              li_attr: { id: false },
              a_attr: { href: "#" },
              original: false
            };
            for (i in df) {
              if (df.hasOwnProperty(i)) {
                tmp.state[i] = df[i];
              }
            }
            if (d && d.data && d.data.jstree && d.data.jstree.icon) {
              tmp.icon = d.data.jstree.icon;
            }
            if (tmp.icon === undefined2 || tmp.icon === null || tmp.icon === "") {
              tmp.icon = true;
            }
            if (d && d.data) {
              tmp.data = d.data;
              if (d.data.jstree) {
                for (i in d.data.jstree) {
                  if (d.data.jstree.hasOwnProperty(i)) {
                    tmp.state[i] = d.data.jstree[i];
                  }
                }
              }
            }
            if (d && typeof d.state === "object") {
              for (i in d.state) {
                if (d.state.hasOwnProperty(i)) {
                  tmp.state[i] = d.state[i];
                }
              }
            }
            if (d && typeof d.li_attr === "object") {
              for (i in d.li_attr) {
                if (d.li_attr.hasOwnProperty(i)) {
                  tmp.li_attr[i] = d.li_attr[i];
                }
              }
            }
            if (!tmp.li_attr.id) {
              tmp.li_attr.id = tid;
            }
            if (d && typeof d.a_attr === "object") {
              for (i in d.a_attr) {
                if (d.a_attr.hasOwnProperty(i)) {
                  tmp.a_attr[i] = d.a_attr[i];
                }
              }
            }
            if (d && d.children && d.children === true) {
              tmp.state.loaded = false;
              tmp.children = [];
              tmp.children_d = [];
            }
            m[tmp.id] = tmp;
            for (i = 0, j = tmp.children.length; i < j; i++) {
              c = this._parse_model_from_flat_json(m[tmp.children[i]], tmp.id, ps);
              e = m[c];
              tmp.children_d.push(c);
              if (e.children_d.length) {
                tmp.children_d = tmp.children_d.concat(e.children_d);
              }
            }
            delete d.data;
            delete d.children;
            m[tmp.id].original = d;
            if (tmp.state.selected) {
              this._data.core.selected.push(tmp.id);
            }
            return tmp.id;
          },
          /**
           * parses a node from a JSON object and appends it to the in memory tree model. Used internally.
           * @private
           * @name _parse_model_from_json(d [, p, ps])
           * @param  {Object} d the JSON object to parse
           * @param  {String} p the parent ID
           * @param  {Array} ps list of all parents
           * @return {String} the ID of the object added to the model
           */
          _parse_model_from_json: function(d, p, ps) {
            if (!ps) {
              ps = [];
            } else {
              ps = ps.concat();
            }
            if (p) {
              ps.unshift(p);
            }
            var tid = false, i, j, c, e, m = this._model.data, df = this._model.default_state, tmp;
            do {
              tid = "j" + this._id + "_" + ++this._cnt;
            } while (m[tid]);
            tmp = {
              id: false,
              text: typeof d === "string" ? d : "",
              icon: typeof d === "object" && d.icon !== undefined2 ? d.icon : true,
              parent: p,
              parents: ps,
              children: [],
              children_d: [],
              data: null,
              state: {},
              li_attr: { id: false },
              a_attr: { href: "#" },
              original: false
            };
            for (i in df) {
              if (df.hasOwnProperty(i)) {
                tmp.state[i] = df[i];
              }
            }
            if (d && (d.id || d.id === 0)) {
              tmp.id = d.id.toString();
            }
            if (d && d.text) {
              tmp.text = d.text;
            }
            if (d && d.data && d.data.jstree && d.data.jstree.icon) {
              tmp.icon = d.data.jstree.icon;
            }
            if (tmp.icon === undefined2 || tmp.icon === null || tmp.icon === "") {
              tmp.icon = true;
            }
            if (d && d.data) {
              tmp.data = d.data;
              if (d.data.jstree) {
                for (i in d.data.jstree) {
                  if (d.data.jstree.hasOwnProperty(i)) {
                    tmp.state[i] = d.data.jstree[i];
                  }
                }
              }
            }
            if (d && typeof d.state === "object") {
              for (i in d.state) {
                if (d.state.hasOwnProperty(i)) {
                  tmp.state[i] = d.state[i];
                }
              }
            }
            if (d && typeof d.li_attr === "object") {
              for (i in d.li_attr) {
                if (d.li_attr.hasOwnProperty(i)) {
                  tmp.li_attr[i] = d.li_attr[i];
                }
              }
            }
            if (tmp.li_attr.id && !(tmp.id || tmp.id === 0)) {
              tmp.id = tmp.li_attr.id.toString();
            }
            if (!(tmp.id || tmp.id === 0)) {
              tmp.id = tid;
            }
            if (!tmp.li_attr.id) {
              tmp.li_attr.id = tmp.id;
            }
            if (d && typeof d.a_attr === "object") {
              for (i in d.a_attr) {
                if (d.a_attr.hasOwnProperty(i)) {
                  tmp.a_attr[i] = d.a_attr[i];
                }
              }
            }
            if (d && d.children && d.children.length) {
              for (i = 0, j = d.children.length; i < j; i++) {
                c = this._parse_model_from_json(d.children[i], tmp.id, ps);
                e = m[c];
                tmp.children.push(c);
                if (e.children_d.length) {
                  tmp.children_d = tmp.children_d.concat(e.children_d);
                }
              }
              tmp.children_d = tmp.children.concat(tmp.children_d);
            }
            if (d && d.children && d.children === true) {
              tmp.state.loaded = false;
              tmp.children = [];
              tmp.children_d = [];
            }
            delete d.data;
            delete d.children;
            tmp.original = d;
            m[tmp.id] = tmp;
            if (tmp.state.selected) {
              this._data.core.selected.push(tmp.id);
            }
            return tmp.id;
          },
          /**
           * redraws all nodes that need to be redrawn. Used internally.
           * @private
           * @name _redraw()
           * @trigger redraw.jstree
           */
          _redraw: function() {
            var nodes = this._model.force_full_redraw ? this._model.data[$2.jstree.root].children.concat([]) : this._model.changed.concat([]), f = document.createElement("UL"), tmp, i, j, fe = this._data.core.focused;
            for (i = 0, j = nodes.length; i < j; i++) {
              tmp = this.redraw_node(nodes[i], true, this._model.force_full_redraw);
              if (tmp && this._model.force_full_redraw) {
                f.appendChild(tmp);
              }
            }
            if (this._model.force_full_redraw) {
              f.className = this.get_container_ul()[0].className;
              f.setAttribute("role", "presentation");
              this.element.empty().append(f);
            }
            if (fe !== null && this.settings.core.restore_focus) {
              tmp = this.get_node(fe, true);
              if (tmp && tmp.length && tmp.children(".jstree-anchor")[0] !== document.activeElement) {
                tmp.children(".jstree-anchor").trigger("focus");
              } else {
                this._data.core.focused = null;
              }
            }
            this._model.force_full_redraw = false;
            this._model.changed = [];
            this.trigger("redraw", { "nodes": nodes });
          },
          /**
           * redraws all nodes that need to be redrawn or optionally - the whole tree
           * @name redraw([full])
           * @param {Boolean} full if set to `true` all nodes are redrawn.
           */
          redraw: function(full) {
            if (full) {
              this._model.force_full_redraw = true;
            }
            this._redraw();
          },
          /**
           * redraws a single node's children. Used internally.
           * @private
           * @name draw_children(node)
           * @param {mixed} node the node whose children will be redrawn
           */
          draw_children: function(node) {
            var obj = this.get_node(node), i = false, j = false, k = false, d = document;
            if (!obj) {
              return false;
            }
            if (obj.id === $2.jstree.root) {
              return this.redraw(true);
            }
            node = this.get_node(node, true);
            if (!node || !node.length) {
              return false;
            }
            node.children(".jstree-children").remove();
            node = node[0];
            if (obj.children.length && obj.state.loaded) {
              k = d.createElement("UL");
              k.setAttribute("role", "group");
              k.className = "jstree-children";
              for (i = 0, j = obj.children.length; i < j; i++) {
                k.appendChild(this.redraw_node(obj.children[i], true, true));
              }
              node.appendChild(k);
            }
          },
          /**
           * redraws a single node. Used internally.
           * @private
           * @name redraw_node(node, deep, is_callback, force_render)
           * @param {mixed} node the node to redraw
           * @param {Boolean} deep should child nodes be redrawn too
           * @param {Boolean} is_callback is this a recursion call
           * @param {Boolean} force_render should children of closed parents be drawn anyway
           */
          redraw_node: function(node, deep, is_callback, force_render) {
            var obj = this.get_node(node), par = false, ind = false, old = false, i = false, j = false, k = false, c = "", d = document, m = this._model.data, f = false, s = false, tmp = null, t = 0, l = 0, has_children = false, last_sibling = false;
            if (!obj) {
              return false;
            }
            if (obj.id === $2.jstree.root) {
              return this.redraw(true);
            }
            deep = deep || obj.children.length === 0;
            node = !document.querySelector ? document.getElementById(obj.id) : this.element[0].querySelector("#" + ("0123456789".indexOf(obj.id[0]) !== -1 ? "\\3" + obj.id[0] + " " + obj.id.substr(1).replace($2.jstree.idregex, "\\$&") : obj.id.replace($2.jstree.idregex, "\\$&")));
            if (!node) {
              deep = true;
              if (!is_callback) {
                par = obj.parent !== $2.jstree.root ? $2("#" + obj.parent.replace($2.jstree.idregex, "\\$&"), this.element)[0] : null;
                if (par !== null && (!par || !m[obj.parent].state.opened)) {
                  return false;
                }
                ind = $2.inArray(obj.id, par === null ? m[$2.jstree.root].children : m[obj.parent].children);
              }
            } else {
              node = $2(node);
              if (!is_callback) {
                par = node.parent().parent()[0];
                if (par === this.element[0]) {
                  par = null;
                }
                ind = node.index();
              }
              if (!deep && obj.children.length && !node.children(".jstree-children").length) {
                deep = true;
              }
              if (!deep) {
                old = node.children(".jstree-children")[0];
              }
              f = node.children(".jstree-anchor")[0] === document.activeElement;
              node.remove();
            }
            node = this._data.core.node.cloneNode(true);
            c = "jstree-node ";
            for (i in obj.li_attr) {
              if (obj.li_attr.hasOwnProperty(i)) {
                if (i === "id") {
                  continue;
                }
                if (i !== "class") {
                  node.setAttribute(i, obj.li_attr[i]);
                } else {
                  c += obj.li_attr[i];
                }
              }
            }
            if (!obj.a_attr.id) {
              obj.a_attr.id = obj.id + "_anchor";
            }
            node.childNodes[1].setAttribute("aria-selected", !!obj.state.selected);
            node.childNodes[1].setAttribute("aria-level", obj.parents.length);
            if (this.settings.core.compute_elements_positions) {
              node.childNodes[1].setAttribute("aria-setsize", m[obj.parent].children.length);
              node.childNodes[1].setAttribute("aria-posinset", m[obj.parent].children.indexOf(obj.id) + 1);
            }
            if (obj.state.disabled) {
              node.childNodes[1].setAttribute("aria-disabled", true);
            }
            for (i = 0, j = obj.children.length; i < j; i++) {
              if (!m[obj.children[i]].state.hidden) {
                has_children = true;
                break;
              }
            }
            if (obj.parent !== null && m[obj.parent] && !obj.state.hidden) {
              i = $2.inArray(obj.id, m[obj.parent].children);
              last_sibling = obj.id;
              if (i !== -1) {
                i++;
                for (j = m[obj.parent].children.length; i < j; i++) {
                  if (!m[m[obj.parent].children[i]].state.hidden) {
                    last_sibling = m[obj.parent].children[i];
                  }
                  if (last_sibling !== obj.id) {
                    break;
                  }
                }
              }
            }
            if (obj.state.hidden) {
              c += " jstree-hidden";
            }
            if (obj.state.loading) {
              c += " jstree-loading";
            }
            if (obj.state.loaded && !has_children) {
              c += " jstree-leaf";
            } else {
              c += obj.state.opened && obj.state.loaded ? " jstree-open" : " jstree-closed";
              node.childNodes[1].setAttribute("aria-expanded", obj.state.opened && obj.state.loaded);
            }
            if (last_sibling === obj.id) {
              c += " jstree-last";
            }
            node.id = obj.id;
            node.className = c;
            c = (obj.state.selected ? " jstree-clicked" : "") + (obj.state.disabled ? " jstree-disabled" : "");
            for (j in obj.a_attr) {
              if (obj.a_attr.hasOwnProperty(j)) {
                if (j === "href" && obj.a_attr[j] === "#") {
                  continue;
                }
                if (j !== "class") {
                  node.childNodes[1].setAttribute(j, obj.a_attr[j]);
                } else {
                  c += " " + obj.a_attr[j];
                }
              }
            }
            if (c.length) {
              node.childNodes[1].className = "jstree-anchor " + c;
            }
            if (obj.icon && obj.icon !== true || obj.icon === false) {
              if (obj.icon === false) {
                node.childNodes[1].childNodes[0].className += " jstree-themeicon-hidden";
              } else if (obj.icon.indexOf("/") === -1 && obj.icon.indexOf(".") === -1) {
                node.childNodes[1].childNodes[0].className += " " + obj.icon + " jstree-themeicon-custom";
              } else {
                node.childNodes[1].childNodes[0].style.backgroundImage = 'url("' + obj.icon + '")';
                node.childNodes[1].childNodes[0].style.backgroundPosition = "center center";
                node.childNodes[1].childNodes[0].style.backgroundSize = "auto";
                node.childNodes[1].childNodes[0].className += " jstree-themeicon-custom";
              }
            }
            if (this.settings.core.force_text) {
              node.childNodes[1].appendChild(d.createTextNode(obj.text));
            } else {
              node.childNodes[1].innerHTML += obj.text;
            }
            if (deep && obj.children.length && (obj.state.opened || force_render) && obj.state.loaded) {
              k = d.createElement("UL");
              k.setAttribute("role", "group");
              k.className = "jstree-children";
              for (i = 0, j = obj.children.length; i < j; i++) {
                k.appendChild(this.redraw_node(obj.children[i], deep, true));
              }
              node.appendChild(k);
            }
            if (old) {
              node.appendChild(old);
            }
            if (!is_callback) {
              if (!par) {
                par = this.element[0];
              }
              for (i = 0, j = par.childNodes.length; i < j; i++) {
                if (par.childNodes[i] && par.childNodes[i].className && par.childNodes[i].className.indexOf("jstree-children") !== -1) {
                  tmp = par.childNodes[i];
                  break;
                }
              }
              if (!tmp) {
                tmp = d.createElement("UL");
                tmp.setAttribute("role", "group");
                tmp.className = "jstree-children";
                par.appendChild(tmp);
              }
              par = tmp;
              if (ind < par.childNodes.length) {
                par.insertBefore(node, par.childNodes[ind]);
              } else {
                par.appendChild(node);
              }
              if (f) {
                t = this.element[0].scrollTop;
                l = this.element[0].scrollLeft;
                node.childNodes[1].focus();
                this.element[0].scrollTop = t;
                this.element[0].scrollLeft = l;
              }
            }
            if (obj.state.opened && !obj.state.loaded) {
              obj.state.opened = false;
              setTimeout(function() {
                this.open_node(obj.id, false, 0);
              }.bind(this), 0);
            }
            return node;
          },
          /**
           * opens a node, revealing its children. If the node is not loaded it will be loaded and opened once ready.
           * @name open_node(obj [, callback, animation])
           * @param {mixed} obj the node to open
           * @param {Function} callback a function to execute once the node is opened
           * @param {Number} animation the animation duration in milliseconds when opening the node (overrides the `core.animation` setting). Use `false` for no animation.
           * @trigger open_node.jstree, after_open.jstree, before_open.jstree
           */
          open_node: function(obj, callback, animation) {
            var t1, t2, d, t;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.open_node(obj[t1], callback, animation);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            animation = animation === undefined2 ? this.settings.core.animation : animation;
            if (!this.is_closed(obj)) {
              if (callback) {
                callback.call(this, obj, false);
              }
              return false;
            }
            if (!this.is_loaded(obj)) {
              if (this.is_loading(obj)) {
                return setTimeout(function() {
                  this.open_node(obj, callback, animation);
                }.bind(this), 500);
              }
              this.load_node(obj, function(o, ok) {
                return ok ? this.open_node(o, callback, animation) : callback ? callback.call(this, o, false) : false;
              });
            } else {
              d = this.get_node(obj, true);
              t = this;
              if (d.length) {
                if (animation && d.children(".jstree-children").length) {
                  d.children(".jstree-children").stop(true, true);
                }
                if (obj.children.length && !this._firstChild(d.children(".jstree-children")[0])) {
                  this.draw_children(obj);
                }
                if (!animation) {
                  this.trigger("before_open", { "node": obj });
                  d[0].className = d[0].className.replace("jstree-closed", "jstree-open");
                  d[0].childNodes[1].setAttribute("aria-expanded", true);
                } else {
                  this.trigger("before_open", { "node": obj });
                  d.children(".jstree-children").css("display", "none").end().removeClass("jstree-closed").addClass("jstree-open").children(".jstree-anchor").attr("aria-expanded", true).end().children(".jstree-children").stop(true, true).slideDown(animation, function() {
                    this.style.display = "";
                    if (t.element) {
                      t.trigger("after_open", { "node": obj });
                    }
                  });
                }
              }
              obj.state.opened = true;
              if (callback) {
                callback.call(this, obj, true);
              }
              if (!d.length) {
                this.trigger("before_open", { "node": obj });
              }
              this.trigger("open_node", { "node": obj });
              if (!animation || !d.length) {
                this.trigger("after_open", { "node": obj });
              }
              return true;
            }
          },
          /**
           * opens every parent of a node (node should be loaded)
           * @name _open_to(obj)
           * @param {mixed} obj the node to reveal
           * @private
           */
          _open_to: function(obj) {
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            var i, j, p = obj.parents;
            for (i = 0, j = p.length; i < j; i += 1) {
              if (i !== $2.jstree.root) {
                this.open_node(p[i], false, 0);
              }
            }
            return $2("#" + obj.id.replace($2.jstree.idregex, "\\$&"), this.element);
          },
          /**
           * closes a node, hiding its children
           * @name close_node(obj [, animation])
           * @param {mixed} obj the node to close
           * @param {Number} animation the animation duration in milliseconds when closing the node (overrides the `core.animation` setting). Use `false` for no animation.
           * @trigger close_node.jstree, after_close.jstree
           */
          close_node: function(obj, animation) {
            var t1, t2, t, d;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.close_node(obj[t1], animation);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            if (this.is_closed(obj)) {
              return false;
            }
            animation = animation === undefined2 ? this.settings.core.animation : animation;
            t = this;
            d = this.get_node(obj, true);
            obj.state.opened = false;
            this.trigger("close_node", { "node": obj });
            if (!d.length) {
              this.trigger("after_close", { "node": obj });
            } else {
              if (!animation) {
                d[0].className = d[0].className.replace("jstree-open", "jstree-closed");
                d.children(".jstree-anchor").attr("aria-expanded", false);
                d.children(".jstree-children").remove();
                this.trigger("after_close", { "node": obj });
              } else {
                d.children(".jstree-children").attr("style", "display:block !important").end().removeClass("jstree-open").addClass("jstree-closed").children(".jstree-anchor").attr("aria-expanded", false).end().children(".jstree-children").stop(true, true).slideUp(animation, function() {
                  this.style.display = "";
                  d.children(".jstree-children").remove();
                  if (t.element) {
                    t.trigger("after_close", { "node": obj });
                  }
                });
              }
            }
          },
          /**
           * toggles a node - closing it if it is open, opening it if it is closed
           * @name toggle_node(obj)
           * @param {mixed} obj the node to toggle
           */
          toggle_node: function(obj) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.toggle_node(obj[t1]);
              }
              return true;
            }
            if (this.is_closed(obj)) {
              return this.open_node(obj);
            }
            if (this.is_open(obj)) {
              return this.close_node(obj);
            }
          },
          /**
           * opens all nodes within a node (or the tree), revealing their children. If the node is not loaded it will be loaded and opened once ready.
           * @name open_all([obj, animation, original_obj])
           * @param {mixed} obj the node to open recursively, omit to open all nodes in the tree
           * @param {Number} animation the animation duration in milliseconds when opening the nodes, the default is no animation
           * @param {jQuery} reference to the node that started the process (internal use)
           * @trigger open_all.jstree
           */
          open_all: function(obj, animation, original_obj) {
            if (!obj) {
              obj = $2.jstree.root;
            }
            obj = this.get_node(obj);
            if (!obj) {
              return false;
            }
            var dom = obj.id === $2.jstree.root ? this.get_container_ul() : this.get_node(obj, true), i, j, _this;
            if (!dom.length) {
              for (i = 0, j = obj.children_d.length; i < j; i++) {
                if (this.is_closed(this._model.data[obj.children_d[i]])) {
                  this._model.data[obj.children_d[i]].state.opened = true;
                }
              }
              return this.trigger("open_all", { "node": obj });
            }
            original_obj = original_obj || dom;
            _this = this;
            dom = this.is_closed(obj) ? dom.find(".jstree-closed").addBack() : dom.find(".jstree-closed");
            dom.each(function() {
              _this.open_node(
                this,
                function(node, status) {
                  if (status && this.is_parent(node)) {
                    this.open_all(node, animation, original_obj);
                  }
                },
                animation || 0
              );
            });
            if (original_obj.find(".jstree-closed").length === 0) {
              this.trigger("open_all", { "node": this.get_node(original_obj) });
            }
          },
          /**
           * closes all nodes within a node (or the tree), revealing their children
           * @name close_all([obj, animation])
           * @param {mixed} obj the node to close recursively, omit to close all nodes in the tree
           * @param {Number} animation the animation duration in milliseconds when closing the nodes, the default is no animation
           * @trigger close_all.jstree
           */
          close_all: function(obj, animation) {
            if (!obj) {
              obj = $2.jstree.root;
            }
            obj = this.get_node(obj);
            if (!obj) {
              return false;
            }
            var dom = obj.id === $2.jstree.root ? this.get_container_ul() : this.get_node(obj, true), _this = this, i, j;
            if (dom.length) {
              dom = this.is_open(obj) ? dom.find(".jstree-open").addBack() : dom.find(".jstree-open");
              $2(dom.get().reverse()).each(function() {
                _this.close_node(this, animation || 0);
              });
            }
            for (i = 0, j = obj.children_d.length; i < j; i++) {
              this._model.data[obj.children_d[i]].state.opened = false;
            }
            this.trigger("close_all", { "node": obj });
          },
          /**
           * checks if a node is disabled (not selectable)
           * @name is_disabled(obj)
           * @param  {mixed} obj
           * @return {Boolean}
           */
          is_disabled: function(obj) {
            obj = this.get_node(obj);
            return obj && obj.state && obj.state.disabled;
          },
          /**
           * enables a node - so that it can be selected
           * @name enable_node(obj)
           * @param {mixed} obj the node to enable
           * @trigger enable_node.jstree
           */
          enable_node: function(obj) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.enable_node(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            obj.state.disabled = false;
            this.get_node(obj, true).children(".jstree-anchor").removeClass("jstree-disabled").attr("aria-disabled", false);
            this.trigger("enable_node", { "node": obj });
          },
          /**
           * disables a node - so that it can not be selected
           * @name disable_node(obj)
           * @param {mixed} obj the node to disable
           * @trigger disable_node.jstree
           */
          disable_node: function(obj) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.disable_node(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            obj.state.disabled = true;
            this.get_node(obj, true).children(".jstree-anchor").addClass("jstree-disabled").attr("aria-disabled", true);
            this.trigger("disable_node", { "node": obj });
          },
          /**
           * determines if a node is hidden
           * @name is_hidden(obj)
           * @param {mixed} obj the node
           */
          is_hidden: function(obj) {
            obj = this.get_node(obj);
            return obj.state.hidden === true;
          },
          /**
           * hides a node - it is still in the structure but will not be visible
           * @name hide_node(obj)
           * @param {mixed} obj the node to hide
           * @param {Boolean} skip_redraw internal parameter controlling if redraw is called
           * @trigger hide_node.jstree
           */
          hide_node: function(obj, skip_redraw) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.hide_node(obj[t1], true);
              }
              if (!skip_redraw) {
                this.redraw();
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            if (!obj.state.hidden) {
              obj.state.hidden = true;
              this._node_changed(obj.parent);
              if (!skip_redraw) {
                this.redraw();
              }
              this.trigger("hide_node", { "node": obj });
            }
          },
          /**
           * shows a node
           * @name show_node(obj)
           * @param {mixed} obj the node to show
           * @param {Boolean} skip_redraw internal parameter controlling if redraw is called
           * @trigger show_node.jstree
           */
          show_node: function(obj, skip_redraw) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.show_node(obj[t1], true);
              }
              if (!skip_redraw) {
                this.redraw();
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            if (obj.state.hidden) {
              obj.state.hidden = false;
              this._node_changed(obj.parent);
              if (!skip_redraw) {
                this.redraw();
              }
              this.trigger("show_node", { "node": obj });
            }
          },
          /**
           * hides all nodes
           * @name hide_all()
           * @trigger hide_all.jstree
           */
          hide_all: function(skip_redraw) {
            var i, m = this._model.data, ids = [];
            for (i in m) {
              if (m.hasOwnProperty(i) && i !== $2.jstree.root && !m[i].state.hidden) {
                m[i].state.hidden = true;
                ids.push(i);
              }
            }
            this._model.force_full_redraw = true;
            if (!skip_redraw) {
              this.redraw();
            }
            this.trigger("hide_all", { "nodes": ids });
            return ids;
          },
          /**
           * shows all nodes
           * @name show_all()
           * @trigger show_all.jstree
           */
          show_all: function(skip_redraw) {
            var i, m = this._model.data, ids = [];
            for (i in m) {
              if (m.hasOwnProperty(i) && i !== $2.jstree.root && m[i].state.hidden) {
                m[i].state.hidden = false;
                ids.push(i);
              }
            }
            this._model.force_full_redraw = true;
            if (!skip_redraw) {
              this.redraw();
            }
            this.trigger("show_all", { "nodes": ids });
            return ids;
          },
          /**
           * called when a node is selected by the user. Used internally.
           * @private
           * @name activate_node(obj, e)
           * @param {mixed} obj the node
           * @param {Object} e the related event
           * @trigger activate_node.jstree, changed.jstree
           */
          activate_node: function(obj, e) {
            if (this.is_disabled(obj)) {
              return false;
            }
            if (!e || typeof e !== "object") {
              e = {};
            }
            this._data.core.last_clicked = this._data.core.last_clicked && this._data.core.last_clicked.id !== undefined2 ? this.get_node(this._data.core.last_clicked.id) : null;
            if (this._data.core.last_clicked && !this._data.core.last_clicked.state.selected) {
              this._data.core.last_clicked = null;
            }
            if (!this._data.core.last_clicked && this._data.core.selected.length) {
              this._data.core.last_clicked = this.get_node(this._data.core.selected[this._data.core.selected.length - 1]);
            }
            if (!this.settings.core.multiple || !e.metaKey && !e.ctrlKey && !e.shiftKey || e.shiftKey && (!this._data.core.last_clicked || !this.get_parent(obj) || this.get_parent(obj) !== this._data.core.last_clicked.parent)) {
              if (!this.settings.core.multiple && (e.metaKey || e.ctrlKey || e.shiftKey) && this.is_selected(obj)) {
                this.deselect_node(obj, false, e);
              } else {
                if (this.settings.core.allow_reselect || !this.is_selected(obj) || this._data.core.selected.length !== 1) {
                  this.deselect_all(true);
                  this.select_node(obj, false, false, e);
                }
                this._data.core.last_clicked = this.get_node(obj);
              }
            } else {
              if (e.shiftKey) {
                var o = this.get_node(obj).id, l = this._data.core.last_clicked.id, p = this.get_node(this._data.core.last_clicked.parent).children, c = false, i, j;
                for (i = 0, j = p.length; i < j; i += 1) {
                  if (p[i] === o) {
                    c = !c;
                  }
                  if (p[i] === l) {
                    c = !c;
                  }
                  if (!this.is_disabled(p[i]) && (c || p[i] === o || p[i] === l)) {
                    if (!this.is_hidden(p[i])) {
                      this.select_node(p[i], true, false, e);
                    }
                  } else {
                    if (!e.ctrlKey) {
                      this.deselect_node(p[i], true, e);
                    }
                  }
                }
                this.trigger("changed", { "action": "select_node", "node": this.get_node(obj), "selected": this._data.core.selected, "event": e });
              } else {
                if (!this.is_selected(obj)) {
                  if (e.ctrlKey) {
                    this._data.core.last_clicked = this.get_node(obj);
                  }
                  this.select_node(obj, false, false, e);
                } else {
                  this.deselect_node(obj, false, e);
                }
              }
            }
            this.trigger("activate_node", { "node": this.get_node(obj), "event": e });
          },
          /**
           * applies the hover state on a node, called when a node is hovered by the user. Used internally.
           * @private
           * @name hover_node(obj)
           * @param {mixed} obj
           * @trigger hover_node.jstree
           */
          hover_node: function(obj) {
            obj = this.get_node(obj, true);
            if (!obj || !obj.length || obj.children(".jstree-hovered").length) {
              return false;
            }
            var o = this.element.find(".jstree-hovered"), t = this.element;
            if (o && o.length) {
              this.dehover_node(o);
            }
            obj.children(".jstree-anchor").addClass("jstree-hovered");
            this.trigger("hover_node", { "node": this.get_node(obj) });
            setTimeout(function() {
              t.attr("aria-activedescendant", obj[0].id);
            }, 0);
          },
          /**
           * removes the hover state from a nodecalled when a node is no longer hovered by the user. Used internally.
           * @private
           * @name dehover_node(obj)
           * @param {mixed} obj
           * @trigger dehover_node.jstree
           */
          dehover_node: function(obj) {
            obj = this.get_node(obj, true);
            if (!obj || !obj.length || !obj.children(".jstree-hovered").length) {
              return false;
            }
            obj.children(".jstree-anchor").removeClass("jstree-hovered");
            this.trigger("dehover_node", { "node": this.get_node(obj) });
          },
          /**
           * select a node
           * @name select_node(obj [, supress_event, prevent_open])
           * @param {mixed} obj an array can be used to select multiple nodes
           * @param {Boolean} supress_event if set to `true` the `changed.jstree` event won't be triggered
           * @param {Boolean} prevent_open if set to `true` parents of the selected node won't be opened
           * @trigger select_node.jstree, changed.jstree
           */
          select_node: function(obj, supress_event, prevent_open, e) {
            var dom, t1, t2, th;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.select_node(obj[t1], supress_event, prevent_open, e);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            if (!obj.state.selected) {
              obj.state.selected = true;
              this._data.core.selected.push(obj.id);
              if (!prevent_open) {
                dom = this._open_to(obj);
              }
              if (dom && dom.length) {
                dom.children(".jstree-anchor").addClass("jstree-clicked").attr("aria-selected", true);
              }
              this.trigger("select_node", { "node": obj, "selected": this._data.core.selected, "event": e });
              if (!supress_event) {
                this.trigger("changed", { "action": "select_node", "node": obj, "selected": this._data.core.selected, "event": e });
              }
            }
          },
          /**
           * deselect a node
           * @name deselect_node(obj [, supress_event])
           * @param {mixed} obj an array can be used to deselect multiple nodes
           * @param {Boolean} supress_event if set to `true` the `changed.jstree` event won't be triggered
           * @trigger deselect_node.jstree, changed.jstree
           */
          deselect_node: function(obj, supress_event, e) {
            var t1, t2, dom;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.deselect_node(obj[t1], supress_event, e);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            if (obj.state.selected) {
              obj.state.selected = false;
              this._data.core.selected = $2.vakata.array_remove_item(this._data.core.selected, obj.id);
              if (dom.length) {
                dom.children(".jstree-anchor").removeClass("jstree-clicked").attr("aria-selected", false);
              }
              this.trigger("deselect_node", { "node": obj, "selected": this._data.core.selected, "event": e });
              if (!supress_event) {
                this.trigger("changed", { "action": "deselect_node", "node": obj, "selected": this._data.core.selected, "event": e });
              }
            }
          },
          /**
           * select all nodes in the tree
           * @name select_all([supress_event])
           * @param {Boolean} supress_event if set to `true` the `changed.jstree` event won't be triggered
           * @trigger select_all.jstree, changed.jstree
           */
          select_all: function(supress_event) {
            var tmp = this._data.core.selected.concat([]), i, j;
            this._data.core.selected = this._model.data[$2.jstree.root].children_d.concat();
            for (i = 0, j = this._data.core.selected.length; i < j; i++) {
              if (this._model.data[this._data.core.selected[i]]) {
                this._model.data[this._data.core.selected[i]].state.selected = true;
              }
            }
            this.redraw(true);
            this.trigger("select_all", { "selected": this._data.core.selected });
            if (!supress_event) {
              this.trigger("changed", { "action": "select_all", "selected": this._data.core.selected, "old_selection": tmp });
            }
          },
          /**
           * deselect all selected nodes
           * @name deselect_all([supress_event])
           * @param {Boolean} supress_event if set to `true` the `changed.jstree` event won't be triggered
           * @trigger deselect_all.jstree, changed.jstree
           */
          deselect_all: function(supress_event) {
            var tmp = this._data.core.selected.concat([]), i, j;
            for (i = 0, j = this._data.core.selected.length; i < j; i++) {
              if (this._model.data[this._data.core.selected[i]]) {
                this._model.data[this._data.core.selected[i]].state.selected = false;
              }
            }
            this._data.core.selected = [];
            this.element.find(".jstree-clicked").removeClass("jstree-clicked").attr("aria-selected", false);
            this.trigger("deselect_all", { "selected": this._data.core.selected, "node": tmp });
            if (!supress_event) {
              this.trigger("changed", { "action": "deselect_all", "selected": this._data.core.selected, "old_selection": tmp });
            }
          },
          /**
           * checks if a node is selected
           * @name is_selected(obj)
           * @param  {mixed}  obj
           * @return {Boolean}
           */
          is_selected: function(obj) {
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            return obj.state.selected;
          },
          /**
           * get an array of all selected nodes
           * @name get_selected([full])
           * @param  {mixed}  full if set to `true` the returned array will consist of the full node objects, otherwise - only IDs will be returned
           * @return {Array}
           */
          get_selected: function(full) {
            return full ? $2.map(this._data.core.selected, function(i) {
              return this.get_node(i);
            }.bind(this)) : this._data.core.selected.slice();
          },
          /**
           * get an array of all top level selected nodes (ignoring children of selected nodes)
           * @name get_top_selected([full])
           * @param  {mixed}  full if set to `true` the returned array will consist of the full node objects, otherwise - only IDs will be returned
           * @return {Array}
           */
          get_top_selected: function(full) {
            var tmp = this.get_selected(true), obj = {}, i, j, k, l;
            for (i = 0, j = tmp.length; i < j; i++) {
              obj[tmp[i].id] = tmp[i];
            }
            for (i = 0, j = tmp.length; i < j; i++) {
              for (k = 0, l = tmp[i].children_d.length; k < l; k++) {
                if (obj[tmp[i].children_d[k]]) {
                  delete obj[tmp[i].children_d[k]];
                }
              }
            }
            tmp = [];
            for (i in obj) {
              if (obj.hasOwnProperty(i)) {
                tmp.push(i);
              }
            }
            return full ? $2.map(tmp, function(i2) {
              return this.get_node(i2);
            }.bind(this)) : tmp;
          },
          /**
           * get an array of all bottom level selected nodes (ignoring selected parents)
           * @name get_bottom_selected([full])
           * @param  {mixed}  full if set to `true` the returned array will consist of the full node objects, otherwise - only IDs will be returned
           * @return {Array}
           */
          get_bottom_selected: function(full) {
            var tmp = this.get_selected(true), obj = [], i, j;
            for (i = 0, j = tmp.length; i < j; i++) {
              if (!tmp[i].children.length) {
                obj.push(tmp[i].id);
              }
            }
            return full ? $2.map(obj, function(i2) {
              return this.get_node(i2);
            }.bind(this)) : obj;
          },
          /**
           * gets the current state of the tree so that it can be restored later with `set_state(state)`. Used internally.
           * @name get_state()
           * @private
           * @return {Object}
           */
          get_state: function() {
            var state = {
              "core": {
                "open": [],
                "loaded": [],
                "scroll": {
                  "left": this.element.scrollLeft(),
                  "top": this.element.scrollTop()
                },
                /*!
                'themes' : {
                	'name' : this.get_theme(),
                	'icons' : this._data.core.themes.icons,
                	'dots' : this._data.core.themes.dots
                },
                */
                "selected": []
              }
            }, i;
            for (i in this._model.data) {
              if (this._model.data.hasOwnProperty(i)) {
                if (i !== $2.jstree.root) {
                  if (this._model.data[i].state.loaded && this.settings.core.loaded_state) {
                    state.core.loaded.push(i);
                  }
                  if (this._model.data[i].state.opened) {
                    state.core.open.push(i);
                  }
                  if (this._model.data[i].state.selected) {
                    state.core.selected.push(i);
                  }
                }
              }
            }
            return state;
          },
          /**
           * sets the state of the tree. Used internally.
           * @name set_state(state [, callback])
           * @private
           * @param {Object} state the state to restore. Keep in mind this object is passed by reference and jstree will modify it.
           * @param {Function} callback an optional function to execute once the state is restored.
           * @trigger set_state.jstree
           */
          set_state: function(state, callback) {
            if (state) {
              if (state.core && state.core.selected && state.core.initial_selection === undefined2) {
                state.core.initial_selection = this._data.core.selected.concat([]).sort().join(",");
              }
              if (state.core) {
                var res, n, t, _this, i;
                if (state.core.loaded) {
                  if (!this.settings.core.loaded_state || !$2.vakata.is_array(state.core.loaded) || !state.core.loaded.length) {
                    delete state.core.loaded;
                    this.set_state(state, callback);
                  } else {
                    this._load_nodes(state.core.loaded, function(nodes) {
                      delete state.core.loaded;
                      this.set_state(state, callback);
                    });
                  }
                  return false;
                }
                if (state.core.open) {
                  if (!$2.vakata.is_array(state.core.open) || !state.core.open.length) {
                    delete state.core.open;
                    this.set_state(state, callback);
                  } else {
                    this._load_nodes(state.core.open, function(nodes) {
                      this.open_node(nodes, false, 0);
                      delete state.core.open;
                      this.set_state(state, callback);
                    });
                  }
                  return false;
                }
                if (state.core.scroll) {
                  if (state.core.scroll && state.core.scroll.left !== undefined2) {
                    this.element.scrollLeft(state.core.scroll.left);
                  }
                  if (state.core.scroll && state.core.scroll.top !== undefined2) {
                    this.element.scrollTop(state.core.scroll.top);
                  }
                  delete state.core.scroll;
                  this.set_state(state, callback);
                  return false;
                }
                if (state.core.selected) {
                  _this = this;
                  if (state.core.initial_selection === undefined2 || state.core.initial_selection === this._data.core.selected.concat([]).sort().join(",")) {
                    this.deselect_all();
                    $2.each(state.core.selected, function(i2, v) {
                      _this.select_node(v, false, true);
                    });
                  }
                  delete state.core.initial_selection;
                  delete state.core.selected;
                  this.set_state(state, callback);
                  return false;
                }
                for (i in state) {
                  if (state.hasOwnProperty(i) && i !== "core" && $2.inArray(i, this.settings.plugins) === -1) {
                    delete state[i];
                  }
                }
                if ($2.isEmptyObject(state.core)) {
                  delete state.core;
                  this.set_state(state, callback);
                  return false;
                }
              }
              if ($2.isEmptyObject(state)) {
                state = null;
                if (callback) {
                  callback.call(this);
                }
                this.trigger("set_state");
                return false;
              }
              return true;
            }
            return false;
          },
          /**
           * refreshes the tree - all nodes are reloaded with calls to `load_node`.
           * @name refresh()
           * @param {Boolean} skip_loading an option to skip showing the loading indicator
           * @param {Mixed} forget_state if set to `true` state will not be reapplied, if set to a function (receiving the current state as argument) the result of that function will be used as state
           * @trigger refresh.jstree
           */
          refresh: function(skip_loading, forget_state) {
            this._data.core.state = forget_state === true ? {} : this.get_state();
            if (forget_state && $2.vakata.is_function(forget_state)) {
              this._data.core.state = forget_state.call(this, this._data.core.state);
            }
            this._cnt = 0;
            this._model.data = {};
            this._model.data[$2.jstree.root] = {
              id: $2.jstree.root,
              parent: null,
              parents: [],
              children: [],
              children_d: [],
              state: { loaded: false }
            };
            this._data.core.selected = [];
            this._data.core.last_clicked = null;
            this._data.core.focused = null;
            var c = this.get_container_ul()[0].className;
            if (!skip_loading) {
              this.element.html("<ul class='" + c + "' role='group'><li class='jstree-initial-node jstree-loading jstree-leaf jstree-last' role='none' id='j" + this._id + "_loading'><i class='jstree-icon jstree-ocl'></i><a class='jstree-anchor' role='treeitem' href='#'><i class='jstree-icon jstree-themeicon-hidden'></i>" + this.get_string("Loading ...") + "</a></li></ul>");
              this.element.attr("aria-activedescendant", "j" + this._id + "_loading");
            }
            this.load_node($2.jstree.root, function(o, s) {
              if (s) {
                this.get_container_ul()[0].className = c;
                if (this._firstChild(this.get_container_ul()[0])) {
                  this.element.attr("aria-activedescendant", this._firstChild(this.get_container_ul()[0]).id);
                }
                this.set_state($2.extend(true, {}, this._data.core.state), function() {
                  this.trigger("refresh");
                });
              }
              this._data.core.state = null;
            });
          },
          /**
           * refreshes a node in the tree (reload its children) all opened nodes inside that node are reloaded with calls to `load_node`.
           * @name refresh_node(obj)
           * @param  {mixed} obj the node
           * @trigger refresh_node.jstree
           */
          refresh_node: function(obj) {
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            var opened = [], to_load = [], s = this._data.core.selected.concat([]);
            to_load.push(obj.id);
            if (obj.state.opened === true) {
              opened.push(obj.id);
            }
            this.get_node(obj, true).find(".jstree-open").each(function() {
              to_load.push(this.id);
              opened.push(this.id);
            });
            this._load_nodes(to_load, function(nodes) {
              this.open_node(opened, false, 0);
              this.select_node(s);
              this.trigger("refresh_node", { "node": obj, "nodes": nodes });
            }.bind(this), false, true);
          },
          /**
           * set (change) the ID of a node
           * @name set_id(obj, id)
           * @param  {mixed} obj the node
           * @param  {String} id the new ID
           * @return {Boolean}
           * @trigger set_id.jstree
           */
          set_id: function(obj, id) {
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            var i, j, m = this._model.data, old = obj.id;
            id = id.toString();
            m[obj.parent].children[$2.inArray(obj.id, m[obj.parent].children)] = id;
            for (i = 0, j = obj.parents.length; i < j; i++) {
              m[obj.parents[i]].children_d[$2.inArray(obj.id, m[obj.parents[i]].children_d)] = id;
            }
            for (i = 0, j = obj.children.length; i < j; i++) {
              m[obj.children[i]].parent = id;
            }
            for (i = 0, j = obj.children_d.length; i < j; i++) {
              m[obj.children_d[i]].parents[$2.inArray(obj.id, m[obj.children_d[i]].parents)] = id;
            }
            i = $2.inArray(obj.id, this._data.core.selected);
            if (i !== -1) {
              this._data.core.selected[i] = id;
            }
            i = this.get_node(obj.id, true);
            if (i) {
              i.attr("id", id);
              if (this.element.attr("aria-activedescendant") === obj.id) {
                this.element.attr("aria-activedescendant", id);
              }
            }
            delete m[obj.id];
            obj.id = id;
            obj.li_attr.id = id;
            m[id] = obj;
            this.trigger("set_id", { "node": obj, "new": obj.id, "old": old });
            return true;
          },
          /**
           * get the text value of a node
           * @name get_text(obj)
           * @param  {mixed} obj the node
           * @return {String}
           */
          get_text: function(obj) {
            obj = this.get_node(obj);
            return !obj || obj.id === $2.jstree.root ? false : obj.text;
          },
          /**
           * set the text value of a node. Used internally, please use `rename_node(obj, val)`.
           * @private
           * @name set_text(obj, val)
           * @param  {mixed} obj the node, you can pass an array to set the text on multiple nodes
           * @param  {String} val the new text value
           * @return {Boolean}
           * @trigger set_text.jstree
           */
          set_text: function(obj, val) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.set_text(obj[t1], val);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            obj.text = val;
            if (this.get_node(obj, true).length) {
              this.redraw_node(obj.id);
            }
            this.trigger("set_text", { "obj": obj, "text": val });
            return true;
          },
          /**
           * gets a JSON representation of a node (or the whole tree)
           * @name get_json([obj, options])
           * @param  {mixed} obj
           * @param  {Object} options
           * @param  {Boolean} options.no_state do not return state information
           * @param  {Boolean} options.no_id do not return ID
           * @param  {Boolean} options.no_children do not include children
           * @param  {Boolean} options.no_data do not include node data
           * @param  {Boolean} options.no_li_attr do not include LI attributes
           * @param  {Boolean} options.no_a_attr do not include A attributes
           * @param  {Boolean} options.flat return flat JSON instead of nested
           * @return {Object}
           */
          get_json: function(obj, options, flat) {
            obj = this.get_node(obj || $2.jstree.root);
            if (!obj) {
              return false;
            }
            if (options && options.flat && !flat) {
              flat = [];
            }
            var tmp = {
              "id": obj.id,
              "text": obj.text,
              "icon": this.get_icon(obj),
              "li_attr": $2.extend(true, {}, obj.li_attr),
              "a_attr": $2.extend(true, {}, obj.a_attr),
              "state": {},
              "data": options && options.no_data ? false : $2.extend(true, $2.vakata.is_array(obj.data) ? [] : {}, obj.data)
              //( this.get_node(obj, true).length ? this.get_node(obj, true).data() : obj.data ),
            }, i, j;
            if (options && options.flat) {
              tmp.parent = obj.parent;
            } else {
              tmp.children = [];
            }
            if (!options || !options.no_state) {
              for (i in obj.state) {
                if (obj.state.hasOwnProperty(i)) {
                  tmp.state[i] = obj.state[i];
                }
              }
            } else {
              delete tmp.state;
            }
            if (options && options.no_li_attr) {
              delete tmp.li_attr;
            }
            if (options && options.no_a_attr) {
              delete tmp.a_attr;
            }
            if (options && options.no_id) {
              delete tmp.id;
              if (tmp.li_attr && tmp.li_attr.id) {
                delete tmp.li_attr.id;
              }
              if (tmp.a_attr && tmp.a_attr.id) {
                delete tmp.a_attr.id;
              }
            }
            if (options && options.flat && obj.id !== $2.jstree.root) {
              flat.push(tmp);
            }
            if (!options || !options.no_children) {
              for (i = 0, j = obj.children.length; i < j; i++) {
                if (options && options.flat) {
                  this.get_json(obj.children[i], options, flat);
                } else {
                  tmp.children.push(this.get_json(obj.children[i], options));
                }
              }
            }
            return options && options.flat ? flat : obj.id === $2.jstree.root ? tmp.children : tmp;
          },
          /**
           * create a new node (do not confuse with load_node)
           * @name create_node([par, node, pos, callback, is_loaded])
           * @param  {mixed}   par       the parent node (to create a root node use either "#" (string) or `null`)
           * @param  {mixed}   node      the data for the new node (a valid JSON object, or a simple string with the name)
           * @param  {mixed}   pos       the index at which to insert the node, "first" and "last" are also supported, default is "last"
           * @param  {Function} callback a function to be called once the node is created
           * @param  {Boolean} is_loaded internal argument indicating if the parent node was succesfully loaded
           * @return {String}            the ID of the newly create node
           * @trigger model.jstree, create_node.jstree
           */
          create_node: function(par, node, pos, callback, is_loaded) {
            if (par === null) {
              par = $2.jstree.root;
            }
            par = this.get_node(par);
            if (!par) {
              return false;
            }
            pos = pos === undefined2 ? "last" : pos;
            if (!pos.toString().match(/^(before|after)$/) && !is_loaded && !this.is_loaded(par)) {
              return this.load_node(par, function() {
                this.create_node(par, node, pos, callback, true);
              });
            }
            if (!node) {
              node = { "text": this.get_string("New node") };
            }
            if (typeof node === "string") {
              node = { "text": node };
            } else {
              node = $2.extend(true, {}, node);
            }
            if (node.text === undefined2) {
              node.text = this.get_string("New node");
            }
            var tmp, dpc, i, j;
            if (par.id === $2.jstree.root) {
              if (pos === "before") {
                pos = "first";
              }
              if (pos === "after") {
                pos = "last";
              }
            }
            switch (pos) {
              case "before":
                tmp = this.get_node(par.parent);
                pos = $2.inArray(par.id, tmp.children);
                par = tmp;
                break;
              case "after":
                tmp = this.get_node(par.parent);
                pos = $2.inArray(par.id, tmp.children) + 1;
                par = tmp;
                break;
              case "inside":
              case "first":
                pos = 0;
                break;
              case "last":
                pos = par.children.length;
                break;
              default:
                if (!pos) {
                  pos = 0;
                }
                break;
            }
            if (pos > par.children.length) {
              pos = par.children.length;
            }
            if (node.id === undefined2) {
              node.id = true;
            }
            if (!this.check("create_node", node, par, pos)) {
              this.settings.core.error.call(this, this._data.core.last_error);
              return false;
            }
            if (node.id === true) {
              delete node.id;
            }
            node = this._parse_model_from_json(node, par.id, par.parents.concat());
            if (!node) {
              return false;
            }
            tmp = this.get_node(node);
            dpc = [];
            dpc.push(node);
            dpc = dpc.concat(tmp.children_d);
            this.trigger("model", { "nodes": dpc, "parent": par.id });
            par.children_d = par.children_d.concat(dpc);
            for (i = 0, j = par.parents.length; i < j; i++) {
              this._model.data[par.parents[i]].children_d = this._model.data[par.parents[i]].children_d.concat(dpc);
            }
            node = tmp;
            tmp = [];
            for (i = 0, j = par.children.length; i < j; i++) {
              tmp[i >= pos ? i + 1 : i] = par.children[i];
            }
            tmp[pos] = node.id;
            par.children = tmp;
            this.redraw_node(par, true);
            this.trigger("create_node", { "node": this.get_node(node), "parent": par.id, "position": pos });
            if (callback) {
              callback.call(this, this.get_node(node));
            }
            return node.id;
          },
          /**
           * set the text value of a node
           * @name rename_node(obj, val)
           * @param  {mixed} obj the node, you can pass an array to rename multiple nodes to the same name
           * @param  {String} val the new text value
           * @return {Boolean}
           * @trigger rename_node.jstree
           */
          rename_node: function(obj, val) {
            var t1, t2, old;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.rename_node(obj[t1], val);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            old = obj.text;
            if (!this.check("rename_node", obj, this.get_parent(obj), val)) {
              this.settings.core.error.call(this, this._data.core.last_error);
              return false;
            }
            this.set_text(obj, val);
            this.trigger("rename_node", { "node": obj, "text": val, "old": old });
            return true;
          },
          /**
           * remove a node
           * @name delete_node(obj)
           * @param  {mixed} obj the node, you can pass an array to delete multiple nodes
           * @return {Boolean}
           * @trigger delete_node.jstree, changed.jstree
           */
          delete_node: function(obj) {
            var t1, t2, par, pos, tmp, i, j, k, l, c, top, lft;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.delete_node(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            par = this.get_node(obj.parent);
            pos = $2.inArray(obj.id, par.children);
            c = false;
            if (!this.check("delete_node", obj, par, pos)) {
              this.settings.core.error.call(this, this._data.core.last_error);
              return false;
            }
            if (pos !== -1) {
              par.children = $2.vakata.array_remove(par.children, pos);
            }
            tmp = obj.children_d.concat([]);
            tmp.push(obj.id);
            for (i = 0, j = obj.parents.length; i < j; i++) {
              this._model.data[obj.parents[i]].children_d = $2.vakata.array_filter(this._model.data[obj.parents[i]].children_d, function(v) {
                return $2.inArray(v, tmp) === -1;
              });
            }
            for (k = 0, l = tmp.length; k < l; k++) {
              if (this._model.data[tmp[k]].state.selected) {
                c = true;
                break;
              }
            }
            if (c) {
              this._data.core.selected = $2.vakata.array_filter(this._data.core.selected, function(v) {
                return $2.inArray(v, tmp) === -1;
              });
            }
            this.trigger("delete_node", { "node": obj, "parent": par.id });
            if (c) {
              this.trigger("changed", { "action": "delete_node", "node": obj, "selected": this._data.core.selected, "parent": par.id });
            }
            for (k = 0, l = tmp.length; k < l; k++) {
              delete this._model.data[tmp[k]];
            }
            if ($2.inArray(this._data.core.focused, tmp) !== -1) {
              this._data.core.focused = null;
              top = this.element[0].scrollTop;
              lft = this.element[0].scrollLeft;
              if (par.id === $2.jstree.root) {
                if (this._model.data[$2.jstree.root].children[0]) {
                  this.get_node(this._model.data[$2.jstree.root].children[0], true).children(".jstree-anchor").trigger("focus");
                }
              } else {
                this.get_node(par, true).children(".jstree-anchor").trigger("focus");
              }
              this.element[0].scrollTop = top;
              this.element[0].scrollLeft = lft;
            }
            this.redraw_node(par, true);
            return true;
          },
          /**
           * check if an operation is premitted on the tree. Used internally.
           * @private
           * @name check(chk, obj, par, pos)
           * @param  {String} chk the operation to check, can be "create_node", "rename_node", "delete_node", "copy_node" or "move_node"
           * @param  {mixed} obj the node
           * @param  {mixed} par the parent
           * @param  {mixed} pos the position to insert at, or if "rename_node" - the new name
           * @param  {mixed} more some various additional information, for example if a "move_node" operations is triggered by DND this will be the hovered node
           * @return {Boolean}
           */
          check: function(chk, obj, par, pos, more) {
            obj = obj && obj.id ? obj : this.get_node(obj);
            par = par && par.id ? par : this.get_node(par);
            var tmp = chk.match(/^(move_node|copy_node|create_node)$/i) ? par : obj, chc = this.settings.core.check_callback;
            if (chk === "move_node" || chk === "copy_node") {
              if ((!more || !more.is_multi) && (chk === "move_node" && $2.inArray(obj.id, par.children) === pos)) {
                this._data.core.last_error = { "error": "check", "plugin": "core", "id": "core_08", "reason": "Moving node to its current position", "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && obj.id ? obj.id : false, "par": par && par.id ? par.id : false }) };
                return false;
              }
              if ((!more || !more.is_multi) && (obj.id === par.id || chk === "move_node" && $2.inArray(obj.id, par.children) === pos || $2.inArray(par.id, obj.children_d) !== -1)) {
                this._data.core.last_error = { "error": "check", "plugin": "core", "id": "core_01", "reason": "Moving parent inside child", "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && obj.id ? obj.id : false, "par": par && par.id ? par.id : false }) };
                return false;
              }
            }
            if (tmp && tmp.data) {
              tmp = tmp.data;
            }
            if (tmp && tmp.functions && (tmp.functions[chk] === false || tmp.functions[chk] === true)) {
              if (tmp.functions[chk] === false) {
                this._data.core.last_error = { "error": "check", "plugin": "core", "id": "core_02", "reason": "Node data prevents function: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && obj.id ? obj.id : false, "par": par && par.id ? par.id : false }) };
              }
              return tmp.functions[chk];
            }
            if (chc === false || $2.vakata.is_function(chc) && chc.call(this, chk, obj, par, pos, more) === false || chc && chc[chk] === false) {
              this._data.core.last_error = { "error": "check", "plugin": "core", "id": "core_03", "reason": "User config for core.check_callback prevents function: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && obj.id ? obj.id : false, "par": par && par.id ? par.id : false }) };
              return false;
            }
            return true;
          },
          /**
           * get the last error
           * @name last_error()
           * @return {Object}
           */
          last_error: function() {
            return this._data.core.last_error;
          },
          /**
           * move a node to a new parent
           * @name move_node(obj, par [, pos, callback, is_loaded])
           * @param  {mixed} obj the node to move, pass an array to move multiple nodes
           * @param  {mixed} par the new parent
           * @param  {mixed} pos the position to insert at (besides integer values, "first" and "last" are supported, as well as "before" and "after"), defaults to integer `0`
           * @param  {function} callback a function to call once the move is completed, receives 3 arguments - the node, the new parent and the position
           * @param  {Boolean} is_loaded internal parameter indicating if the parent node has been loaded
           * @param  {Boolean} skip_redraw internal parameter indicating if the tree should be redrawn
           * @param  {Boolean} instance internal parameter indicating if the node comes from another instance
           * @trigger move_node.jstree
           */
          move_node: function(obj, par, pos, callback, is_loaded, skip_redraw, origin) {
            var t1, t2, old_par, old_pos, new_par, old_ins, is_multi, dpc, tmp, i, j, k, l, p;
            par = this.get_node(par);
            pos = pos === undefined2 ? 0 : pos;
            if (!par) {
              return false;
            }
            if (!pos.toString().match(/^(before|after)$/) && !is_loaded && !this.is_loaded(par)) {
              return this.load_node(par, function() {
                this.move_node(obj, par, pos, callback, true, false, origin);
              });
            }
            if ($2.vakata.is_array(obj)) {
              if (obj.length === 1) {
                obj = obj[0];
              } else {
                for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                  if (tmp = this.move_node(obj[t1], par, pos, callback, is_loaded, false, origin)) {
                    par = tmp;
                    pos = "after";
                  }
                }
                this.redraw();
                return true;
              }
            }
            obj = obj && obj.id !== undefined2 ? obj : this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            old_par = (obj.parent || $2.jstree.root).toString();
            new_par = !pos.toString().match(/^(before|after)$/) || par.id === $2.jstree.root ? par : this.get_node(par.parent);
            old_ins = origin ? origin : this._model.data[obj.id] ? this : $2.jstree.reference(obj.id);
            is_multi = !old_ins || !old_ins._id || this._id !== old_ins._id;
            old_pos = old_ins && old_ins._id && old_par && old_ins._model.data[old_par] && old_ins._model.data[old_par].children ? $2.inArray(obj.id, old_ins._model.data[old_par].children) : -1;
            if (old_ins && old_ins._id) {
              obj = old_ins._model.data[obj.id];
            }
            if (is_multi) {
              if (tmp = this.copy_node(obj, par, pos, callback, is_loaded, false, origin)) {
                if (old_ins) {
                  old_ins.delete_node(obj);
                }
                return tmp;
              }
              return false;
            }
            if (par.id === $2.jstree.root) {
              if (pos === "before") {
                pos = "first";
              }
              if (pos === "after") {
                pos = "last";
              }
            }
            switch (pos) {
              case "before":
                pos = $2.inArray(par.id, new_par.children);
                break;
              case "after":
                pos = $2.inArray(par.id, new_par.children) + 1;
                break;
              case "inside":
              case "first":
                pos = 0;
                break;
              case "last":
                pos = new_par.children.length;
                break;
              default:
                if (!pos) {
                  pos = 0;
                }
                break;
            }
            if (pos > new_par.children.length) {
              pos = new_par.children.length;
            }
            if (!this.check("move_node", obj, new_par, pos, { "core": true, "origin": origin, "is_multi": old_ins && old_ins._id && old_ins._id !== this._id, "is_foreign": !old_ins || !old_ins._id })) {
              this.settings.core.error.call(this, this._data.core.last_error);
              return false;
            }
            if (obj.parent === new_par.id) {
              dpc = new_par.children.concat();
              tmp = $2.inArray(obj.id, dpc);
              if (tmp !== -1) {
                dpc = $2.vakata.array_remove(dpc, tmp);
                if (pos > tmp) {
                  pos--;
                }
              }
              tmp = [];
              for (i = 0, j = dpc.length; i < j; i++) {
                tmp[i >= pos ? i + 1 : i] = dpc[i];
              }
              tmp[pos] = obj.id;
              new_par.children = tmp;
              this._node_changed(new_par.id);
              this.redraw(new_par.id === $2.jstree.root);
            } else {
              tmp = obj.children_d.concat();
              tmp.push(obj.id);
              for (i = 0, j = obj.parents.length; i < j; i++) {
                dpc = [];
                p = old_ins._model.data[obj.parents[i]].children_d;
                for (k = 0, l = p.length; k < l; k++) {
                  if ($2.inArray(p[k], tmp) === -1) {
                    dpc.push(p[k]);
                  }
                }
                old_ins._model.data[obj.parents[i]].children_d = dpc;
              }
              old_ins._model.data[old_par].children = $2.vakata.array_remove_item(old_ins._model.data[old_par].children, obj.id);
              for (i = 0, j = new_par.parents.length; i < j; i++) {
                this._model.data[new_par.parents[i]].children_d = this._model.data[new_par.parents[i]].children_d.concat(tmp);
              }
              dpc = [];
              for (i = 0, j = new_par.children.length; i < j; i++) {
                dpc[i >= pos ? i + 1 : i] = new_par.children[i];
              }
              dpc[pos] = obj.id;
              new_par.children = dpc;
              new_par.children_d.push(obj.id);
              new_par.children_d = new_par.children_d.concat(obj.children_d);
              obj.parent = new_par.id;
              tmp = new_par.parents.concat();
              tmp.unshift(new_par.id);
              p = obj.parents.length;
              obj.parents = tmp;
              tmp = tmp.concat();
              for (i = 0, j = obj.children_d.length; i < j; i++) {
                this._model.data[obj.children_d[i]].parents = this._model.data[obj.children_d[i]].parents.slice(0, p * -1);
                Array.prototype.push.apply(this._model.data[obj.children_d[i]].parents, tmp);
              }
              if (old_par === $2.jstree.root || new_par.id === $2.jstree.root) {
                this._model.force_full_redraw = true;
              }
              if (!this._model.force_full_redraw) {
                this._node_changed(old_par);
                this._node_changed(new_par.id);
              }
              if (!skip_redraw) {
                this.redraw();
              }
            }
            if (callback) {
              callback.call(this, obj, new_par, pos);
            }
            this.trigger("move_node", { "node": obj, "parent": new_par.id, "position": pos, "old_parent": old_par, "old_position": old_pos, "is_multi": old_ins && old_ins._id && old_ins._id !== this._id, "is_foreign": !old_ins || !old_ins._id, "old_instance": old_ins, "new_instance": this });
            return obj.id;
          },
          /**
           * copy a node to a new parent
           * @name copy_node(obj, par [, pos, callback, is_loaded])
           * @param  {mixed} obj the node to copy, pass an array to copy multiple nodes
           * @param  {mixed} par the new parent
           * @param  {mixed} pos the position to insert at (besides integer values, "first" and "last" are supported, as well as "before" and "after"), defaults to integer `0`
           * @param  {function} callback a function to call once the move is completed, receives 3 arguments - the node, the new parent and the position
           * @param  {Boolean} is_loaded internal parameter indicating if the parent node has been loaded
           * @param  {Boolean} skip_redraw internal parameter indicating if the tree should be redrawn
           * @param  {Boolean} instance internal parameter indicating if the node comes from another instance
           * @trigger model.jstree copy_node.jstree
           */
          copy_node: function(obj, par, pos, callback, is_loaded, skip_redraw, origin) {
            var t1, t2, dpc, tmp, i, j, node, old_par, new_par, old_ins, is_multi;
            par = this.get_node(par);
            pos = pos === undefined2 ? 0 : pos;
            if (!par) {
              return false;
            }
            if (!pos.toString().match(/^(before|after)$/) && !is_loaded && !this.is_loaded(par)) {
              return this.load_node(par, function() {
                this.copy_node(obj, par, pos, callback, true, false, origin);
              });
            }
            if ($2.vakata.is_array(obj)) {
              if (obj.length === 1) {
                obj = obj[0];
              } else {
                for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                  if (tmp = this.copy_node(obj[t1], par, pos, callback, is_loaded, true, origin)) {
                    par = tmp;
                    pos = "after";
                  }
                }
                this.redraw();
                return true;
              }
            }
            obj = obj && obj.id !== undefined2 ? obj : this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            old_par = (obj.parent || $2.jstree.root).toString();
            new_par = !pos.toString().match(/^(before|after)$/) || par.id === $2.jstree.root ? par : this.get_node(par.parent);
            old_ins = origin ? origin : this._model.data[obj.id] ? this : $2.jstree.reference(obj.id);
            is_multi = !old_ins || !old_ins._id || this._id !== old_ins._id;
            if (old_ins && old_ins._id) {
              obj = old_ins._model.data[obj.id];
            }
            if (par.id === $2.jstree.root) {
              if (pos === "before") {
                pos = "first";
              }
              if (pos === "after") {
                pos = "last";
              }
            }
            switch (pos) {
              case "before":
                pos = $2.inArray(par.id, new_par.children);
                break;
              case "after":
                pos = $2.inArray(par.id, new_par.children) + 1;
                break;
              case "inside":
              case "first":
                pos = 0;
                break;
              case "last":
                pos = new_par.children.length;
                break;
              default:
                if (!pos) {
                  pos = 0;
                }
                break;
            }
            if (pos > new_par.children.length) {
              pos = new_par.children.length;
            }
            if (!this.check("copy_node", obj, new_par, pos, { "core": true, "origin": origin, "is_multi": old_ins && old_ins._id && old_ins._id !== this._id, "is_foreign": !old_ins || !old_ins._id })) {
              this.settings.core.error.call(this, this._data.core.last_error);
              return false;
            }
            node = old_ins ? old_ins.get_json(obj, { no_id: true, no_data: true, no_state: true }) : obj;
            if (!node) {
              return false;
            }
            if (node.id === true) {
              delete node.id;
            }
            node = this._parse_model_from_json(node, new_par.id, new_par.parents.concat());
            if (!node) {
              return false;
            }
            tmp = this.get_node(node);
            if (obj && obj.state && obj.state.loaded === false) {
              tmp.state.loaded = false;
            }
            dpc = [];
            dpc.push(node);
            dpc = dpc.concat(tmp.children_d);
            this.trigger("model", { "nodes": dpc, "parent": new_par.id });
            for (i = 0, j = new_par.parents.length; i < j; i++) {
              this._model.data[new_par.parents[i]].children_d = this._model.data[new_par.parents[i]].children_d.concat(dpc);
            }
            dpc = [];
            for (i = 0, j = new_par.children.length; i < j; i++) {
              dpc[i >= pos ? i + 1 : i] = new_par.children[i];
            }
            dpc[pos] = tmp.id;
            new_par.children = dpc;
            new_par.children_d.push(tmp.id);
            new_par.children_d = new_par.children_d.concat(tmp.children_d);
            if (new_par.id === $2.jstree.root) {
              this._model.force_full_redraw = true;
            }
            if (!this._model.force_full_redraw) {
              this._node_changed(new_par.id);
            }
            if (!skip_redraw) {
              this.redraw(new_par.id === $2.jstree.root);
            }
            if (callback) {
              callback.call(this, tmp, new_par, pos);
            }
            this.trigger("copy_node", { "node": tmp, "original": obj, "parent": new_par.id, "position": pos, "old_parent": old_par, "old_position": old_ins && old_ins._id && old_par && old_ins._model.data[old_par] && old_ins._model.data[old_par].children ? $2.inArray(obj.id, old_ins._model.data[old_par].children) : -1, "is_multi": old_ins && old_ins._id && old_ins._id !== this._id, "is_foreign": !old_ins || !old_ins._id, "old_instance": old_ins, "new_instance": this });
            return tmp.id;
          },
          /**
           * cut a node (a later call to `paste(obj)` would move the node)
           * @name cut(obj)
           * @param  {mixed} obj multiple objects can be passed using an array
           * @trigger cut.jstree
           */
          cut: function(obj) {
            if (!obj) {
              obj = this._data.core.selected.concat();
            }
            if (!$2.vakata.is_array(obj)) {
              obj = [obj];
            }
            if (!obj.length) {
              return false;
            }
            var tmp = [], o, t1, t2;
            for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
              o = this.get_node(obj[t1]);
              if (o && (o.id || o.id === 0) && o.id !== $2.jstree.root) {
                tmp.push(o);
              }
            }
            if (!tmp.length) {
              return false;
            }
            ccp_node = tmp;
            ccp_inst = this;
            ccp_mode = "move_node";
            this.trigger("cut", { "node": obj });
          },
          /**
           * copy a node (a later call to `paste(obj)` would copy the node)
           * @name copy(obj)
           * @param  {mixed} obj multiple objects can be passed using an array
           * @trigger copy.jstree
           */
          copy: function(obj) {
            if (!obj) {
              obj = this._data.core.selected.concat();
            }
            if (!$2.vakata.is_array(obj)) {
              obj = [obj];
            }
            if (!obj.length) {
              return false;
            }
            var tmp = [], o, t1, t2;
            for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
              o = this.get_node(obj[t1]);
              if (o && o.id !== undefined2 && o.id !== $2.jstree.root) {
                tmp.push(o);
              }
            }
            if (!tmp.length) {
              return false;
            }
            ccp_node = tmp;
            ccp_inst = this;
            ccp_mode = "copy_node";
            this.trigger("copy", { "node": obj });
          },
          /**
           * get the current buffer (any nodes that are waiting for a paste operation)
           * @name get_buffer()
           * @return {Object} an object consisting of `mode` ("copy_node" or "move_node"), `node` (an array of objects) and `inst` (the instance)
           */
          get_buffer: function() {
            return { "mode": ccp_mode, "node": ccp_node, "inst": ccp_inst };
          },
          /**
           * check if there is something in the buffer to paste
           * @name can_paste()
           * @return {Boolean}
           */
          can_paste: function() {
            return ccp_mode !== false && ccp_node !== false;
          },
          /**
           * copy or move the previously cut or copied nodes to a new parent
           * @name paste(obj [, pos])
           * @param  {mixed} obj the new parent
           * @param  {mixed} pos the position to insert at (besides integer, "first" and "last" are supported), defaults to integer `0`
           * @trigger paste.jstree
           */
          paste: function(obj, pos) {
            obj = this.get_node(obj);
            if (!obj || !ccp_mode || !ccp_mode.match(/^(copy_node|move_node)$/) || !ccp_node) {
              return false;
            }
            if (this[ccp_mode](ccp_node, obj, pos, false, false, false, ccp_inst)) {
              this.trigger("paste", { "parent": obj.id, "node": ccp_node, "mode": ccp_mode });
            }
            ccp_node = false;
            ccp_mode = false;
            ccp_inst = false;
          },
          /**
           * clear the buffer of previously copied or cut nodes
           * @name clear_buffer()
           * @trigger clear_buffer.jstree
           */
          clear_buffer: function() {
            ccp_node = false;
            ccp_mode = false;
            ccp_inst = false;
            this.trigger("clear_buffer");
          },
          /**
           * put a node in edit mode (input field to rename the node)
           * @name edit(obj [, default_text, callback])
           * @param  {mixed} obj
           * @param  {String} default_text the text to populate the input with (if omitted or set to a non-string value the node's text value is used)
           * @param  {Function} callback a function to be called once the text box is blurred, it is called in the instance's scope and receives the node, a status parameter (true if the rename is successful, false otherwise), a boolean indicating if the user cancelled the edit and the original unescaped value provided by the user. You can also access the node's title using .text
           */
          edit: function(obj, default_text, callback) {
            var rtl, w, a, s, t, h1, h2, fn, tmp, cancel = false;
            obj = this.get_node(obj);
            if (!obj) {
              return false;
            }
            if (!this.check("edit", obj, this.get_parent(obj))) {
              this.settings.core.error.call(this, this._data.core.last_error);
              return false;
            }
            tmp = obj;
            default_text = typeof default_text === "string" ? default_text : obj.text;
            this.set_text(obj, "");
            obj = this._open_to(obj);
            tmp.text = default_text;
            rtl = this._data.core.rtl;
            w = this.element.width();
            this._data.core.focused = tmp.id;
            a = obj.children(".jstree-anchor").trigger("focus");
            s = $2("<span></span>");
            t = default_text;
            h1 = $2("<div></div>", { css: { "position": "absolute", "top": "-200px", "left": rtl ? "0px" : "-1000px", "visibility": "hidden" } }).appendTo(document.body);
            h2 = $2("<input />", {
              "value": t,
              "class": "jstree-rename-input",
              // "size" : t.length,
              "css": {
                "padding": "0",
                "border": "1px solid silver",
                "box-sizing": "border-box",
                "display": "inline-block",
                "height": this._data.core.li_height + "px",
                "lineHeight": this._data.core.li_height + "px",
                "width": "150px"
                // will be set a bit further down
              },
              "on": {
                "blur": function(e) {
                  e.stopImmediatePropagation();
                  e.preventDefault();
                  var i = s.children(".jstree-rename-input"), v = i.val(), f = this.settings.core.force_text, nv;
                  if (v === "") {
                    v = t;
                  }
                  h1.remove();
                  s.replaceWith(a);
                  s.remove();
                  t = f ? t : $2("<div></div>").append($2.parseHTML(t)).html();
                  obj = this.get_node(obj);
                  this.set_text(obj, t);
                  nv = !!this.rename_node(obj, f ? $2("<div></div>").text(v).text() : $2("<div></div>").append($2.parseHTML(v)).html());
                  if (!nv) {
                    this.set_text(obj, t);
                  }
                  this._data.core.focused = tmp.id;
                  setTimeout(function() {
                    var node = this.get_node(tmp.id, true);
                    if (node.length) {
                      this._data.core.focused = tmp.id;
                      node.children(".jstree-anchor").trigger("focus");
                    }
                  }.bind(this), 0);
                  if (callback) {
                    callback.call(this, tmp, nv, cancel, v);
                  }
                  h2 = null;
                }.bind(this),
                "keydown": function(e) {
                  var key = e.which;
                  if (key === 27) {
                    cancel = true;
                    this.value = t;
                  }
                  if (key === 27 || key === 13 || key === 37 || key === 38 || key === 39 || key === 40 || key === 32) {
                    e.stopImmediatePropagation();
                  }
                  if (key === 27 || key === 13) {
                    e.preventDefault();
                    this.blur();
                  }
                },
                "click": function(e) {
                  e.stopImmediatePropagation();
                },
                "mousedown": function(e) {
                  e.stopImmediatePropagation();
                },
                "keyup": function(e) {
                  h2.width(Math.min(h1.text("pW" + this.value).width(), w));
                },
                "keypress": function(e) {
                  if (e.which === 13) {
                    return false;
                  }
                }
              }
            });
            fn = {
              fontFamily: a.css("fontFamily") || "",
              fontSize: a.css("fontSize") || "",
              fontWeight: a.css("fontWeight") || "",
              fontStyle: a.css("fontStyle") || "",
              fontStretch: a.css("fontStretch") || "",
              fontVariant: a.css("fontVariant") || "",
              letterSpacing: a.css("letterSpacing") || "",
              wordSpacing: a.css("wordSpacing") || ""
            };
            s.attr("class", a.attr("class")).append(a.contents().clone()).append(h2);
            a.replaceWith(s);
            h1.css(fn);
            h2.css(fn).width(Math.min(h1.text("pW" + h2[0].value).width(), w))[0].select();
            $2(document).one("mousedown.jstree touchstart.jstree dnd_start.vakata", function(e) {
              if (h2 && e.target !== h2) {
                $2(h2).trigger("blur");
              }
            });
          },
          /**
           * changes the theme
           * @name set_theme(theme_name [, theme_url])
           * @param {String} theme_name the name of the new theme to apply
           * @param {mixed} theme_url  the location of the CSS file for this theme. Omit or set to `false` if you manually included the file. Set to `true` to autoload from the `core.themes.dir` directory.
           * @trigger set_theme.jstree
           */
          set_theme: function(theme_name, theme_url) {
            if (!theme_name) {
              return false;
            }
            if (theme_url === true) {
              var dir = this.settings.core.themes.dir;
              if (!dir) {
                dir = $2.jstree.path + "/themes";
              }
              theme_url = dir + "/" + theme_name + "/style.css";
            }
            if (theme_url && $2.inArray(theme_url, themes_loaded) === -1) {
              $2("head").append('<link rel="stylesheet" href="' + theme_url + '" type="text/css" />');
              themes_loaded.push(theme_url);
            }
            if (this._data.core.themes.name) {
              this.element.removeClass("jstree-" + this._data.core.themes.name);
            }
            this._data.core.themes.name = theme_name;
            this.element.addClass("jstree-" + theme_name);
            this.element[this.settings.core.themes.responsive ? "addClass" : "removeClass"]("jstree-" + theme_name + "-responsive");
            this.trigger("set_theme", { "theme": theme_name });
          },
          /**
           * gets the name of the currently applied theme name
           * @name get_theme()
           * @return {String}
           */
          get_theme: function() {
            return this._data.core.themes.name;
          },
          /**
           * changes the theme variant (if the theme has variants)
           * @name set_theme_variant(variant_name)
           * @param {String|Boolean} variant_name the variant to apply (if `false` is used the current variant is removed)
           */
          set_theme_variant: function(variant_name) {
            if (this._data.core.themes.variant) {
              this.element.removeClass("jstree-" + this._data.core.themes.name + "-" + this._data.core.themes.variant);
            }
            this._data.core.themes.variant = variant_name;
            if (variant_name) {
              this.element.addClass("jstree-" + this._data.core.themes.name + "-" + this._data.core.themes.variant);
            }
          },
          /**
           * gets the name of the currently applied theme variant
           * @name get_theme()
           * @return {String}
           */
          get_theme_variant: function() {
            return this._data.core.themes.variant;
          },
          /**
           * shows a striped background on the container (if the theme supports it)
           * @name show_stripes()
           */
          show_stripes: function() {
            this._data.core.themes.stripes = true;
            this.get_container_ul().addClass("jstree-striped");
            this.trigger("show_stripes");
          },
          /**
           * hides the striped background on the container
           * @name hide_stripes()
           */
          hide_stripes: function() {
            this._data.core.themes.stripes = false;
            this.get_container_ul().removeClass("jstree-striped");
            this.trigger("hide_stripes");
          },
          /**
           * toggles the striped background on the container
           * @name toggle_stripes()
           */
          toggle_stripes: function() {
            if (this._data.core.themes.stripes) {
              this.hide_stripes();
            } else {
              this.show_stripes();
            }
          },
          /**
           * shows the connecting dots (if the theme supports it)
           * @name show_dots()
           */
          show_dots: function() {
            this._data.core.themes.dots = true;
            this.get_container_ul().removeClass("jstree-no-dots");
            this.trigger("show_dots");
          },
          /**
           * hides the connecting dots
           * @name hide_dots()
           */
          hide_dots: function() {
            this._data.core.themes.dots = false;
            this.get_container_ul().addClass("jstree-no-dots");
            this.trigger("hide_dots");
          },
          /**
           * toggles the connecting dots
           * @name toggle_dots()
           */
          toggle_dots: function() {
            if (this._data.core.themes.dots) {
              this.hide_dots();
            } else {
              this.show_dots();
            }
          },
          /**
           * show the node icons
           * @name show_icons()
           */
          show_icons: function() {
            this._data.core.themes.icons = true;
            this.get_container_ul().removeClass("jstree-no-icons");
            this.trigger("show_icons");
          },
          /**
           * hide the node icons
           * @name hide_icons()
           */
          hide_icons: function() {
            this._data.core.themes.icons = false;
            this.get_container_ul().addClass("jstree-no-icons");
            this.trigger("hide_icons");
          },
          /**
           * toggle the node icons
           * @name toggle_icons()
           */
          toggle_icons: function() {
            if (this._data.core.themes.icons) {
              this.hide_icons();
            } else {
              this.show_icons();
            }
          },
          /**
           * show the node ellipsis
           * @name show_icons()
           */
          show_ellipsis: function() {
            this._data.core.themes.ellipsis = true;
            this.get_container_ul().addClass("jstree-ellipsis");
            this.trigger("show_ellipsis");
          },
          /**
           * hide the node ellipsis
           * @name hide_ellipsis()
           */
          hide_ellipsis: function() {
            this._data.core.themes.ellipsis = false;
            this.get_container_ul().removeClass("jstree-ellipsis");
            this.trigger("hide_ellipsis");
          },
          /**
           * toggle the node ellipsis
           * @name toggle_icons()
           */
          toggle_ellipsis: function() {
            if (this._data.core.themes.ellipsis) {
              this.hide_ellipsis();
            } else {
              this.show_ellipsis();
            }
          },
          /**
           * set the node icon for a node
           * @name set_icon(obj, icon)
           * @param {mixed} obj
           * @param {String} icon the new icon - can be a path to an icon or a className, if using an image that is in the current directory use a `./` prefix, otherwise it will be detected as a class
           */
          set_icon: function(obj, icon) {
            var t1, t2, dom, old;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.set_icon(obj[t1], icon);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            old = obj.icon;
            obj.icon = icon === true || icon === null || icon === undefined2 || icon === "" ? true : icon;
            dom = this.get_node(obj, true).children(".jstree-anchor").children(".jstree-themeicon");
            if (icon === false) {
              dom.removeClass("jstree-themeicon-custom " + old).css("background", "").removeAttr("rel");
              this.hide_icon(obj);
            } else if (icon === true || icon === null || icon === undefined2 || icon === "") {
              dom.removeClass("jstree-themeicon-custom " + old).css("background", "").removeAttr("rel");
              if (old === false) {
                this.show_icon(obj);
              }
            } else if (icon.indexOf("/") === -1 && icon.indexOf(".") === -1) {
              dom.removeClass(old).css("background", "");
              dom.addClass(icon + " jstree-themeicon-custom").attr("rel", icon);
              if (old === false) {
                this.show_icon(obj);
              }
            } else {
              dom.removeClass(old).css("background", "");
              dom.addClass("jstree-themeicon-custom").css("background", "url('" + icon + "') center center no-repeat").attr("rel", icon);
              if (old === false) {
                this.show_icon(obj);
              }
            }
            return true;
          },
          /**
           * get the node icon for a node
           * @name get_icon(obj)
           * @param {mixed} obj
           * @return {String}
           */
          get_icon: function(obj) {
            obj = this.get_node(obj);
            return !obj || obj.id === $2.jstree.root ? false : obj.icon;
          },
          /**
           * hide the icon on an individual node
           * @name hide_icon(obj)
           * @param {mixed} obj
           */
          hide_icon: function(obj) {
            var t1, t2;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.hide_icon(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj === $2.jstree.root) {
              return false;
            }
            obj.icon = false;
            this.get_node(obj, true).children(".jstree-anchor").children(".jstree-themeicon").addClass("jstree-themeicon-hidden");
            return true;
          },
          /**
           * show the icon on an individual node
           * @name show_icon(obj)
           * @param {mixed} obj
           */
          show_icon: function(obj) {
            var t1, t2, dom;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.show_icon(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            obj.icon = dom.length ? dom.children(".jstree-anchor").children(".jstree-themeicon").attr("rel") : true;
            if (!obj.icon) {
              obj.icon = true;
            }
            dom.children(".jstree-anchor").children(".jstree-themeicon").removeClass("jstree-themeicon-hidden");
            return true;
          }
        };
        $2.vakata = {};
        $2.vakata.attributes = function(node, with_values) {
          node = $2(node)[0];
          var attr = with_values ? {} : [];
          if (node && node.attributes) {
            $2.each(node.attributes, function(i, v) {
              if ($2.inArray(v.name.toLowerCase(), ["style", "contenteditable", "hasfocus", "tabindex"]) !== -1) {
                return;
              }
              if (v.value !== null && $2.vakata.trim(v.value) !== "") {
                if (with_values) {
                  attr[v.name] = v.value;
                } else {
                  attr.push(v.name);
                }
              }
            });
          }
          return attr;
        };
        $2.vakata.array_unique = function(array) {
          var a = [], i, j, l, o = {};
          for (i = 0, l = array.length; i < l; i++) {
            if (o[array[i]] === undefined2) {
              a.push(array[i]);
              o[array[i]] = true;
            }
          }
          return a;
        };
        $2.vakata.array_remove = function(array, from) {
          array.splice(from, 1);
          return array;
        };
        $2.vakata.array_remove_item = function(array, item) {
          var tmp = $2.inArray(item, array);
          return tmp !== -1 ? $2.vakata.array_remove(array, tmp) : array;
        };
        $2.vakata.array_filter = function(c, a, b, d, e) {
          if (c.filter) {
            return c.filter(a, b);
          }
          d = [];
          for (e in c) {
            if (~~e + "" === e + "" && e >= 0 && a.call(b, c[e], +e, c)) {
              d.push(c[e]);
            }
          }
          return d;
        };
        $2.vakata.trim = function(text) {
          return String.prototype.trim ? String.prototype.trim.call(text.toString()) : text.toString().replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
        };
        $2.vakata.is_function = function(obj) {
          return typeof obj === "function" && typeof obj.nodeType !== "number";
        };
        $2.vakata.is_array = Array.isArray || function(obj) {
          return Object.prototype.toString.call(obj) === "[object Array]";
        };
        if (!Function.prototype.bind) {
          Function.prototype.bind = function() {
            var thatFunc = this, thatArg = arguments[0];
            var args = Array.prototype.slice.call(arguments, 1);
            if (typeof thatFunc !== "function") {
              throw new TypeError("Function.prototype.bind - what is trying to be bound is not callable");
            }
            return function() {
              var funcArgs = args.concat(Array.prototype.slice.call(arguments));
              return thatFunc.apply(thatArg, funcArgs);
            };
          };
        }
        $2.jstree.plugins.changed = function(options, parent) {
          var last = [];
          this.trigger = function(ev, data) {
            var i, j;
            if (!data) {
              data = {};
            }
            if (ev.replace(".jstree", "") === "changed") {
              data.changed = { selected: [], deselected: [] };
              var tmp = {};
              for (i = 0, j = last.length; i < j; i++) {
                tmp[last[i]] = 1;
              }
              for (i = 0, j = data.selected.length; i < j; i++) {
                if (!tmp[data.selected[i]]) {
                  data.changed.selected.push(data.selected[i]);
                } else {
                  tmp[data.selected[i]] = 2;
                }
              }
              for (i = 0, j = last.length; i < j; i++) {
                if (tmp[last[i]] === 1) {
                  data.changed.deselected.push(last[i]);
                }
              }
              last = data.selected.slice();
            }
            parent.trigger.call(this, ev, data);
          };
          this.refresh = function(skip_loading, forget_state) {
            last = [];
            return parent.refresh.apply(this, arguments);
          };
        };
        var _i = document.createElement("I");
        _i.className = "jstree-icon jstree-checkbox";
        _i.setAttribute("role", "presentation");
        $2.jstree.defaults.checkbox = {
          /**
           * a boolean indicating if checkboxes should be visible (can be changed at a later time using `show_checkboxes()` and `hide_checkboxes`). Defaults to `true`.
           * @name $.jstree.defaults.checkbox.visible
           * @plugin checkbox
           */
          visible: true,
          /**
           * a boolean indicating if checkboxes should cascade down and have an undetermined state. Defaults to `true`.
           * @name $.jstree.defaults.checkbox.three_state
           * @plugin checkbox
           */
          three_state: true,
          /**
           * a boolean indicating if clicking anywhere on the node should act as clicking on the checkbox. Defaults to `true`.
           * @name $.jstree.defaults.checkbox.whole_node
           * @plugin checkbox
           */
          whole_node: true,
          /**
           * a boolean indicating if the selected style of a node should be kept, or removed. Defaults to `true`.
           * @name $.jstree.defaults.checkbox.keep_selected_style
           * @plugin checkbox
           */
          keep_selected_style: true,
          /**
           * This setting controls how cascading and undetermined nodes are applied.
           * If 'up' is in the string - cascading up is enabled, if 'down' is in the string - cascading down is enabled, if 'undetermined' is in the string - undetermined nodes will be used.
           * If `three_state` is set to `true` this setting is automatically set to 'up+down+undetermined'. Defaults to ''.
           * @name $.jstree.defaults.checkbox.cascade
           * @plugin checkbox
           */
          cascade: "",
          /**
           * This setting controls if checkbox are bound to the general tree selection or to an internal array maintained by the checkbox plugin. Defaults to `true`, only set to `false` if you know exactly what you are doing.
           * @name $.jstree.defaults.checkbox.tie_selection
           * @plugin checkbox
           */
          tie_selection: true,
          /**
           * This setting controls if cascading down affects disabled checkboxes
           * @name $.jstree.defaults.checkbox.cascade_to_disabled
           * @plugin checkbox
           */
          cascade_to_disabled: true,
          /**
           * This setting controls if cascading down affects hidden checkboxes
           * @name $.jstree.defaults.checkbox.cascade_to_hidden
           * @plugin checkbox
           */
          cascade_to_hidden: true
        };
        $2.jstree.plugins.checkbox = function(options, parent) {
          this.bind = function() {
            parent.bind.call(this);
            this._data.checkbox.uto = false;
            this._data.checkbox.selected = [];
            if (this.settings.checkbox.three_state) {
              this.settings.checkbox.cascade = "up+down+undetermined";
            }
            this.element.on("init.jstree", function() {
              this._data.checkbox.visible = this.settings.checkbox.visible;
              if (!this.settings.checkbox.keep_selected_style) {
                this.element.addClass("jstree-checkbox-no-clicked");
              }
              if (this.settings.checkbox.tie_selection) {
                this.element.addClass("jstree-checkbox-selection");
              }
            }.bind(this)).on("loading.jstree", function() {
              this[this._data.checkbox.visible ? "show_checkboxes" : "hide_checkboxes"]();
            }.bind(this));
            if (this.settings.checkbox.cascade.indexOf("undetermined") !== -1) {
              this.element.on("changed.jstree uncheck_node.jstree check_node.jstree uncheck_all.jstree check_all.jstree move_node.jstree copy_node.jstree redraw.jstree open_node.jstree", function() {
                if (this._data.checkbox.uto) {
                  clearTimeout(this._data.checkbox.uto);
                }
                this._data.checkbox.uto = setTimeout(this._undetermined.bind(this), 50);
              }.bind(this));
            }
            if (!this.settings.checkbox.tie_selection) {
              this.element.on("model.jstree", function(e, data) {
                var m = this._model.data, p = m[data.parent], dpc = data.nodes, i, j;
                for (i = 0, j = dpc.length; i < j; i++) {
                  m[dpc[i]].state.checked = m[dpc[i]].state.checked || m[dpc[i]].original && m[dpc[i]].original.state && m[dpc[i]].original.state.checked;
                  if (m[dpc[i]].state.checked) {
                    this._data.checkbox.selected.push(dpc[i]);
                  }
                }
              }.bind(this));
            }
            if (this.settings.checkbox.cascade.indexOf("up") !== -1 || this.settings.checkbox.cascade.indexOf("down") !== -1) {
              this.element.on("model.jstree", function(e, data) {
                var m = this._model.data, p = m[data.parent], dpc = data.nodes, chd = [], c, i, j, k, l, tmp, s = this.settings.checkbox.cascade, t = this.settings.checkbox.tie_selection;
                if (s.indexOf("down") !== -1) {
                  if (p.state[t ? "selected" : "checked"]) {
                    for (i = 0, j = dpc.length; i < j; i++) {
                      m[dpc[i]].state[t ? "selected" : "checked"] = true;
                    }
                    this._data[t ? "core" : "checkbox"].selected = this._data[t ? "core" : "checkbox"].selected.concat(dpc);
                  } else {
                    for (i = 0, j = dpc.length; i < j; i++) {
                      if (m[dpc[i]].state[t ? "selected" : "checked"]) {
                        for (k = 0, l = m[dpc[i]].children_d.length; k < l; k++) {
                          m[m[dpc[i]].children_d[k]].state[t ? "selected" : "checked"] = true;
                        }
                        this._data[t ? "core" : "checkbox"].selected = this._data[t ? "core" : "checkbox"].selected.concat(m[dpc[i]].children_d);
                      }
                    }
                  }
                }
                if (s.indexOf("up") !== -1) {
                  for (i = 0, j = p.children_d.length; i < j; i++) {
                    if (!m[p.children_d[i]].children.length) {
                      chd.push(m[p.children_d[i]].parent);
                    }
                  }
                  chd = $2.vakata.array_unique(chd);
                  for (k = 0, l = chd.length; k < l; k++) {
                    p = m[chd[k]];
                    while (p && p.id !== $2.jstree.root) {
                      c = 0;
                      for (i = 0, j = p.children.length; i < j; i++) {
                        c += m[p.children[i]].state[t ? "selected" : "checked"];
                      }
                      if (c === j) {
                        p.state[t ? "selected" : "checked"] = true;
                        this._data[t ? "core" : "checkbox"].selected.push(p.id);
                        tmp = this.get_node(p, true);
                        if (tmp && tmp.length) {
                          tmp.children(".jstree-anchor").attr("aria-selected", true).addClass(t ? "jstree-clicked" : "jstree-checked");
                        }
                      } else {
                        break;
                      }
                      p = this.get_node(p.parent);
                    }
                  }
                }
                this._data[t ? "core" : "checkbox"].selected = $2.vakata.array_unique(this._data[t ? "core" : "checkbox"].selected);
              }.bind(this)).on(this.settings.checkbox.tie_selection ? "select_node.jstree" : "check_node.jstree", function(e, data) {
                var self = this, obj = data.node, m = this._model.data, par = this.get_node(obj.parent), i, j, c, tmp, s = this.settings.checkbox.cascade, t = this.settings.checkbox.tie_selection, sel = {}, cur = this._data[t ? "core" : "checkbox"].selected;
                for (i = 0, j = cur.length; i < j; i++) {
                  sel[cur[i]] = true;
                }
                if (s.indexOf("down") !== -1) {
                  var selectedIds = this._cascade_new_checked_state(obj.id, true);
                  var temp = obj.children_d.concat(obj.id);
                  for (i = 0, j = temp.length; i < j; i++) {
                    if (selectedIds.indexOf(temp[i]) > -1) {
                      sel[temp[i]] = true;
                    } else {
                      delete sel[temp[i]];
                    }
                  }
                }
                if (s.indexOf("up") !== -1) {
                  while (par && par.id !== $2.jstree.root) {
                    c = 0;
                    for (i = 0, j = par.children.length; i < j; i++) {
                      c += m[par.children[i]].state[t ? "selected" : "checked"];
                    }
                    if (c === j) {
                      par.state[t ? "selected" : "checked"] = true;
                      sel[par.id] = true;
                      tmp = this.get_node(par, true);
                      if (tmp && tmp.length) {
                        tmp.children(".jstree-anchor").attr("aria-selected", true).addClass(t ? "jstree-clicked" : "jstree-checked");
                      }
                    } else {
                      break;
                    }
                    par = this.get_node(par.parent);
                  }
                }
                cur = [];
                for (i in sel) {
                  if (sel.hasOwnProperty(i)) {
                    cur.push(i);
                  }
                }
                this._data[t ? "core" : "checkbox"].selected = cur;
              }.bind(this)).on(this.settings.checkbox.tie_selection ? "deselect_all.jstree" : "uncheck_all.jstree", function(e, data) {
                var obj = this.get_node($2.jstree.root), m = this._model.data, i, j, tmp;
                for (i = 0, j = obj.children_d.length; i < j; i++) {
                  tmp = m[obj.children_d[i]];
                  if (tmp && tmp.original && tmp.original.state && tmp.original.state.undetermined) {
                    tmp.original.state.undetermined = false;
                  }
                }
              }.bind(this)).on(this.settings.checkbox.tie_selection ? "deselect_node.jstree" : "uncheck_node.jstree", function(e, data) {
                var self = this, obj = data.node, dom = this.get_node(obj, true), i, j, tmp, s = this.settings.checkbox.cascade, t = this.settings.checkbox.tie_selection, cur = this._data[t ? "core" : "checkbox"].selected, sel = {}, stillSelectedIds = [], allIds = obj.children_d.concat(obj.id);
                if (s.indexOf("down") !== -1) {
                  var selectedIds = this._cascade_new_checked_state(obj.id, false);
                  cur = $2.vakata.array_filter(cur, function(id) {
                    return allIds.indexOf(id) === -1 || selectedIds.indexOf(id) > -1;
                  });
                }
                if (s.indexOf("up") !== -1 && cur.indexOf(obj.id) === -1) {
                  for (i = 0, j = obj.parents.length; i < j; i++) {
                    tmp = this._model.data[obj.parents[i]];
                    tmp.state[t ? "selected" : "checked"] = false;
                    if (tmp && tmp.original && tmp.original.state && tmp.original.state.undetermined) {
                      tmp.original.state.undetermined = false;
                    }
                    tmp = this.get_node(obj.parents[i], true);
                    if (tmp && tmp.length) {
                      tmp.children(".jstree-anchor").attr("aria-selected", false).removeClass(t ? "jstree-clicked" : "jstree-checked");
                    }
                  }
                  cur = $2.vakata.array_filter(cur, function(id) {
                    return obj.parents.indexOf(id) === -1;
                  });
                }
                this._data[t ? "core" : "checkbox"].selected = cur;
              }.bind(this));
            }
            if (this.settings.checkbox.cascade.indexOf("up") !== -1) {
              this.element.on("delete_node.jstree", function(e, data) {
                var p = this.get_node(data.parent), m = this._model.data, i, j, c, tmp, t = this.settings.checkbox.tie_selection;
                while (p && p.id !== $2.jstree.root && !p.state[t ? "selected" : "checked"]) {
                  c = 0;
                  for (i = 0, j = p.children.length; i < j; i++) {
                    c += m[p.children[i]].state[t ? "selected" : "checked"];
                  }
                  if (j > 0 && c === j) {
                    p.state[t ? "selected" : "checked"] = true;
                    this._data[t ? "core" : "checkbox"].selected.push(p.id);
                    tmp = this.get_node(p, true);
                    if (tmp && tmp.length) {
                      tmp.children(".jstree-anchor").attr("aria-selected", true).addClass(t ? "jstree-clicked" : "jstree-checked");
                    }
                  } else {
                    break;
                  }
                  p = this.get_node(p.parent);
                }
              }.bind(this)).on("move_node.jstree", function(e, data) {
                var is_multi = data.is_multi, old_par = data.old_parent, new_par = this.get_node(data.parent), m = this._model.data, p, c, i, j, tmp, t = this.settings.checkbox.tie_selection;
                if (!is_multi) {
                  p = this.get_node(old_par);
                  while (p && p.id !== $2.jstree.root && !p.state[t ? "selected" : "checked"]) {
                    c = 0;
                    for (i = 0, j = p.children.length; i < j; i++) {
                      c += m[p.children[i]].state[t ? "selected" : "checked"];
                    }
                    if (j > 0 && c === j) {
                      p.state[t ? "selected" : "checked"] = true;
                      this._data[t ? "core" : "checkbox"].selected.push(p.id);
                      tmp = this.get_node(p, true);
                      if (tmp && tmp.length) {
                        tmp.children(".jstree-anchor").attr("aria-selected", true).addClass(t ? "jstree-clicked" : "jstree-checked");
                      }
                    } else {
                      break;
                    }
                    p = this.get_node(p.parent);
                  }
                }
                p = new_par;
                while (p && p.id !== $2.jstree.root) {
                  c = 0;
                  for (i = 0, j = p.children.length; i < j; i++) {
                    c += m[p.children[i]].state[t ? "selected" : "checked"];
                  }
                  if (c === j) {
                    if (!p.state[t ? "selected" : "checked"]) {
                      p.state[t ? "selected" : "checked"] = true;
                      this._data[t ? "core" : "checkbox"].selected.push(p.id);
                      tmp = this.get_node(p, true);
                      if (tmp && tmp.length) {
                        tmp.children(".jstree-anchor").attr("aria-selected", true).addClass(t ? "jstree-clicked" : "jstree-checked");
                      }
                    }
                  } else {
                    if (p.state[t ? "selected" : "checked"]) {
                      p.state[t ? "selected" : "checked"] = false;
                      this._data[t ? "core" : "checkbox"].selected = $2.vakata.array_remove_item(this._data[t ? "core" : "checkbox"].selected, p.id);
                      tmp = this.get_node(p, true);
                      if (tmp && tmp.length) {
                        tmp.children(".jstree-anchor").attr("aria-selected", false).removeClass(t ? "jstree-clicked" : "jstree-checked");
                      }
                    } else {
                      break;
                    }
                  }
                  p = this.get_node(p.parent);
                }
              }.bind(this));
            }
          };
          this.get_undetermined = function(full) {
            if (this.settings.checkbox.cascade.indexOf("undetermined") === -1) {
              return [];
            }
            var i, j, k, l, o = {}, m = this._model.data, t = this.settings.checkbox.tie_selection, s = this._data[t ? "core" : "checkbox"].selected, p = [], tt = this, r = [];
            for (i = 0, j = s.length; i < j; i++) {
              if (m[s[i]] && m[s[i]].parents) {
                for (k = 0, l = m[s[i]].parents.length; k < l; k++) {
                  if (o[m[s[i]].parents[k]] !== undefined2) {
                    break;
                  }
                  if (m[s[i]].parents[k] !== $2.jstree.root) {
                    o[m[s[i]].parents[k]] = true;
                    p.push(m[s[i]].parents[k]);
                  }
                }
              }
            }
            this.element.find(".jstree-closed").not(":has(.jstree-children)").each(function() {
              var tmp = tt.get_node(this), tmp2;
              if (!tmp) {
                return;
              }
              if (!tmp.state.loaded) {
                if (tmp.original && tmp.original.state && tmp.original.state.undetermined && tmp.original.state.undetermined === true) {
                  if (o[tmp.id] === undefined2 && tmp.id !== $2.jstree.root) {
                    o[tmp.id] = true;
                    p.push(tmp.id);
                  }
                  for (k = 0, l = tmp.parents.length; k < l; k++) {
                    if (o[tmp.parents[k]] === undefined2 && tmp.parents[k] !== $2.jstree.root) {
                      o[tmp.parents[k]] = true;
                      p.push(tmp.parents[k]);
                    }
                  }
                }
              } else {
                for (i = 0, j = tmp.children_d.length; i < j; i++) {
                  tmp2 = m[tmp.children_d[i]];
                  if (!tmp2.state.loaded && tmp2.original && tmp2.original.state && tmp2.original.state.undetermined && tmp2.original.state.undetermined === true) {
                    if (o[tmp2.id] === undefined2 && tmp2.id !== $2.jstree.root) {
                      o[tmp2.id] = true;
                      p.push(tmp2.id);
                    }
                    for (k = 0, l = tmp2.parents.length; k < l; k++) {
                      if (o[tmp2.parents[k]] === undefined2 && tmp2.parents[k] !== $2.jstree.root) {
                        o[tmp2.parents[k]] = true;
                        p.push(tmp2.parents[k]);
                      }
                    }
                  }
                }
              }
            });
            for (i = 0, j = p.length; i < j; i++) {
              if (!m[p[i]].state[t ? "selected" : "checked"]) {
                r.push(full ? m[p[i]] : p[i]);
              }
            }
            return r;
          };
          this._undetermined = function() {
            if (this.element === null) {
              return;
            }
            var p = this.get_undetermined(false), i, j, s;
            this.element.find(".jstree-undetermined").removeClass("jstree-undetermined");
            for (i = 0, j = p.length; i < j; i++) {
              s = this.get_node(p[i], true);
              if (s && s.length) {
                s.children(".jstree-anchor").children(".jstree-checkbox").addClass("jstree-undetermined");
              }
            }
          };
          this.redraw_node = function(obj, deep, is_callback, force_render) {
            obj = parent.redraw_node.apply(this, arguments);
            if (obj) {
              var i, j, tmp = null, icon = null;
              for (i = 0, j = obj.childNodes.length; i < j; i++) {
                if (obj.childNodes[i] && obj.childNodes[i].className && obj.childNodes[i].className.indexOf("jstree-anchor") !== -1) {
                  tmp = obj.childNodes[i];
                  break;
                }
              }
              if (tmp) {
                if (!this.settings.checkbox.tie_selection && this._model.data[obj.id].state.checked) {
                  tmp.className += " jstree-checked";
                }
                icon = _i.cloneNode(false);
                if (this._model.data[obj.id].state.checkbox_disabled) {
                  icon.className += " jstree-checkbox-disabled";
                }
                tmp.insertBefore(icon, tmp.childNodes[0]);
              }
            }
            if (!is_callback && this.settings.checkbox.cascade.indexOf("undetermined") !== -1) {
              if (this._data.checkbox.uto) {
                clearTimeout(this._data.checkbox.uto);
              }
              this._data.checkbox.uto = setTimeout(this._undetermined.bind(this), 50);
            }
            return obj;
          };
          this.show_checkboxes = function() {
            this._data.core.themes.checkboxes = true;
            this.get_container_ul().removeClass("jstree-no-checkboxes");
          };
          this.hide_checkboxes = function() {
            this._data.core.themes.checkboxes = false;
            this.get_container_ul().addClass("jstree-no-checkboxes");
          };
          this.toggle_checkboxes = function() {
            if (this._data.core.themes.checkboxes) {
              this.hide_checkboxes();
            } else {
              this.show_checkboxes();
            }
          };
          this.is_undetermined = function(obj) {
            obj = this.get_node(obj);
            var s = this.settings.checkbox.cascade, i, j, t = this.settings.checkbox.tie_selection, d = this._data[t ? "core" : "checkbox"].selected, m = this._model.data;
            if (!obj || obj.state[t ? "selected" : "checked"] === true || s.indexOf("undetermined") === -1 || s.indexOf("down") === -1 && s.indexOf("up") === -1) {
              return false;
            }
            if (!obj.state.loaded && obj.original.state.undetermined === true) {
              return true;
            }
            for (i = 0, j = obj.children_d.length; i < j; i++) {
              if ($2.inArray(obj.children_d[i], d) !== -1 || !m[obj.children_d[i]].state.loaded && m[obj.children_d[i]].original.state.undetermined) {
                return true;
              }
            }
            return false;
          };
          this.disable_checkbox = function(obj) {
            var t1, t2, dom;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.disable_checkbox(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            if (!obj.state.checkbox_disabled) {
              obj.state.checkbox_disabled = true;
              if (dom && dom.length) {
                dom.children(".jstree-anchor").children(".jstree-checkbox").addClass("jstree-checkbox-disabled");
              }
              this.trigger("disable_checkbox", { "node": obj });
            }
          };
          this.enable_checkbox = function(obj) {
            var t1, t2, dom;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.enable_checkbox(obj[t1]);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            if (obj.state.checkbox_disabled) {
              obj.state.checkbox_disabled = false;
              if (dom && dom.length) {
                dom.children(".jstree-anchor").children(".jstree-checkbox").removeClass("jstree-checkbox-disabled");
              }
              this.trigger("enable_checkbox", { "node": obj });
            }
          };
          this.activate_node = function(obj, e) {
            if ($2(e.target).hasClass("jstree-checkbox-disabled")) {
              return false;
            }
            if (this.settings.checkbox.tie_selection && (this.settings.checkbox.whole_node || $2(e.target).hasClass("jstree-checkbox"))) {
              e.ctrlKey = true;
            }
            if (this.settings.checkbox.tie_selection || !this.settings.checkbox.whole_node && !$2(e.target).hasClass("jstree-checkbox")) {
              return parent.activate_node.call(this, obj, e);
            }
            if (this.is_disabled(obj)) {
              return false;
            }
            if (this.is_checked(obj)) {
              this.uncheck_node(obj, e);
            } else {
              this.check_node(obj, e);
            }
            this.trigger("activate_node", { "node": this.get_node(obj) });
          };
          this.delete_node = function(obj) {
            if (this.settings.checkbox.tie_selection || $2.vakata.is_array(obj)) {
              return parent.delete_node.call(this, obj);
            }
            var tmp, k, l, c = false;
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            tmp = obj.children_d.concat([]);
            tmp.push(obj.id);
            for (k = 0, l = tmp.length; k < l; k++) {
              if (this._model.data[tmp[k]].state.checked) {
                c = true;
                break;
              }
            }
            if (c) {
              this._data.checkbox.selected = $2.vakata.array_filter(this._data.checkbox.selected, function(v) {
                return $2.inArray(v, tmp) === -1;
              });
            }
            return parent.delete_node.call(this, obj);
          };
          this._cascade_new_checked_state = function(id, checkedState) {
            var self = this;
            var t = this.settings.checkbox.tie_selection;
            var node = this._model.data[id];
            var selectedNodeIds = [];
            var selectedChildrenIds = [], i, j, selectedChildIds;
            if ((this.settings.checkbox.cascade_to_disabled || !node.state.disabled) && (this.settings.checkbox.cascade_to_hidden || !node.state.hidden)) {
              if (node.children) {
                for (i = 0, j = node.children.length; i < j; i++) {
                  var childId = node.children[i];
                  selectedChildIds = self._cascade_new_checked_state(childId, checkedState);
                  selectedNodeIds = selectedNodeIds.concat(selectedChildIds);
                  if (selectedChildIds.indexOf(childId) > -1) {
                    selectedChildrenIds.push(childId);
                  }
                }
              }
              var dom = self.get_node(node, true);
              var undetermined = selectedChildrenIds.length > 0 && selectedChildrenIds.length < node.children.length;
              if (node.original && node.original.state && node.original.state.undetermined) {
                node.original.state.undetermined = undetermined;
              }
              if (undetermined) {
                node.state[t ? "selected" : "checked"] = false;
                dom.children(".jstree-anchor").attr("aria-selected", false).removeClass(t ? "jstree-clicked" : "jstree-checked");
              } else if (checkedState && selectedChildrenIds.length === node.children.length) {
                node.state[t ? "selected" : "checked"] = checkedState;
                selectedNodeIds.push(node.id);
                dom.children(".jstree-anchor").attr("aria-selected", true).addClass(t ? "jstree-clicked" : "jstree-checked");
              } else {
                node.state[t ? "selected" : "checked"] = false;
                dom.children(".jstree-anchor").attr("aria-selected", false).removeClass(t ? "jstree-clicked" : "jstree-checked");
              }
            } else {
              selectedChildIds = this.get_checked_descendants(id);
              if (node.state[t ? "selected" : "checked"]) {
                selectedChildIds.push(node.id);
              }
              selectedNodeIds = selectedNodeIds.concat(selectedChildIds);
            }
            return selectedNodeIds;
          };
          this.get_checked_descendants = function(id) {
            var self = this;
            var t = self.settings.checkbox.tie_selection;
            var node = self._model.data[id];
            return $2.vakata.array_filter(node.children_d, function(_id) {
              return self._model.data[_id].state[t ? "selected" : "checked"];
            });
          };
          this.check_node = function(obj, e) {
            if (this.settings.checkbox.tie_selection) {
              return this.select_node(obj, false, true, e);
            }
            var dom, t1, t2, th;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.check_node(obj[t1], e);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            if (!obj.state.checked) {
              obj.state.checked = true;
              this._data.checkbox.selected.push(obj.id);
              if (dom && dom.length) {
                dom.children(".jstree-anchor").addClass("jstree-checked");
              }
              this.trigger("check_node", { "node": obj, "selected": this._data.checkbox.selected, "event": e });
            }
          };
          this.uncheck_node = function(obj, e) {
            if (this.settings.checkbox.tie_selection) {
              return this.deselect_node(obj, false, e);
            }
            var t1, t2, dom;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.uncheck_node(obj[t1], e);
              }
              return true;
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            dom = this.get_node(obj, true);
            if (obj.state.checked) {
              obj.state.checked = false;
              this._data.checkbox.selected = $2.vakata.array_remove_item(this._data.checkbox.selected, obj.id);
              if (dom.length) {
                dom.children(".jstree-anchor").removeClass("jstree-checked");
              }
              this.trigger("uncheck_node", { "node": obj, "selected": this._data.checkbox.selected, "event": e });
            }
          };
          this.check_all = function() {
            if (this.settings.checkbox.tie_selection) {
              return this.select_all();
            }
            var tmp = this._data.checkbox.selected.concat([]), i, j;
            this._data.checkbox.selected = this._model.data[$2.jstree.root].children_d.concat();
            for (i = 0, j = this._data.checkbox.selected.length; i < j; i++) {
              if (this._model.data[this._data.checkbox.selected[i]]) {
                this._model.data[this._data.checkbox.selected[i]].state.checked = true;
              }
            }
            this.redraw(true);
            this.trigger("check_all", { "selected": this._data.checkbox.selected });
          };
          this.uncheck_all = function() {
            if (this.settings.checkbox.tie_selection) {
              return this.deselect_all();
            }
            var tmp = this._data.checkbox.selected.concat([]), i, j;
            for (i = 0, j = this._data.checkbox.selected.length; i < j; i++) {
              if (this._model.data[this._data.checkbox.selected[i]]) {
                this._model.data[this._data.checkbox.selected[i]].state.checked = false;
              }
            }
            this._data.checkbox.selected = [];
            this.element.find(".jstree-checked").removeClass("jstree-checked");
            this.trigger("uncheck_all", { "selected": this._data.checkbox.selected, "node": tmp });
          };
          this.is_checked = function(obj) {
            if (this.settings.checkbox.tie_selection) {
              return this.is_selected(obj);
            }
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            return obj.state.checked;
          };
          this.get_checked = function(full) {
            if (this.settings.checkbox.tie_selection) {
              return this.get_selected(full);
            }
            return full ? $2.map(this._data.checkbox.selected, function(i) {
              return this.get_node(i);
            }.bind(this)) : this._data.checkbox.selected.slice();
          };
          this.get_top_checked = function(full) {
            if (this.settings.checkbox.tie_selection) {
              return this.get_top_selected(full);
            }
            var tmp = this.get_checked(true), obj = {}, i, j, k, l;
            for (i = 0, j = tmp.length; i < j; i++) {
              obj[tmp[i].id] = tmp[i];
            }
            for (i = 0, j = tmp.length; i < j; i++) {
              for (k = 0, l = tmp[i].children_d.length; k < l; k++) {
                if (obj[tmp[i].children_d[k]]) {
                  delete obj[tmp[i].children_d[k]];
                }
              }
            }
            tmp = [];
            for (i in obj) {
              if (obj.hasOwnProperty(i)) {
                tmp.push(i);
              }
            }
            return full ? $2.map(tmp, function(i2) {
              return this.get_node(i2);
            }.bind(this)) : tmp;
          };
          this.get_bottom_checked = function(full) {
            if (this.settings.checkbox.tie_selection) {
              return this.get_bottom_selected(full);
            }
            var tmp = this.get_checked(true), obj = [], i, j;
            for (i = 0, j = tmp.length; i < j; i++) {
              if (!tmp[i].children.length) {
                obj.push(tmp[i].id);
              }
            }
            return full ? $2.map(obj, function(i2) {
              return this.get_node(i2);
            }.bind(this)) : obj;
          };
          this.load_node = function(obj, callback) {
            var k, l, i, j, c, tmp;
            if (!$2.vakata.is_array(obj) && !this.settings.checkbox.tie_selection) {
              tmp = this.get_node(obj);
              if (tmp && tmp.state.loaded) {
                for (k = 0, l = tmp.children_d.length; k < l; k++) {
                  if (this._model.data[tmp.children_d[k]].state.checked) {
                    c = true;
                    this._data.checkbox.selected = $2.vakata.array_remove_item(this._data.checkbox.selected, tmp.children_d[k]);
                  }
                }
              }
            }
            return parent.load_node.apply(this, arguments);
          };
          this.get_state = function() {
            var state = parent.get_state.apply(this, arguments);
            if (this.settings.checkbox.tie_selection) {
              return state;
            }
            state.checkbox = this._data.checkbox.selected.slice();
            return state;
          };
          this.set_state = function(state, callback) {
            var res = parent.set_state.apply(this, arguments);
            if (res && state.checkbox) {
              if (!this.settings.checkbox.tie_selection) {
                this.uncheck_all();
                var _this = this;
                $2.each(state.checkbox, function(i, v) {
                  _this.check_node(v);
                });
              }
              delete state.checkbox;
              this.set_state(state, callback);
              return false;
            }
            return res;
          };
          this.refresh = function(skip_loading, forget_state) {
            if (this.settings.checkbox.tie_selection) {
              this._data.checkbox.selected = [];
            }
            return parent.refresh.apply(this, arguments);
          };
        };
        $2.jstree.defaults.conditionalselect = function() {
          return true;
        };
        $2.jstree.plugins.conditionalselect = function(options, parent) {
          this.activate_node = function(obj, e) {
            if (this.settings.conditionalselect.call(this, this.get_node(obj), e)) {
              return parent.activate_node.call(this, obj, e);
            }
          };
        };
        $2.jstree.defaults.contextmenu = {
          /**
           * a boolean indicating if the node should be selected when the context menu is invoked on it. Defaults to `true`.
           * @name $.jstree.defaults.contextmenu.select_node
           * @plugin contextmenu
           */
          select_node: true,
          /**
           * a boolean indicating if the menu should be shown aligned with the node. Defaults to `true`, otherwise the mouse coordinates are used.
           * @name $.jstree.defaults.contextmenu.show_at_node
           * @plugin contextmenu
           */
          show_at_node: true,
          /**
           * an object of actions, or a function that accepts a node and a callback function and calls the callback function with an object of actions available for that node (you can also return the items too).
           *
           * Each action consists of a key (a unique name) and a value which is an object with the following properties (only label and action are required). Once a menu item is activated the `action` function will be invoked with an object containing the following keys: item - the contextmenu item definition as seen below, reference - the DOM node that was used (the tree node), element - the contextmenu DOM element, position - an object with x/y properties indicating the position of the menu.
           *
           * * `separator_before` - a boolean indicating if there should be a separator before this item
           * * `separator_after` - a boolean indicating if there should be a separator after this item
           * * `_disabled` - a boolean indicating if this action should be disabled
           * * `label` - a string - the name of the action (could be a function returning a string)
           * * `title` - a string - an optional tooltip for the item
           * * `action` - a function to be executed if this item is chosen, the function will receive 
           * * `icon` - a string, can be a path to an icon or a className, if using an image that is in the current directory use a `./` prefix, otherwise it will be detected as a class
           * * `shortcut` - keyCode which will trigger the action if the menu is open (for example `113` for rename, which equals F2)
           * * `shortcut_label` - shortcut label (like for example `F2` for rename)
           * * `submenu` - an object with the same structure as $.jstree.defaults.contextmenu.items which can be used to create a submenu - each key will be rendered as a separate option in a submenu that will appear once the current item is hovered
           *
           * @name $.jstree.defaults.contextmenu.items
           * @plugin contextmenu
           */
          items: function(o, cb) {
            return {
              "create": {
                "separator_before": false,
                "separator_after": true,
                "_disabled": false,
                //(this.check("create_node", data.reference, {}, "last")),
                "label": "Create",
                "action": function(data) {
                  var inst = $2.jstree.reference(data.reference), obj = inst.get_node(data.reference);
                  inst.create_node(obj, {}, "last", function(new_node) {
                    try {
                      inst.edit(new_node);
                    } catch (ex) {
                      setTimeout(function() {
                        inst.edit(new_node);
                      }, 0);
                    }
                  });
                }
              },
              "rename": {
                "separator_before": false,
                "separator_after": false,
                "_disabled": false,
                //(this.check("rename_node", data.reference, this.get_parent(data.reference), "")),
                "label": "Rename",
                /*!
                "shortcut"			: 113,
                "shortcut_label"	: 'F2',
                "icon"				: "glyphicon glyphicon-leaf",
                */
                "action": function(data) {
                  var inst = $2.jstree.reference(data.reference), obj = inst.get_node(data.reference);
                  inst.edit(obj);
                }
              },
              "remove": {
                "separator_before": false,
                "icon": false,
                "separator_after": false,
                "_disabled": false,
                //(this.check("delete_node", data.reference, this.get_parent(data.reference), "")),
                "label": "Delete",
                "action": function(data) {
                  var inst = $2.jstree.reference(data.reference), obj = inst.get_node(data.reference);
                  if (inst.is_selected(obj)) {
                    inst.delete_node(inst.get_selected());
                  } else {
                    inst.delete_node(obj);
                  }
                }
              },
              "ccp": {
                "separator_before": true,
                "icon": false,
                "separator_after": false,
                "label": "Edit",
                "action": false,
                "submenu": {
                  "cut": {
                    "separator_before": false,
                    "separator_after": false,
                    "label": "Cut",
                    "action": function(data) {
                      var inst = $2.jstree.reference(data.reference), obj = inst.get_node(data.reference);
                      if (inst.is_selected(obj)) {
                        inst.cut(inst.get_top_selected());
                      } else {
                        inst.cut(obj);
                      }
                    }
                  },
                  "copy": {
                    "separator_before": false,
                    "icon": false,
                    "separator_after": false,
                    "label": "Copy",
                    "action": function(data) {
                      var inst = $2.jstree.reference(data.reference), obj = inst.get_node(data.reference);
                      if (inst.is_selected(obj)) {
                        inst.copy(inst.get_top_selected());
                      } else {
                        inst.copy(obj);
                      }
                    }
                  },
                  "paste": {
                    "separator_before": false,
                    "icon": false,
                    "_disabled": function(data) {
                      return !$2.jstree.reference(data.reference).can_paste();
                    },
                    "separator_after": false,
                    "label": "Paste",
                    "action": function(data) {
                      var inst = $2.jstree.reference(data.reference), obj = inst.get_node(data.reference);
                      inst.paste(obj);
                    }
                  }
                }
              }
            };
          }
        };
        $2.jstree.plugins.contextmenu = function(options, parent) {
          this.bind = function() {
            parent.bind.call(this);
            var last_ts = 0, cto = null, ex, ey;
            this.element.on("init.jstree loading.jstree ready.jstree", function() {
              this.get_container_ul().addClass("jstree-contextmenu");
            }.bind(this)).on("contextmenu.jstree", ".jstree-anchor", function(e, data) {
              if (e.target.tagName.toLowerCase() === "input") {
                return;
              }
              e.preventDefault();
              last_ts = e.ctrlKey ? +/* @__PURE__ */ new Date() : 0;
              if (data || cto) {
                last_ts = +/* @__PURE__ */ new Date() + 1e4;
              }
              if (cto) {
                clearTimeout(cto);
              }
              if (!this.is_loading(e.currentTarget)) {
                this.show_contextmenu(e.currentTarget, e.pageX, e.pageY, e);
              }
            }.bind(this)).on("click.jstree", ".jstree-anchor", function(e) {
              if (this._data.contextmenu.visible && (!last_ts || +/* @__PURE__ */ new Date() - last_ts > 250)) {
                $2.vakata.context.hide();
              }
              last_ts = 0;
            }.bind(this)).on("touchstart.jstree", ".jstree-anchor", function(e) {
              if (!e.originalEvent || !e.originalEvent.changedTouches || !e.originalEvent.changedTouches[0]) {
                return;
              }
              ex = e.originalEvent.changedTouches[0].clientX;
              ey = e.originalEvent.changedTouches[0].clientY;
              cto = setTimeout(function() {
                $2(e.currentTarget).trigger("contextmenu", true);
              }, 750);
            }).on("touchmove.vakata.jstree", function(e) {
              if (cto && e.originalEvent && e.originalEvent.changedTouches && e.originalEvent.changedTouches[0] && (Math.abs(ex - e.originalEvent.changedTouches[0].clientX) > 10 || Math.abs(ey - e.originalEvent.changedTouches[0].clientY) > 10)) {
                clearTimeout(cto);
                $2.vakata.context.hide();
              }
            }).on("touchend.vakata.jstree", function(e) {
              if (cto) {
                clearTimeout(cto);
              }
            });
            $2(document).on("context_hide.vakata.jstree", function(e, data) {
              this._data.contextmenu.visible = false;
              $2(data.reference).removeClass("jstree-context");
            }.bind(this));
          };
          this.teardown = function() {
            if (this._data.contextmenu.visible) {
              $2.vakata.context.hide();
            }
            $2(document).off("context_hide.vakata.jstree");
            parent.teardown.call(this);
          };
          this.show_contextmenu = function(obj, x, y, e) {
            obj = this.get_node(obj);
            if (!obj || obj.id === $2.jstree.root) {
              return false;
            }
            var s = this.settings.contextmenu, d = this.get_node(obj, true), a = d.children(".jstree-anchor"), o = false, i = false;
            if (s.show_at_node || x === undefined2 || y === undefined2) {
              o = a.offset();
              x = o.left;
              y = o.top + this._data.core.li_height;
            }
            if (this.settings.contextmenu.select_node && !this.is_selected(obj)) {
              this.activate_node(obj, e);
            }
            i = s.items;
            if ($2.vakata.is_function(i)) {
              i = i.call(this, obj, function(i2) {
                this._show_contextmenu(obj, x, y, i2);
              }.bind(this));
            }
            if ($2.isPlainObject(i)) {
              this._show_contextmenu(obj, x, y, i);
            }
          };
          this._show_contextmenu = function(obj, x, y, i) {
            var d = this.get_node(obj, true), a = d.children(".jstree-anchor");
            $2(document).one("context_show.vakata.jstree", function(e, data) {
              var cls = "jstree-contextmenu jstree-" + this.get_theme() + "-contextmenu";
              $2(data.element).addClass(cls);
              a.addClass("jstree-context");
            }.bind(this));
            this._data.contextmenu.visible = true;
            $2.vakata.context.show(a, { "x": x, "y": y }, i);
            this.trigger("show_contextmenu", { "node": obj, "x": x, "y": y });
          };
        };
        (function($3) {
          var right_to_left = false, vakata_context = {
            element: false,
            reference: false,
            position_x: 0,
            position_y: 0,
            items: [],
            html: "",
            is_visible: false
          };
          $3.vakata.context = {
            settings: {
              hide_onmouseleave: 0,
              icons: true
            },
            _trigger: function(event_name) {
              $3(document).triggerHandler("context_" + event_name + ".vakata", {
                "reference": vakata_context.reference,
                "element": vakata_context.element,
                "position": {
                  "x": vakata_context.position_x,
                  "y": vakata_context.position_y
                }
              });
            },
            _execute: function(i) {
              i = vakata_context.items[i];
              return i && (!i._disabled || $3.vakata.is_function(i._disabled) && !i._disabled({ "item": i, "reference": vakata_context.reference, "element": vakata_context.element })) && i.action ? i.action.call(null, {
                "item": i,
                "reference": vakata_context.reference,
                "element": vakata_context.element,
                "position": {
                  "x": vakata_context.position_x,
                  "y": vakata_context.position_y
                }
              }) : false;
            },
            _parse: function(o, is_callback) {
              if (!o) {
                return false;
              }
              if (!is_callback) {
                vakata_context.html = "";
                vakata_context.items = [];
              }
              var str = "", sep = false, tmp;
              if (is_callback) {
                str += "<ul>";
              }
              $3.each(o, function(i, val) {
                if (!val) {
                  return true;
                }
                vakata_context.items.push(val);
                if (!sep && val.separator_before) {
                  str += "<li class='vakata-context-separator'><a href='#' " + ($3.vakata.context.settings.icons ? "" : 'class="vakata-context-no-icons"') + ">&#160;</a></li>";
                }
                sep = false;
                str += "<li class='" + (val._class || "") + (val._disabled === true || $3.vakata.is_function(val._disabled) && val._disabled({ "item": val, "reference": vakata_context.reference, "element": vakata_context.element }) ? " vakata-contextmenu-disabled " : "") + "' " + (val.shortcut ? " data-shortcut='" + val.shortcut + "' " : "") + ">";
                str += "<a href='#' rel='" + (vakata_context.items.length - 1) + "' " + (val.title ? "title='" + val.title + "'" : "") + ">";
                if ($3.vakata.context.settings.icons) {
                  str += "<i ";
                  if (val.icon) {
                    if (val.icon.indexOf("/") !== -1 || val.icon.indexOf(".") !== -1) {
                      str += ` style='background:url("` + val.icon + `") center center no-repeat' `;
                    } else {
                      str += " class='" + val.icon + "' ";
                    }
                  }
                  str += "></i><span class='vakata-contextmenu-sep'>&#160;</span>";
                }
                str += ($3.vakata.is_function(val.label) ? val.label({ "item": i, "reference": vakata_context.reference, "element": vakata_context.element }) : val.label) + (val.shortcut ? ' <span class="vakata-contextmenu-shortcut vakata-contextmenu-shortcut-' + val.shortcut + '">' + (val.shortcut_label || "") + "</span>" : "") + "</a>";
                if (val.submenu) {
                  tmp = $3.vakata.context._parse(val.submenu, true);
                  if (tmp) {
                    str += tmp;
                  }
                }
                str += "</li>";
                if (val.separator_after) {
                  str += "<li class='vakata-context-separator'><a href='#' " + ($3.vakata.context.settings.icons ? "" : 'class="vakata-context-no-icons"') + ">&#160;</a></li>";
                  sep = true;
                }
              });
              str = str.replace(/<li class\='vakata-context-separator'\><\/li\>$/, "");
              if (is_callback) {
                str += "</ul>";
              }
              if (!is_callback) {
                vakata_context.html = str;
                $3.vakata.context._trigger("parse");
              }
              return str.length > 10 ? str : false;
            },
            _show_submenu: function(o) {
              o = $3(o);
              if (!o.length || !o.children("ul").length) {
                return;
              }
              var e = o.children("ul"), xl = o.offset().left, x = xl + o.outerWidth(), y = o.offset().top, w = e.width(), h = e.height(), dw = $3(window).width() + $3(window).scrollLeft(), dh = $3(window).height() + $3(window).scrollTop();
              if (right_to_left) {
                o[x - (w + 10 + o.outerWidth()) < 0 ? "addClass" : "removeClass"]("vakata-context-left");
              } else {
                o[x + w > dw && xl > dw - x ? "addClass" : "removeClass"]("vakata-context-right");
              }
              if (y + h + 10 > dh) {
                e.css("bottom", "-1px");
              }
              if (o.hasClass("vakata-context-right")) {
                if (xl < w) {
                  e.css("margin-right", xl - w);
                }
              } else {
                if (dw - x < w) {
                  e.css("margin-left", dw - x - w);
                }
              }
              e.show();
            },
            show: function(reference, position, data) {
              var o, e, x, y, w, h, dw, dh, cond = true;
              if (vakata_context.element && vakata_context.element.length) {
                vakata_context.element.width("");
              }
              switch (cond) {
                case (!position && !reference):
                  return false;
                case (!!position && !!reference):
                  vakata_context.reference = reference;
                  vakata_context.position_x = position.x;
                  vakata_context.position_y = position.y;
                  break;
                case (!position && !!reference):
                  vakata_context.reference = reference;
                  o = reference.offset();
                  vakata_context.position_x = o.left + reference.outerHeight();
                  vakata_context.position_y = o.top;
                  break;
                case (!!position && !reference):
                  vakata_context.position_x = position.x;
                  vakata_context.position_y = position.y;
                  break;
              }
              if (!!reference && !data && $3(reference).data("vakata_contextmenu")) {
                data = $3(reference).data("vakata_contextmenu");
              }
              if ($3.vakata.context._parse(data)) {
                vakata_context.element.html(vakata_context.html);
              }
              if (vakata_context.items.length) {
                vakata_context.element.appendTo(document.body);
                e = vakata_context.element;
                x = vakata_context.position_x;
                y = vakata_context.position_y;
                w = e.width();
                h = e.height();
                dw = $3(window).width() + $3(window).scrollLeft();
                dh = $3(window).height() + $3(window).scrollTop();
                if (right_to_left) {
                  x -= e.outerWidth() - $3(reference).outerWidth();
                  if (x < $3(window).scrollLeft() + 20) {
                    x = $3(window).scrollLeft() + 20;
                  }
                }
                if (x + w + 20 > dw) {
                  x = dw - (w + 20);
                }
                if (y + h + 20 > dh) {
                  y = dh - (h + 20);
                }
                vakata_context.element.css({ "left": x, "top": y }).show().find("a").first().trigger("focus").parent().addClass("vakata-context-hover");
                vakata_context.is_visible = true;
                $3.vakata.context._trigger("show");
              }
            },
            hide: function() {
              if (vakata_context.is_visible) {
                vakata_context.element.hide().find("ul").hide().end().find(":focus").trigger("blur").end().detach();
                vakata_context.is_visible = false;
                $3.vakata.context._trigger("hide");
              }
            }
          };
          $3(function() {
            right_to_left = $3(document.body).css("direction") === "rtl";
            var to2 = false;
            vakata_context.element = $3("<ul class='vakata-context'></ul>");
            vakata_context.element.on("mouseenter", "li", function(e) {
              e.stopImmediatePropagation();
              if ($3.contains(this, e.relatedTarget)) {
                return;
              }
              if (to2) {
                clearTimeout(to2);
              }
              vakata_context.element.find(".vakata-context-hover").removeClass("vakata-context-hover").end();
              $3(this).siblings().find("ul").hide().end().end().parentsUntil(".vakata-context", "li").addBack().addClass("vakata-context-hover");
              $3.vakata.context._show_submenu(this);
            }).on("mouseleave", "li", function(e) {
              if ($3.contains(this, e.relatedTarget)) {
                return;
              }
              $3(this).find(".vakata-context-hover").addBack().removeClass("vakata-context-hover");
            }).on("mouseleave", function(e) {
              $3(this).find(".vakata-context-hover").removeClass("vakata-context-hover");
              if ($3.vakata.context.settings.hide_onmouseleave) {
                to2 = setTimeout(
                  /* @__PURE__ */ (function(t) {
                    return function() {
                      $3.vakata.context.hide();
                    };
                  })(this),
                  $3.vakata.context.settings.hide_onmouseleave
                );
              }
            }).on("click", "a", function(e) {
              e.preventDefault();
              if (!$3(this).trigger("blur").parent().hasClass("vakata-context-disabled") && $3.vakata.context._execute($3(this).attr("rel")) !== false) {
                $3.vakata.context.hide();
              }
            }).on("keydown", "a", function(e) {
              var o = null;
              switch (e.which) {
                case 13:
                case 32:
                  e.type = "click";
                  e.preventDefault();
                  $3(e.currentTarget).trigger(e);
                  break;
                case 37:
                  if (vakata_context.is_visible) {
                    vakata_context.element.find(".vakata-context-hover").last().closest("li").first().find("ul").hide().find(".vakata-context-hover").removeClass("vakata-context-hover").end().end().children("a").trigger("focus");
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                  break;
                case 38:
                  if (vakata_context.is_visible) {
                    o = vakata_context.element.find("ul:visible").addBack().last().children(".vakata-context-hover").removeClass("vakata-context-hover").prevAll("li:not(.vakata-context-separator)").first();
                    if (!o.length) {
                      o = vakata_context.element.find("ul:visible").addBack().last().children("li:not(.vakata-context-separator)").last();
                    }
                    o.addClass("vakata-context-hover").children("a").trigger("focus");
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                  break;
                case 39:
                  if (vakata_context.is_visible) {
                    vakata_context.element.find(".vakata-context-hover").last().children("ul").show().children("li:not(.vakata-context-separator)").removeClass("vakata-context-hover").first().addClass("vakata-context-hover").children("a").trigger("focus");
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                  break;
                case 40:
                  if (vakata_context.is_visible) {
                    o = vakata_context.element.find("ul:visible").addBack().last().children(".vakata-context-hover").removeClass("vakata-context-hover").nextAll("li:not(.vakata-context-separator)").first();
                    if (!o.length) {
                      o = vakata_context.element.find("ul:visible").addBack().last().children("li:not(.vakata-context-separator)").first();
                    }
                    o.addClass("vakata-context-hover").children("a").trigger("focus");
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                  break;
                case 27:
                  $3.vakata.context.hide();
                  e.preventDefault();
                  break;
                default:
                  break;
              }
            }).on("keydown", function(e) {
              e.preventDefault();
              var a = vakata_context.element.find(".vakata-contextmenu-shortcut-" + e.which).parent();
              if (a.parent().not(".vakata-context-disabled")) {
                a.trigger("click");
              }
            });
            $3(document).on("mousedown.vakata.jstree", function(e) {
              if (vakata_context.is_visible && vakata_context.element[0] !== e.target && !$3.contains(vakata_context.element[0], e.target)) {
                $3.vakata.context.hide();
              }
            }).on("context_show.vakata.jstree", function(e, data) {
              vakata_context.element.find("li:has(ul)").children("a").addClass("vakata-context-parent");
              if (right_to_left) {
                vakata_context.element.addClass("vakata-context-rtl").css("direction", "rtl");
              }
              vakata_context.element.find("ul").hide().end();
            });
          });
        })($2);
        $2.jstree.defaults.dnd = {
          /**
           * a boolean indicating if a copy should be possible while dragging (by pressint the meta key or Ctrl). Defaults to `true`.
           * @name $.jstree.defaults.dnd.copy
           * @plugin dnd
           */
          copy: true,
          /**
           * a number indicating how long a node should remain hovered while dragging to be opened. Defaults to `500`.
           * @name $.jstree.defaults.dnd.open_timeout
           * @plugin dnd
           */
          open_timeout: 500,
          /**
           * a function invoked each time a node is about to be dragged, invoked in the tree's scope and receives the nodes about to be dragged as an argument (array) and the event that started the drag - return `false` to prevent dragging
           * @name $.jstree.defaults.dnd.is_draggable
           * @plugin dnd
           */
          is_draggable: true,
          /**
           * a boolean indicating if checks should constantly be made while the user is dragging the node (as opposed to checking only on drop), default is `true`
           * @name $.jstree.defaults.dnd.check_while_dragging
           * @plugin dnd
           */
          check_while_dragging: true,
          /**
           * a boolean indicating if nodes from this tree should only be copied with dnd (as opposed to moved), default is `false`
           * @name $.jstree.defaults.dnd.always_copy
           * @plugin dnd
           */
          always_copy: false,
          /**
           * when dropping a node "inside", this setting indicates the position the node should go to - it can be an integer or a string: "first" (same as 0) or "last", default is `0`
           * @name $.jstree.defaults.dnd.inside_pos
           * @plugin dnd
           */
          inside_pos: 0,
          /**
           * when starting the drag on a node that is selected this setting controls if all selected nodes are dragged or only the single node, default is `true`, which means all selected nodes are dragged when the drag is started on a selected node
           * @name $.jstree.defaults.dnd.drag_selection
           * @plugin dnd
           */
          drag_selection: true,
          /**
           * controls whether dnd works on touch devices. If left as boolean true dnd will work the same as in desktop browsers, which in some cases may impair scrolling. If set to boolean false dnd will not work on touch devices. There is a special third option - string "selected" which means only selected nodes can be dragged on touch devices.
           * @name $.jstree.defaults.dnd.touch
           * @plugin dnd
           */
          touch: true,
          /**
           * controls whether items can be dropped anywhere on the node, not just on the anchor, by default only the node anchor is a valid drop target. Works best with the wholerow plugin. If enabled on mobile depending on the interface it might be hard for the user to cancel the drop, since the whole tree container will be a valid drop target.
           * @name $.jstree.defaults.dnd.large_drop_target
           * @plugin dnd
           */
          large_drop_target: false,
          /**
           * controls whether a drag can be initiated from any part of the node and not just the text/icon part, works best with the wholerow plugin. Keep in mind it can cause problems with tree scrolling on mobile depending on the interface - in that case set the touch option to "selected".
           * @name $.jstree.defaults.dnd.large_drag_target
           * @plugin dnd
           */
          large_drag_target: false,
          /**
           * controls whether use HTML5 dnd api instead of classical. That will allow better integration of dnd events with other HTML5 controls.
           * @reference http://caniuse.com/#feat=dragndrop
           * @name $.jstree.defaults.dnd.use_html5
           * @plugin dnd
           */
          use_html5: false,
          /**
           * controls whether items can be dropped anywhere on the tree.
           * @name $.jstree.defaults.dnd.blank_space_drop
           * @plugin dnd
           */
          blank_space_drop: false
        };
        var drg, elm;
        $2.jstree.plugins.dnd = function(options, parent) {
          this.init = function(el, options2) {
            parent.init.call(this, el, options2);
            this.settings.dnd.use_html5 = this.settings.dnd.use_html5 && "draggable" in document.createElement("span");
          };
          this.bind = function() {
            parent.bind.call(this);
            this.element.on(this.settings.dnd.use_html5 ? "dragstart.jstree" : "mousedown.jstree touchstart.jstree", this.settings.dnd.large_drag_target ? ".jstree-node" : ".jstree-anchor", function(e) {
              if (this.settings.dnd.large_drag_target && $2(e.target).closest(".jstree-node")[0] !== e.currentTarget) {
                return true;
              }
              if (e.type === "touchstart" && (!this.settings.dnd.touch || this.settings.dnd.touch === "selected" && !$2(e.currentTarget).closest(".jstree-node").children(".jstree-anchor").hasClass("jstree-clicked"))) {
                return true;
              }
              var obj = this.get_node(e.target), mlt = this.is_selected(obj) && this.settings.dnd.drag_selection ? this.get_top_selected().length : 1, txt = mlt > 1 ? mlt + " " + this.get_string("nodes") : this.get_text(e.currentTarget);
              if (this.settings.core.force_text) {
                txt = $2.vakata.html.escape(txt);
              }
              if (obj && (obj.id || obj.id === 0) && obj.id !== $2.jstree.root && (e.which === 1 || e.type === "touchstart" || e.type === "dragstart") && (this.settings.dnd.is_draggable === true || $2.vakata.is_function(this.settings.dnd.is_draggable) && this.settings.dnd.is_draggable.call(this, mlt > 1 ? this.get_top_selected(true) : [obj], e))) {
                drg = { "jstree": true, "origin": this, "obj": this.get_node(obj, true), "nodes": mlt > 1 ? this.get_top_selected() : [obj.id] };
                elm = e.currentTarget;
                if (this.settings.dnd.use_html5) {
                  $2.vakata.dnd._trigger("start", e, { "helper": $2(), "element": elm, "data": drg });
                } else {
                  this.element.trigger("mousedown.jstree");
                  return $2.vakata.dnd.start(e, drg, '<div id="jstree-dnd" class="jstree-' + this.get_theme() + " jstree-" + this.get_theme() + "-" + this.get_theme_variant() + " " + (this.settings.core.themes.responsive ? " jstree-dnd-responsive" : "") + '"><i class="jstree-icon jstree-er"></i>' + txt + '<ins class="jstree-copy">+</ins></div>');
                }
              }
            }.bind(this));
            if (this.settings.dnd.use_html5) {
              this.element.on("dragover.jstree", function(e) {
                e.preventDefault();
                $2.vakata.dnd._trigger("move", e, { "helper": $2(), "element": elm, "data": drg });
                return false;
              }).on("drop.jstree", function(e) {
                e.preventDefault();
                $2.vakata.dnd._trigger("stop", e, { "helper": $2(), "element": elm, "data": drg });
                return false;
              }.bind(this));
            }
          };
          this.redraw_node = function(obj, deep, callback, force_render) {
            obj = parent.redraw_node.apply(this, arguments);
            if (obj && this.settings.dnd.use_html5) {
              if (this.settings.dnd.large_drag_target) {
                obj.setAttribute("draggable", true);
              } else {
                var i, j, tmp = null;
                for (i = 0, j = obj.childNodes.length; i < j; i++) {
                  if (obj.childNodes[i] && obj.childNodes[i].className && obj.childNodes[i].className.indexOf("jstree-anchor") !== -1) {
                    tmp = obj.childNodes[i];
                    break;
                  }
                }
                if (tmp) {
                  tmp.setAttribute("draggable", true);
                }
              }
            }
            return obj;
          };
        };
        $2(function() {
          var lastmv = false, laster = false, lastev = false, opento = false, marker = $2('<div id="jstree-marker">&#160;</div>').hide();
          $2(document).on("dragover.vakata.jstree", function(e) {
            if (elm) {
              $2.vakata.dnd._trigger("move", e, { "helper": $2(), "element": elm, "data": drg });
            }
          }).on("drop.vakata.jstree", function(e) {
            if (elm) {
              $2.vakata.dnd._trigger("stop", e, { "helper": $2(), "element": elm, "data": drg });
              elm = null;
              drg = null;
            }
          }).on("dnd_start.vakata.jstree", function(e, data) {
            lastmv = false;
            lastev = false;
            if (!data || !data.data || !data.data.jstree) {
              return;
            }
            marker.appendTo(document.body);
          }).on("dnd_move.vakata.jstree", function(e, data) {
            var isDifferentNode = data.event.target !== lastev.target;
            if (opento) {
              if (!data.event || data.event.type !== "dragover" || isDifferentNode) {
                clearTimeout(opento);
              }
            }
            if (!data || !data.data || !data.data.jstree) {
              return;
            }
            if (data.event.target.id && data.event.target.id === "jstree-marker") {
              return;
            }
            lastev = data.event;
            var ins = $2.jstree.reference(data.event.target), ref = false, off = false, rel = false, tmp, l, t, h, p, i, o, ok, t1, t2, op, ps, pr, ip, tm, is_copy, pn, c;
            if (ins && ins._data && ins._data.dnd) {
              marker.attr("class", "jstree-" + ins.get_theme() + (ins.settings.core.themes.responsive ? " jstree-dnd-responsive" : ""));
              is_copy = data.data.origin && (data.data.origin.settings.dnd.always_copy || data.data.origin.settings.dnd.copy && (data.event.metaKey || data.event.ctrlKey));
              data.helper.children().attr("class", "jstree-" + ins.get_theme() + " jstree-" + ins.get_theme() + "-" + ins.get_theme_variant() + " " + (ins.settings.core.themes.responsive ? " jstree-dnd-responsive" : "")).find(".jstree-copy").first()[is_copy ? "show" : "hide"]();
              if ((data.event.target === ins.element[0] || data.event.target === ins.get_container_ul()[0]) && (ins.get_container_ul().children().length === 0 || ins.settings.dnd.blank_space_drop)) {
                ok = true;
                for (t1 = 0, t2 = data.data.nodes.length; t1 < t2; t1++) {
                  ok = ok && ins.check(data.data.origin && (data.data.origin.settings.dnd.always_copy || data.data.origin.settings.dnd.copy && (data.event.metaKey || data.event.ctrlKey)) ? "copy_node" : "move_node", data.data.origin && data.data.origin !== ins ? data.data.origin.get_node(data.data.nodes[t1]) : data.data.nodes[t1], $2.jstree.root, "last", { "dnd": true, "ref": ins.get_node($2.jstree.root), "pos": "i", "origin": data.data.origin, "is_multi": data.data.origin && data.data.origin !== ins, "is_foreign": !data.data.origin });
                  if (!ok) {
                    break;
                  }
                }
                if (ok) {
                  lastmv = { "ins": ins, "par": $2.jstree.root, "pos": "last" };
                  marker.hide();
                  data.helper.find(".jstree-icon").first().removeClass("jstree-er").addClass("jstree-ok");
                  if (data.event.originalEvent && data.event.originalEvent.dataTransfer) {
                    data.event.originalEvent.dataTransfer.dropEffect = is_copy ? "copy" : "move";
                  }
                  return;
                }
              } else {
                ref = ins.settings.dnd.large_drop_target ? $2(data.event.target).closest(".jstree-node").children(".jstree-anchor") : $2(data.event.target).closest(".jstree-anchor");
                if (ref && ref.length && ref.parent().is(".jstree-closed, .jstree-open, .jstree-leaf")) {
                  off = ref.offset();
                  rel = (data.event.pageY !== undefined2 ? data.event.pageY : data.event.originalEvent.pageY) - off.top;
                  h = ref.outerHeight();
                  if (rel < h / 3) {
                    o = ["b", "i", "a"];
                  } else if (rel > h - h / 3) {
                    o = ["a", "i", "b"];
                  } else {
                    o = rel > h / 2 ? ["i", "a", "b"] : ["i", "b", "a"];
                  }
                  $2.each(o, function(j, v) {
                    switch (v) {
                      case "b":
                        l = off.left - 6;
                        t = off.top;
                        p = ins.get_parent(ref);
                        i = ref.parent().index();
                        c = "jstree-below";
                        break;
                      case "i":
                        ip = ins.settings.dnd.inside_pos;
                        tm = ins.get_node(ref.parent());
                        l = off.left - 2;
                        t = off.top + h / 2 + 1;
                        p = tm.id;
                        i = ip === "first" ? 0 : ip === "last" ? tm.children.length : Math.min(ip, tm.children.length);
                        c = "jstree-inside";
                        break;
                      case "a":
                        l = off.left - 6;
                        t = off.top + h;
                        p = ins.get_parent(ref);
                        i = ref.parent().index() + 1;
                        c = "jstree-above";
                        break;
                    }
                    ok = true;
                    for (t1 = 0, t2 = data.data.nodes.length; t1 < t2; t1++) {
                      op = data.data.origin && (data.data.origin.settings.dnd.always_copy || data.data.origin.settings.dnd.copy && (data.event.metaKey || data.event.ctrlKey)) ? "copy_node" : "move_node";
                      ps = i;
                      if (op === "move_node" && v === "a" && (data.data.origin && data.data.origin === ins) && p === ins.get_parent(data.data.nodes[t1])) {
                        pr = ins.get_node(p);
                        if (ps > $2.inArray(data.data.nodes[t1], pr.children)) {
                          ps -= 1;
                        }
                      }
                      ok = ok && (ins && ins.settings && ins.settings.dnd && ins.settings.dnd.check_while_dragging === false || ins.check(op, data.data.origin && data.data.origin !== ins ? data.data.origin.get_node(data.data.nodes[t1]) : data.data.nodes[t1], p, ps, { "dnd": true, "ref": ins.get_node(ref.parent()), "pos": v, "origin": data.data.origin, "is_multi": data.data.origin && data.data.origin !== ins, "is_foreign": !data.data.origin }));
                      if (!ok) {
                        if (ins && ins.last_error) {
                          laster = ins.last_error();
                        }
                        break;
                      }
                    }
                    if (v === "i" && ref.parent().is(".jstree-closed") && ins.settings.dnd.open_timeout) {
                      if (!data.event || data.event.type !== "dragover" || isDifferentNode) {
                        if (opento) {
                          clearTimeout(opento);
                        }
                        opento = setTimeout(/* @__PURE__ */ (function(x, z) {
                          return function() {
                            x.open_node(z);
                          };
                        })(ins, ref), ins.settings.dnd.open_timeout);
                      }
                    }
                    if (ok) {
                      pn = ins.get_node(p, true);
                      if (!pn.hasClass(".jstree-dnd-parent")) {
                        $2(".jstree-dnd-parent").removeClass("jstree-dnd-parent");
                        pn.addClass("jstree-dnd-parent");
                      }
                      lastmv = { "ins": ins, "par": p, "pos": v === "i" && ip === "last" && i === 0 && !ins.is_loaded(tm) ? "last" : i };
                      marker.css({ "left": l + "px", "top": t + "px" }).show();
                      marker.removeClass("jstree-above jstree-inside jstree-below").addClass(c);
                      data.helper.find(".jstree-icon").first().removeClass("jstree-er").addClass("jstree-ok");
                      if (data.event.originalEvent && data.event.originalEvent.dataTransfer) {
                        data.event.originalEvent.dataTransfer.dropEffect = is_copy ? "copy" : "move";
                      }
                      laster = {};
                      o = true;
                      return false;
                    }
                  });
                  if (o === true) {
                    return;
                  }
                }
              }
            }
            $2(".jstree-dnd-parent").removeClass("jstree-dnd-parent");
            lastmv = false;
            data.helper.find(".jstree-icon").removeClass("jstree-ok").addClass("jstree-er");
            if (data.event.originalEvent && data.event.originalEvent.dataTransfer) {
            }
            marker.hide();
          }).on("dnd_scroll.vakata.jstree", function(e, data) {
            if (!data || !data.data || !data.data.jstree) {
              return;
            }
            marker.hide();
            lastmv = false;
            lastev = false;
            data.helper.find(".jstree-icon").first().removeClass("jstree-ok").addClass("jstree-er");
          }).on("dnd_stop.vakata.jstree", function(e, data) {
            $2(".jstree-dnd-parent").removeClass("jstree-dnd-parent");
            if (opento) {
              clearTimeout(opento);
            }
            if (!data || !data.data || !data.data.jstree) {
              return;
            }
            marker.hide().detach();
            var i, j, nodes = [];
            if (lastmv) {
              for (i = 0, j = data.data.nodes.length; i < j; i++) {
                nodes[i] = data.data.origin ? data.data.origin.get_node(data.data.nodes[i]) : data.data.nodes[i];
              }
              lastmv.ins[data.data.origin && (data.data.origin.settings.dnd.always_copy || data.data.origin.settings.dnd.copy && (data.event.metaKey || data.event.ctrlKey)) ? "copy_node" : "move_node"](nodes, lastmv.par, lastmv.pos, false, false, false, data.data.origin);
            } else {
              i = $2(data.event.target).closest(".jstree");
              if (i.length && laster && laster.error && laster.error === "check") {
                i = i.jstree(true);
                if (i) {
                  i.settings.core.error.call(this, laster);
                }
              }
            }
            lastev = false;
            lastmv = false;
          }).on("keyup.jstree keydown.jstree", function(e, data) {
            data = $2.vakata.dnd._get();
            if (data && data.data && data.data.jstree) {
              if (e.type === "keyup" && e.which === 27) {
                if (opento) {
                  clearTimeout(opento);
                }
                lastmv = false;
                laster = false;
                lastev = false;
                opento = false;
                marker.hide().detach();
                $2.vakata.dnd._clean();
              } else {
                data.helper.find(".jstree-copy").first()[data.data.origin && (data.data.origin.settings.dnd.always_copy || data.data.origin.settings.dnd.copy && (e.metaKey || e.ctrlKey)) ? "show" : "hide"]();
                if (lastev) {
                  lastev.metaKey = e.metaKey;
                  lastev.ctrlKey = e.ctrlKey;
                  $2.vakata.dnd._trigger("move", lastev);
                }
              }
            }
          });
        });
        (function($3) {
          $3.vakata.html = {
            div: $3("<div></div>"),
            escape: function(str) {
              return $3.vakata.html.div.text(str).html();
            },
            strip: function(str) {
              return $3.vakata.html.div.empty().append($3.parseHTML(str)).text();
            }
          };
          var vakata_dnd = {
            element: false,
            target: false,
            is_down: false,
            is_drag: false,
            helper: false,
            helper_w: 0,
            data: false,
            init_x: 0,
            init_y: 0,
            scroll_l: 0,
            scroll_t: 0,
            scroll_e: false,
            scroll_i: false,
            is_touch: false
          };
          $3.vakata.dnd = {
            settings: {
              scroll_speed: 10,
              scroll_proximity: 20,
              helper_left: 5,
              helper_top: 10,
              threshold: 5,
              threshold_touch: 10
            },
            _trigger: function(event_name, e, data) {
              if (data === undefined2) {
                data = $3.vakata.dnd._get();
              }
              data.event = e;
              $3(document).triggerHandler("dnd_" + event_name + ".vakata", data);
            },
            _get: function() {
              return {
                "data": vakata_dnd.data,
                "element": vakata_dnd.element,
                "helper": vakata_dnd.helper
              };
            },
            _clean: function() {
              if (vakata_dnd.helper) {
                vakata_dnd.helper.remove();
              }
              if (vakata_dnd.scroll_i) {
                clearInterval(vakata_dnd.scroll_i);
                vakata_dnd.scroll_i = false;
              }
              vakata_dnd = {
                element: false,
                target: false,
                is_down: false,
                is_drag: false,
                helper: false,
                helper_w: 0,
                data: false,
                init_x: 0,
                init_y: 0,
                scroll_l: 0,
                scroll_t: 0,
                scroll_e: false,
                scroll_i: false,
                is_touch: false
              };
              elm = null;
              $3(document).off("mousemove.vakata.jstree touchmove.vakata.jstree", $3.vakata.dnd.drag);
              $3(document).off("mouseup.vakata.jstree touchend.vakata.jstree", $3.vakata.dnd.stop);
            },
            _scroll: function(init_only) {
              if (!vakata_dnd.scroll_e || !vakata_dnd.scroll_l && !vakata_dnd.scroll_t) {
                if (vakata_dnd.scroll_i) {
                  clearInterval(vakata_dnd.scroll_i);
                  vakata_dnd.scroll_i = false;
                }
                return false;
              }
              if (!vakata_dnd.scroll_i) {
                vakata_dnd.scroll_i = setInterval($3.vakata.dnd._scroll, 100);
                return false;
              }
              if (init_only === true) {
                return false;
              }
              var i = vakata_dnd.scroll_e.scrollTop(), j = vakata_dnd.scroll_e.scrollLeft();
              vakata_dnd.scroll_e.scrollTop(i + vakata_dnd.scroll_t * $3.vakata.dnd.settings.scroll_speed);
              vakata_dnd.scroll_e.scrollLeft(j + vakata_dnd.scroll_l * $3.vakata.dnd.settings.scroll_speed);
              if (i !== vakata_dnd.scroll_e.scrollTop() || j !== vakata_dnd.scroll_e.scrollLeft()) {
                $3.vakata.dnd._trigger("scroll", vakata_dnd.scroll_e);
              }
            },
            start: function(e, data, html) {
              if (e.type === "touchstart" && e.originalEvent && e.originalEvent.changedTouches && e.originalEvent.changedTouches[0]) {
                e.pageX = e.originalEvent.changedTouches[0].pageX;
                e.pageY = e.originalEvent.changedTouches[0].pageY;
                e.target = document.elementFromPoint(e.originalEvent.changedTouches[0].pageX - window.pageXOffset, e.originalEvent.changedTouches[0].pageY - window.pageYOffset);
              }
              if (vakata_dnd.is_drag) {
                $3.vakata.dnd.stop({});
              }
              try {
                e.currentTarget.unselectable = "on";
                e.currentTarget.onselectstart = function() {
                  return false;
                };
                if (e.currentTarget.style) {
                  e.currentTarget.style.touchAction = "none";
                  e.currentTarget.style.msTouchAction = "none";
                  e.currentTarget.style.MozUserSelect = "none";
                }
              } catch (ignore) {
              }
              vakata_dnd.init_x = e.pageX;
              vakata_dnd.init_y = e.pageY;
              vakata_dnd.data = data;
              vakata_dnd.is_down = true;
              vakata_dnd.element = e.currentTarget;
              vakata_dnd.target = e.target;
              vakata_dnd.is_touch = e.type === "touchstart";
              if (html !== false) {
                vakata_dnd.helper = $3("<div id='vakata-dnd'></div>").html(html).css({
                  "display": "block",
                  "margin": "0",
                  "padding": "0",
                  "position": "absolute",
                  "top": "-2000px",
                  "lineHeight": "16px",
                  "zIndex": "10000"
                });
              }
              $3(document).on("mousemove.vakata.jstree touchmove.vakata.jstree", $3.vakata.dnd.drag);
              $3(document).on("mouseup.vakata.jstree touchend.vakata.jstree", $3.vakata.dnd.stop);
              return false;
            },
            drag: function(e) {
              if (e.type === "touchmove" && e.originalEvent && e.originalEvent.changedTouches && e.originalEvent.changedTouches[0]) {
                e.pageX = e.originalEvent.changedTouches[0].pageX;
                e.pageY = e.originalEvent.changedTouches[0].pageY;
                e.target = document.elementFromPoint(e.originalEvent.changedTouches[0].pageX - window.pageXOffset, e.originalEvent.changedTouches[0].pageY - window.pageYOffset);
              }
              if (!vakata_dnd.is_down) {
                return;
              }
              if (!vakata_dnd.is_drag) {
                if (Math.abs(e.pageX - vakata_dnd.init_x) > (vakata_dnd.is_touch ? $3.vakata.dnd.settings.threshold_touch : $3.vakata.dnd.settings.threshold) || Math.abs(e.pageY - vakata_dnd.init_y) > (vakata_dnd.is_touch ? $3.vakata.dnd.settings.threshold_touch : $3.vakata.dnd.settings.threshold)) {
                  if (vakata_dnd.helper) {
                    vakata_dnd.helper.appendTo(document.body);
                    vakata_dnd.helper_w = vakata_dnd.helper.outerWidth();
                  }
                  vakata_dnd.is_drag = true;
                  $3(vakata_dnd.target).one("click.vakata", false);
                  $3.vakata.dnd._trigger("start", e);
                } else {
                  return;
                }
              }
              var d = false, w = false, dh = false, wh = false, dw = false, ww = false, dt = false, dl = false, ht = false, hl = false;
              vakata_dnd.scroll_t = 0;
              vakata_dnd.scroll_l = 0;
              vakata_dnd.scroll_e = false;
              $3($3(e.target).parentsUntil("body").addBack().get().reverse()).filter(function() {
                return this.ownerDocument && /^auto|scroll$/.test($3(this).css("overflow")) && (this.scrollHeight > this.offsetHeight || this.scrollWidth > this.offsetWidth);
              }).each(function() {
                var t = $3(this), o = t.offset();
                if (this.scrollHeight > this.offsetHeight) {
                  if (o.top + t.height() - e.pageY < $3.vakata.dnd.settings.scroll_proximity) {
                    vakata_dnd.scroll_t = 1;
                  }
                  if (e.pageY - o.top < $3.vakata.dnd.settings.scroll_proximity) {
                    vakata_dnd.scroll_t = -1;
                  }
                }
                if (this.scrollWidth > this.offsetWidth) {
                  if (o.left + t.width() - e.pageX < $3.vakata.dnd.settings.scroll_proximity) {
                    vakata_dnd.scroll_l = 1;
                  }
                  if (e.pageX - o.left < $3.vakata.dnd.settings.scroll_proximity) {
                    vakata_dnd.scroll_l = -1;
                  }
                }
                if (vakata_dnd.scroll_t || vakata_dnd.scroll_l) {
                  vakata_dnd.scroll_e = $3(this);
                  return false;
                }
              });
              if (!vakata_dnd.scroll_e) {
                d = $3(document);
                w = $3(window);
                dh = d.height();
                wh = w.height();
                dw = d.width();
                ww = w.width();
                dt = d.scrollTop();
                dl = d.scrollLeft();
                if (dh > wh && e.pageY - dt < $3.vakata.dnd.settings.scroll_proximity) {
                  vakata_dnd.scroll_t = -1;
                }
                if (dh > wh && wh - (e.pageY - dt) < $3.vakata.dnd.settings.scroll_proximity) {
                  vakata_dnd.scroll_t = 1;
                }
                if (dw > ww && e.pageX - dl < $3.vakata.dnd.settings.scroll_proximity) {
                  vakata_dnd.scroll_l = -1;
                }
                if (dw > ww && ww - (e.pageX - dl) < $3.vakata.dnd.settings.scroll_proximity) {
                  vakata_dnd.scroll_l = 1;
                }
                if (vakata_dnd.scroll_t || vakata_dnd.scroll_l) {
                  vakata_dnd.scroll_e = d;
                }
              }
              if (vakata_dnd.scroll_e) {
                $3.vakata.dnd._scroll(true);
              }
              if (vakata_dnd.helper) {
                ht = parseInt(e.pageY + $3.vakata.dnd.settings.helper_top, 10);
                hl = parseInt(e.pageX + $3.vakata.dnd.settings.helper_left, 10);
                if (dh && ht + 25 > dh) {
                  ht = dh - 50;
                }
                if (dw && hl + vakata_dnd.helper_w > dw) {
                  hl = dw - (vakata_dnd.helper_w + 2);
                }
                vakata_dnd.helper.css({
                  left: hl + "px",
                  top: ht + "px"
                });
              }
              $3.vakata.dnd._trigger("move", e);
              return false;
            },
            stop: function(e) {
              if (e.type === "touchend" && e.originalEvent && e.originalEvent.changedTouches && e.originalEvent.changedTouches[0]) {
                e.pageX = e.originalEvent.changedTouches[0].pageX;
                e.pageY = e.originalEvent.changedTouches[0].pageY;
                e.target = document.elementFromPoint(e.originalEvent.changedTouches[0].pageX - window.pageXOffset, e.originalEvent.changedTouches[0].pageY - window.pageYOffset);
              }
              if (vakata_dnd.is_drag) {
                if (e.target !== vakata_dnd.target) {
                  $3(vakata_dnd.target).off("click.vakata");
                }
                $3.vakata.dnd._trigger("stop", e);
              } else {
                if (e.type === "touchend" && e.target === vakata_dnd.target) {
                  var to2 = setTimeout(function() {
                    $3(e.target).trigger("click");
                  }, 100);
                  $3(e.target).one("click", function() {
                    if (to2) {
                      clearTimeout(to2);
                    }
                  });
                }
              }
              $3.vakata.dnd._clean();
              return false;
            }
          };
        })($2);
        $2.jstree.defaults.massload = null;
        $2.jstree.plugins.massload = function(options, parent) {
          this.init = function(el, options2) {
            this._data.massload = {};
            parent.init.call(this, el, options2);
          };
          this._load_nodes = function(nodes, callback, is_callback, force_reload) {
            var s = this.settings.massload, toLoad = [], m = this._model.data, i, j, dom;
            if (!is_callback) {
              for (i = 0, j = nodes.length; i < j; i++) {
                if (!m[nodes[i]] || (!m[nodes[i]].state.loaded && !m[nodes[i]].state.failed || force_reload)) {
                  toLoad.push(nodes[i]);
                  dom = this.get_node(nodes[i], true);
                  if (dom && dom.length) {
                    dom.addClass("jstree-loading").attr("aria-busy", true);
                  }
                }
              }
              this._data.massload = {};
              if (toLoad.length) {
                if ($2.vakata.is_function(s)) {
                  return s.call(this, toLoad, function(data) {
                    var i2, j2;
                    if (data) {
                      for (i2 in data) {
                        if (data.hasOwnProperty(i2)) {
                          this._data.massload[i2] = data[i2];
                        }
                      }
                    }
                    for (i2 = 0, j2 = nodes.length; i2 < j2; i2++) {
                      dom = this.get_node(nodes[i2], true);
                      if (dom && dom.length) {
                        dom.removeClass("jstree-loading").attr("aria-busy", false);
                      }
                    }
                    parent._load_nodes.call(this, nodes, callback, is_callback, force_reload);
                  }.bind(this));
                }
                if (typeof s === "object" && s && s.url) {
                  s = $2.extend(true, {}, s);
                  if ($2.vakata.is_function(s.url)) {
                    s.url = s.url.call(this, toLoad);
                  }
                  if ($2.vakata.is_function(s.data)) {
                    s.data = s.data.call(this, toLoad);
                  }
                  return $2.ajax(s).done(function(data, t, x) {
                    var i2, j2;
                    if (data) {
                      for (i2 in data) {
                        if (data.hasOwnProperty(i2)) {
                          this._data.massload[i2] = data[i2];
                        }
                      }
                    }
                    for (i2 = 0, j2 = nodes.length; i2 < j2; i2++) {
                      dom = this.get_node(nodes[i2], true);
                      if (dom && dom.length) {
                        dom.removeClass("jstree-loading").attr("aria-busy", false);
                      }
                    }
                    parent._load_nodes.call(this, nodes, callback, is_callback, force_reload);
                  }.bind(this)).fail(function(f) {
                    parent._load_nodes.call(this, nodes, callback, is_callback, force_reload);
                  }.bind(this));
                }
              }
            }
            return parent._load_nodes.call(this, nodes, callback, is_callback, force_reload);
          };
          this._load_node = function(obj, callback) {
            var data = this._data.massload[obj.id], rslt = null, dom;
            if (data) {
              rslt = this[typeof data === "string" ? "_append_html_data" : "_append_json_data"](
                obj,
                typeof data === "string" ? $2($2.parseHTML(data)).filter(function() {
                  return this.nodeType !== 3;
                }) : data,
                function(status) {
                  callback.call(this, status);
                }
              );
              dom = this.get_node(obj.id, true);
              if (dom && dom.length) {
                dom.removeClass("jstree-loading").attr("aria-busy", false);
              }
              delete this._data.massload[obj.id];
              return rslt;
            }
            return parent._load_node.call(this, obj, callback);
          };
        };
        $2.jstree.defaults.search = {
          /**
           * a jQuery-like AJAX config, which jstree uses if a server should be queried for results.
           *
           * A `str` (which is the search string) parameter will be added with the request, an optional `inside` parameter will be added if the search is limited to a node id. The expected result is a JSON array with nodes that need to be opened so that matching nodes will be revealed.
           * Leave this setting as `false` to not query the server. You can also set this to a function, which will be invoked in the instance's scope and receive 3 parameters - the search string, the callback to call with the array of nodes to load, and the optional node ID to limit the search to
           * @name $.jstree.defaults.search.ajax
           * @plugin search
           */
          ajax: false,
          /**
           * Indicates if the search should be fuzzy or not (should `chnd3` match `child node 3`). Default is `false`.
           * @name $.jstree.defaults.search.fuzzy
           * @plugin search
           */
          fuzzy: false,
          /**
           * Indicates if the search should be case sensitive. Default is `false`.
           * @name $.jstree.defaults.search.case_sensitive
           * @plugin search
           */
          case_sensitive: false,
          /**
           * Indicates if the tree should be filtered (by default) to show only matching nodes (keep in mind this can be a heavy on large trees in old browsers).
           * This setting can be changed at runtime when calling the search method. Default is `false`.
           * @name $.jstree.defaults.search.show_only_matches
           * @plugin search
           */
          show_only_matches: false,
          /**
           * Indicates if the children of matched element are shown (when show_only_matches is true)
           * This setting can be changed at runtime when calling the search method. Default is `false`.
           * @name $.jstree.defaults.search.show_only_matches_children
           * @plugin search
           */
          show_only_matches_children: false,
          /**
           * Indicates if all nodes opened to reveal the search result, should be closed when the search is cleared or a new search is performed. Default is `true`.
           * @name $.jstree.defaults.search.close_opened_onclear
           * @plugin search
           */
          close_opened_onclear: true,
          /**
           * Indicates if only leaf nodes should be included in search results. Default is `false`.
           * @name $.jstree.defaults.search.search_leaves_only
           * @plugin search
           */
          search_leaves_only: false,
          /**
           * If set to a function it wil be called in the instance's scope with two arguments - search string and node (where node will be every node in the structure, so use with caution).
           * If the function returns a truthy value the node will be considered a match (it might not be displayed if search_only_leaves is set to true and the node is not a leaf). Default is `false`.
           * @name $.jstree.defaults.search.search_callback
           * @plugin search
           */
          search_callback: false
        };
        $2.jstree.plugins.search = function(options, parent) {
          this.bind = function() {
            parent.bind.call(this);
            this._data.search.str = "";
            this._data.search.dom = $2();
            this._data.search.res = [];
            this._data.search.opn = [];
            this._data.search.som = false;
            this._data.search.smc = false;
            this._data.search.hdn = [];
            this.element.on("search.jstree", function(e, data) {
              if (this._data.search.som && data.res.length) {
                var m = this._model.data, i, j, p = [], k, l;
                for (i = 0, j = data.res.length; i < j; i++) {
                  if (m[data.res[i]] && !m[data.res[i]].state.hidden) {
                    p.push(data.res[i]);
                    p = p.concat(m[data.res[i]].parents);
                    if (this._data.search.smc) {
                      for (k = 0, l = m[data.res[i]].children_d.length; k < l; k++) {
                        if (m[m[data.res[i]].children_d[k]] && !m[m[data.res[i]].children_d[k]].state.hidden) {
                          p.push(m[data.res[i]].children_d[k]);
                        }
                      }
                    }
                  }
                }
                p = $2.vakata.array_remove_item($2.vakata.array_unique(p), $2.jstree.root);
                this._data.search.hdn = this.hide_all(true);
                this.show_node(p, true);
                this.redraw(true);
              }
            }.bind(this)).on("clear_search.jstree", function(e, data) {
              if (this._data.search.som && data.res.length) {
                this.show_node(this._data.search.hdn, true);
                this.redraw(true);
              }
            }.bind(this));
          };
          this.search = function(str, skip_async, show_only_matches, inside, append, show_only_matches_children) {
            if (str === false || $2.vakata.trim(str.toString()) === "") {
              return this.clear_search();
            }
            inside = this.get_node(inside);
            inside = inside && (inside.id || inside.id === 0) ? inside.id : null;
            str = str.toString();
            var s = this.settings.search, a = s.ajax ? s.ajax : false, m = this._model.data, f = null, r = [], p = [], i, j;
            if (this._data.search.res.length && !append) {
              this.clear_search();
            }
            if (show_only_matches === undefined2) {
              show_only_matches = s.show_only_matches;
            }
            if (show_only_matches_children === undefined2) {
              show_only_matches_children = s.show_only_matches_children;
            }
            if (!skip_async && a !== false) {
              if ($2.vakata.is_function(a)) {
                return a.call(this, str, function(d) {
                  if (d && d.d) {
                    d = d.d;
                  }
                  this._load_nodes(!$2.vakata.is_array(d) ? [] : $2.vakata.array_unique(d), function() {
                    this.search(str, true, show_only_matches, inside, append, show_only_matches_children);
                  });
                }.bind(this), inside);
              } else {
                a = $2.extend({}, a);
                if (!a.data) {
                  a.data = {};
                }
                a.data.str = str;
                if (inside) {
                  a.data.inside = inside;
                }
                if (this._data.search.lastRequest) {
                  this._data.search.lastRequest.abort();
                }
                this._data.search.lastRequest = $2.ajax(a).fail(function() {
                  this._data.core.last_error = { "error": "ajax", "plugin": "search", "id": "search_01", "reason": "Could not load search parents", "data": JSON.stringify(a) };
                  this.settings.core.error.call(this, this._data.core.last_error);
                }.bind(this)).done(function(d) {
                  if (d && d.d) {
                    d = d.d;
                  }
                  this._load_nodes(!$2.vakata.is_array(d) ? [] : $2.vakata.array_unique(d), function() {
                    this.search(str, true, show_only_matches, inside, append, show_only_matches_children);
                  });
                }.bind(this));
                return this._data.search.lastRequest;
              }
            }
            if (!append) {
              this._data.search.str = str;
              this._data.search.dom = $2();
              this._data.search.res = [];
              this._data.search.opn = [];
              this._data.search.som = show_only_matches;
              this._data.search.smc = show_only_matches_children;
            }
            f = new $2.vakata.search(str, true, { caseSensitive: s.case_sensitive, fuzzy: s.fuzzy });
            $2.each(m[inside ? inside : $2.jstree.root].children_d, function(ii, i2) {
              var v = m[i2];
              if (v.text && !v.state.hidden && (!s.search_leaves_only || v.state.loaded && v.children.length === 0) && (s.search_callback && s.search_callback.call(this, str, v) || !s.search_callback && f.search(v.text).isMatch)) {
                r.push(i2);
                p = p.concat(v.parents);
              }
            });
            if (r.length) {
              p = $2.vakata.array_unique(p);
              for (i = 0, j = p.length; i < j; i++) {
                if (p[i] !== $2.jstree.root && m[p[i]] && this.open_node(p[i], null, 0) === true) {
                  this._data.search.opn.push(p[i]);
                }
              }
              if (!append) {
                this._data.search.dom = $2(this.element[0].querySelectorAll("#" + $2.map(r, function(v) {
                  return "0123456789".indexOf(v[0]) !== -1 ? "\\3" + v[0] + " " + v.substr(1).replace($2.jstree.idregex, "\\$&") : v.replace($2.jstree.idregex, "\\$&");
                }).join(", #")));
                this._data.search.res = r;
              } else {
                this._data.search.dom = this._data.search.dom.add($2(this.element[0].querySelectorAll("#" + $2.map(r, function(v) {
                  return "0123456789".indexOf(v[0]) !== -1 ? "\\3" + v[0] + " " + v.substr(1).replace($2.jstree.idregex, "\\$&") : v.replace($2.jstree.idregex, "\\$&");
                }).join(", #"))));
                this._data.search.res = $2.vakata.array_unique(this._data.search.res.concat(r));
              }
              this._data.search.dom.children(".jstree-anchor").addClass("jstree-search");
            }
            this.trigger("search", { nodes: this._data.search.dom, str, res: this._data.search.res, show_only_matches });
          };
          this.clear_search = function() {
            if (this.settings.search.close_opened_onclear) {
              this.close_node(this._data.search.opn, 0);
            }
            this.trigger("clear_search", { "nodes": this._data.search.dom, str: this._data.search.str, res: this._data.search.res });
            if (this._data.search.res.length) {
              this._data.search.dom = $2(this.element[0].querySelectorAll("#" + $2.map(this._data.search.res, function(v) {
                return "0123456789".indexOf(v[0]) !== -1 ? "\\3" + v[0] + " " + v.substr(1).replace($2.jstree.idregex, "\\$&") : v.replace($2.jstree.idregex, "\\$&");
              }).join(", #")));
              this._data.search.dom.children(".jstree-anchor").removeClass("jstree-search");
            }
            this._data.search.str = "";
            this._data.search.res = [];
            this._data.search.opn = [];
            this._data.search.dom = $2();
          };
          this.redraw_node = function(obj, deep, callback, force_render) {
            obj = parent.redraw_node.apply(this, arguments);
            if (obj) {
              if ($2.inArray(obj.id, this._data.search.res) !== -1) {
                var i, j, tmp = null;
                for (i = 0, j = obj.childNodes.length; i < j; i++) {
                  if (obj.childNodes[i] && obj.childNodes[i].className && obj.childNodes[i].className.indexOf("jstree-anchor") !== -1) {
                    tmp = obj.childNodes[i];
                    break;
                  }
                }
                if (tmp) {
                  tmp.className += " jstree-search";
                }
              }
            }
            return obj;
          };
        };
        (function($3) {
          $3.vakata.search = function(pattern, txt, options) {
            options = options || {};
            options = $3.extend({}, $3.vakata.search.defaults, options);
            if (options.fuzzy !== false) {
              options.fuzzy = true;
            }
            pattern = options.caseSensitive ? pattern : pattern.toLowerCase();
            var MATCH_LOCATION = options.location, MATCH_DISTANCE = options.distance, MATCH_THRESHOLD = options.threshold, patternLen = pattern.length, matchmask, pattern_alphabet, match_bitapScore, search;
            if (patternLen > 32) {
              options.fuzzy = false;
            }
            if (options.fuzzy) {
              matchmask = 1 << patternLen - 1;
              pattern_alphabet = (function() {
                var mask = {}, i = 0;
                for (i = 0; i < patternLen; i++) {
                  mask[pattern.charAt(i)] = 0;
                }
                for (i = 0; i < patternLen; i++) {
                  mask[pattern.charAt(i)] |= 1 << patternLen - i - 1;
                }
                return mask;
              })();
              match_bitapScore = function(e, x) {
                var accuracy = e / patternLen, proximity = Math.abs(MATCH_LOCATION - x);
                if (!MATCH_DISTANCE) {
                  return proximity ? 1 : accuracy;
                }
                return accuracy + proximity / MATCH_DISTANCE;
              };
            }
            search = function(text) {
              text = options.caseSensitive ? text.toString() : text.toString().toLowerCase();
              if (pattern === text || text.indexOf(pattern) !== -1) {
                return {
                  isMatch: true,
                  score: 0
                };
              }
              if (!options.fuzzy) {
                return {
                  isMatch: false,
                  score: 1
                };
              }
              var i, j, textLen = text.length, scoreThreshold = MATCH_THRESHOLD, bestLoc = text.indexOf(pattern, MATCH_LOCATION), binMin, binMid, binMax = patternLen + textLen, lastRd, start, finish, rd, charMatch, score = 1, locations = [];
              if (bestLoc !== -1) {
                scoreThreshold = Math.min(match_bitapScore(0, bestLoc), scoreThreshold);
                bestLoc = text.lastIndexOf(pattern, MATCH_LOCATION + patternLen);
                if (bestLoc !== -1) {
                  scoreThreshold = Math.min(match_bitapScore(0, bestLoc), scoreThreshold);
                }
              }
              bestLoc = -1;
              for (i = 0; i < patternLen; i++) {
                binMin = 0;
                binMid = binMax;
                while (binMin < binMid) {
                  if (match_bitapScore(i, MATCH_LOCATION + binMid) <= scoreThreshold) {
                    binMin = binMid;
                  } else {
                    binMax = binMid;
                  }
                  binMid = Math.floor((binMax - binMin) / 2 + binMin);
                }
                binMax = binMid;
                start = Math.max(1, MATCH_LOCATION - binMid + 1);
                finish = Math.min(MATCH_LOCATION + binMid, textLen) + patternLen;
                rd = new Array(finish + 2);
                rd[finish + 1] = (1 << i) - 1;
                for (j = finish; j >= start; j--) {
                  charMatch = pattern_alphabet[text.charAt(j - 1)];
                  if (i === 0) {
                    rd[j] = (rd[j + 1] << 1 | 1) & charMatch;
                  } else {
                    rd[j] = (rd[j + 1] << 1 | 1) & charMatch | ((lastRd[j + 1] | lastRd[j]) << 1 | 1) | lastRd[j + 1];
                  }
                  if (rd[j] & matchmask) {
                    score = match_bitapScore(i, j - 1);
                    if (score <= scoreThreshold) {
                      scoreThreshold = score;
                      bestLoc = j - 1;
                      locations.push(bestLoc);
                      if (bestLoc > MATCH_LOCATION) {
                        start = Math.max(1, 2 * MATCH_LOCATION - bestLoc);
                      } else {
                        break;
                      }
                    }
                  }
                }
                if (match_bitapScore(i + 1, MATCH_LOCATION) > scoreThreshold) {
                  break;
                }
                lastRd = rd;
              }
              return {
                isMatch: bestLoc >= 0,
                score
              };
            };
            return txt === true ? { "search": search } : search(txt);
          };
          $3.vakata.search.defaults = {
            location: 0,
            distance: 100,
            threshold: 0.6,
            fuzzy: false,
            caseSensitive: false
          };
        })($2);
        $2.jstree.defaults.sort = function(a, b) {
          return this.get_text(a) > this.get_text(b) ? 1 : -1;
        };
        $2.jstree.plugins.sort = function(options, parent) {
          this.bind = function() {
            parent.bind.call(this);
            this.element.on("model.jstree", function(e, data) {
              this.sort(data.parent, true);
            }.bind(this)).on("rename_node.jstree create_node.jstree", function(e, data) {
              this.sort(data.parent || data.node.parent, false);
              this.redraw_node(data.parent || data.node.parent, true);
            }.bind(this)).on("move_node.jstree copy_node.jstree", function(e, data) {
              this.sort(data.parent, false);
              this.redraw_node(data.parent, true);
            }.bind(this));
          };
          this.sort = function(obj, deep) {
            var i, j;
            obj = this.get_node(obj);
            if (obj && obj.children && obj.children.length) {
              obj.children.sort(this.settings.sort.bind(this));
              if (deep) {
                for (i = 0, j = obj.children_d.length; i < j; i++) {
                  this.sort(obj.children_d[i], false);
                }
              }
            }
          };
        };
        var to = false;
        $2.jstree.defaults.state = {
          /**
           * A string for the key to use when saving the current tree (change if using multiple trees in your project). Defaults to `jstree`.
           * @name $.jstree.defaults.state.key
           * @plugin state
           */
          key: "jstree",
          /**
           * A space separated list of events that trigger a state save. Defaults to `changed.jstree open_node.jstree close_node.jstree`.
           * @name $.jstree.defaults.state.events
           * @plugin state
           */
          events: "changed.jstree open_node.jstree close_node.jstree check_node.jstree uncheck_node.jstree",
          /**
           * Time in milliseconds after which the state will expire. Defaults to 'false' meaning - no expire.
           * @name $.jstree.defaults.state.ttl
           * @plugin state
           */
          ttl: false,
          /**
           * A function that will be executed prior to restoring state with one argument - the state object. Can be used to clear unwanted parts of the state.
           * @name $.jstree.defaults.state.filter
           * @plugin state
           */
          filter: false,
          /**
           * Should loaded nodes be restored (setting this to true means that it is possible that the whole tree will be loaded for some users - use with caution). Defaults to `false`
           * @name $.jstree.defaults.state.preserve_loaded
           * @plugin state
           */
          preserve_loaded: false
        };
        $2.jstree.plugins.state = function(options, parent) {
          this.bind = function() {
            parent.bind.call(this);
            var bind = function() {
              this.element.on(this.settings.state.events, function() {
                if (to) {
                  clearTimeout(to);
                }
                to = setTimeout(function() {
                  this.save_state();
                }.bind(this), 100);
              }.bind(this));
              this.trigger("state_ready");
            }.bind(this);
            this.element.on("ready.jstree", function(e, data) {
              this.element.one("restore_state.jstree", bind);
              if (!this.restore_state()) {
                bind();
              }
            }.bind(this));
          };
          this.save_state = function() {
            var tm = this.get_state();
            if (!this.settings.state.preserve_loaded) {
              delete tm.core.loaded;
            }
            var st = { "state": tm, "ttl": this.settings.state.ttl, "sec": +/* @__PURE__ */ new Date() };
            $2.vakata.storage.set(this.settings.state.key, JSON.stringify(st));
          };
          this.restore_state = function() {
            var k = $2.vakata.storage.get(this.settings.state.key);
            if (!!k) {
              try {
                k = JSON.parse(k);
              } catch (ex) {
                return false;
              }
            }
            if (!!k && k.ttl && k.sec && +/* @__PURE__ */ new Date() - k.sec > k.ttl) {
              return false;
            }
            if (!!k && k.state) {
              k = k.state;
            }
            if (!!k && $2.vakata.is_function(this.settings.state.filter)) {
              k = this.settings.state.filter.call(this, k);
            }
            if (!!k) {
              if (!this.settings.state.preserve_loaded) {
                delete k.core.loaded;
              }
              this.element.one("set_state.jstree", function(e, data) {
                data.instance.trigger("restore_state", { "state": $2.extend(true, {}, k) });
              });
              this.set_state(k);
              return true;
            }
            return false;
          };
          this.clear_state = function() {
            return $2.vakata.storage.del(this.settings.state.key);
          };
        };
        (function($3, undefined3) {
          $3.vakata.storage = {
            // simply specifying the functions in FF throws an error
            set: function(key, val) {
              return window.localStorage.setItem(key, val);
            },
            get: function(key) {
              return window.localStorage.getItem(key);
            },
            del: function(key) {
              return window.localStorage.removeItem(key);
            }
          };
        })($2);
        $2.jstree.defaults.types = {
          "default": {}
        };
        $2.jstree.defaults.types[$2.jstree.root] = {};
        $2.jstree.plugins.types = function(options, parent) {
          this.init = function(el, options2) {
            var i, j;
            if (options2 && options2.types && options2.types["default"]) {
              for (i in options2.types) {
                if (i !== "default" && i !== $2.jstree.root && options2.types.hasOwnProperty(i)) {
                  for (j in options2.types["default"]) {
                    if (options2.types["default"].hasOwnProperty(j) && options2.types[i][j] === undefined2) {
                      options2.types[i][j] = options2.types["default"][j];
                    }
                  }
                }
              }
            }
            parent.init.call(this, el, options2);
            this._model.data[$2.jstree.root].type = $2.jstree.root;
          };
          this.refresh = function(skip_loading, forget_state) {
            parent.refresh.call(this, skip_loading, forget_state);
            this._model.data[$2.jstree.root].type = $2.jstree.root;
          };
          this.bind = function() {
            this.element.on("model.jstree", function(e, data) {
              var m = this._model.data, dpc = data.nodes, t = this.settings.types, i, j, c = "default", k;
              for (i = 0, j = dpc.length; i < j; i++) {
                c = "default";
                if (m[dpc[i]].original && m[dpc[i]].original.type && t[m[dpc[i]].original.type]) {
                  c = m[dpc[i]].original.type;
                }
                if (m[dpc[i]].data && m[dpc[i]].data.jstree && m[dpc[i]].data.jstree.type && t[m[dpc[i]].data.jstree.type]) {
                  c = m[dpc[i]].data.jstree.type;
                }
                m[dpc[i]].type = c;
                if (m[dpc[i]].icon === true && t[c].icon !== undefined2) {
                  m[dpc[i]].icon = t[c].icon;
                }
                if (t[c].li_attr !== undefined2 && typeof t[c].li_attr === "object") {
                  for (k in t[c].li_attr) {
                    if (t[c].li_attr.hasOwnProperty(k)) {
                      if (k === "id") {
                        continue;
                      } else if (m[dpc[i]].li_attr[k] === undefined2) {
                        m[dpc[i]].li_attr[k] = t[c].li_attr[k];
                      } else if (k === "class") {
                        m[dpc[i]].li_attr["class"] = t[c].li_attr["class"] + " " + m[dpc[i]].li_attr["class"];
                      }
                    }
                  }
                }
                if (t[c].a_attr !== undefined2 && typeof t[c].a_attr === "object") {
                  for (k in t[c].a_attr) {
                    if (t[c].a_attr.hasOwnProperty(k)) {
                      if (k === "id") {
                        continue;
                      } else if (m[dpc[i]].a_attr[k] === undefined2) {
                        m[dpc[i]].a_attr[k] = t[c].a_attr[k];
                      } else if (k === "href" && m[dpc[i]].a_attr[k] === "#") {
                        m[dpc[i]].a_attr["href"] = t[c].a_attr["href"];
                      } else if (k === "class") {
                        m[dpc[i]].a_attr["class"] = t[c].a_attr["class"] + " " + m[dpc[i]].a_attr["class"];
                      }
                    }
                  }
                }
              }
              m[$2.jstree.root].type = $2.jstree.root;
            }.bind(this));
            parent.bind.call(this);
          };
          this.get_json = function(obj, options2, flat) {
            var i, j, m = this._model.data, opt = options2 ? $2.extend(true, {}, options2, { no_id: false }) : {}, tmp = parent.get_json.call(this, obj, opt, flat);
            if (tmp === false) {
              return false;
            }
            if ($2.vakata.is_array(tmp)) {
              for (i = 0, j = tmp.length; i < j; i++) {
                tmp[i].type = (tmp[i].id || tmp[i].id === 0) && m[tmp[i].id] && m[tmp[i].id].type ? m[tmp[i].id].type : "default";
                if (options2 && options2.no_id) {
                  delete tmp[i].id;
                  if (tmp[i].li_attr && tmp[i].li_attr.id) {
                    delete tmp[i].li_attr.id;
                  }
                  if (tmp[i].a_attr && tmp[i].a_attr.id) {
                    delete tmp[i].a_attr.id;
                  }
                }
              }
            } else {
              tmp.type = (tmp.id || tmp.id === 0) && m[tmp.id] && m[tmp.id].type ? m[tmp.id].type : "default";
              if (options2 && options2.no_id) {
                tmp = this._delete_ids(tmp);
              }
            }
            return tmp;
          };
          this._delete_ids = function(tmp) {
            if ($2.vakata.is_array(tmp)) {
              for (var i = 0, j = tmp.length; i < j; i++) {
                tmp[i] = this._delete_ids(tmp[i]);
              }
              return tmp;
            }
            delete tmp.id;
            if (tmp.li_attr && tmp.li_attr.id) {
              delete tmp.li_attr.id;
            }
            if (tmp.a_attr && tmp.a_attr.id) {
              delete tmp.a_attr.id;
            }
            if (tmp.children && $2.vakata.is_array(tmp.children)) {
              tmp.children = this._delete_ids(tmp.children);
            }
            return tmp;
          };
          this.check = function(chk, obj, par, pos, more) {
            if (parent.check.call(this, chk, obj, par, pos, more) === false) {
              return false;
            }
            obj = obj && (obj.id || obj.id === 0) ? obj : this.get_node(obj);
            par = par && (par.id || par.id === 0) ? par : this.get_node(par);
            var m = obj && (obj.id || obj.id === 0) ? more && more.origin ? more.origin : $2.jstree.reference(obj.id) : null, tmp, d, i, j;
            m = m && m._model && m._model.data ? m._model.data : null;
            switch (chk) {
              case "create_node":
              case "move_node":
              case "copy_node":
                if (chk !== "move_node" || $2.inArray(obj.id, par.children) === -1) {
                  tmp = this.get_rules(par);
                  if (tmp.max_children !== undefined2 && tmp.max_children !== -1 && tmp.max_children === par.children.length) {
                    this._data.core.last_error = { "error": "check", "plugin": "types", "id": "types_01", "reason": "max_children prevents function: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                    return false;
                  }
                  if (tmp.valid_children !== undefined2 && tmp.valid_children !== -1 && $2.inArray(obj.type || "default", tmp.valid_children) === -1) {
                    this._data.core.last_error = { "error": "check", "plugin": "types", "id": "types_02", "reason": "valid_children prevents function: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                    return false;
                  }
                  if (m && obj.children_d && obj.parents) {
                    d = 0;
                    for (i = 0, j = obj.children_d.length; i < j; i++) {
                      d = Math.max(d, m[obj.children_d[i]].parents.length);
                    }
                    d = d - obj.parents.length + 1;
                  }
                  if (d <= 0 || d === undefined2) {
                    d = 1;
                  }
                  do {
                    if (tmp.max_depth !== undefined2 && tmp.max_depth !== -1 && tmp.max_depth < d) {
                      this._data.core.last_error = { "error": "check", "plugin": "types", "id": "types_03", "reason": "max_depth prevents function: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                      return false;
                    }
                    par = this.get_node(par.parent);
                    tmp = this.get_rules(par);
                    d++;
                  } while (par);
                }
                break;
            }
            return true;
          };
          this.get_rules = function(obj) {
            obj = this.get_node(obj);
            if (!obj) {
              return false;
            }
            var tmp = this.get_type(obj, true);
            if (tmp.max_depth === undefined2) {
              tmp.max_depth = -1;
            }
            if (tmp.max_children === undefined2) {
              tmp.max_children = -1;
            }
            if (tmp.valid_children === undefined2) {
              tmp.valid_children = -1;
            }
            return tmp;
          };
          this.get_type = function(obj, rules) {
            obj = this.get_node(obj);
            return !obj ? false : rules ? $2.extend({ "type": obj.type }, this.settings.types[obj.type]) : obj.type;
          };
          this.set_type = function(obj, type) {
            var m = this._model.data, t, t1, t2, old_type, old_icon, k, d, a;
            if ($2.vakata.is_array(obj)) {
              obj = obj.slice();
              for (t1 = 0, t2 = obj.length; t1 < t2; t1++) {
                this.set_type(obj[t1], type);
              }
              return true;
            }
            t = this.settings.types;
            obj = this.get_node(obj);
            if (!t[type] || !obj) {
              return false;
            }
            d = this.get_node(obj, true);
            if (d && d.length) {
              a = d.children(".jstree-anchor");
            }
            old_type = obj.type;
            old_icon = this.get_icon(obj);
            obj.type = type;
            if (old_icon === true || !t[old_type] || t[old_type].icon !== undefined2 && old_icon === t[old_type].icon) {
              this.set_icon(obj, t[type].icon !== undefined2 ? t[type].icon : true);
            }
            if (t[old_type] && t[old_type].li_attr !== undefined2 && typeof t[old_type].li_attr === "object") {
              for (k in t[old_type].li_attr) {
                if (t[old_type].li_attr.hasOwnProperty(k)) {
                  if (k === "id") {
                    continue;
                  } else if (k === "class") {
                    m[obj.id].li_attr["class"] = (m[obj.id].li_attr["class"] || "").replace(t[old_type].li_attr[k], "");
                    if (d) {
                      d.removeClass(t[old_type].li_attr[k]);
                    }
                  } else if (m[obj.id].li_attr[k] === t[old_type].li_attr[k]) {
                    m[obj.id].li_attr[k] = null;
                    if (d) {
                      d.removeAttr(k);
                    }
                  }
                }
              }
            }
            if (t[old_type] && t[old_type].a_attr !== undefined2 && typeof t[old_type].a_attr === "object") {
              for (k in t[old_type].a_attr) {
                if (t[old_type].a_attr.hasOwnProperty(k)) {
                  if (k === "id") {
                    continue;
                  } else if (k === "class") {
                    m[obj.id].a_attr["class"] = (m[obj.id].a_attr["class"] || "").replace(t[old_type].a_attr[k], "");
                    if (a) {
                      a.removeClass(t[old_type].a_attr[k]);
                    }
                  } else if (m[obj.id].a_attr[k] === t[old_type].a_attr[k]) {
                    if (k === "href") {
                      m[obj.id].a_attr[k] = "#";
                      if (a) {
                        a.attr("href", "#");
                      }
                    } else {
                      delete m[obj.id].a_attr[k];
                      if (a) {
                        a.removeAttr(k);
                      }
                    }
                  }
                }
              }
            }
            if (t[type].li_attr !== undefined2 && typeof t[type].li_attr === "object") {
              for (k in t[type].li_attr) {
                if (t[type].li_attr.hasOwnProperty(k)) {
                  if (k === "id") {
                    continue;
                  } else if (m[obj.id].li_attr[k] === undefined2) {
                    m[obj.id].li_attr[k] = t[type].li_attr[k];
                    if (d) {
                      if (k === "class") {
                        d.addClass(t[type].li_attr[k]);
                      } else {
                        d.attr(k, t[type].li_attr[k]);
                      }
                    }
                  } else if (k === "class") {
                    m[obj.id].li_attr["class"] = t[type].li_attr[k] + " " + m[obj.id].li_attr["class"];
                    if (d) {
                      d.addClass(t[type].li_attr[k]);
                    }
                  }
                }
              }
            }
            if (t[type].a_attr !== undefined2 && typeof t[type].a_attr === "object") {
              for (k in t[type].a_attr) {
                if (t[type].a_attr.hasOwnProperty(k)) {
                  if (k === "id") {
                    continue;
                  } else if (m[obj.id].a_attr[k] === undefined2) {
                    m[obj.id].a_attr[k] = t[type].a_attr[k];
                    if (a) {
                      if (k === "class") {
                        a.addClass(t[type].a_attr[k]);
                      } else {
                        a.attr(k, t[type].a_attr[k]);
                      }
                    }
                  } else if (k === "href" && m[obj.id].a_attr[k] === "#") {
                    m[obj.id].a_attr["href"] = t[type].a_attr["href"];
                    if (a) {
                      a.attr("href", t[type].a_attr["href"]);
                    }
                  } else if (k === "class") {
                    m[obj.id].a_attr["class"] = t[type].a_attr["class"] + " " + m[obj.id].a_attr["class"];
                    if (a) {
                      a.addClass(t[type].a_attr[k]);
                    }
                  }
                }
              }
            }
            return true;
          };
        };
        $2.jstree.defaults.unique = {
          /**
           * Indicates if the comparison should be case sensitive. Default is `false`.
           * @name $.jstree.defaults.unique.case_sensitive
           * @plugin unique
           */
          case_sensitive: false,
          /**
           * Indicates if white space should be trimmed before the comparison. Default is `false`.
           * @name $.jstree.defaults.unique.trim_whitespace
           * @plugin unique
           */
          trim_whitespace: false,
          /**
           * A callback executed in the instance's scope when a new node is created with no name and a node with the default name already exists, the two arguments are the conflicting name and the counter. The default will produce results like `New node (2)`.
           * @name $.jstree.defaults.unique.duplicate
           * @plugin unique
           */
          duplicate: function(name, counter) {
            return name + " (" + counter + ")";
          }
        };
        $2.jstree.plugins.unique = function(options, parent) {
          this.check = function(chk, obj, par, pos, more) {
            if (parent.check.call(this, chk, obj, par, pos, more) === false) {
              return false;
            }
            obj = obj && (obj.id || obj.id === 0) ? obj : this.get_node(obj);
            par = par && (par.id || par.id === 0) ? par : this.get_node(par);
            if (!par || !par.children) {
              return true;
            }
            var n = chk === "rename_node" ? pos : obj.text, c = [], s = this.settings.unique.case_sensitive, w = this.settings.unique.trim_whitespace, m = this._model.data, i, j, t;
            for (i = 0, j = par.children.length; i < j; i++) {
              t = m[par.children[i]].text;
              if (!s) {
                t = t.toLowerCase();
              }
              if (w) {
                t = t.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
              }
              c.push(t);
            }
            if (!s) {
              n = n.toLowerCase();
            }
            if (w) {
              n = n.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
            }
            switch (chk) {
              case "delete_node":
                return true;
              case "rename_node":
                t = obj.text || "";
                if (!s) {
                  t = t.toLowerCase();
                }
                if (w) {
                  t = t.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
                }
                i = $2.inArray(n, c) === -1 || obj.text && t === n;
                if (!i) {
                  this._data.core.last_error = { "error": "check", "plugin": "unique", "id": "unique_01", "reason": "Child with name " + n + " already exists. Preventing: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                }
                return i;
              case "create_node":
                i = $2.inArray(n, c) === -1;
                if (!i) {
                  this._data.core.last_error = { "error": "check", "plugin": "unique", "id": "unique_04", "reason": "Child with name " + n + " already exists. Preventing: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                }
                return i;
              case "copy_node":
                i = $2.inArray(n, c) === -1;
                if (!i) {
                  this._data.core.last_error = { "error": "check", "plugin": "unique", "id": "unique_02", "reason": "Child with name " + n + " already exists. Preventing: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                }
                return i;
              case "move_node":
                i = obj.parent === par.id && (!more || !more.is_multi) || $2.inArray(n, c) === -1;
                if (!i) {
                  this._data.core.last_error = { "error": "check", "plugin": "unique", "id": "unique_03", "reason": "Child with name " + n + " already exists. Preventing: " + chk, "data": JSON.stringify({ "chk": chk, "pos": pos, "obj": obj && (obj.id || obj.id === 0) ? obj.id : false, "par": par && (par.id || par.id === 0) ? par.id : false }) };
                }
                return i;
            }
            return true;
          };
          this.create_node = function(par, node, pos, callback, is_loaded) {
            if (!node || typeof node === "object" && node.text === undefined2) {
              if (par === null) {
                par = $2.jstree.root;
              }
              par = this.get_node(par);
              if (!par) {
                return parent.create_node.call(this, par, node, pos, callback, is_loaded);
              }
              pos = pos === undefined2 ? "last" : pos;
              if (!pos.toString().match(/^(before|after)$/) && !is_loaded && !this.is_loaded(par)) {
                return parent.create_node.call(this, par, node, pos, callback, is_loaded);
              }
              if (!node) {
                node = {};
              }
              var tmp, n, dpc, i, j, m = this._model.data, s = this.settings.unique.case_sensitive, w = this.settings.unique.trim_whitespace, cb = this.settings.unique.duplicate, t;
              n = tmp = this.get_string("New node");
              dpc = [];
              for (i = 0, j = par.children.length; i < j; i++) {
                t = m[par.children[i]].text;
                if (!s) {
                  t = t.toLowerCase();
                }
                if (w) {
                  t = t.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
                }
                dpc.push(t);
              }
              i = 1;
              t = n;
              if (!s) {
                t = t.toLowerCase();
              }
              if (w) {
                t = t.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
              }
              while ($2.inArray(t, dpc) !== -1) {
                n = cb.call(this, tmp, ++i).toString();
                t = n;
                if (!s) {
                  t = t.toLowerCase();
                }
                if (w) {
                  t = t.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
                }
              }
              node.text = n;
            }
            return parent.create_node.call(this, par, node, pos, callback, is_loaded);
          };
        };
        var div = document.createElement("DIV");
        div.setAttribute("unselectable", "on");
        div.setAttribute("role", "presentation");
        div.className = "jstree-wholerow";
        div.innerHTML = "&#160;";
        $2.jstree.plugins.wholerow = function(options, parent) {
          this.bind = function() {
            parent.bind.call(this);
            this.element.on("ready.jstree set_state.jstree", function() {
              this.hide_dots();
            }.bind(this)).on("init.jstree loading.jstree ready.jstree", function() {
              this.get_container_ul().addClass("jstree-wholerow-ul");
            }.bind(this)).on("deselect_all.jstree", function(e, data) {
              this.element.find(".jstree-wholerow-clicked").removeClass("jstree-wholerow-clicked");
            }.bind(this)).on("changed.jstree", function(e, data) {
              this.element.find(".jstree-wholerow-clicked").removeClass("jstree-wholerow-clicked");
              var tmp = false, i, j;
              for (i = 0, j = data.selected.length; i < j; i++) {
                tmp = this.get_node(data.selected[i], true);
                if (tmp && tmp.length) {
                  tmp.children(".jstree-wholerow").addClass("jstree-wholerow-clicked");
                }
              }
            }.bind(this)).on("open_node.jstree", function(e, data) {
              this.get_node(data.node, true).find(".jstree-clicked").parent().children(".jstree-wholerow").addClass("jstree-wholerow-clicked");
            }.bind(this)).on("hover_node.jstree dehover_node.jstree", function(e, data) {
              if (e.type === "hover_node" && this.is_disabled(data.node)) {
                return;
              }
              this.get_node(data.node, true).children(".jstree-wholerow")[e.type === "hover_node" ? "addClass" : "removeClass"]("jstree-wholerow-hovered");
            }.bind(this)).on("contextmenu.jstree", ".jstree-wholerow", function(e) {
              if (this._data.contextmenu) {
                e.preventDefault();
                var tmp = $2.Event("contextmenu", { metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, pageX: e.pageX, pageY: e.pageY });
                $2(e.currentTarget).closest(".jstree-node").children(".jstree-anchor").first().trigger(tmp);
              }
            }.bind(this)).on("click.jstree", ".jstree-wholerow", function(e) {
              e.stopImmediatePropagation();
              var tmp = $2.Event("click", { metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey });
              $2(e.currentTarget).closest(".jstree-node").children(".jstree-anchor").first().trigger(tmp).trigger("focus");
            }).on("dblclick.jstree", ".jstree-wholerow", function(e) {
              e.stopImmediatePropagation();
              var tmp = $2.Event("dblclick", { metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey });
              $2(e.currentTarget).closest(".jstree-node").children(".jstree-anchor").first().trigger(tmp).trigger("focus");
            }).on("click.jstree", ".jstree-leaf > .jstree-ocl", function(e) {
              e.stopImmediatePropagation();
              var tmp = $2.Event("click", { metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey });
              $2(e.currentTarget).closest(".jstree-node").children(".jstree-anchor").first().trigger(tmp).trigger("focus");
            }.bind(this)).on("mouseover.jstree", ".jstree-wholerow, .jstree-icon", function(e) {
              e.stopImmediatePropagation();
              if (!this.is_disabled(e.currentTarget)) {
                this.hover_node(e.currentTarget);
              }
              return false;
            }.bind(this)).on("mouseleave.jstree", ".jstree-node", function(e) {
              this.dehover_node(e.currentTarget);
            }.bind(this));
          };
          this.teardown = function() {
            if (this.settings.wholerow) {
              this.element.find(".jstree-wholerow").remove();
            }
            parent.teardown.call(this);
          };
          this.redraw_node = function(obj, deep, callback, force_render) {
            obj = parent.redraw_node.apply(this, arguments);
            if (obj) {
              var tmp = div.cloneNode(true);
              if ($2.inArray(obj.id, this._data.core.selected) !== -1) {
                tmp.className += " jstree-wholerow-clicked";
              }
              if (this._data.core.focused && this._data.core.focused === obj.id) {
                tmp.className += " jstree-wholerow-hovered";
              }
              obj.insertBefore(tmp, obj.childNodes[0]);
            }
            return obj;
          };
        };
        if (window.customElements && Object && Object.create) {
          var proto = Object.create(HTMLElement.prototype);
          proto.createdCallback = function() {
            var c = { core: {}, plugins: [] }, i;
            for (i in $2.jstree.plugins) {
              if ($2.jstree.plugins.hasOwnProperty(i) && this.attributes[i]) {
                c.plugins.push(i);
                if (this.getAttribute(i) && JSON.parse(this.getAttribute(i))) {
                  c[i] = JSON.parse(this.getAttribute(i));
                }
              }
            }
            for (i in $2.jstree.defaults.core) {
              if ($2.jstree.defaults.core.hasOwnProperty(i) && this.attributes[i]) {
                c.core[i] = JSON.parse(this.getAttribute(i)) || this.getAttribute(i);
              }
            }
            $2(this).jstree(c);
          };
          try {
            window.customElements.define("vakata-jstree", function() {
            }, { prototype: proto });
          } catch (ignore) {
          }
        }
      });
    }
  });

  // src/hierarchy-tree.js
  var import_jquery = __toESM(require_jquery(), 1);
  var import_jstree = __toESM(require_jstree(), 1);
  window.jQuery = window.$ = import_jquery.default;
})();
/*! Bundled license information:

jquery/dist/jquery.js:
  (*!
   * jQuery JavaScript Library v3.7.1
   * https://jquery.com/
   *
   * Copyright OpenJS Foundation and other contributors
   * Released under the MIT license
   * https://jquery.org/license
   *
   * Date: 2023-08-28T13:37Z
   *)

jstree/dist/jstree.js:
  (*!
   * jsTree 3.3.17
   * http://jstree.com/
   *
   * Copyright (c) 2014 Ivan Bozhanov (http://vakata.com)
   *
   * Licensed same as jquery - under the terms of the MIT License
   *   http://www.opensource.org/licenses/mit-license.php
   *)
  (*!
   * if using jslint please allow for the jQuery global and use following options:
   * jslint: loopfunc: true, browser: true, ass: true, bitwise: true, continue: true, nomen: true, plusplus: true, regexp: true, unparam: true, todo: true, white: true
   *)
  (*!
  oi = obj.children("i:visible"),
  ai = a.children("i:visible"),
  w1 = oi.width() * oi.length,
  w2 = ai.width() * ai.length,
  *)
  (*!
  if(!('oncontextmenu' in document.body) && ('ontouchstart' in document.body)) {
  	var el = null, tm = null;
  	this.element
  		.on("touchstart", ".jstree-anchor", function (e) {
  			el = e.currentTarget;
  			tm = +new Date();
  			$(document).one("touchend", function (e) {
  				e.target = document.elementFromPoint(e.originalEvent.targetTouches[0].pageX - window.pageXOffset, e.originalEvent.targetTouches[0].pageY - window.pageYOffset);
  				e.currentTarget = e.target;
  				tm = ((+(new Date())) - tm);
  				if(e.target === el && tm > 600 && tm < 1000) {
  					e.preventDefault();
  					$(el).trigger('contextmenu', e);
  				}
  				el = null;
  				tm = null;
  			});
  		});
  }
  *)
*/
