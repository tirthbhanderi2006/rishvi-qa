#!/usr/bin/env node
import { createRequire as __rishviCreateRequire } from "node:module";
const require = __rishviCreateRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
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

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
      kListener: Symbol("kListener"),
      kStatusCode: Symbol("status-code"),
      kWebSocket: Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = Symbol("kDone");
    var kRun = Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = Symbol("permessage-deflate");
    var kTotalLength = Symbol("total-length");
    var kCallback = Symbol("callback");
    var kBuffers = Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = Symbol("kCode");
    var kData = Symbol("kData");
    var kError = Symbol("kError");
    var kMessage = Symbol("kMessage");
    var kReason = Symbol("kReason");
    var kTarget = Symbol("kTarget");
    var kType = Symbol("kType");
    var kWasClean = Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http = __require("http");
    var net2 = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net2.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net2.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/report.ts
import fs from "node:fs";
import path from "node:path";
var DEFAULT_NOT_TESTED = [
  "Flows or features not included in the spec",
  "Visual baseline diffing",
  "Full WCAG accessibility conformance",
  "Performance budgets and load testing",
  "Security penetration testing",
  "Firefox, Safari, and real mobile devices",
  "Screenshot binary content is not text-redacted"
];
function matchExpectedResponse(rules, method, responseUrl, status, baseUrl) {
  if (status >= 500) return false;
  let actualPath;
  try {
    actualPath = new URL(responseUrl).pathname;
  } catch {
    return false;
  }
  const upper = method.toUpperCase();
  return rules.some((rule) => {
    if (rule.status !== status) return false;
    if (rule.method.toUpperCase() !== upper) return false;
    let rulePath;
    try {
      rulePath = rule.url.startsWith("/") ? new URL(rule.url, baseUrl).pathname : new URL(rule.url).pathname;
    } catch {
      return false;
    }
    return actualPath === rulePath;
  });
}
function classifyHttpIssue(params) {
  const { method, url, status, resourceType, expectedResponses, baseUrl } = params;
  if (status < 400) return null;
  const isApi = resourceType === "XHR" || resourceType === "Fetch";
  const detail = `${method.toUpperCase()} ${status} ${url}`;
  if (status >= 500) {
    return { type: "http5xx", severity: "blocking", detail, method, url, status, resourceType };
  }
  if (matchExpectedResponse(expectedResponses, method, url, status, baseUrl)) {
    return { type: "http4xx", severity: "expected", detail, method, url, status, resourceType };
  }
  if (isApi) {
    return { type: "http4xx", severity: "warning", detail, method, url, status, resourceType };
  }
  return { type: "http4xx_static", severity: "warning", detail, method, url, status, resourceType };
}
function computeVerdict(flows, runLevel) {
  if (runLevel?.verdict === "ERROR") return { verdict: "ERROR", exitCode: 3 };
  if (runLevel?.verdict === "BLOCKED") return { verdict: "BLOCKED", exitCode: 2 };
  if (flows.some((f) => f.status === "ERROR")) return { verdict: "ERROR", exitCode: 3 };
  if (flows.some((f) => f.status === "BLOCKED")) return { verdict: "BLOCKED", exitCode: 2 };
  const hasFail = flows.some((f) => {
    if (f.critical && (f.status === "FAIL" || f.status === "FLAKY")) return true;
    return f.issues.some((i) => i.type === "exception" || i.type === "http5xx");
  });
  if (hasFail) return { verdict: "FAIL", exitCode: 1 };
  const hasPartial = flows.some((f) => {
    if (!f.critical && (f.status === "FAIL" || f.status === "FLAKY")) return true;
    return f.issues.some((i) => i.type === "http4xx" && i.severity !== "expected");
  });
  if (hasPartial) return { verdict: "PARTIAL", exitCode: 1 };
  return { verdict: "PASS", exitCode: 0 };
}
function buildReport(params) {
  const { baseUrl, durationMs, browser, runLevel, redactor } = params;
  const redact = (obj) => redactor ? redactor.redactJson(obj) : obj;
  const flows = params.flows;
  const { verdict, exitCode } = computeVerdict(flows, runLevel);
  const artifacts = flows.flatMap((f) => f.artifacts);
  const report = {
    schemaVersion: "1.0",
    verdict,
    exitCode,
    baseUrl,
    timestamp: params.timestamp ?? (/* @__PURE__ */ new Date()).toISOString(),
    durationMs,
    summary: {
      totalRuns: flows.length,
      passed: flows.filter((f) => f.status === "PASS").length,
      failed: flows.filter((f) => f.status === "FAIL").length,
      flaky: flows.filter((f) => f.status === "FLAKY").length,
      blocked: flows.filter((f) => f.status === "BLOCKED").length,
      errored: flows.filter((f) => f.status === "ERROR").length
    },
    flows,
    artifacts,
    notTested: [...DEFAULT_NOT_TESTED]
  };
  if (browser !== void 0) report.browser = browser;
  if (runLevel?.reason !== void 0) report.reason = runLevel.reason;
  return redact(report);
}
function renderMarkdown(report) {
  const lines = [
    `# QA report: ${report.verdict}`,
    `${report.baseUrl} \xB7 ${report.timestamp} \xB7 ${report.durationMs}ms`,
    ""
  ];
  if (report.browser) {
    lines.push(`Browser: ${report.browser}`, "");
  }
  if (report.reason) {
    lines.push(`Reason: ${report.reason}`, "");
  }
  lines.push(
    `${report.summary.passed}/${report.summary.totalRuns} flow runs passed (${report.summary.failed} failed, ${report.summary.flaky} flaky, ${report.summary.blocked} blocked, ${report.summary.errored} error).`,
    ""
  );
  for (const flow of report.flows) {
    lines.push(`## ${flow.status}: ${flow.name} (${flow.viewport}${flow.critical ? ", critical" : ", non-critical"})`);
    if (flow.error) {
      lines.push(`- Failed at \`${flow.failedStep ?? "unknown"}\`: ${flow.error}`);
    }
    if (flow.failureTextExcerpt) {
      const compact = flow.failureTextExcerpt.replace(/\s+/g, " ").trim();
      lines.push(`- Page text at failure: "${compact}"`);
    }
    if (flow.attempts.length > 1) {
      lines.push(`- Attempts: ${flow.attempts.length} (${flow.attempts.map((a) => `#${a.attempt}:${a.status}`).join(", ")})`);
    }
    const seen = /* @__PURE__ */ new Set();
    for (const issue of flow.issues) {
      const label = issue.severity === "expected" ? `${issue.type} (expected)` : issue.type;
      const line = `- ${label}: ${issue.detail}`;
      if (!seen.has(line)) {
        seen.add(line);
        lines.push(line);
      }
    }
    for (const art of flow.artifacts) {
      const label = art.kind === "failure-screenshot" ? "Failure screenshot" : "Screenshot";
      lines.push(`- ${label} (attempt ${art.attempt}): ${art.file}`);
    }
    lines.push("");
  }
  lines.push("## Not tested");
  for (const item of report.notTested) {
    lines.push(`- ${item}`);
  }
  lines.push("");
  return lines.join("\n");
}
function writeAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, filePath);
}
function writeReportFiles(outDir, report) {
  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, "report.json");
  const mdPath = path.join(outDir, "report.md");
  writeAtomic(jsonPath, JSON.stringify(report, null, 2) + "\n");
  writeAtomic(mdPath, renderMarkdown(report));
  return { jsonPath, mdPath };
}

// src/runner.ts
import fs5 from "node:fs";
import path5 from "node:path";

// src/browser.ts
import { spawn } from "node:child_process";
import fs2 from "node:fs";
import os from "node:os";
import path2 from "node:path";

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);
var wrapper_default = import_websocket.default;

// src/cdp.ts
var CdpError = class extends Error {
  constructor(message, code = "ERROR") {
    super(message);
    this.code = code;
    this.name = "CdpError";
  }
};
var CdpClosedError = class extends CdpError {
  constructor(message) {
    super(message, "CDP_CLOSED");
    this.name = "CdpClosedError";
  }
};
var CdpTimeoutError = class extends CdpError {
  constructor(method, timeoutMs) {
    super(`CDP command timed out after ${timeoutMs}ms: ${method}`, "CDP_TIMEOUT");
    this.name = "CdpTimeoutError";
  }
};
var CdpCommandError = class extends CdpError {
  constructor(method, message, cdpCode) {
    super(`CDP ${method} failed: ${message}`, "CDP_COMMAND");
    this.cdpCode = cdpCode;
    this.name = "CdpCommandError";
  }
};
var CdpClient = class _CdpClient {
  constructor(ws, defaultTimeoutMs) {
    this.defaultTimeoutMs = defaultTimeoutMs;
    this.ws = ws;
    ws.on("message", (data) => this.handleMessage(data));
    ws.on("close", (code, reasonBuf) => {
      const reasonText = reasonBuf?.toString("utf8") || "";
      this.handleClose(`WebSocket closed (code ${code}${reasonText ? `: ${reasonText}` : ""})`);
    });
    ws.on("error", (err) => {
      this.handleClose(`WebSocket error: ${err.message}`);
    });
  }
  ws;
  nextId = 0;
  pending = /* @__PURE__ */ new Map();
  handlers = /* @__PURE__ */ new Map();
  closed = false;
  closeReason;
  closeListeners = /* @__PURE__ */ new Set();
  static async connect(wsUrl, defaultTimeoutMs = 15e3, connectTimeoutMs = 1e4) {
    return new Promise((resolve, reject) => {
      const ws = new wrapper_default(wsUrl, { perMessageDeflate: false });
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        ws.terminate();
        reject(new CdpClosedError(`timed out connecting to CDP WebSocket after ${connectTimeoutMs}ms`));
      }, connectTimeoutMs);
      timer.unref();
      ws.once("open", () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(new _CdpClient(ws, defaultTimeoutMs));
      });
      ws.once("error", (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new CdpClosedError(`failed to connect to CDP WebSocket: ${err.message}`));
      });
    });
  }
  handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw.toString("utf8"));
    } catch {
      return;
    }
    if (typeof msg.id === "number") {
      const call = this.pending.get(msg.id);
      if (!call) return;
      this.pending.delete(msg.id);
      clearTimeout(call.timer);
      if (msg.error) {
        call.reject(new CdpCommandError(call.method, msg.error.message ?? "unknown error", msg.error.code));
      } else {
        call.resolve(msg.result ?? {});
      }
      return;
    }
    if (msg.method) {
      const set = this.handlers.get(msg.method);
      if (!set) return;
      for (const handler of [...set]) {
        try {
          handler(msg.params ?? {}, msg.sessionId);
        } catch {
        }
      }
    }
  }
  handleClose(reason) {
    if (this.closed) return;
    this.closed = true;
    this.closeReason = reason;
    for (const [id, call] of this.pending) {
      clearTimeout(call.timer);
      this.pending.delete(id);
      call.reject(new CdpClosedError(`${reason} while waiting for ${call.method}`));
    }
    for (const cb of [...this.closeListeners]) {
      try {
        cb(reason);
      } catch {
      }
    }
  }
  forceClose(reason) {
    this.handleClose(reason);
    try {
      this.ws.terminate();
    } catch {
    }
  }
  isClosed() {
    return this.closed;
  }
  getCloseReason() {
    return this.closeReason;
  }
  onClose(listener) {
    if (this.closed) {
      listener(this.closeReason ?? "closed");
      return () => {
      };
    }
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }
  on(method, handler) {
    let set = this.handlers.get(method);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      this.handlers.set(method, set);
    }
    set.add(handler);
    return () => {
      set?.delete(handler);
      if (set && set.size === 0) this.handlers.delete(method);
    };
  }
  send(method, params = {}, options = {}) {
    if (this.closed) {
      return Promise.reject(new CdpClosedError(`${this.closeReason ?? "CDP connection closed"} before sending ${method}`));
    }
    if (options.signal?.aborted) {
      return Promise.reject(new CdpClosedError(`aborted before sending ${method}`));
    }
    const id = ++this.nextId;
    const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;
    return new Promise((resolve, reject) => {
      const cleanupAbort = () => {
        if (options.signal) options.signal.removeEventListener("abort", onAbort);
      };
      const onAbort = () => {
        const call = this.pending.get(id);
        if (!call) return;
        this.pending.delete(id);
        clearTimeout(call.timer);
        reject(new CdpClosedError(`command aborted: ${method}`));
      };
      if (options.signal) {
        options.signal.addEventListener("abort", onAbort, { once: true });
      }
      const timer = setTimeout(() => {
        const call = this.pending.get(id);
        if (!call) return;
        this.pending.delete(id);
        cleanupAbort();
        reject(new CdpTimeoutError(method, timeoutMs));
      }, timeoutMs);
      timer.unref();
      this.pending.set(id, {
        method,
        timer,
        resolve: (val) => {
          cleanupAbort();
          resolve(val);
        },
        reject: (err) => {
          cleanupAbort();
          reject(err);
        }
      });
      const payload = { id, method, params };
      if (options.sessionId) payload.sessionId = options.sessionId;
      try {
        this.ws.send(JSON.stringify(payload), (err) => {
          if (err) {
            const call = this.pending.get(id);
            if (!call) return;
            this.pending.delete(id);
            clearTimeout(call.timer);
            cleanupAbort();
            reject(new CdpClosedError(`send failed for ${method}: ${err.message}`));
          }
        });
      } catch (err) {
        const call = this.pending.get(id);
        if (call) {
          this.pending.delete(id);
          clearTimeout(call.timer);
        }
        cleanupAbort();
        reject(new CdpClosedError(`send threw for ${method}: ${err instanceof Error ? err.message : String(err)}`));
      }
    });
  }
  close() {
    if (this.closed) return;
    this.handleClose("client closed");
    try {
      this.ws.close();
    } catch {
    }
  }
};

// src/browser.ts
var BrowserLaunchError = class extends CdpError {
  constructor(message) {
    super(message, "BROWSER_LAUNCH");
    this.name = "BrowserLaunchError";
  }
};
var CANDIDATE_BINARIES = [
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/brave-browser",
  "/usr/bin/google-chrome",
  "/usr/bin/microsoft-edge",
  "/usr/bin/microsoft-edge-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser"
];
function findBrowserBinary(explicitPath) {
  if (explicitPath) {
    if (fs2.existsSync(explicitPath)) return explicitPath;
    throw new BrowserLaunchError(`browser binary not found at specified path: ${explicitPath}`);
  }
  if (process.env.CHROME_PATH) {
    if (fs2.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
    throw new BrowserLaunchError(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`);
  }
  for (const candidate of CANDIDATE_BINARIES) {
    if (fs2.existsSync(candidate)) return candidate;
  }
  throw new BrowserLaunchError("no Chromium-based browser found (Brave/Chrome/Edge/Chromium); set CHROME_PATH or --chrome");
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function killProcessTree(proc, signal) {
  const pid = proc.pid;
  if (!pid) return;
  try {
    if (process.platform !== "win32") {
      process.kill(-pid, signal);
    } else {
      proc.kill(signal);
    }
  } catch {
    try {
      proc.kill(signal);
    } catch {
    }
  }
}
async function cleanupProcessAndDir(proc, dir) {
  if (proc && proc.exitCode === null && proc.signalCode === null) {
    const exited = new Promise((resolve) => proc.once("exit", () => resolve()));
    killProcessTree(proc, "SIGTERM");
    const race = await Promise.race([
      exited.then(() => "exited"),
      sleep(2500).then(() => "timeout")
    ]);
    if (race === "timeout" && proc.exitCode === null && proc.signalCode === null) {
      killProcessTree(proc, "SIGKILL");
      await Promise.race([exited, sleep(1500)]);
    }
  }
  for (let i = 0; i < 6; i++) {
    try {
      fs2.rmSync(dir, { recursive: true, force: true });
      break;
    } catch {
      await sleep(150);
    }
  }
}
async function launchBrowser(opts) {
  const binary = findBrowserBinary(opts.chromePath);
  const launchTimeoutMs = opts.launchTimeoutMs ?? 12e3;
  const userDataDir = fs2.mkdtempSync(path2.join(os.tmpdir(), "rishvi-qa-"));
  let proc;
  let cdp;
  let closedByUs = false;
  let exitReason;
  let stderrBuf = "";
  const fullCleanup = async () => {
    closedByUs = true;
    cdp?.close();
    await cleanupProcessAndDir(proc, userDataDir);
  };
  try {
    if (opts.signal?.aborted) {
      throw new BrowserLaunchError("cancelled before browser launch");
    }
    const flags = [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-component-update",
      "--disable-default-apps",
      "--disable-extensions",
      "--disable-popup-blocking",
      "--disable-sync",
      "--disable-dev-shm-usage",
      "--mute-audio",
      "--no-pings"
    ];
    if (opts.noSandbox) flags.push("--no-sandbox");
    proc = spawn(binary, [...flags, "about:blank"], {
      stdio: ["ignore", "ignore", "pipe"],
      detached: process.platform !== "win32"
    });
    proc.stderr?.on("data", (chunk) => {
      if (stderrBuf.length < 4e3) {
        stderrBuf += chunk.toString("utf8");
      }
    });
    let earlyExit;
    let spawnError;
    proc.once("error", (err) => {
      spawnError = err;
      exitReason = `browser failed to spawn: ${err.message}`;
      if (!closedByUs) cdp?.forceClose(exitReason);
    });
    proc.once("exit", (code, signal) => {
      earlyExit = { code, signal };
      exitReason = `browser exited (code=${code}, signal=${signal})`;
      if (!closedByUs) cdp?.forceClose(exitReason);
    });
    const portFile = path2.join(userDataDir, "DevToolsActivePort");
    const deadline = Date.now() + launchTimeoutMs;
    let port;
    while (Date.now() < deadline) {
      if (opts.signal?.aborted) {
        throw new BrowserLaunchError("cancelled during browser launch");
      }
      if (spawnError) {
        throw new BrowserLaunchError(`failed to launch browser "${binary}": ${spawnError.message}`);
      }
      if (earlyExit) {
        const extra = stderrBuf.trim() ? ` \u2014 ${stderrBuf.trim().slice(0, 300)}` : "";
        throw new BrowserLaunchError(
          `browser exited before DevTools port was ready (code=${earlyExit.code}, signal=${earlyExit.signal})${extra}`
        );
      }
      if (fs2.existsSync(portFile)) {
        const content = fs2.readFileSync(portFile, "utf8").trim();
        const firstLine = content.split("\n")[0]?.trim();
        if (firstLine && /^\d+$/.test(firstLine)) {
          port = firstLine;
          break;
        }
      }
      await sleep(75);
    }
    if (!port) {
      const extra = stderrBuf.trim() ? ` \u2014 ${stderrBuf.trim().slice(0, 300)}` : "";
      throw new BrowserLaunchError(`timed out after ${launchTimeoutMs}ms waiting for browser DevTools port${extra}`);
    }
    const versionRes = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(5e3) });
    const versionInfo = await versionRes.json();
    const product = versionInfo.Browser ?? path2.basename(binary);
    let wsUrl;
    const listDeadline = Date.now() + 5e3;
    while (Date.now() < listDeadline) {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5e3) })).json();
      const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page?.webSocketDebuggerUrl) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
      await sleep(50);
    }
    if (!wsUrl) {
      throw new BrowserLaunchError("no debuggable page target exposed by browser");
    }
    cdp = await CdpClient.connect(wsUrl, opts.commandTimeoutMs ?? 15e3);
    for (const domain of ["Page", "Runtime", "Network"]) {
      await cdp.send(`${domain}.enable`);
    }
    await cdp.send("Target.setDiscoverTargets", { discover: true }).catch(() => {
    });
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: opts.width,
      height: opts.height,
      deviceScaleFactor: 1,
      mobile: opts.width < 500
    });
    let closing = false;
    return {
      cdp,
      product,
      userDataDir,
      pid: proc.pid,
      didExitUnexpectedly: () => !closedByUs && Boolean(earlyExit || spawnError),
      getExitReason: () => exitReason,
      close: async () => {
        if (closing) return;
        closing = true;
        await fullCleanup();
      }
    };
  } catch (err) {
    await fullCleanup();
    throw err;
  }
}

// src/policy.ts
import dns from "node:dns/promises";
import net from "node:net";
var PolicyBlockedError = class extends Error {
  code = "BLOCKED";
  constructor(message) {
    super(message);
    this.name = "PolicyBlockedError";
  }
};
var LOOPBACK_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
function isLinkLocalOrMetadataIp(ip) {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split(".").map(Number);
    const a = parts[0] ?? 0;
    const b = parts[1] ?? 0;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a >= 224 && a <= 239) return true;
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::" || lower.startsWith("fe80:") || lower.startsWith("ff")) return true;
    if (lower.startsWith("::ffff:")) {
      return isLinkLocalOrMetadataIp(lower.slice(7));
    }
    return false;
  }
  return false;
}
var UrlPolicy = class {
  allowedHosts;
  allowedOrigins;
  constructor(allowedHosts = []) {
    this.allowedHosts = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "::1"]);
    this.allowedOrigins = /* @__PURE__ */ new Set();
    for (const raw of allowedHosts) {
      const h = raw.trim().toLowerCase();
      if (!h) continue;
      if (h.startsWith("http://") || h.startsWith("https://")) {
        const u = new URL(h);
        this.allowedOrigins.add(u.origin.toLowerCase());
        this.allowedHosts.add(u.hostname.toLowerCase());
      } else {
        this.allowedHosts.add(h.replace(/^\[|\]$/g, ""));
      }
    }
  }
  isOriginAllowed(origin) {
    try {
      const u = new URL(origin);
      if (u.protocol !== "http:" && u.protocol !== "https:") return false;
      if (this.allowedOrigins.has(u.origin.toLowerCase())) return true;
      return this.allowedHosts.has(u.hostname.toLowerCase().replace(/^\[|\]$/g, ""));
    } catch {
      return false;
    }
  }
  checkUrl(rawUrl, baseUrl) {
    let url;
    try {
      url = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
    } catch {
      return {
        allowed: false,
        url: rawUrl,
        origin: "",
        hostname: "",
        reason: `invalid URL: ${rawUrl}`
      };
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return {
        allowed: false,
        url: url.href,
        origin: url.origin,
        hostname: url.hostname,
        reason: `protocol not allowed: ${url.protocol}`
      };
    }
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!this.allowedHosts.has(host) && !this.allowedOrigins.has(url.origin.toLowerCase())) {
      return {
        allowed: false,
        url: url.href,
        origin: url.origin,
        hostname: host,
        reason: `host not allowed: ${host}`
      };
    }
    if (net.isIP(host) && isLinkLocalOrMetadataIp(host)) {
      return {
        allowed: false,
        url: url.href,
        origin: url.origin,
        hostname: host,
        reason: `IP not allowed: ${host}`
      };
    }
    return {
      allowed: true,
      url: url.href,
      origin: url.origin,
      hostname: host
    };
  }
  resolve(rawUrl, baseUrl) {
    const d = this.checkUrl(rawUrl, baseUrl);
    if (!d.allowed) throw new PolicyBlockedError(d.reason ?? "URL blocked by policy");
    return d.url;
  }
  async resolveWithDns(rawUrl, baseUrl) {
    const d = this.checkUrl(rawUrl, baseUrl);
    if (!d.allowed) throw new PolicyBlockedError(d.reason ?? "URL blocked by policy");
    const host = d.hostname;
    if (!LOOPBACK_HOSTS.has(host) && !net.isIP(host)) {
      let records;
      try {
        records = await dns.lookup(host, { all: true });
      } catch (err) {
        throw new PolicyBlockedError(`DNS lookup failed for ${host}: ${err instanceof Error ? err.message : String(err)}`);
      }
      for (const rec of records) {
        if (isLinkLocalOrMetadataIp(rec.address)) {
          throw new PolicyBlockedError(`resolved IP not allowed for ${host}: ${rec.address}`);
        }
      }
    }
    return d.url;
  }
};
async function preflightReachable(baseUrl, policy, options = {}) {
  const timeoutMs = options.timeoutMs ?? 1e4;
  const maxRedirects = options.maxRedirects ?? 5;
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  let current = await policy.resolveWithDns(baseUrl);
  for (let hop = 0; hop <= maxRedirects; hop++) {
    let res;
    try {
      res = await fetchFn(current, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (err) {
      if (err instanceof PolicyBlockedError) throw err;
      throw new PolicyBlockedError(`app not reachable at ${current}: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        return current;
      }
      if (hop === maxRedirects) {
        throw new PolicyBlockedError(`too many redirects while reaching ${baseUrl}`);
      }
      current = await policy.resolveWithDns(location, current);
      continue;
    }
    return current;
  }
  return current;
}
function matchExpectedUrl(actualHref, expected) {
  let actual;
  try {
    actual = new URL(actualHref);
  } catch {
    return false;
  }
  if (expected.startsWith("/")) {
    const exp = new URL(expected, actual.origin);
    return actual.pathname === exp.pathname && actual.search === exp.search;
  }
  try {
    const exp = new URL(expected);
    return actual.href === exp.href;
  } catch {
    return false;
  }
}

// src/redact.ts
var REDACTED = "[REDACTED]";
var SENSITIVE_PARAM_NAMES = /* @__PURE__ */ new Set([
  "token",
  "access_token",
  "id_token",
  "refresh_token",
  "code",
  "password",
  "passwd",
  "pwd",
  "secret",
  "client_secret",
  "key",
  "api_key",
  "apikey",
  "auth",
  "authorization",
  "session",
  "sessionid",
  "sid",
  "jwt"
]);
var HEADER_VALUE_RE = /\b(authorization|proxy-authorization|cookie|set-cookie|x-auth-token|x-api-key)\s*:\s*([^\r\n]+)/gi;
var BEARER_RE = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{6,}/gi;
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
var Redactor = class {
  secrets = /* @__PURE__ */ new Set();
  registerSecret(value) {
    if (!value) return;
    const trimmed = value.trim();
    if (trimmed.length < 3) return;
    this.secrets.add(trimmed);
  }
  registerEnvSecrets(envValues) {
    for (const v of envValues) {
      this.registerSecret(v);
    }
  }
  redactUrl(rawUrl) {
    if (!rawUrl) return rawUrl;
    try {
      const u = new URL(rawUrl);
      let changed = false;
      for (const [k, v] of u.searchParams.entries()) {
        if (SENSITIVE_PARAM_NAMES.has(k.toLowerCase())) {
          if (v !== REDACTED) {
            u.searchParams.set(k, REDACTED);
            changed = true;
          }
        } else {
          const r = this.redactText(v);
          if (r !== v) {
            u.searchParams.set(k, r);
            changed = true;
          }
        }
      }
      if (u.password) {
        u.password = REDACTED;
        changed = true;
      }
      const out = changed ? u.toString() : rawUrl;
      return this.redactText(out);
    } catch {
      return this.redactText(rawUrl);
    }
  }
  redactText(input) {
    if (!input) return input;
    let out = input;
    const sorted = [...this.secrets].sort((a, b) => b.length - a.length);
    for (const secret of sorted) {
      out = out.replaceAll(secret, REDACTED);
      const encoded = encodeURIComponent(secret);
      if (encoded !== secret) {
        out = out.replaceAll(encoded, REDACTED);
      }
    }
    out = out.replace(/([?&])([a-zA-Z0-9_-]+)=([^&#\s"'<>]+)/g, (match, sep, key, val) => {
      if (SENSITIVE_PARAM_NAMES.has(key.toLowerCase())) {
        if (val === REDACTED || val === encodeURIComponent(REDACTED)) return match;
        return `${sep}${key}=${REDACTED}`;
      }
      return match;
    });
    out = out.replace(HEADER_VALUE_RE, (_match, name) => `${name}: ${REDACTED}`);
    out = out.replace(BEARER_RE, (_match, scheme) => `${scheme} ${REDACTED}`);
    return out;
  }
  redactJson(value) {
    if (typeof value === "string") {
      return this.redactText(value);
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.redactJson(item));
    }
    if (value && typeof value === "object") {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (typeof v === "string" && SENSITIVE_PARAM_NAMES.has(k.toLowerCase())) {
          out[k] = REDACTED;
        } else {
          out[k] = this.redactJson(v);
        }
      }
      return out;
    }
    return value;
  }
  // Helper for tests to verify a regex-safe secret check
  containsAnySecret(text) {
    for (const secret of this.secrets) {
      const re = new RegExp(escapeRegExp(secret));
      if (re.test(text)) return true;
      const encoded = encodeURIComponent(secret);
      if (encoded !== secret && text.includes(encoded)) return true;
    }
    return false;
  }
};

// src/session.ts
import { execFileSync } from "node:child_process";
import fs4 from "node:fs";
import os2 from "node:os";
import path4 from "node:path";

// src/spec.ts
import fs3 from "node:fs";
import path3 from "node:path";
var ConfigError = class extends Error {
  code = "ERROR";
  constructor(message) {
    super(message);
    this.name = "ConfigError";
  }
};
var SUPPORTED_KEYS = /* @__PURE__ */ new Set(["Enter", "Tab", "Escape", "Backspace", "ArrowDown", "ArrowUp", "Space"]);
var SUPPORTED_STEP_NAMES = /* @__PURE__ */ new Set([
  "goto",
  "click",
  "fill",
  "select",
  "check",
  "uncheck",
  "hover",
  "scroll",
  "upload",
  "goBack",
  "reload",
  "press",
  "expectText",
  "expectNotText",
  "expectUrl",
  "expectVisible",
  "expectHidden",
  "expectDisabled",
  "expectValue",
  "expectCount",
  "assertApi"
]);
var HTTP_METHODS = /* @__PURE__ */ new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);
function parsePositiveInt(flag, raw) {
  if (raw === void 0 || !/^\d+$/.test(raw)) {
    throw new ConfigError(`${flag} requires a positive integer value`);
  }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw new ConfigError(`${flag} must be greater than 0`);
  }
  return n;
}
function parseCliArgs(argv) {
  let specPath;
  let outDir = "qa-report";
  const allowHosts = [];
  let uploadDir;
  let session;
  let viewports = ["desktop", "mobile"];
  let stepTimeoutMs = 8e3;
  let commandTimeoutMs = 15e3;
  let settleTimeoutMs = 1e4;
  let retries = 1;
  let chromePath = process.env.CHROME_PATH;
  let noSandbox = Boolean(process.env.QA_NO_SANDBOX);
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      throw new ConfigError(
        "Usage: qa.mjs <flows.json> [--out <dir>] [--allow <host>] [--upload-dir <dir>] [--session <name>] [--viewport desktop|mobile|both] [--timeout <ms>] [--settle-timeout <ms>] [--retries <n>] [--chrome <path>] [--no-sandbox]"
      );
    }
    if (token.startsWith("--")) {
      const next = argv[i + 1];
      const needValue = () => {
        if (next === void 0 || next.startsWith("--")) {
          throw new ConfigError(`missing value for flag ${token}`);
        }
        i++;
        return next;
      };
      switch (token) {
        case "--out":
          outDir = needValue();
          break;
        case "--allow": {
          const val = needValue().trim();
          if (!val) throw new ConfigError("--allow requires a non-empty host");
          allowHosts.push(val);
          break;
        }
        case "--upload-dir":
          uploadDir = path3.resolve(needValue());
          break;
        case "--session":
          session = validateSessionName(needValue());
          break;
        case "--viewport": {
          const vp = needValue();
          if (vp === "desktop" || vp === "mobile") viewports = [vp];
          else if (vp === "both") viewports = ["desktop", "mobile"];
          else throw new ConfigError(`invalid --viewport value: ${vp} (expected desktop, mobile, or both)`);
          break;
        }
        case "--timeout":
          stepTimeoutMs = parsePositiveInt("--timeout", needValue());
          commandTimeoutMs = Math.max(commandTimeoutMs, stepTimeoutMs + 2e3);
          break;
        case "--command-timeout":
          commandTimeoutMs = parsePositiveInt("--command-timeout", needValue());
          break;
        case "--settle-timeout":
          settleTimeoutMs = parsePositiveInt("--settle-timeout", needValue());
          break;
        case "--retries": {
          const raw = needValue();
          if (!/^\d+$/.test(raw)) throw new ConfigError("--retries requires a non-negative integer");
          retries = Number(raw);
          break;
        }
        case "--chrome":
          chromePath = needValue();
          break;
        case "--no-sandbox":
          noSandbox = true;
          break;
        default:
          throw new ConfigError(`unknown flag: ${token}`);
      }
    } else if (specPath === void 0) {
      specPath = token;
    } else {
      throw new ConfigError(`unexpected extra positional argument: ${token}`);
    }
  }
  if (!specPath) {
    throw new ConfigError("missing flows spec path (Usage: qa.mjs <flows.json> [options])");
  }
  const opts = {
    specPath: path3.resolve(specPath),
    outDir: path3.resolve(outDir),
    allowHosts,
    viewports,
    stepTimeoutMs,
    commandTimeoutMs,
    settleTimeoutMs,
    retries,
    noSandbox
  };
  if (uploadDir !== void 0) opts.uploadDir = uploadDir;
  if (session !== void 0) opts.session = session;
  if (chromePath !== void 0 && chromePath !== "") opts.chromePath = chromePath;
  return opts;
}
function validateSessionName(name) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(name)) {
    throw new ConfigError(`invalid session name "${name}" (use letters, numbers, ".", "_", "-")`);
  }
  return name;
}
function asNonEmptyString(val, label) {
  if (typeof val !== "string" || !val.trim()) {
    throw new ConfigError(`${label} must be a non-empty string`);
  }
  return val;
}
function validateStep(raw, flowLabel, index) {
  const ctx = `${flowLabel} step #${index + 1}`;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError(`${ctx} must be an object`);
  }
  const keys = Object.keys(raw);
  if (keys.length !== 1) {
    throw new ConfigError(`${ctx} must have exactly one action key, got: ${keys.join(", ") || "(none)"}`);
  }
  const key = keys[0];
  if (!SUPPORTED_STEP_NAMES.has(key)) {
    throw new ConfigError(`${ctx}: unknown step "${key}"`);
  }
  const val = raw[key];
  switch (key) {
    case "goto":
      return { kind: "goto", target: asNonEmptyString(val, `${ctx}.goto`) };
    case "click":
      return { kind: "click", selector: asNonEmptyString(val, `${ctx}.click`) };
    case "check":
      return { kind: "check", selector: asNonEmptyString(val, `${ctx}.check`) };
    case "uncheck":
      return { kind: "uncheck", selector: asNonEmptyString(val, `${ctx}.uncheck`) };
    case "hover":
      return { kind: "hover", selector: asNonEmptyString(val, `${ctx}.hover`) };
    case "scroll": {
      if (typeof val === "string") {
        return { kind: "scroll", selector: asNonEmptyString(val, `${ctx}.scroll`) };
      }
      if (val && typeof val === "object" && !Array.isArray(val)) {
        const obj = val;
        const x = obj.x === void 0 ? 0 : obj.x;
        const y = obj.y === void 0 ? 0 : obj.y;
        if (typeof x !== "number" || !Number.isFinite(x) || typeof y !== "number" || !Number.isFinite(y)) {
          throw new ConfigError(`${ctx}.scroll x and y must be finite numbers`);
        }
        return { kind: "scroll", x, y };
      }
      throw new ConfigError(`${ctx}.scroll must be a selector string or { x?, y? }`);
    }
    case "upload": {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.upload must be a [selector, filePath] tuple`);
      }
      return {
        kind: "upload",
        selector: asNonEmptyString(val[0], `${ctx}.upload[0]`),
        filePath: asNonEmptyString(val[1], `${ctx}.upload[1]`)
      };
    }
    case "goBack":
      if (val !== true) throw new ConfigError(`${ctx}.goBack must be true`);
      return { kind: "goBack" };
    case "reload":
      if (val !== true) throw new ConfigError(`${ctx}.reload must be true`);
      return { kind: "reload" };
    case "expectText":
      return { kind: "expectText", text: asNonEmptyString(val, `${ctx}.expectText`) };
    case "expectNotText":
      return { kind: "expectNotText", text: asNonEmptyString(val, `${ctx}.expectNotText`) };
    case "expectUrl":
      return { kind: "expectUrl", expected: asNonEmptyString(val, `${ctx}.expectUrl`) };
    case "expectVisible":
      return { kind: "expectVisible", selector: asNonEmptyString(val, `${ctx}.expectVisible`) };
    case "expectHidden":
      return { kind: "expectHidden", selector: asNonEmptyString(val, `${ctx}.expectHidden`) };
    case "expectDisabled":
      return { kind: "expectDisabled", selector: asNonEmptyString(val, `${ctx}.expectDisabled`) };
    case "expectValue": {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.expectValue must be a [selector, expected] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.expectValue[0]`);
      const rawValue = val[1];
      if (typeof rawValue !== "string") {
        throw new ConfigError(`${ctx}.expectValue[1] must be a string`);
      }
      if (rawValue.startsWith("$ENV:")) {
        const envName = rawValue.slice(5);
        if (!envName || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(envName)) {
          throw new ConfigError(`${ctx}.expectValue[1]: invalid env variable reference "${rawValue}"`);
        }
        return { kind: "expectValue", selector, value: rawValue, envName };
      }
      return { kind: "expectValue", selector, value: rawValue };
    }
    case "expectCount": {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.expectCount must be a [selector, count] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.expectCount[0]`);
      const count = val[1];
      if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
        throw new ConfigError(`${ctx}.expectCount[1] must be a non-negative integer`);
      }
      return { kind: "expectCount", selector, count };
    }
    case "assertApi": {
      if (!val || typeof val !== "object" || Array.isArray(val)) {
        throw new ConfigError(`${ctx}.assertApi must be an object`);
      }
      const obj = val;
      const method = asNonEmptyString(obj.method, `${ctx}.assertApi.method`).toUpperCase();
      if (!HTTP_METHODS.has(method)) {
        throw new ConfigError(`${ctx}.assertApi.method: unsupported HTTP method "${method}"`);
      }
      const url = asNonEmptyString(obj.url, `${ctx}.assertApi.url`);
      const status = obj.status;
      if (typeof status !== "number" || !Number.isInteger(status) || status < 100 || status > 599) {
        throw new ConfigError(`${ctx}.assertApi.status must be a valid HTTP status integer (100-599)`);
      }
      const out = { kind: "assertApi", method, url, status };
      if (obj.bodyContains !== void 0) {
        out.bodyContains = asNonEmptyString(obj.bodyContains, `${ctx}.assertApi.bodyContains`);
      }
      return out;
    }
    case "press": {
      const k = asNonEmptyString(val, `${ctx}.press`);
      if (!SUPPORTED_KEYS.has(k)) {
        throw new ConfigError(`${ctx}.press: unsupported key "${k}"`);
      }
      return { kind: "press", key: k };
    }
    case "fill": {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.fill must be a [selector, value] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.fill[0]`);
      const rawValue = val[1];
      if (typeof rawValue !== "string") {
        throw new ConfigError(`${ctx}.fill[1] must be a string (got ${rawValue === null ? "null" : typeof rawValue})`);
      }
      if (rawValue.startsWith("$ENV:")) {
        const envName = rawValue.slice(5);
        if (!envName || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(envName)) {
          throw new ConfigError(`${ctx}.fill[1]: invalid env variable reference "${rawValue}"`);
        }
        return { kind: "fill", selector, value: rawValue, envName };
      }
      return { kind: "fill", selector, value: rawValue };
    }
    case "select": {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.select must be a [selector, value | { label }] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.select[0]`);
      const target = val[1];
      if (typeof target === "string") {
        return { kind: "select", selector, by: "value", value: target };
      }
      if (target && typeof target === "object" && !Array.isArray(target)) {
        const obj = target;
        const okKeys = Object.keys(obj);
        if (okKeys.length === 1 && okKeys[0] === "label" && typeof obj.label === "string") {
          return { kind: "select", selector, by: "label", value: obj.label };
        }
      }
      throw new ConfigError(`${ctx}.select[1] must be a string value or { "label": "..." }`);
    }
    default:
      throw new ConfigError(`${ctx}: unsupported step "${key}"`);
  }
}
function validateExpectedResponse(raw, flowLabel, index) {
  const ctx = `${flowLabel} expectedResponses[${index}]`;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError(`${ctx} must be an object`);
  }
  const obj = raw;
  const method = asNonEmptyString(obj.method, `${ctx}.method`).toUpperCase();
  if (!HTTP_METHODS.has(method)) {
    throw new ConfigError(`${ctx}.method: unsupported HTTP method "${method}"`);
  }
  const url = asNonEmptyString(obj.url, `${ctx}.url`);
  const status = obj.status;
  if (typeof status !== "number" || !Number.isInteger(status) || status < 400 || status > 499) {
    throw new ConfigError(`${ctx}.status must be an integer 4xx status (400-499); HTTP 5xx is never excludable`);
  }
  return { method, url, status };
}
function validateSpec(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError("spec must be a JSON object");
  }
  const obj = raw;
  const baseUrl = asNonEmptyString(obj.baseUrl, "baseUrl");
  let parsedBase;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    throw new ConfigError(`baseUrl is not a valid URL: ${baseUrl}`);
  }
  if (parsedBase.protocol !== "http:" && parsedBase.protocol !== "https:") {
    throw new ConfigError(`baseUrl must use http or https protocol: ${baseUrl}`);
  }
  let globalSession;
  if (obj.session !== void 0) {
    globalSession = validateSessionName(asNonEmptyString(obj.session, "session"));
  }
  if (!Array.isArray(obj.flows) || obj.flows.length === 0) {
    throw new ConfigError("flows must be a non-empty array");
  }
  const flows = obj.flows.map((rawFlow, fi) => {
    const label = `flows[${fi}]`;
    if (!rawFlow || typeof rawFlow !== "object" || Array.isArray(rawFlow)) {
      throw new ConfigError(`${label} must be an object`);
    }
    const f = rawFlow;
    const name = asNonEmptyString(f.name, `${label}.name`);
    const flowLabel = `flow "${name}"`;
    if (f.critical !== void 0 && typeof f.critical !== "boolean") {
      throw new ConfigError(`${flowLabel}.critical must be a boolean`);
    }
    const critical = f.critical === void 0 ? true : f.critical;
    let session;
    if (f.session !== void 0) {
      session = validateSessionName(asNonEmptyString(f.session, `${flowLabel}.session`));
    }
    let saveSession;
    if (f.saveSession !== void 0) {
      saveSession = validateSessionName(asNonEmptyString(f.saveSession, `${flowLabel}.saveSession`));
    }
    const expectedResponses = [];
    if (f.expectedResponses !== void 0) {
      if (!Array.isArray(f.expectedResponses)) {
        throw new ConfigError(`${flowLabel}.expectedResponses must be an array`);
      }
      f.expectedResponses.forEach((rule, ri) => {
        expectedResponses.push(validateExpectedResponse(rule, flowLabel, ri));
      });
    }
    if (!Array.isArray(f.steps) || f.steps.length === 0) {
      throw new ConfigError(`${flowLabel}.steps must be a non-empty array`);
    }
    const steps = f.steps.map((s, si) => validateStep(s, flowLabel, si));
    const hasExpect = steps.some((s) => s.kind.startsWith("expect") || s.kind === "assertApi");
    if (!hasExpect) {
      throw new ConfigError(`${flowLabel} must contain at least one expect* or assertApi step`);
    }
    const flow = { name, critical, expectedResponses, steps };
    if (session !== void 0) flow.session = session;
    if (saveSession !== void 0) flow.saveSession = saveSession;
    return flow;
  });
  const spec = { baseUrl, flows };
  if (globalSession !== void 0) spec.session = globalSession;
  return spec;
}
function loadSpecFile(specPath) {
  if (!fs3.existsSync(specPath)) {
    throw new ConfigError(`spec file not found: ${specPath}`);
  }
  let text;
  try {
    text = fs3.readFileSync(specPath, "utf8");
  } catch (err) {
    throw new ConfigError(`cannot read spec file: ${err instanceof Error ? err.message : String(err)}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new ConfigError(`invalid JSON in ${specPath}: ${err instanceof Error ? err.message : String(err)}`);
  }
  return validateSpec(parsed);
}

// src/session.ts
function restrictPermissions(targetPath, isDirectory) {
  if (process.platform === "win32") {
    const user = process.env.USERNAME || (() => {
      try {
        return os2.userInfo().username;
      } catch {
        return "";
      }
    })();
    if (!user) return;
    const principal = process.env.USERDOMAIN ? `${process.env.USERDOMAIN}\\${user}` : user;
    const grant = isDirectory ? `${principal}:(OI)(CI)F` : `${principal}:F`;
    try {
      execFileSync("icacls", [targetPath, "/inheritance:r", "/grant:r", grant], {
        stdio: "ignore",
        timeout: 5e3
      });
    } catch {
    }
    return;
  }
  fs4.chmodSync(targetPath, isDirectory ? 448 : 384);
}
var SessionLockError = class extends Error {
  code = "BLOCKED";
  constructor(message) {
    super(message);
    this.name = "SessionLockError";
  }
};
function getSessionsDir(cwd = process.cwd()) {
  return path4.join(cwd, ".rishvi-qa", "sessions");
}
function getSessionFilePath(name, cwd = process.cwd()) {
  validateSessionName(name);
  return path4.join(getSessionsDir(cwd), `${name}.json`);
}
function getLockFilePath(name, cwd = process.cwd()) {
  validateSessionName(name);
  return path4.join(getSessionsDir(cwd), `${name}.lock`);
}
function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
}
function acquireSessionLock(name, cwd = process.cwd(), staleMs = 5 * 6e4) {
  const dir = getSessionsDir(cwd);
  fs4.mkdirSync(dir, { recursive: true, mode: 448 });
  restrictPermissions(dir, true);
  const lockPath = getLockFilePath(name, cwd);
  const tryCreate = () => {
    const fd2 = fs4.openSync(lockPath, "wx", 384);
    fs4.writeFileSync(fd2, JSON.stringify({ pid: process.pid, createdAt: Date.now() }), "utf8");
    restrictPermissions(lockPath, false);
    return fd2;
  };
  let fd;
  try {
    fd = tryCreate();
  } catch (err) {
    if (err.code !== "EEXIST") throw err;
    let stale = false;
    try {
      const data = JSON.parse(fs4.readFileSync(lockPath, "utf8"));
      const pid = Number(data.pid ?? 0);
      const createdAt = Number(data.createdAt ?? 0);
      stale = !isProcessAlive(pid) || Date.now() - createdAt > staleMs;
    } catch {
      try {
        const stat = fs4.statSync(lockPath);
        stale = Date.now() - stat.mtimeMs > 5e3;
      } catch {
        stale = true;
      }
    }
    if (!stale) {
      throw new SessionLockError(`session "${name}" is already in use by another run`);
    }
    try {
      fs4.unlinkSync(lockPath);
    } catch {
    }
    try {
      fd = tryCreate();
    } catch {
      throw new SessionLockError(`session "${name}" is already in use by another run`);
    }
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    try {
      fs4.closeSync(fd);
    } catch {
    }
    try {
      fs4.unlinkSync(lockPath);
    } catch {
    }
  };
}
function cookieMatchesAllowlist(cookie, policy) {
  const cleanDomain = cookie.domain.replace(/^\./, "");
  const scheme = cookie.secure ? "https" : "http";
  const candidate = cookie.url ?? `${scheme}://${cleanDomain}${cookie.path || "/"}`;
  return policy.checkUrl(candidate).allowed;
}
function filterSnapshotForPolicy(raw, policy, nowSec = Date.now() / 1e3) {
  const cookies = raw.cookies.filter((c) => {
    const unexpired = c.expires === void 0 || c.expires === -1 || c.expires > nowSec;
    return unexpired && cookieMatchesAllowlist(c, policy);
  });
  const origins = {};
  for (const [origin, data] of Object.entries(raw.origins)) {
    if (policy.isOriginAllowed(origin)) {
      origins[origin] = {
        localStorage: { ...data.localStorage },
        sessionStorage: { ...data.sessionStorage }
      };
    }
  }
  return {
    version: 1,
    savedAt: (/* @__PURE__ */ new Date()).toISOString(),
    cookies,
    origins
  };
}
function saveSessionSnapshot(name, snapshot, cwd = process.cwd()) {
  const dir = getSessionsDir(cwd);
  fs4.mkdirSync(dir, { recursive: true, mode: 448 });
  restrictPermissions(dir, true);
  const filePath = getSessionFilePath(name, cwd);
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs4.writeFileSync(tmp, JSON.stringify(snapshot, null, 2) + "\n", { encoding: "utf8", mode: 384 });
  restrictPermissions(tmp, false);
  fs4.renameSync(tmp, filePath);
  restrictPermissions(filePath, false);
  return filePath;
}
function loadSessionSnapshot(name, policy, cwd = process.cwd()) {
  const filePath = getSessionFilePath(name, cwd);
  if (!fs4.existsSync(filePath)) return null;
  let parsed;
  try {
    parsed = JSON.parse(fs4.readFileSync(filePath, "utf8"));
  } catch (err) {
    throw new Error(`corrupt session snapshot "${name}": ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`invalid session snapshot "${name}"`);
  }
  const obj = parsed;
  if (obj.version !== 1 || !Array.isArray(obj.cookies) || !obj.origins || typeof obj.origins !== "object") {
    throw new Error(`unsupported session snapshot format for "${name}"`);
  }
  return filterSnapshotForPolicy({ cookies: obj.cookies, origins: obj.origins }, policy);
}
function buildStorageRestoreScript(snapshot) {
  const payload = JSON.stringify(snapshot.origins);
  return `(() => {
  try {
    const origins = ${payload};
    const data = origins[window.location.origin];
    if (!data) return;
    const key = '__rishvi_qa_restored__' + window.location.origin;
    if (window.sessionStorage.getItem(key) === '1') return;
    if (data.localStorage) {
      for (const [k, v] of Object.entries(data.localStorage)) {
        window.localStorage.setItem(k, String(v));
      }
    }
    if (data.sessionStorage) {
      for (const [k, v] of Object.entries(data.sessionStorage)) {
        window.sessionStorage.setItem(k, String(v));
      }
    }
    window.sessionStorage.setItem(key, '1');
  } catch (_e) {
    // Ignore storage access errors on opaque/restricted origins
  }
})();`;
}

// src/settle.ts
var TRACKED_RESOURCE_TYPES = /* @__PURE__ */ new Set(["XHR", "Fetch"]);
var SettleTracker = class {
  inflight = /* @__PURE__ */ new Map();
  lastActivityAt;
  constructor(now = Date.now()) {
    this.lastActivityAt = now;
  }
  onRequestStart(requestId, url, method, type, now = Date.now()) {
    if (!TRACKED_RESOURCE_TYPES.has(type)) return;
    if (url.startsWith("ws://") || url.startsWith("wss://")) return;
    this.inflight.set(requestId, { requestId, url, method, type, startedAt: now });
    this.lastActivityAt = now;
  }
  onResponseHeaders(requestId, mimeType, now = Date.now()) {
    const req = this.inflight.get(requestId);
    if (!req) return;
    if (mimeType && mimeType.toLowerCase().includes("text/event-stream")) {
      this.inflight.delete(requestId);
    }
    this.lastActivityAt = now;
  }
  onRequestEnd(requestId, now = Date.now()) {
    if (this.inflight.delete(requestId)) {
      this.lastActivityAt = now;
    }
  }
  reset(now = Date.now()) {
    this.inflight.clear();
    this.lastActivityAt = now;
  }
  getPendingCount() {
    return this.inflight.size;
  }
  getPendingUrls(redactor) {
    const urls = [...this.inflight.values()].map((r) => `${r.method} ${r.url}`);
    return redactor ? urls.map((u) => redactor.redactUrl(u)) : urls;
  }
  isNetworkQuiet(quietWindowMs, now = Date.now()) {
    return this.inflight.size === 0 && now - this.lastActivityAt >= quietWindowMs;
  }
};
var SettleTimeoutError = class extends Error {
  constructor(message, pendingUrls) {
    super(message);
    this.pendingUrls = pendingUrls;
    this.name = "SettleTimeoutError";
  }
};
async function waitForSettle(tracker, opts) {
  const networkQuietMs = opts.networkQuietMs ?? 250;
  const domQuietMs = opts.domQuietMs ?? 150;
  const pollMs = opts.pollIntervalMs ?? 50;
  const deadline = Date.now() + opts.timeoutMs;
  while (Date.now() < deadline) {
    if (opts.signal?.aborted) {
      throw new Error("cancelled while waiting for page to settle");
    }
    if (tracker.isNetworkQuiet(networkQuietMs)) {
      const domReady = await opts.checkDomReadyAndQuiet(domQuietMs);
      if (domReady && tracker.isNetworkQuiet(networkQuietMs)) {
        return;
      }
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }
  const pending = tracker.getPendingUrls(opts.redactor);
  const detail = pending.length > 0 ? pending.join(", ") : "DOM mutations or page load still active";
  throw new SettleTimeoutError(`page did not settle within ${opts.timeoutMs}ms (pending: ${detail})`, pending);
}

// src/runner.ts
var VIEWPORTS = {
  desktop: [1440, 900],
  mobile: [390, 844]
};
var KEY_CODES = {
  Enter: { code: 13, keyCode: 13, text: "\r", domCode: "Enter" },
  Tab: { code: 9, keyCode: 9, text: "	", domCode: "Tab" },
  Escape: { code: 27, keyCode: 27, domCode: "Escape" },
  Backspace: { code: 8, keyCode: 8, domCode: "Backspace" },
  ArrowDown: { code: 40, keyCode: 40, domCode: "ArrowDown" },
  ArrowUp: { code: 38, keyCode: 38, domCode: "ArrowUp" },
  Space: { code: 32, keyCode: 32, text: " ", domCode: "Space" }
};
var StepFailureError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "StepFailureError";
  }
};
var InvalidSelectorError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "InvalidSelectorError";
  }
};
function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "flow";
}
function formatStepLabel(step) {
  switch (step.kind) {
    case "goto":
      return `goto ${step.target}`;
    case "click":
      return `click ${step.selector}`;
    case "fill":
      return `fill ${step.selector}`;
    case "select":
      return `select ${step.selector} (${step.by})`;
    case "check":
      return `check ${step.selector}`;
    case "uncheck":
      return `uncheck ${step.selector}`;
    case "hover":
      return `hover ${step.selector}`;
    case "scroll":
      return step.selector ? `scroll ${step.selector}` : `scroll (${step.x ?? 0}, ${step.y ?? 0})`;
    case "upload":
      return `upload ${step.selector}`;
    case "goBack":
      return "goBack";
    case "reload":
      return "reload";
    case "press":
      return `press ${step.key}`;
    case "expectText":
      return `expectText "${step.text}"`;
    case "expectNotText":
      return `expectNotText "${step.text}"`;
    case "expectUrl":
      return `expectUrl ${step.expected}`;
    case "expectVisible":
      return `expectVisible ${step.selector}`;
    case "expectHidden":
      return `expectHidden ${step.selector}`;
    case "expectDisabled":
      return `expectDisabled ${step.selector}`;
    case "expectValue":
      return `expectValue ${step.selector}`;
    case "expectCount":
      return `expectCount ${step.selector} == ${step.count}`;
    case "assertApi":
      return `assertApi ${step.method} ${step.url} == ${step.status}`;
  }
}
function resolveUploadPath(rawFilePath, opts, cwd) {
  const allowedRoot = fs5.existsSync(opts.uploadDir ?? path5.join(cwd, "qa")) ? fs5.realpathSync(opts.uploadDir ?? path5.join(cwd, "qa")) : path5.resolve(opts.uploadDir ?? path5.join(cwd, "qa"));
  const candidate = path5.isAbsolute(rawFilePath) ? path5.resolve(rawFilePath) : path5.resolve(cwd, rawFilePath);
  if (!fs5.existsSync(candidate) || !fs5.statSync(candidate).isFile()) {
    throw new StepFailureError(`upload file not found: ${rawFilePath}`);
  }
  const realCandidate = fs5.realpathSync(candidate);
  const rel = path5.relative(allowedRoot, realCandidate);
  if (rel.startsWith("..") || path5.isAbsolute(rel)) {
    throw new PolicyBlockedError(
      `upload file is outside allowed directory (${allowedRoot}); pass --upload-dir to allow another folder`
    );
  }
  return realCandidate;
}
var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
async function runSpec(spec, opts, callbacks = {}) {
  const startedAt = Date.now();
  const cwd = callbacks.cwd ?? process.cwd();
  const redactor = new Redactor();
  for (const flow of spec.flows) {
    for (const step of flow.steps) {
      if ((step.kind === "fill" || step.kind === "expectValue") && step.envName) {
        redactor.registerSecret(process.env[step.envName]);
      }
    }
  }
  const policy = new UrlPolicy(opts.allowHosts);
  const flowResults = [];
  let browserProduct;
  try {
    await preflightReachable(spec.baseUrl, policy);
  } catch (err) {
    const reason = redactor.redactText(err instanceof Error ? err.message : String(err));
    return buildReport({
      baseUrl: spec.baseUrl,
      flows: [],
      durationMs: Date.now() - startedAt,
      runLevel: { verdict: "BLOCKED", reason },
      redactor
    });
  }
  const sessionNames = /* @__PURE__ */ new Set();
  if (opts.session) sessionNames.add(opts.session);
  if (spec.session) sessionNames.add(spec.session);
  for (const f of spec.flows) {
    if (f.session) sessionNames.add(f.session);
    if (f.saveSession) sessionNames.add(f.saveSession);
  }
  const releaseLocks = [];
  try {
    for (const sName of [...sessionNames].sort()) {
      releaseLocks.push(acquireSessionLock(sName, cwd));
    }
  } catch (err) {
    for (const rel of releaseLocks) rel();
    const reason = redactor.redactText(err instanceof Error ? err.message : String(err));
    return buildReport({
      baseUrl: spec.baseUrl,
      flows: [],
      durationMs: Date.now() - startedAt,
      runLevel: { verdict: "BLOCKED", reason },
      redactor
    });
  }
  let activeBrowser;
  const signal = callbacks.signal;
  const evalJs = async (browser, fnSource, ...args) => {
    const res = await browser.cdp.send("Runtime.evaluate", {
      expression: `(${fnSource})(...${JSON.stringify(args)})`,
      returnByValue: true,
      awaitPromise: false
    });
    if (res.exceptionDetails) {
      const msg = res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "evaluation error";
      if (/SyntaxError.*valid selector|Failed to execute 'querySelector'/i.test(msg)) {
        throw new InvalidSelectorError(msg);
      }
      throw new Error(msg);
    }
    return res.result?.value;
  };
  const waitUntil = async (browser, label, check, timeoutMs) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (signal?.aborted) throw new PolicyBlockedError("run cancelled");
      if (browser.cdp.isClosed()) {
        throw new CdpClosedError(browser.getExitReason() ?? browser.cdp.getCloseReason() ?? "browser disconnected");
      }
      const val = await check();
      if (val) return val;
      await sleep2(100);
    }
    throw new StepFailureError(`condition not met within ${timeoutMs}ms: ${label}`);
  };
  const runAttempt = async (flow, flowId, vp, attemptNum) => {
    const attemptStart = Date.now();
    const [width, height] = VIEWPORTS[vp];
    const steps = [];
    const issues = [];
    const reqMeta = /* @__PURE__ */ new Map();
    const observedResponses = [];
    const visitedOrigins = /* @__PURE__ */ new Set();
    const settleTracker = new SettleTracker();
    let blockedNavReason;
    let screenshotFile;
    let failureScreenshotFile;
    let failureTextExcerpt;
    let status = "PASS";
    let failedStep;
    let errorMsg;
    const addIssue = (issue) => {
      issues.push({
        ...issue,
        detail: redactor.redactText(issue.detail).slice(0, 400),
        ...issue.url ? { url: redactor.redactUrl(issue.url) } : {}
      });
    };
    const loadSessionName = flow.session ?? opts.session ?? spec.session;
    let snapshotToRestore = null;
    if (loadSessionName) {
      snapshotToRestore = loadSessionSnapshot(loadSessionName, policy, cwd);
    }
    let browser;
    try {
      browser = await launchBrowser({
        width,
        height,
        ...opts.chromePath ? { chromePath: opts.chromePath } : {},
        noSandbox: opts.noSandbox,
        commandTimeoutMs: opts.commandTimeoutMs,
        ...signal ? { signal } : {}
      });
    } catch (err) {
      return {
        attempt: attemptNum,
        status: signal?.aborted ? "BLOCKED" : "ERROR",
        error: redactor.redactText(err instanceof Error ? err.message : String(err)),
        durationMs: Date.now() - attemptStart,
        steps,
        issues
      };
    }
    activeBrowser = browser;
    browserProduct = browser.product;
    const onAbort = () => {
      void browser.close();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    try {
      const { cdp } = browser;
      await cdp.send("Fetch.enable", {
        patterns: [{ resourceType: "Document", requestStage: "Request" }]
      });
      cdp.on("Fetch.requestPaused", (params) => {
        const requestId = String(params.requestId ?? "");
        const req = params.request ?? {};
        const reqUrl = String(req.url ?? "");
        const decision = policy.checkUrl(reqUrl);
        if (!decision.allowed) {
          blockedNavReason = decision.reason ?? `navigation blocked: ${reqUrl}`;
          addIssue({
            type: "policy",
            severity: "blocking",
            detail: blockedNavReason,
            url: reqUrl
          });
          void cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {
          });
          return;
        }
        try {
          visitedOrigins.add(new URL(reqUrl).origin);
        } catch {
        }
        void cdp.send("Fetch.continueRequest", { requestId }).catch(() => {
        });
      });
      cdp.on("Target.targetCreated", (params) => {
        const info = params.targetInfo ?? {};
        if (info.type !== "page" || !info.targetId) return;
        const tUrl = info.url ?? "";
        if (tUrl && tUrl !== "about:blank" && !policy.checkUrl(tUrl).allowed) {
          blockedNavReason = `popup navigation blocked: ${tUrl}`;
          addIssue({ type: "policy", severity: "blocking", detail: blockedNavReason, url: tUrl });
          void cdp.send("Target.closeTarget", { targetId: info.targetId }).catch(() => {
          });
        }
      });
      cdp.on("Runtime.exceptionThrown", (params) => {
        const details = params.exceptionDetails ?? {};
        addIssue({
          type: "exception",
          severity: "blocking",
          detail: details.exception?.description ?? details.text ?? "Uncaught runtime exception"
        });
      });
      cdp.on("Runtime.consoleAPICalled", (params) => {
        if (params.type !== "error") return;
        const args = Array.isArray(params.args) ? params.args : [];
        const text = args.map((a) => a.value !== void 0 ? String(a.value) : a.description ?? "").join(" ");
        const hasErrorObject = args.some((a) => a.subtype === "error");
        const isAngularUnhandled = hasErrorObject && args[0]?.value === "ERROR";
        if (isAngularUnhandled) {
          addIssue({
            type: "exception",
            severity: "blocking",
            detail: text || "Unhandled Angular runtime exception"
          });
          return;
        }
        addIssue({
          type: "console",
          severity: "warning",
          detail: text || "console.error called"
        });
      });
      cdp.on("Network.requestWillBeSent", (params) => {
        const requestId = String(params.requestId ?? "");
        const req = params.request ?? {};
        const url = String(req.url ?? "");
        const method = String(req.method ?? "GET");
        const type = String(params.type ?? "Other");
        reqMeta.set(requestId, { url, method, type });
        settleTracker.onRequestStart(requestId, url, method, type);
      });
      cdp.on("Network.responseReceived", (params) => {
        const requestId = String(params.requestId ?? "");
        const resp = params.response ?? {};
        const url = String(resp.url ?? "");
        const respStatus = Number(resp.status ?? 0);
        const type = String(params.type ?? reqMeta.get(requestId)?.type ?? "Other");
        const method = reqMeta.get(requestId)?.method ?? "GET";
        settleTracker.onResponseHeaders(requestId, resp.mimeType);
        if (type === "XHR" || type === "Fetch") {
          observedResponses.push({ requestId, method: method.toUpperCase(), url, status: respStatus, type });
          if (observedResponses.length > 500) observedResponses.shift();
        }
        if (respStatus >= 400) {
          const classified = classifyHttpIssue({
            method,
            url,
            status: respStatus,
            resourceType: type,
            expectedResponses: flow.expectedResponses,
            baseUrl: spec.baseUrl
          });
          if (classified) addIssue(classified);
        }
      });
      cdp.on("Network.loadingFinished", (params) => {
        settleTracker.onRequestEnd(String(params.requestId ?? ""));
      });
      cdp.on("Network.loadingFailed", (params) => {
        const requestId = String(params.requestId ?? "");
        settleTracker.onRequestEnd(requestId);
        if (params.canceled) return;
        const meta = reqMeta.get(requestId);
        const errText = String(params.errorText ?? "network failure");
        if (errText === "net::ERR_BLOCKED_BY_CLIENT" && blockedNavReason) return;
        addIssue({
          type: "network",
          severity: "warning",
          detail: `${errText} ${meta?.url ?? ""}`.trim(),
          ...meta?.url ? { url: meta.url } : {}
        });
      });
      if (snapshotToRestore) {
        if (snapshotToRestore.cookies.length > 0) {
          const cdpCookies = snapshotToRestore.cookies.map((c) => ({
            name: c.name,
            value: c.value,
            domain: c.domain,
            path: c.path,
            ...c.secure !== void 0 ? { secure: c.secure } : {},
            ...c.httpOnly !== void 0 ? { httpOnly: c.httpOnly } : {},
            ...c.sameSite !== void 0 ? { sameSite: c.sameSite } : {},
            ...c.expires !== void 0 && c.expires !== -1 ? { expires: c.expires } : {}
          }));
          await cdp.send("Storage.setCookies", { cookies: cdpCookies });
        }
        if (Object.keys(snapshotToRestore.origins).length > 0) {
          await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
            source: buildStorageRestoreScript(snapshotToRestore)
          });
        }
      }
      await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `(() => {
          window.__rishviLastDomMutation = Date.now();
          const start = () => {
            if (!document.documentElement) return;
            const obs = new MutationObserver(() => { window.__rishviLastDomMutation = Date.now(); });
            obs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
          };
          if (document.documentElement) start();
          else document.addEventListener('DOMContentLoaded', start, { once: true });
        })();`
      });
      const waitForAppSettle = async () => {
        await waitForSettle(settleTracker, {
          timeoutMs: opts.settleTimeoutMs,
          networkQuietMs: 220,
          domQuietMs: 140,
          redactor,
          ...signal ? { signal } : {},
          checkDomReadyAndQuiet: async (domQuietMs) => {
            if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
            const res = await evalJs(
              browser,
              `(quietMs) => {
                const ready = document.readyState === 'complete';
                let stable = true;
                try {
                  if (typeof window.getAllAngularTestabilities === 'function') {
                    const list = window.getAllAngularTestabilities();
                    if (Array.isArray(list) && list.length > 0) {
                      stable = list.every((t) => typeof t.isStable === 'function' ? t.isStable() : true);
                    }
                  }
                } catch (_e) { stable = true; }
                const last = Number(window.__rishviLastDomMutation || 0);
                const quiet = !last || (Date.now() - last >= quietMs);
                return { ready, stable, quiet };
              }`,
              domQuietMs
            );
            return Boolean(res?.ready && res?.stable && res?.quiet);
          }
        });
      };
      const findUsableTarget = async (selector) => {
        return waitUntil(
          browser,
          `usable element ${selector}`,
          () => evalJs(
            browser,
            `(sel) => {
                const el = document.querySelector(sel);
                if (!el) return null;
                if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
                if (typeof el.matches === 'function' && el.matches(':disabled')) return null;
                el.scrollIntoView({ block: 'center', inline: 'center' });
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) return null;
                const x = r.x + r.width / 2;
                const y = r.y + r.height / 2;
                const top = document.elementFromPoint(x, y);
                if (!top || (el !== top && !el.contains(top))) return null;
                return { x, y };
              }`,
            selector
          ),
          opts.stepTimeoutMs
        );
      };
      for (let si = 0; si < flow.steps.length; si++) {
        const step = flow.steps[si];
        const stepLabel = formatStepLabel(step);
        const stepStart = Date.now();
        failedStep = stepLabel;
        try {
          if (signal?.aborted) throw new PolicyBlockedError("run cancelled");
          if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
          switch (step.kind) {
            case "goto": {
              const targetUrl = await policy.resolveWithDns(step.target, spec.baseUrl);
              settleTracker.reset();
              const navRes = await cdp.send("Page.navigate", { url: targetUrl });
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              if (navRes.errorText) {
                if (navRes.errorText === "net::ERR_BLOCKED_BY_CLIENT" && blockedNavReason) {
                  throw new PolicyBlockedError(blockedNavReason);
                }
                throw new StepFailureError(`navigation failed: ${navRes.errorText}`);
              }
              await waitForAppSettle();
              break;
            }
            case "click": {
              const at = await findUsableTarget(step.selector);
              const mouse = { x: at.x, y: at.y, button: "left", clickCount: 1 };
              await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...mouse });
              await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...mouse });
              await sleep2(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case "fill": {
              const value = step.envName ? process.env[step.envName] : step.value;
              if (value === void 0) {
                throw new StepFailureError(`missing environment variable: $ENV:${step.envName}`);
              }
              const at = await findUsableTarget(step.selector);
              const mouse = { x: at.x, y: at.y, button: "left", clickCount: 1 };
              await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...mouse });
              await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...mouse });
              await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) throw new Error('element vanished before fill: ' + sel);
                  el.focus();
                  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
                  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
                  if (setter) setter.call(el, '');
                  else el.value = '';
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                }`,
                step.selector
              );
              if (value.length > 0) {
                await cdp.send("Input.insertText", { text: value });
              }
              await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  el.blur();
                }`,
                step.selector
              );
              const actual = await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  return el ? String(el.value ?? '') : null;
                }`,
                step.selector
              );
              if (actual !== value) {
                const shownExpected = step.envName ? "[REDACTED]" : value;
                const shownActual = step.envName ? "[REDACTED]" : String(actual);
                throw new StepFailureError(
                  `fill value mismatch on ${step.selector}: expected "${shownExpected}", got "${shownActual}"`
                );
              }
              await waitForAppSettle();
              break;
            }
            case "select": {
              const selectResult = await evalJs(
                browser,
                `(sel, by, target) => {
                  const nodes = document.querySelectorAll(sel);
                  if (nodes.length === 0) return { ok: false, reason: 'select element not found: ' + sel };
                  if (nodes.length > 1) return { ok: false, reason: 'ambiguous select selector (matched ' + nodes.length + '): ' + sel };
                  const el = nodes[0];
                  if (!(el instanceof HTMLSelectElement)) return { ok: false, reason: 'element is not a native <select>: ' + sel };
                  if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.matches(':disabled')) {
                    return { ok: false, reason: 'select element is disabled: ' + sel };
                  }
                  el.scrollIntoView({ block: 'center', inline: 'center' });
                  const r = el.getBoundingClientRect();
                  if (!r.width || !r.height) return { ok: false, reason: 'select element is hidden: ' + sel };
                  const options = Array.from(el.options);
                  const matches = options.filter((o) =>
                    by === 'value' ? o.value === target : o.textContent.trim() === target.trim(),
                  );
                  if (matches.length === 0) {
                    return { ok: false, reason: 'option not found by ' + by + ': ' + target };
                  }
                  if (matches.length > 1) {
                    return { ok: false, reason: 'ambiguous option by ' + by + ': ' + target };
                  }
                  const opt = matches[0];
                  if (opt.disabled) return { ok: false, reason: 'option is disabled: ' + target };
                  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
                  if (setter) setter.call(el, opt.value);
                  else el.value = opt.value;
                  opt.selected = true;
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  if (el.value !== opt.value) {
                    return { ok: false, reason: 'selection did not stick; actual value is ' + el.value };
                  }
                  return { ok: true, actual: el.value };
                }`,
                step.selector,
                step.by,
                step.value
              );
              if (!selectResult.ok) {
                throw new StepFailureError(selectResult.reason ?? "select failed");
              }
              await waitForAppSettle();
              break;
            }
            case "press": {
              const info = KEY_CODES[step.key];
              if (!info) throw new StepFailureError(`unsupported key: ${step.key}`);
              await cdp.send("Input.dispatchKeyEvent", {
                type: "keyDown",
                key: step.key,
                code: info.domCode,
                windowsVirtualKeyCode: info.keyCode,
                ...info.text ? { text: info.text } : {}
              });
              await cdp.send("Input.dispatchKeyEvent", {
                type: "keyUp",
                key: step.key,
                code: info.domCode,
                windowsVirtualKeyCode: info.keyCode
              });
              await sleep2(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case "check":
            case "uncheck": {
              const wantChecked = step.kind === "check";
              const at = await findUsableTarget(step.selector);
              const isChecked = await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return false;
                  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
                    return el.checked;
                  }
                  const aria = el.getAttribute('aria-checked');
                  if (aria !== null) return aria === 'true';
                  throw new Error('element is not a checkbox, radio, or aria-checked control: ' + sel);
                }`,
                step.selector
              );
              if (isChecked !== wantChecked) {
                const mouse = { x: at.x, y: at.y, button: "left", clickCount: 1 };
                await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...mouse });
                await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...mouse });
                await sleep2(60);
              }
              const actualChecked = await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return false;
                  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
                    return el.checked;
                  }
                  return el.getAttribute('aria-checked') === 'true';
                }`,
                step.selector
              );
              if (actualChecked !== wantChecked) {
                throw new StepFailureError(
                  `${step.kind} failed on ${step.selector}: expected checked=${wantChecked}, got ${actualChecked}`
                );
              }
              await waitForAppSettle();
              break;
            }
            case "hover": {
              const at = await findUsableTarget(step.selector);
              await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y });
              await sleep2(100);
              await waitForAppSettle();
              break;
            }
            case "scroll": {
              if (step.selector) {
                const found = await evalJs(
                  browser,
                  `(sel) => {
                    const el = document.querySelector(sel);
                    if (!el) return false;
                    el.scrollIntoView({ block: 'center', inline: 'center' });
                    return true;
                  }`,
                  step.selector
                );
                if (!found) throw new StepFailureError(`scroll target not found: ${step.selector}`);
              } else {
                await evalJs(
                  browser,
                  `(dx, dy) => { window.scrollBy(dx, dy); }`,
                  step.x ?? 0,
                  step.y ?? 0
                );
              }
              await sleep2(60);
              await waitForAppSettle();
              break;
            }
            case "upload": {
              const resolvedFile = resolveUploadPath(step.filePath, opts, cwd);
              const doc = await cdp.send("DOM.getDocument", { depth: 1 });
              const rootNodeId = doc.root?.nodeId;
              if (!rootNodeId) throw new StepFailureError("failed to read DOM document root for upload");
              const qRes = await cdp.send("DOM.querySelector", {
                nodeId: rootNodeId,
                selector: step.selector
              });
              if (!qRes.nodeId) throw new StepFailureError(`file input not found: ${step.selector}`);
              const isFileInput = await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  return Boolean(el instanceof HTMLInputElement && el.type === 'file');
                }`,
                step.selector
              );
              if (!isFileInput) throw new StepFailureError(`element is not <input type="file">: ${step.selector}`);
              await cdp.send("DOM.setFileInputFiles", { nodeId: qRes.nodeId, files: [resolvedFile] });
              const count = await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return 0;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  return el.files ? el.files.length : 0;
                }`,
                step.selector
              );
              if (count < 1) throw new StepFailureError(`upload did not attach file to ${step.selector}`);
              await waitForAppSettle();
              break;
            }
            case "goBack": {
              const hist = await cdp.send(
                "Page.getNavigationHistory"
              );
              const idx = hist.currentIndex ?? 0;
              const prev = hist.entries?.[idx - 1];
              if (!prev) throw new StepFailureError("cannot goBack: no previous history entry");
              const decision = policy.checkUrl(prev.url);
              if (!decision.allowed) throw new PolicyBlockedError(decision.reason ?? "history URL blocked");
              await cdp.send("Page.navigateToHistoryEntry", { entryId: prev.id });
              await sleep2(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case "reload": {
              settleTracker.reset();
              await cdp.send("Page.reload", { ignoreCache: false });
              await sleep2(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case "expectText": {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `text "${step.text}"`,
                () => evalJs(
                  browser,
                  `(t) => Boolean(document.body && document.body.innerText.includes(t))`,
                  step.text
                ),
                opts.stepTimeoutMs
              );
              break;
            }
            case "expectNotText": {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `absence of text "${step.text}"`,
                () => evalJs(
                  browser,
                  `(t) => Boolean(!document.body || !document.body.innerText.includes(t))`,
                  step.text
                ),
                opts.stepTimeoutMs
              );
              break;
            }
            case "expectUrl": {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `url ${step.expected}`,
                async () => {
                  const href = await evalJs(browser, `() => window.location.href`);
                  return matchExpectedUrl(href, step.expected);
                },
                opts.stepTimeoutMs
              );
              break;
            }
            case "expectVisible": {
              await waitForAppSettle();
              await findUsableTarget(step.selector);
              break;
            }
            case "expectHidden": {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `hidden ${step.selector}`,
                () => evalJs(
                  browser,
                  `(sel) => {
                      const el = document.querySelector(sel);
                      if (!el) return true;
                      const style = window.getComputedStyle(el);
                      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return true;
                      const r = el.getBoundingClientRect();
                      return r.width === 0 || r.height === 0;
                    }`,
                  step.selector
                ),
                opts.stepTimeoutMs
              );
              break;
            }
            case "expectDisabled": {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `disabled ${step.selector}`,
                () => evalJs(
                  browser,
                  `(sel) => {
                      const el = document.querySelector(sel);
                      if (!el) return false;
                      return Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true' || (el.matches && el.matches(':disabled')));
                    }`,
                  step.selector
                ),
                opts.stepTimeoutMs
              );
              break;
            }
            case "expectValue": {
              const expected = step.envName ? process.env[step.envName] : step.value;
              if (expected === void 0) {
                throw new StepFailureError(`missing environment variable: $ENV:${step.envName}`);
              }
              await waitForAppSettle();
              await waitUntil(
                browser,
                `value on ${step.selector}`,
                async () => {
                  const actual = await evalJs(
                    browser,
                    `(sel) => {
                      const el = document.querySelector(sel);
                      return el && 'value' in el ? String(el.value ?? '') : null;
                    }`,
                    step.selector
                  );
                  return actual === expected;
                },
                opts.stepTimeoutMs
              );
              break;
            }
            case "expectCount": {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `count ${step.count} for ${step.selector}`,
                async () => {
                  const n = await evalJs(
                    browser,
                    `(sel) => document.querySelectorAll(sel).length`,
                    step.selector
                  );
                  return n === step.count;
                },
                opts.stepTimeoutMs
              );
              break;
            }
            case "assertApi": {
              await waitForAppSettle();
              const targetPath = (() => {
                try {
                  return step.url.startsWith("/") ? new URL(step.url, spec.baseUrl).pathname : new URL(step.url).pathname;
                } catch {
                  return step.url;
                }
              })();
              const matches = observedResponses.filter((r) => {
                if (r.method !== step.method) return false;
                try {
                  return new URL(r.url).pathname === targetPath;
                } catch {
                  return false;
                }
              });
              if (matches.length === 0) {
                throw new StepFailureError(`no ${step.method} request observed matching ${targetPath}`);
              }
              const latest = matches[matches.length - 1];
              if (latest.status !== step.status) {
                throw new StepFailureError(
                  `API ${step.method} ${targetPath} returned HTTP ${latest.status}, expected ${step.status}`
                );
              }
              if (step.bodyContains !== void 0) {
                const bodyRes = await cdp.send(
                  "Network.getResponseBody",
                  { requestId: latest.requestId }
                );
                const bodyText = bodyRes.base64Encoded && bodyRes.body ? Buffer.from(bodyRes.body, "base64").toString("utf8") : String(bodyRes.body ?? "");
                if (!bodyText.includes(step.bodyContains)) {
                  throw new StepFailureError(
                    `API ${step.method} ${targetPath} body did not contain "${step.bodyContains}"`
                  );
                }
              }
              break;
            }
          }
          steps.push({
            index: si,
            action: stepLabel,
            status: "PASS",
            durationMs: Date.now() - stepStart
          });
        } catch (err) {
          const msg = redactor.redactText(err instanceof Error ? err.message : String(err));
          if (err instanceof PolicyBlockedError || blockedNavReason) {
            status = "BLOCKED";
            errorMsg = redactor.redactText(blockedNavReason ?? msg);
          } else if (err instanceof CdpClosedError || browser.didExitUnexpectedly()) {
            status = "ERROR";
            errorMsg = redactor.redactText(browser.getExitReason() ?? msg);
          } else if (err instanceof BrowserLaunchError) {
            status = "ERROR";
            errorMsg = msg;
          } else {
            status = "FAIL";
            errorMsg = msg;
          }
          steps.push({
            index: si,
            action: stepLabel,
            status,
            durationMs: Date.now() - stepStart,
            error: errorMsg
          });
          if ((status === "FAIL" || status === "BLOCKED") && !browser.cdp.isClosed()) {
            try {
              const excerpt = await evalJs(
                browser,
                `() => (document.body && document.body.innerText ? document.body.innerText.slice(0, 400) : '')`
              );
              if (excerpt) failureTextExcerpt = redactor.redactText(excerpt);
            } catch {
            }
            try {
              const fShot = await cdp.send(
                "Page.captureScreenshot",
                { format: "png" },
                { timeoutMs: 5e3 }
              );
              if (fShot.data) {
                fs5.mkdirSync(opts.outDir, { recursive: true });
                failureScreenshotFile = `${flowId}-${vp}-attempt${attemptNum}-failure.png`;
                fs5.writeFileSync(path5.join(opts.outDir, failureScreenshotFile), fShot.data, "base64");
              }
            } catch {
            }
          }
          break;
        }
      }
      if (status === "PASS") {
        failedStep = void 0;
      }
      if (status === "PASS" && flow.saveSession && !browser.cdp.isClosed()) {
        const currentUrl = await evalJs(browser, `() => window.location.href`).catch(() => "");
        if (currentUrl && policy.checkUrl(currentUrl).allowed) {
          try {
            visitedOrigins.add(new URL(currentUrl).origin);
          } catch {
          }
        }
        const cookieRes = await cdp.send("Storage.getCookies");
        const originsMap = {};
        for (const origin of visitedOrigins) {
          if (!policy.isOriginAllowed(origin)) continue;
          if (currentUrl.startsWith(origin)) {
            const storage = await evalJs(
              browser,
              `() => {
                const read = (s) => {
                  const out = {};
                  for (let i = 0; i < s.length; i++) {
                    const k = s.key(i);
                    if (k === null || k.startsWith('__rishvi_qa_restored__')) continue;
                    out[k] = s.getItem(k) ?? '';
                  }
                  return out;
                };
                return { localStorage: read(window.localStorage), sessionStorage: read(window.sessionStorage) };
              }`
            );
            originsMap[origin] = storage;
          }
        }
        const filtered = filterSnapshotForPolicy(
          { cookies: cookieRes.cookies ?? [], origins: originsMap },
          policy
        );
        saveSessionSnapshot(flow.saveSession, filtered, cwd);
      }
      if (!browser.cdp.isClosed()) {
        try {
          const uiWarnings = await evalJs(
            browser,
            `() => {
              const out = [];
              if (document.documentElement && document.documentElement.scrollWidth > window.innerWidth + 1) {
                out.push('horizontal overflow');
              }
              for (const e of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
                if (!e.labels?.length && !e.ariaLabel && !e.getAttribute('aria-labelledby')) {
                  out.push('unlabeled field ' + (e.name || e.id || e.type));
                }
              }
              for (const img of document.querySelectorAll('img:not([alt])')) {
                out.push('image without alt ' + (img.getAttribute('src') || ''));
              }
              return out;
            }`
          );
          for (const w of uiWarnings ?? []) {
            addIssue({ type: "ui", severity: "warning", detail: w });
          }
        } catch {
        }
        if (!failureScreenshotFile) {
          try {
            const shot = await cdp.send("Page.captureScreenshot", { format: "png" }, { timeoutMs: 8e3 });
            if (shot.data) {
              fs5.mkdirSync(opts.outDir, { recursive: true });
              screenshotFile = `${flowId}-${vp}-attempt${attemptNum}.png`;
              fs5.writeFileSync(path5.join(opts.outDir, screenshotFile), shot.data, "base64");
            }
          } catch (err) {
            if (err instanceof CdpClosedError || err instanceof SettleTimeoutError) {
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof PolicyBlockedError) {
        status = "BLOCKED";
        errorMsg = redactor.redactText(err.message);
      } else if (err instanceof CdpError || browser.didExitUnexpectedly()) {
        status = "ERROR";
        const fallback = err instanceof Error ? err.message : String(err);
        errorMsg = redactor.redactText(browser.getExitReason() ?? fallback);
      } else {
        status = "ERROR";
        errorMsg = redactor.redactText(err instanceof Error ? err.message : String(err));
      }
    } finally {
      signal?.removeEventListener("abort", onAbort);
      await browser.close();
      activeBrowser = void 0;
    }
    const result = {
      attempt: attemptNum,
      status,
      durationMs: Date.now() - attemptStart,
      steps,
      issues
    };
    if (failedStep !== void 0) result.failedStep = failedStep;
    if (errorMsg !== void 0) result.error = errorMsg;
    if (screenshotFile !== void 0) result.screenshot = screenshotFile;
    if (failureScreenshotFile !== void 0) result.failureScreenshot = failureScreenshotFile;
    if (failureTextExcerpt !== void 0) result.failureTextExcerpt = failureTextExcerpt;
    return result;
  };
  try {
    for (let fi = 0; fi < spec.flows.length; fi++) {
      const flow = spec.flows[fi];
      const flowId = `f${String(fi + 1).padStart(2, "0")}-${slug(flow.name)}`;
      for (const vp of opts.viewports) {
        if (signal?.aborted) {
          return buildReport({
            baseUrl: spec.baseUrl,
            flows: flowResults,
            durationMs: Date.now() - startedAt,
            ...browserProduct ? { browser: browserProduct } : {},
            runLevel: { verdict: "BLOCKED", reason: "run cancelled by signal" },
            redactor
          });
        }
        const attempts = [];
        const first = await runAttempt(flow, flowId, vp, 1);
        attempts.push(first);
        let finalStatus = first.status;
        if (first.status === "FAIL" && opts.retries > 0 && !signal?.aborted) {
          for (let r = 1; r <= opts.retries; r++) {
            const retryAttempt = await runAttempt(flow, flowId, vp, r + 1);
            attempts.push(retryAttempt);
            if (retryAttempt.status === "PASS") {
              finalStatus = "FLAKY";
              break;
            }
            finalStatus = retryAttempt.status;
            if (retryAttempt.status !== "FAIL") break;
          }
        }
        const artifacts = [];
        for (const a of attempts) {
          if (a.failureScreenshot) {
            artifacts.push({
              id: `${flowId}-${vp}-attempt${a.attempt}-failure`,
              kind: "failure-screenshot",
              flow: flow.name,
              viewport: vp,
              attempt: a.attempt,
              file: a.failureScreenshot
            });
          }
          if (a.screenshot) {
            artifacts.push({
              id: `${flowId}-${vp}-attempt${a.attempt}`,
              kind: "screenshot",
              flow: flow.name,
              viewport: vp,
              attempt: a.attempt,
              file: a.screenshot
            });
          }
        }
        const allIssues = attempts.flatMap((a) => a.issues);
        const primaryFailure = attempts.find((a) => a.status !== "PASS") ?? attempts[attempts.length - 1];
        const flowResult = {
          id: `${flowId}-${vp}`,
          name: flow.name,
          viewport: vp,
          critical: flow.critical,
          status: finalStatus,
          attempts,
          issues: allIssues,
          artifacts
        };
        if (primaryFailure.failedStep !== void 0 && finalStatus !== "PASS") {
          flowResult.failedStep = primaryFailure.failedStep;
        }
        if (primaryFailure.error !== void 0 && finalStatus !== "PASS") {
          flowResult.error = primaryFailure.error;
        }
        if (primaryFailure.failureTextExcerpt !== void 0 && finalStatus !== "PASS") {
          flowResult.failureTextExcerpt = primaryFailure.failureTextExcerpt;
        }
        flowResults.push(flowResult);
      }
    }
  } finally {
    if (activeBrowser) {
      await activeBrowser.close();
    }
    for (const rel of releaseLocks) {
      rel();
    }
  }
  return buildReport({
    baseUrl: spec.baseUrl,
    flows: flowResults,
    durationMs: Date.now() - startedAt,
    ...browserProduct ? { browser: browserProduct } : {},
    redactor
  });
}

// src/cli.ts
async function main() {
  const controller = new AbortController();
  const onSignal = (sig) => {
    process.stderr.write(`BLOCKED: received ${sig}, cancelling run and cleaning up...
`);
    controller.abort();
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    const spec = loadSpecFile(opts.specPath);
    const report = await runSpec(spec, opts, { signal: controller.signal });
    const { mdPath, jsonPath } = writeReportFiles(opts.outDir, report);
    for (const f of report.flows) {
      process.stdout.write(`${f.status} ${f.viewport} ${f.name}
`);
    }
    if (report.reason) {
      process.stderr.write(`${report.verdict}: ${report.reason}
`);
    }
    process.stdout.write(`Verdict: ${report.verdict} \u2192 ${mdPath} (${jsonPath})
`);
    process.exitCode = report.exitCode;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (err instanceof ConfigError) {
      process.stderr.write(`ERROR: ${msg}
`);
      process.exitCode = 3;
    } else {
      process.stderr.write(`ERROR: ${msg}
`);
      process.exitCode = 3;
    }
  } finally {
    process.removeListener("SIGINT", onSignal);
    process.removeListener("SIGTERM", onSignal);
  }
}
void main();
