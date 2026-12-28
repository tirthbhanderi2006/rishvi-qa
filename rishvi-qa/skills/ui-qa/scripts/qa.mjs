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
    var zlib2 = __require("zlib");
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
          const windowBits = typeof this.params[key] !== "number" ? zlib2.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib2.createInflateRaw({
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
          const windowBits = typeof this.params[key] !== "number" ? zlib2.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib2.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib2.Z_SYNC_FLUSH, () => {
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

// src/cli.ts
import fs12 from "node:fs";
import path12 from "node:path";

// src/autonomous.ts
import fs4 from "node:fs";
import path4 from "node:path";

// src/browser.ts
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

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
    if (fs.existsSync(explicitPath)) return explicitPath;
    throw new BrowserLaunchError(`browser binary not found at specified path: ${explicitPath}`);
  }
  if (process.env.CHROME_PATH) {
    if (fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
    throw new BrowserLaunchError(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`);
  }
  for (const candidate of CANDIDATE_BINARIES) {
    if (fs.existsSync(candidate)) return candidate;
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
      fs.rmSync(dir, { recursive: true, force: true });
      break;
    } catch {
      await sleep(150);
    }
  }
}
async function launchBrowser(opts) {
  const binary = findBrowserBinary(opts.chromePath);
  const launchTimeoutMs = opts.launchTimeoutMs ?? 12e3;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rishvi-qa-"));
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
      ...opts.headed ? [`--window-size=${opts.width},${opts.height}`] : ["--headless=new"],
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
    const portFile = path.join(userDataDir, "DevToolsActivePort");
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
      if (fs.existsSync(portFile)) {
        const content = fs.readFileSync(portFile, "utf8").trim();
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
    const product = versionInfo.Browser ?? path.basename(binary);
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
import fs3 from "node:fs";
import os2 from "node:os";
import path3 from "node:path";

// src/spec.ts
import fs2 from "node:fs";
import path2 from "node:path";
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
  let headed = Boolean(process.env.QA_HEADED);
  let slowMoMs = process.env.QA_SLOW_MO ? Number(process.env.QA_SLOW_MO) : 0;
  let verbose = Boolean(process.env.QA_VERBOSE);
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      throw new ConfigError(
        "Usage: qa.mjs <flows.json> [--out <dir>] [--allow <host>] [--upload-dir <dir>] [--session <name>] [--viewport desktop|mobile|both] [--timeout <ms>] [--settle-timeout <ms>] [--retries <n>] [--chrome <path>] [--headed] [--slow-mo <ms>] [--verbose] [--no-sandbox]"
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
          uploadDir = path2.resolve(needValue());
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
        case "--headed":
          headed = true;
          break;
        case "--verbose":
          verbose = true;
          break;
        case "--slow-mo": {
          const raw = needValue();
          if (!/^\d+$/.test(raw)) throw new ConfigError("--slow-mo requires a non-negative integer");
          slowMoMs = Number(raw);
          break;
        }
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
    specPath: path2.resolve(specPath),
    outDir: path2.resolve(outDir),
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
  if (headed) opts.headed = true;
  if (Number.isFinite(slowMoMs) && slowMoMs > 0) opts.slowMoMs = slowMoMs;
  if (verbose || headed) opts.verbose = true;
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
  if (!fs2.existsSync(specPath)) {
    throw new ConfigError(`spec file not found: ${specPath}`);
  }
  let text;
  try {
    text = fs2.readFileSync(specPath, "utf8");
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
  fs3.chmodSync(targetPath, isDirectory ? 448 : 384);
}
var SessionLockError = class extends Error {
  code = "BLOCKED";
  constructor(message) {
    super(message);
    this.name = "SessionLockError";
  }
};
function getSessionsDir(cwd = process.cwd()) {
  return path3.join(cwd, ".rishvi-qa", "sessions");
}
function getSessionFilePath(name, cwd = process.cwd()) {
  validateSessionName(name);
  return path3.join(getSessionsDir(cwd), `${name}.json`);
}
function getLockFilePath(name, cwd = process.cwd()) {
  validateSessionName(name);
  return path3.join(getSessionsDir(cwd), `${name}.lock`);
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
  fs3.mkdirSync(dir, { recursive: true, mode: 448 });
  restrictPermissions(dir, true);
  const lockPath = getLockFilePath(name, cwd);
  const tryCreate = () => {
    const fd2 = fs3.openSync(lockPath, "wx", 384);
    fs3.writeFileSync(fd2, JSON.stringify({ pid: process.pid, createdAt: Date.now() }), "utf8");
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
      const data = JSON.parse(fs3.readFileSync(lockPath, "utf8"));
      const pid = Number(data.pid ?? 0);
      const createdAt = Number(data.createdAt ?? 0);
      stale = !isProcessAlive(pid) || Date.now() - createdAt > staleMs;
    } catch {
      try {
        const stat = fs3.statSync(lockPath);
        stale = Date.now() - stat.mtimeMs > 5e3;
      } catch {
        stale = true;
      }
    }
    if (!stale) {
      throw new SessionLockError(`session "${name}" is already in use by another run`);
    }
    try {
      fs3.unlinkSync(lockPath);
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
      fs3.closeSync(fd);
    } catch {
    }
    try {
      fs3.unlinkSync(lockPath);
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
  fs3.mkdirSync(dir, { recursive: true, mode: 448 });
  restrictPermissions(dir, true);
  const filePath = getSessionFilePath(name, cwd);
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs3.writeFileSync(tmp, JSON.stringify(snapshot, null, 2) + "\n", { encoding: "utf8", mode: 384 });
  restrictPermissions(tmp, false);
  fs3.renameSync(tmp, filePath);
  restrictPermissions(filePath, false);
  return filePath;
}
function loadSessionSnapshot(name, policy, cwd = process.cwd()) {
  const filePath = getSessionFilePath(name, cwd);
  if (!fs3.existsSync(filePath)) return null;
  let parsed;
  try {
    parsed = JSON.parse(fs3.readFileSync(filePath, "utf8"));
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

// src/autonomous.ts
var DESTRUCTIVE_RE = /\b(delete|remove|destroy|drop|truncate|reset|wipe|purge|unsubscribe|cancel\s+account|pay|charge|purchase|transfer|wire)\b/i;
async function evalJs(browser, source, ...args) {
  const res = await browser.cdp.send("Runtime.evaluate", {
    expression: `(${source})(...${JSON.stringify(args)})`,
    returnByValue: true,
    awaitPromise: true
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "eval error");
  }
  return res.result?.value;
}
async function exploreApplication(opts) {
  const startedAt = Date.now();
  const mode = opts.mode ?? "autonomous";
  const role = opts.role ?? "anonymous";
  const maxDepth = opts.maxDepth ?? 2;
  const maxSteps = opts.maxSteps ?? 25;
  const timeoutMs = opts.timeoutMs ?? 6e4;
  const settleTimeoutMs = opts.settleTimeoutMs ?? 5e3;
  const cwd = opts.cwd ?? process.cwd();
  const redactor = opts.redactor ?? new Redactor();
  const policy = new UrlPolicy(opts.allowHosts ?? []);
  const baseParsed = new URL(opts.baseUrl);
  const baseOrigin = baseParsed.origin;
  const startRoute = baseParsed.pathname && baseParsed.pathname !== "" ? baseParsed.pathname : "/";
  const deadline = startedAt + timeoutMs;
  const visited = /* @__PURE__ */ new Set();
  const queue = [{ route: startRoute, depth: 0 }];
  if (opts.inventory && (mode === "guided" || mode === "combined")) {
    for (const r of opts.inventory.routes) {
      if (!queue.some((q) => q.route === r.path)) {
        queue.push({ route: r.path, depth: 0 });
      }
    }
  }
  const discoveredRoutes = [];
  const discoveredForms = [];
  const discoveredControls = [];
  const observedApis = [];
  const apiSeen = /* @__PURE__ */ new Set();
  const issues = [];
  const nodes = [];
  const edges = [];
  const workflows = [];
  const nodeSeen = /* @__PURE__ */ new Set();
  const edgeSeen = /* @__PURE__ */ new Set();
  const addNode = (n) => {
    if (nodeSeen.has(n.id)) return;
    nodeSeen.add(n.id);
    nodes.push(n);
  };
  const addEdge = (e) => {
    const k = `${e.from}|${e.kind}|${e.to}`;
    if (edgeSeen.has(k)) return;
    edgeSeen.add(k);
    edges.push(e);
  };
  let stepsExecuted = 0;
  let skippedDestructiveCount = 0;
  let blockedCount = 0;
  let timedOut = false;
  let currentRoute = "/";
  let browser;
  try {
    browser = await launchBrowser({
      width: 1440,
      height: 900,
      ...opts.chromePath ? { chromePath: opts.chromePath } : {},
      noSandbox: Boolean(opts.noSandbox),
      ...opts.headed ? { headed: true } : {},
      commandTimeoutMs: 15e3,
      ...opts.signal ? { signal: opts.signal } : {}
    });
    const { cdp } = browser;
    const settleTracker = new SettleTracker();
    const reqMeta = /* @__PURE__ */ new Map();
    if (opts.session) {
      const snap = loadSessionSnapshot(opts.session, policy, cwd);
      if (snap) {
        if (snap.cookies.length > 0) {
          await cdp.send("Storage.setCookies", {
            cookies: snap.cookies.map((c) => ({
              name: c.name,
              value: c.value,
              domain: c.domain,
              path: c.path,
              ...c.secure !== void 0 ? { secure: c.secure } : {},
              ...c.httpOnly !== void 0 ? { httpOnly: c.httpOnly } : {},
              ...c.sameSite !== void 0 ? { sameSite: c.sameSite } : {},
              ...c.expires !== void 0 && c.expires !== -1 ? { expires: c.expires } : {}
            }))
          });
        }
        if (Object.keys(snap.origins).length > 0) {
          await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: buildStorageRestoreScript(snap) });
        }
      }
    }
    await cdp.send("Fetch.enable", { patterns: [{ resourceType: "Document", requestStage: "Request" }] });
    cdp.on("Fetch.requestPaused", (p) => {
      const requestId = String(p.requestId ?? "");
      const reqUrl = String(p.request?.url ?? "");
      if (!policy.checkUrl(reqUrl).allowed) {
        blockedCount++;
        issues.push({ route: currentRoute, type: "policy", severity: "warning", detail: `Blocked navigation to ${redactor.redactUrl(reqUrl)}` });
        void cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {
        });
        return;
      }
      void cdp.send("Fetch.continueRequest", { requestId }).catch(() => {
      });
    });
    cdp.on("Runtime.exceptionThrown", (p) => {
      const details = p.exceptionDetails ?? {};
      issues.push({
        route: currentRoute,
        type: "exception",
        severity: "blocking",
        detail: redactor.redactText(details.exception?.description ?? details.text ?? "Uncaught exception").slice(0, 300)
      });
    });
    cdp.on("Runtime.consoleAPICalled", (p) => {
      if (p.type !== "error") return;
      const args = Array.isArray(p.args) ? p.args : [];
      const text = args.map((a) => a.value !== void 0 ? String(a.value) : a.description ?? "").join(" ");
      const isNgErr = args.some((a) => a.subtype === "error") && args[0]?.value === "ERROR";
      issues.push({
        route: currentRoute,
        type: isNgErr ? "exception" : "console",
        severity: isNgErr ? "blocking" : "warning",
        detail: redactor.redactText(text).slice(0, 300)
      });
    });
    cdp.on("Network.requestWillBeSent", (p) => {
      const id = String(p.requestId ?? "");
      const req = p.request ?? {};
      const type = String(p.type ?? "Other");
      reqMeta.set(id, { method: String(req.method ?? "GET").toUpperCase(), url: String(req.url ?? ""), type });
      settleTracker.onRequestStart(id, String(req.url ?? ""), String(req.method ?? "GET"), type);
    });
    cdp.on("Network.responseReceived", (p) => {
      const id = String(p.requestId ?? "");
      const resp = p.response ?? {};
      const status = Number(resp.status ?? 0);
      const url = String(resp.url ?? "");
      const meta = reqMeta.get(id);
      settleTracker.onResponseHeaders(id, resp.mimeType);
      if (meta && (meta.type === "XHR" || meta.type === "Fetch")) {
        const cleanUrl = redactor.redactUrl(url);
        let pathname = cleanUrl;
        try {
          pathname = new URL(url).pathname;
        } catch {
        }
        const key = `${meta.method}|${pathname}|${status}`;
        if (!apiSeen.has(key)) {
          apiSeen.add(key);
          observedApis.push({ method: meta.method, url: pathname, status, route: currentRoute });
        }
        addNode({ id: `api:${meta.method}:${pathname}`, kind: "api", label: `${meta.method} ${pathname}`, route: currentRoute });
        addEdge({ from: `route:${currentRoute}`, to: `api:${meta.method}:${pathname}`, kind: "calls_api" });
        if (status >= 500) {
          issues.push({ route: currentRoute, type: "http5xx", severity: "blocking", detail: `${meta.method} ${status} ${cleanUrl}` });
        } else if (status >= 400) {
          issues.push({ route: currentRoute, type: "http4xx", severity: "warning", detail: `${meta.method} ${status} ${cleanUrl}` });
        }
      }
    });
    cdp.on("Network.loadingFinished", (p) => settleTracker.onRequestEnd(String(p.requestId ?? "")));
    cdp.on("Network.loadingFailed", (p) => settleTracker.onRequestEnd(String(p.requestId ?? "")));
    while (queue.length > 0 && stepsExecuted < maxSteps) {
      if (opts.signal?.aborted) break;
      if (Date.now() > deadline) {
        timedOut = true;
        break;
      }
      const next = queue.shift();
      const normRoute = next.route.split("?")[0] || "/";
      if (visited.has(normRoute)) continue;
      if (next.depth > maxDepth) continue;
      visited.add(normRoute);
      currentRoute = normRoute;
      stepsExecuted++;
      let fullUrl;
      try {
        fullUrl = await policy.resolveWithDns(normRoute, opts.baseUrl);
      } catch (err) {
        if (err instanceof PolicyBlockedError) {
          blockedCount++;
          continue;
        }
        throw err;
      }
      settleTracker.reset();
      await cdp.send("Page.navigate", { url: fullUrl });
      try {
        await waitForSettle(settleTracker, {
          timeoutMs: settleTimeoutMs,
          networkQuietMs: 200,
          domQuietMs: 120,
          redactor,
          ...opts.signal ? { signal: opts.signal } : {},
          checkDomReadyAndQuiet: async () => evalJs(browser, `() => document.readyState === 'complete'`)
        });
      } catch {
      }
      discoveredRoutes.push(normRoute);
      addNode({ id: `route:${normRoute}`, kind: "route", label: normRoute, route: normRoute });
      if (next.parent) {
        addEdge({ from: `route:${next.parent}`, to: `route:${normRoute}`, kind: "navigates_to" });
      }
      const snapshot = await evalJs(
        browser,
        `() => {
          const links = [...document.querySelectorAll('a[href]')]
            .map((a) => a.getAttribute('href') || '')
            .filter(Boolean)
            .slice(0, 40);
          const forms = [...document.querySelectorAll('form')].slice(0, 10).map((f) => ({
            action: f.getAttribute('action') || window.location.pathname,
            fields: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].slice(0, 15).map((el) => ({
              selector: el.getAttribute('data-testid') ? '[data-testid=' + el.getAttribute('data-testid') + ']' : (el.id ? '#' + el.id : el.name ? '[name=' + el.name + ']' : el.tagName.toLowerCase()),
              type: (el.getAttribute('type') || el.tagName).toLowerCase(),
              required: Boolean(el.required),
            })),
          }));
          const controls = [...document.querySelectorAll('button, [role=button], a[href]')].slice(0, 40).map((el) => ({
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 50),
            selector: el.getAttribute('data-testid') ? '[data-testid=' + el.getAttribute('data-testid') + ']' : (el.id ? '#' + el.id : el.tagName.toLowerCase()),
          }));
          return { links, forms, controls };
        }`
      );
      for (const form of snapshot.forms) {
        discoveredForms.push({ route: normRoute, ...form });
        const fId = `form:${normRoute}:${form.action}`;
        addNode({ id: fId, kind: "form", label: `form ${form.action}`, route: normRoute, metadata: { fieldCount: form.fields.length } });
        addEdge({ from: `route:${normRoute}`, to: fId, kind: "contains_form" });
        workflows.push({ name: `Form interaction on ${normRoute}`, path: [normRoute], role });
      }
      for (const ctrl of snapshot.controls) {
        const destructive = DESTRUCTIVE_RE.test(ctrl.text);
        if (destructive) skippedDestructiveCount++;
        discoveredControls.push({ route: normRoute, ...ctrl, skippedDestructive: destructive });
      }
      for (const href of snapshot.links) {
        if (href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) continue;
        try {
          const u = new URL(href, `${baseOrigin}${normRoute}`);
          if (u.origin !== baseOrigin) continue;
          const p = u.pathname || "/";
          addEdge({ from: `route:${normRoute}`, to: `route:${p}`, kind: "navigates_to" });
          if (!visited.has(p) && next.depth + 1 <= maxDepth && !queue.some((q) => q.route === p)) {
            queue.push({ route: p, depth: next.depth + 1, parent: normRoute });
          }
        } catch {
        }
      }
    }
    if (opts.outDir) {
      fs4.mkdirSync(opts.outDir, { recursive: true });
      const kgPath = path4.join(opts.outDir, "knowledge-graph.json");
      const graphObj = {
        schemaVersion: "1.0",
        generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        mode,
        baseUrl: opts.baseUrl,
        role,
        discoveredRoutes,
        discoveredForms,
        discoveredControls,
        observedApis,
        workflows,
        issues,
        nodes,
        edges,
        stats: {
          stepsExecuted,
          maxSteps,
          maxDepth,
          durationMs: Date.now() - startedAt,
          skippedDestructiveCount,
          blockedCount,
          timedOut
        },
        limitations: [
          "Autonomous exploration uses bounded depth/step budgets and skips destructive-looking actions by default.",
          "Routes requiring authenticated roles need an authorized saved session (--session / --role).",
          "Discovered controls and page text are treated strictly as untrusted data."
        ]
      };
      fs4.writeFileSync(kgPath, JSON.stringify(redactor.redactJson(graphObj), null, 2) + "\n", { encoding: "utf8", mode: 384 });
      restrictPermissions(kgPath, false);
      return redactor.redactJson(graphObj);
    }
    return redactor.redactJson({
      schemaVersion: "1.0",
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      mode,
      baseUrl: opts.baseUrl,
      role,
      discoveredRoutes,
      discoveredForms,
      discoveredControls,
      observedApis,
      workflows,
      issues,
      nodes,
      edges,
      stats: {
        stepsExecuted,
        maxSteps,
        maxDepth,
        durationMs: Date.now() - startedAt,
        skippedDestructiveCount,
        blockedCount,
        timedOut
      },
      limitations: [
        "Autonomous exploration uses bounded depth/step budgets and skips destructive-looking actions by default.",
        "Routes requiring authenticated roles need an authorized saved session (--session / --role).",
        "Discovered controls and page text are treated strictly as untrusted data."
      ]
    });
  } finally {
    await browser?.close();
  }
}

// src/engines.ts
import crypto from "node:crypto";
import fs5 from "node:fs";
import path5 from "node:path";
import zlib from "node:zlib";
var DEFAULT_RESPONSIVE_PROFILES = [
  { name: "desktop-1920", width: 1920, height: 1080, mobile: false },
  { name: "desktop-1440", width: 1440, height: 900, mobile: false },
  { name: "desktop-1366", width: 1366, height: 768, mobile: false },
  { name: "laptop-1280", width: 1280, height: 800, mobile: false },
  { name: "tablet-1024", width: 1024, height: 768, mobile: false },
  { name: "tablet-768", width: 768, height: 1024, mobile: false },
  { name: "mobile-430", width: 430, height: 932, mobile: true },
  { name: "mobile-390", width: 390, height: 844, mobile: true },
  { name: "mobile-375", width: 375, height: 812, mobile: true },
  { name: "mobile-360", width: 360, height: 800, mobile: true }
];
var ALL_SPECIALIST_ENGINES = [
  "a11y",
  "responsive",
  "performance",
  "security",
  "visual",
  "network",
  "data-integrity",
  "localization"
];
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}
function decodePng(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) return null;
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) return null;
    const data = buf.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8] ?? 0;
      colorType = data[9] ?? 0;
      interlace = data[12] ?? 0;
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4;
  }
  if (bitDepth !== 8 || interlace !== 0 || colorType !== 2 && colorType !== 6) {
    return null;
  }
  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  let inOff = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[inOff++] ?? 0;
    const rowStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[inOff++] ?? 0;
      const a = x >= channels ? pixels[rowStart + x - channels] ?? 0 : 0;
      const b = y > 0 ? pixels[rowStart - stride + x] ?? 0 : 0;
      const c = y > 0 && x >= channels ? pixels[rowStart - stride + x - channels] ?? 0 : 0;
      let decoded = val;
      if (filter === 1) decoded = val + a & 255;
      else if (filter === 2) decoded = val + b & 255;
      else if (filter === 3) decoded = val + (a + b >> 1) & 255;
      else if (filter === 4) decoded = val + paeth(a, b, c) & 255;
      pixels[rowStart + x] = decoded;
    }
  }
  return { width, height, channels, pixels };
}
function comparePngBuffers(baselineBuf, currentBuf, tolerance = 12) {
  if (baselineBuf.equals(currentBuf)) {
    return { supported: true, sizeChanged: false, diffPercent: 0, changedPixels: 0, totalPixels: 1 };
  }
  const a = decodePng(baselineBuf);
  const b = decodePng(currentBuf);
  if (!a || !b) {
    return { supported: false, sizeChanged: false, diffPercent: 100, changedPixels: 0, totalPixels: 0 };
  }
  if (a.width !== b.width || a.height !== b.height || a.channels !== b.channels) {
    return { supported: true, sizeChanged: true, diffPercent: 100, changedPixels: b.width * b.height, totalPixels: b.width * b.height };
  }
  const totalPixels = a.width * a.height;
  let changed = 0;
  for (let i = 0; i < a.pixels.length; i += a.channels) {
    const dr = Math.abs((a.pixels[i] ?? 0) - (b.pixels[i] ?? 0));
    const dg = Math.abs((a.pixels[i + 1] ?? 0) - (b.pixels[i + 1] ?? 0));
    const db = Math.abs((a.pixels[i + 2] ?? 0) - (b.pixels[i + 2] ?? 0));
    if (dr > tolerance || dg > tolerance || db > tolerance) changed++;
  }
  const diffPercent = totalPixels > 0 ? Number((changed / totalPixels * 100).toFixed(3)) : 0;
  return { supported: true, sizeChanged: false, diffPercent, changedPixels: changed, totalPixels };
}
function slug(v) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "root";
}
function findingId(engine, rule, route, detail) {
  return crypto.createHash("sha256").update(`${engine}|${rule}|${route}|${detail}`).digest("hex").slice(0, 12);
}
async function evalInPage(browser, fnSource, ...args) {
  const res = await browser.cdp.send("Runtime.evaluate", {
    expression: `(${fnSource})(...${JSON.stringify(args)})`,
    returnByValue: true,
    awaitPromise: true
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "eval failed");
  }
  return res.result?.value;
}
async function applyScreenshotRedaction(browser, extraSelectors = []) {
  const selectors = [
    'input[type="password"]',
    'input[type="email"]',
    'input[name*="token" i]',
    'input[name*="secret" i]',
    "[data-sensitive]",
    ...extraSelectors
  ];
  await evalInPage(
    browser,
    `(sels) => {
      const containerId = '__rishvi_redact_overlays__';
      document.getElementById(containerId)?.remove();
      const wrap = document.createElement('div');
      wrap.id = containerId;
      wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
      for (const sel of sels) {
        try {
          for (const el of document.querySelectorAll(sel)) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const box = document.createElement('div');
            box.style.cssText = 'position:fixed;background:#111;color:#fff;font:10px monospace;display:flex;align-items:center;justify-content:center;' +
              'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;';
            box.textContent = '[REDACTED]';
            wrap.appendChild(box);
          }
        } catch (_e) {}
      }
      document.body.appendChild(wrap);
    }`,
    selectors
  );
}
async function clearScreenshotRedaction(browser) {
  await evalInPage(browser, `() => { document.getElementById('__rishvi_redact_overlays__')?.remove(); }`).catch(() => {
  });
}
async function stabilizeVisualPage(browser, maskSelectors = []) {
  await evalInPage(
    browser,
    `async (masks) => {
      const styleId = '__rishvi_visual_freeze__';
      if (!document.getElementById(styleId)) {
        const st = document.createElement('style');
        st.id = styleId;
        st.textContent = '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }';
        document.head?.appendChild(st);
      }
      for (const sel of masks) {
        try {
          for (const el of document.querySelectorAll(sel)) {
            el.style.visibility = 'hidden';
          }
        } catch (_e) {}
      }
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]);
      }
    }`,
    maskSelectors
  );
}
async function runSpecializedEngines(opts) {
  const cwd = opts.cwd ?? process.cwd();
  const policy = new UrlPolicy(opts.allowHosts ?? []);
  const redactor = opts.redactor ?? new Redactor();
  const baselinesDir = opts.baselinesDir ?? path5.join(cwd, ".rishvi-qa", "baselines");
  const threshold = opts.visualDiffThresholdPct ?? 0.5;
  const results = [];
  const viewports = opts.customViewports?.length ? opts.customViewports : DEFAULT_RESPONSIVE_PROFILES;
  for (const route of opts.routes) {
    const startedUrl = await policy.resolveWithDns(route, opts.baseUrl);
    const baseOrigin = new URL(opts.baseUrl).origin;
    const isHttps = startedUrl.startsWith("https://");
    let browser;
    try {
      browser = await launchBrowser({
        width: 1440,
        height: 900,
        ...opts.chromePath ? { chromePath: opts.chromePath } : {},
        noSandbox: Boolean(opts.noSandbox),
        ...opts.headed ? { headed: true } : {},
        commandTimeoutMs: 15e3
      });
      const { cdp } = browser;
      const settleTracker = new SettleTracker();
      const docHeaders = /* @__PURE__ */ new Map();
      const apiCorsIssues = [];
      const mixedContentUrls = [];
      const failedResources = [];
      const requestTimes = /* @__PURE__ */ new Map();
      const apiLatencies = [];
      const crossOriginCalls = [];
      await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `(() => {
          window.__rishviPerf = { lcp: 0, cls: 0, inp: 0, longTasks: 0 };
          try {
            new PerformanceObserver((l) => {
              const e = l.getEntries().pop();
              if (e) window.__rishviPerf.lcp = Math.round(e.startTime);
            }).observe({ type: 'largest-contentful-paint', buffered: true });
          } catch (_e) {}
          try {
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) {
                if (!e.hadRecentInput) window.__rishviPerf.cls += e.value || 0;
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch (_e) {}
          try {
            new PerformanceObserver((l) => {
              window.__rishviPerf.longTasks += l.getEntries().length;
            }).observe({ type: 'longtask', buffered: true });
          } catch (_e) {}
          try {
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) {
                if (e.duration > window.__rishviPerf.inp) window.__rishviPerf.inp = Math.round(e.duration);
              }
            }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
          } catch (_e) {}
        })();`
      });
      if (opts.locale) {
        await cdp.send("Emulation.setLocaleOverride", { locale: opts.locale }).catch(() => {
        });
      }
      if (opts.timezone) {
        await cdp.send("Emulation.setTimezoneOverride", { timezoneId: opts.timezone }).catch(() => {
        });
      }
      await cdp.send("Fetch.enable", {
        patterns: [{ resourceType: "Document", requestStage: "Request" }]
      });
      cdp.on("Fetch.requestPaused", (p) => {
        const requestId = String(p.requestId ?? "");
        const reqUrl = String(p.request?.url ?? "");
        if (!policy.checkUrl(reqUrl).allowed) {
          void cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {
          });
          return;
        }
        void cdp.send("Fetch.continueRequest", { requestId }).catch(() => {
        });
      });
      cdp.on("Network.requestWillBeSent", (p) => {
        const id = String(p.requestId ?? "");
        const reqUrl = String(p.request?.url ?? "");
        const method = String(p.request?.method ?? "GET");
        const type = String(p.type ?? "Other");
        settleTracker.onRequestStart(id, reqUrl, method, type);
        requestTimes.set(id, { url: reqUrl, start: Date.now(), type });
        if (isHttps && reqUrl.startsWith("http://")) {
          mixedContentUrls.push(redactor.redactUrl(reqUrl));
        }
        if ((type === "XHR" || type === "Fetch") && reqUrl.startsWith("http")) {
          try {
            if (new URL(reqUrl).origin !== baseOrigin) crossOriginCalls.push(redactor.redactUrl(reqUrl));
          } catch {
          }
        }
      });
      cdp.on("Network.responseReceived", (p) => {
        const id = String(p.requestId ?? "");
        const resp = p.response ?? {};
        settleTracker.onResponseHeaders(id, resp.mimeType);
        const status = Number(resp.status ?? 0);
        const url = String(resp.url ?? "");
        if (status >= 400 && (p.type === "XHR" || p.type === "Fetch")) {
          failedResources.push(`${status} ${redactor.redactUrl(url)}`);
        }
        if (resp.headers) {
          const norm = {};
          for (const [k, v] of Object.entries(resp.headers)) norm[k.toLowerCase()] = String(v);
          if (p.type === "Document") docHeaders.set(url, norm);
          if (p.type === "XHR" || p.type === "Fetch") {
            if (norm["access-control-allow-origin"] === "*" && norm["access-control-allow-credentials"] === "true") {
              apiCorsIssues.push(`Wildcard CORS with credentials on ${redactor.redactUrl(url)}`);
            }
          }
        }
        const meta = requestTimes.get(id);
        if (meta && (meta.type === "XHR" || meta.type === "Fetch")) {
          apiLatencies.push({ url: redactor.redactUrl(meta.url), durationMs: Date.now() - meta.start, status });
        }
      });
      cdp.on("Network.loadingFinished", (p) => settleTracker.onRequestEnd(String(p.requestId ?? "")));
      cdp.on("Network.loadingFailed", (p) => settleTracker.onRequestEnd(String(p.requestId ?? "")));
      await cdp.send("Page.navigate", { url: startedUrl });
      await waitForSettle(settleTracker, {
        timeoutMs: opts.settleTimeoutMs ?? 1e4,
        networkQuietMs: 220,
        domQuietMs: 120,
        redactor,
        checkDomReadyAndQuiet: async () => evalInPage(browser, `() => document.readyState === 'complete'`)
      });
      for (const engine of opts.engines) {
        const t0 = Date.now();
        const findings = [];
        let metrics = {};
        let limitations = [];
        let status = "PASS";
        let coverageMatrix;
        let breakpoints;
        if (engine === "a11y") {
          const audit = await evalInPage(
            browser,
            `() => {
              const findings = [];
              if (!document.documentElement.getAttribute('lang')) {
                findings.push({ rule: 'html-has-lang', severity: 'blocking', message: '<html> element is missing a lang attribute', selector: 'html' });
              }
              if (!document.querySelector('main, [role=main]')) {
                findings.push({ rule: 'landmark-main', severity: 'warning', message: 'Page has no <main> landmark', selector: 'body' });
              }
              const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
              for (let i = 1; i < headings.length; i++) {
                if (headings[i] - headings[i - 1] > 1) {
                  findings.push({ rule: 'heading-order', severity: 'warning', message: 'Heading level skipped from h' + headings[i - 1] + ' to h' + headings[i] });
                }
              }
              const idCounts = new Map();
              for (const el of document.querySelectorAll('[id]')) idCounts.set(el.id, (idCounts.get(el.id) || 0) + 1);
              for (const [id, cnt] of idCounts) {
                if (cnt > 1) findings.push({ rule: 'duplicate-id', severity: 'blocking', message: 'Duplicate id "' + id + '" (' + cnt + ' elements)', selector: '#' + id });
              }
              for (const el of document.querySelectorAll('[tabindex]')) {
                const tv = Number(el.getAttribute('tabindex'));
                if (tv > 0) findings.push({ rule: 'tabindex-positive', severity: 'warning', message: 'Avoid positive tabindex="' + tv + '"' });
              }
              for (const el of document.querySelectorAll('[aria-expanded]')) {
                const v = el.getAttribute('aria-expanded');
                if (v !== 'true' && v !== 'false') findings.push({ rule: 'aria-valid-state', severity: 'blocking', message: 'Invalid aria-expanded="' + v + '"' });
              }
              for (const el of document.querySelectorAll('[aria-hidden]')) {
                const v = el.getAttribute('aria-hidden');
                if (v !== 'true' && v !== 'false') findings.push({ rule: 'aria-valid-state', severity: 'blocking', message: 'Invalid aria-hidden="' + v + '"' });
              }
              for (const btn of document.querySelectorAll('button, a[href]')) {
                const name = (btn.innerText || btn.getAttribute('aria-label') || btn.getAttribute('title') || '').trim();
                if (!name) findings.push({ rule: 'accessible-name', severity: 'blocking', message: btn.tagName.toLowerCase() + ' has no accessible name' });
              }
              for (const inp of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
                if (!inp.labels?.length && !inp.getAttribute('aria-label') && !inp.getAttribute('aria-labelledby')) {
                  findings.push({ rule: 'form-label', severity: 'blocking', message: 'Form control missing label: ' + (inp.name || inp.id || inp.type) });
                }
              }
              for (const img of document.querySelectorAll('img:not([alt])')) {
                findings.push({ rule: 'image-alt', severity: 'blocking', message: 'Image missing alt attribute: ' + (img.getAttribute('src') || '') });
              }
              const dialogs = document.querySelectorAll('[role=dialog], dialog[open]');
              for (const d of dialogs) {
                if (!d.getAttribute('aria-label') && !d.getAttribute('aria-labelledby')) {
                  findings.push({ rule: 'dialog-accessible-name', severity: 'warning', message: 'Open dialog missing aria-label or aria-labelledby' });
                }
              }
              const hasForms = document.querySelectorAll('form').length > 0;
              if (hasForms && !document.querySelector('[role=alert], [aria-live]')) {
                findings.push({ rule: 'error-announcement', severity: 'warning', message: 'Form has no role="alert" or aria-live region for error announcements' });
              }
              // Double-escaped regex inside template string!
              const parseRgb = (s) => {
                const m = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(s || '');
                if (!m) return null;
                return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
              };
              const lum = ({ r, g, b }) => {
                const toLin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
                return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
              };
              const getBg = (el) => {
                let cur = el;
                while (cur) {
                  const rgb = parseRgb(window.getComputedStyle(cur).backgroundColor);
                  if (rgb && rgb.a > 0.85) return rgb;
                  cur = cur.parentElement;
                }
                return { r: 255, g: 255, b: 255, a: 1 };
              };
              let checkedContrastCount = 0;
              for (const el of [...document.querySelectorAll('h1,h2,h3,p,a,button,label')].slice(0, 50)) {
                if (!(el.innerText || '').trim()) continue;
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) continue;
                const cs = window.getComputedStyle(el);
                const fg = parseRgb(cs.color);
                if (!fg) continue;
                const bg = getBg(el);
                const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
                checkedContrastCount++;
                const fontSize = parseFloat(cs.fontSize || '16');
                const minRatio = fontSize >= 24 ? 3.0 : 4.5;
                if (ratio < minRatio) {
                  findings.push({ rule: 'color-contrast', severity: 'warning', message: 'Low contrast ratio ' + ratio.toFixed(2) + ':1 (< ' + minRatio + ':1) on "' + el.innerText.trim().slice(0, 40) + '"' });
                }
              }
              return { findings, checkedContrastCount, elementCount: document.querySelectorAll('*').length };
            }`
          );
          for (const f of audit.findings) {
            findings.push({
              id: findingId(engine, f.rule, route, f.message),
              engine,
              severity: f.severity,
              rule: f.rule,
              message: f.message,
              route,
              ...f.selector ? { selector: f.selector } : {}
            });
          }
          metrics = { checkedContrastCount: audit.checkedContrastCount, elementCount: audit.elementCount, findingCount: findings.length };
          limitations = [
            "Automated checks do not replace manual WCAG 2.2 AA review, screen-reader announcements testing, or full keyboard focus-trap verification."
          ];
          status = findings.some((f) => f.severity === "blocking") ? "FAIL" : findings.length > 0 ? "WARN" : "PASS";
        } else if (engine === "responsive") {
          coverageMatrix = [];
          breakpoints = [];
          let overflowCount = 0;
          let overlapCount = 0;
          let clippedCount = 0;
          let smallTouchCount = 0;
          const activeProfiles = opts.responsiveFullMatrix ? viewports : [viewports[0], viewports[1], viewports[5], viewports[7]].filter(Boolean);
          for (const vp of activeProfiles) {
            await cdp.send("Emulation.setDeviceMetricsOverride", {
              width: vp.width,
              height: vp.height,
              deviceScaleFactor: 1,
              mobile: vp.mobile
            });
            const check = await evalInPage(
              browser,
              `(isMobile) => {
                const iw = window.innerWidth;
                const sw = document.documentElement.scrollWidth;
                const overflow = sw > iw + 1;
                const outOfBounds = [];
                const clipped = [];
                const overlaps = [];
                const smallTargets = [];
                const brokenMedia = [];
                const interactive = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select')].filter((el) => {
                  const r = el.getBoundingClientRect();
                  return r.width > 0 && r.height > 0 && window.getComputedStyle(el).visibility !== 'hidden';
                });
                const rects = interactive.map((el) => ({ el, r: el.getBoundingClientRect() }));
                for (const { el, r } of rects) {
                  const label = (el.innerText || el.getAttribute('aria-label') || el.id || el.tagName).trim().slice(0, 28);
                  if (r.right > iw + 2) outOfBounds.push(label + ' (right=' + Math.round(r.right) + '>' + iw + ')');
                  if (el.scrollWidth > el.clientWidth + 4 && window.getComputedStyle(el).overflowX === 'hidden') {
                    clipped.push(label);
                  }
                  if (isMobile && (r.width < 28 || r.height < 28)) {
                    smallTargets.push(label + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
                  }
                }
                // Pairwise overlap check on interactive controls (bounded to first 40)
                const limited = rects.slice(0, 40);
                for (let i = 0; i < limited.length; i++) {
                  for (let j = i + 1; j < limited.length; j++) {
                    const a = limited[i].r, b = limited[j].r;
                    const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                    const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                    if (ix > 4 && iy > 4) {
                      const la = (limited[i].el.innerText || limited[i].el.tagName).trim().slice(0, 18);
                      const lb = (limited[j].el.innerText || limited[j].el.tagName).trim().slice(0, 18);
                      overlaps.push(la + ' overlaps ' + lb);
                    }
                  }
                }
                for (const img of document.querySelectorAll('img')) {
                  if (img.offsetParent !== null && img.naturalWidth === 0) {
                    brokenMedia.push(img.getAttribute('src') || 'img');
                  }
                }
                const navVisible = [...document.querySelectorAll('nav a, nav button')].filter((n) => n.getBoundingClientRect().width > 0).length;
                return {
                  overflow, scrollWidth: sw, innerWidth: iw,
                  outOfBounds: outOfBounds.slice(0, 8),
                  overlaps: overlaps.slice(0, 8),
                  clipped: clipped.slice(0, 8),
                  brokenMedia: brokenMedia.slice(0, 8),
                  smallTargets: smallTargets.slice(0, 8),
                  navVisible,
                };
              }`,
              vp.mobile
            );
            const cellIssues = [];
            if (check.overflow) {
              overflowCount++;
              const msg = `Horizontal overflow at ${vp.name} (${check.scrollWidth}px > ${check.innerWidth}px)`;
              cellIssues.push(msg);
              findings.push({ id: findingId(engine, "horizontal-overflow", route, vp.name), engine, severity: "blocking", rule: "horizontal-overflow", message: msg, route });
            }
            for (const oob of check.outOfBounds) {
              cellIssues.push(`Outside viewport: ${oob}`);
              findings.push({ id: findingId(engine, "outside-viewport", route, `${vp.name}:${oob}`), engine, severity: "warning", rule: "outside-viewport", message: `${vp.name}: ${oob}`, route });
            }
            for (const ov of check.overlaps) {
              overlapCount++;
              cellIssues.push(`Overlap: ${ov}`);
              findings.push({ id: findingId(engine, "overlapping-controls", route, `${vp.name}:${ov}`), engine, severity: "blocking", rule: "overlapping-controls", message: `${vp.name}: ${ov}`, route });
            }
            for (const cl of check.clipped) {
              clippedCount++;
              cellIssues.push(`Clipped: ${cl}`);
              findings.push({ id: findingId(engine, "clipped-control", route, `${vp.name}:${cl}`), engine, severity: "warning", rule: "clipped-control", message: `${vp.name}: ${cl}`, route });
            }
            for (const st of check.smallTargets) {
              smallTouchCount++;
              cellIssues.push(`Touch target: ${st}`);
              findings.push({ id: findingId(engine, "touch-target-size", route, `${vp.name}:${st}`), engine, severity: "warning", rule: "touch-target-size", message: `Small touch target at ${vp.name}: ${st}`, route });
            }
            for (const bm of check.brokenMedia) {
              cellIssues.push(`Broken media: ${bm}`);
              findings.push({ id: findingId(engine, "broken-media", route, `${vp.name}:${bm}`), engine, severity: "warning", rule: "broken-media", message: `Broken visible image at ${vp.name}: ${bm}`, route });
            }
            const hasBlocking = check.overflow || check.overlaps.length > 0;
            coverageMatrix.push({
              route,
              viewport: vp.name,
              width: vp.width,
              height: vp.height,
              status: hasBlocking ? "FAIL" : "PASS",
              issues: cellIssues
            });
          }
          const testedNames = new Set(activeProfiles.map((p) => p.name));
          for (const vp of viewports) {
            if (!testedNames.has(vp.name)) {
              coverageMatrix.push({ route, viewport: vp.name, width: vp.width, height: vp.height, status: "NOT_TESTED", issues: [] });
            }
          }
          const sweepWidths = [1440, 1280, 1024, 900, 768, 640, 480, 390, 360];
          let prevState;
          for (const w of sweepWidths) {
            await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 1, mobile: w <= 480 });
            const st = await evalInPage(
              browser,
              `() => ({
                overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
                navVisible: [...document.querySelectorAll('nav a, nav button')].filter((n) => n.getBoundingClientRect().width > 0).length,
              })`
            );
            if (prevState) {
              const changes = [];
              if (!prevState.overflow && st.overflow) changes.push("horizontal overflow begins");
              if (prevState.overflow && !st.overflow) changes.push("horizontal overflow resolves");
              if (prevState.navVisible !== st.navVisible) changes.push(`nav items changed (${prevState.navVisible} \u2192 ${st.navVisible})`);
              if (changes.length > 0) breakpoints.push({ fromWidth: prevState.width, toWidth: w, changes });
            }
            prevState = { ...st, width: w };
          }
          await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
          metrics = {
            profilesTested: activeProfiles.length,
            profilesTotal: viewports.length,
            overflowCount,
            overlapCount,
            clippedCount,
            smallTouchCount,
            breakpointTransitions: breakpoints.length
          };
          limitations = [
            "Device emulation is distinct from real mobile/tablet hardware testing.",
            ...activeProfiles.length < viewports.length ? [`${viewports.length - activeProfiles.length} viewport profiles marked NOT_TESTED (enable full matrix for all ${viewports.length}).`] : []
          ];
          status = overflowCount > 0 || overlapCount > 0 ? "FAIL" : clippedCount > 0 || smallTouchCount > 0 ? "WARN" : "PASS";
        } else if (engine === "performance") {
          const perf = await evalInPage(
            browser,
            `() => {
              const nav = performance.getEntriesByType('navigation')[0];
              const paint = performance.getEntriesByName('first-contentful-paint')[0];
              const res = performance.getEntriesByType('resource');
              const totalTransferBytes = res.reduce((acc, r) => acc + (r.transferSize || 0), 0);
              const largeResources = res
                .filter((r) => (r.transferSize || 0) >= 262144)
                .map((r) => r.name.split('/').pop() + ' (' + Math.round(r.transferSize / 1024) + 'KB)');
              const obs = window.__rishviPerf || { lcp: 0, cls: 0, inp: 0, longTasks: 0 };
              return {
                ttfbMs: nav ? Math.round(nav.responseStart - nav.startTime) : 0,
                domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : 0,
                loadMs: nav ? Math.round(nav.loadEventEnd - nav.startTime) : 0,
                fcpMs: paint ? Math.round(paint.startTime) : 0,
                lcpMs: obs.lcp || 0,
                cls: Number((obs.cls || 0).toFixed(4)),
                inpMs: obs.inp || 0,
                longTasks: obs.longTasks || 0,
                resourceCount: res.length,
                totalTransferBytes,
                largeResources: largeResources.slice(0, 10),
              };
            }`
          );
          const maxLoad = opts.perfBudget?.maxLoadMs ?? 4e3;
          const maxTtfb = opts.perfBudget?.maxTtfbMs ?? 1500;
          const maxApi = opts.perfBudget?.maxApiLatencyMs ?? 1e3;
          const maxLcp = opts.perfBudget?.maxLcpMs ?? 2500;
          const maxCls = opts.perfBudget?.maxCls ?? 0.1;
          const sev = opts.perfBudget?.blocking ? "blocking" : "warning";
          if (perf.loadMs > maxLoad) findings.push({ id: findingId(engine, "load-budget", route, String(perf.loadMs)), engine, severity: sev, rule: "load-budget", message: `Load time ${perf.loadMs}ms exceeded budget ${maxLoad}ms`, route });
          if (perf.ttfbMs > maxTtfb) findings.push({ id: findingId(engine, "ttfb-budget", route, String(perf.ttfbMs)), engine, severity: sev, rule: "ttfb-budget", message: `TTFB ${perf.ttfbMs}ms exceeded budget ${maxTtfb}ms`, route });
          if (perf.lcpMs > maxLcp) findings.push({ id: findingId(engine, "lcp-budget", route, String(perf.lcpMs)), engine, severity: sev, rule: "lcp-budget", message: `LCP ${perf.lcpMs}ms exceeded budget ${maxLcp}ms`, route });
          if (perf.cls > maxCls) findings.push({ id: findingId(engine, "cls-budget", route, String(perf.cls)), engine, severity: sev, rule: "cls-budget", message: `CLS ${perf.cls} exceeded budget ${maxCls}`, route });
          for (const lr of perf.largeResources) findings.push({ id: findingId(engine, "large-resource", route, lr), engine, severity: "warning", rule: "large-resource", message: `Large resource >= 250KB: ${lr}`, route });
          for (const api of apiLatencies) {
            if (api.durationMs > maxApi) findings.push({ id: findingId(engine, "slow-api", route, api.url), engine, severity: sev, rule: "slow-api", message: `Slow API (${api.durationMs}ms > ${maxApi}ms): ${api.url}`, route });
          }
          for (const fr of failedResources) findings.push({ id: findingId(engine, "failed-api", route, fr), engine, severity: "warning", rule: "failed-api", message: `Failed API request: ${fr}`, route });
          metrics = {
            ttfbMs: perf.ttfbMs,
            domContentLoadedMs: perf.domContentLoadedMs,
            loadMs: perf.loadMs,
            fcpMs: perf.fcpMs,
            lcpMs: perf.lcpMs,
            cls: perf.cls,
            inpMs: perf.inpMs,
            longTasks: perf.longTasks,
            resourceCount: perf.resourceCount,
            totalTransferBytes: perf.totalTransferBytes,
            apiCallsObserved: apiLatencies.length
          };
          limitations = [
            "Browser-level timings are not a substitute for load, stress, or soak testing (k6/Locust/JMeter).",
            "INP is 0 when no interactive input events occurred during passive page load."
          ];
          status = findings.some((f) => f.severity === "blocking") ? "FAIL" : findings.length > 0 ? "WARN" : "PASS";
        } else if (engine === "security") {
          const headers = [...docHeaders.values()][0] ?? {};
          const sev = opts.securityBlocking ? "blocking" : "warning";
          for (const h of ["content-security-policy", "x-content-type-options", "x-frame-options"]) {
            if (!headers[h]) findings.push({ id: findingId(engine, "missing-header", route, h), engine, severity: sev, rule: "missing-header", message: `Missing recommended security header: ${h}`, route });
          }
          if (isHttps && !headers["strict-transport-security"]) {
            findings.push({ id: findingId(engine, "missing-hsts", route, "hsts"), engine, severity: sev, rule: "missing-hsts", message: "Missing Strict-Transport-Security header on HTTPS response", route });
          }
          for (const corsMsg of [...new Set(apiCorsIssues)]) {
            findings.push({ id: findingId(engine, "cors-wildcard-credentials", route, corsMsg), engine, severity: "blocking", rule: "cors-wildcard-credentials", message: corsMsg, route });
          }
          for (const mc of [...new Set(mixedContentUrls)]) {
            findings.push({ id: findingId(engine, "mixed-content", route, mc), engine, severity: "blocking", rule: "mixed-content", message: `Mixed content loaded over HTTP on HTTPS page: ${mc}`, route });
          }
          const cookieRes = await cdp.send("Storage.getCookies");
          for (const c of cookieRes.cookies ?? []) {
            if (/session|auth|token|jwt|sid/i.test(c.name) && !c.httpOnly) {
              findings.push({ id: findingId(engine, "cookie-no-httponly", route, c.name), engine, severity: sev, rule: "cookie-no-httponly", message: `Auth-like cookie "${c.name}" is missing HttpOnly`, route });
            }
            if (isHttps && !c.secure) {
              findings.push({ id: findingId(engine, "cookie-no-secure", route, c.name), engine, severity: sev, rule: "cookie-no-secure", message: `Cookie "${c.name}" is missing Secure flag on HTTPS`, route });
            }
            if (!c.sameSite) {
              findings.push({ id: findingId(engine, "cookie-no-samesite", route, c.name), engine, severity: "info", rule: "cookie-no-samesite", message: `Cookie "${c.name}" has no explicit SameSite attribute`, route });
            }
          }
          const storageHits = await evalInPage(
            browser,
            `() => {
              const hits = [];
              const jwtRe = /eyJ[A-Za-z0-9_-]{8,}\\.eyJ[A-Za-z0-9_-]{8,}\\./;
              for (const [label, store] of [['localStorage', window.localStorage], ['sessionStorage', window.sessionStorage]]) {
                for (let i = 0; i < store.length; i++) {
                  const k = store.key(i) || '';
                  const v = store.getItem(k) || '';
                  if (jwtRe.test(v)) hits.push(label + ':' + k + ' (JWT-like token)');
                  else if (/password|secret|private_key/i.test(k)) hits.push(label + ':' + k + ' (sensitive key name)');
                }
              }
              return hits;
            }`
          );
          for (const hit of storageHits) findings.push({ id: findingId(engine, "client-storage-secret", route, hit), engine, severity: sev, rule: "client-storage-secret", message: `Sensitive-looking value in client storage: ${hit}`, route });
          for (const co of [...new Set(crossOriginCalls)]) findings.push({ id: findingId(engine, "cross-origin-api", route, co), engine, severity: "info", rule: "cross-origin-api", message: `Cross-origin API call observed: ${co}`, route });
          metrics = { cookiesChecked: (cookieRes.cookies ?? []).length, crossOriginCallCount: crossOriginCalls.length, mixedContentCount: mixedContentUrls.length, findingCount: findings.length };
          limitations = ["Passive, non-destructive browser checks only; does not replace OWASP ZAP or specialist penetration testing."];
          status = findings.some((f) => f.severity === "blocking") ? "FAIL" : findings.some((f) => f.severity === "warning") ? "WARN" : "PASS";
        } else if (engine === "visual") {
          fs5.mkdirSync(baselinesDir, { recursive: true });
          restrictPermissions(baselinesDir, true);
          fs5.mkdirSync(opts.outDir, { recursive: true });
          await stabilizeVisualPage(browser, opts.maskSelectors ?? []);
          await applyScreenshotRedaction(browser, opts.redactScreenshotSelectors ?? []);
          const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
          await clearScreenshotRedaction(browser);
          const currentBuf = Buffer.from(shot.data ?? "", "base64");
          const key = `visual-${slug(route)}.png`;
          const baselinePath = path5.join(baselinesDir, key);
          const metaPath = `${baselinePath}.meta.json`;
          const currentPath = path5.join(opts.outDir, `current-${key}`);
          fs5.writeFileSync(currentPath, currentBuf);
          if (!fs5.existsSync(baselinePath)) {
            if (opts.approveBaselines) {
              fs5.writeFileSync(baselinePath, currentBuf);
              restrictPermissions(baselinePath, false);
              fs5.writeFileSync(metaPath, JSON.stringify({ route, approvedAt: (/* @__PURE__ */ new Date()).toISOString(), sha256: crypto.createHash("sha256").update(currentBuf).digest("hex"), version: 1 }, null, 2));
              metrics = { baselineCreated: true, diffPercent: 0, redacted: true };
              status = "PASS";
            } else {
              findings.push({ id: findingId(engine, "baseline-missing", route, key), engine, severity: "warning", rule: "baseline-missing", message: `No approved visual baseline found for ${route}; re-run with --approve-baselines to approve`, route, evidence: path5.basename(currentPath) });
              metrics = { baselineCreated: false, baselineMissing: true, redacted: true };
              status = "WARN";
            }
          } else if (opts.approveBaselines) {
            const prevMeta = fs5.existsSync(metaPath) ? JSON.parse(fs5.readFileSync(metaPath, "utf8")) : {};
            fs5.writeFileSync(baselinePath, currentBuf);
            restrictPermissions(baselinePath, false);
            fs5.writeFileSync(metaPath, JSON.stringify({ route, approvedAt: (/* @__PURE__ */ new Date()).toISOString(), sha256: crypto.createHash("sha256").update(currentBuf).digest("hex"), version: (prevMeta.version ?? 0) + 1 }, null, 2));
            metrics = { baselineUpdated: true, diffPercent: 0, redacted: true };
            status = "PASS";
          } else {
            const baselineBuf = fs5.readFileSync(baselinePath);
            const diff = comparePngBuffers(baselineBuf, currentBuf, 12);
            if (!diff.supported) {
              status = "UNSUPPORTED";
              metrics = { supported: false };
            } else {
              metrics = { diffPercent: diff.diffPercent, changedPixels: diff.changedPixels, totalPixels: diff.totalPixels, sizeChanged: diff.sizeChanged, thresholdPercent: threshold, redacted: true };
              if (diff.sizeChanged || diff.diffPercent > threshold) {
                status = "FAIL";
                findings.push({ id: findingId(engine, "visual-regression", route, String(diff.diffPercent)), engine, severity: "blocking", rule: "visual-regression", message: diff.sizeChanged ? `Screenshot dimensions changed against baseline (${key})` : `Visual diff ${diff.diffPercent}% exceeded threshold ${threshold}% (${diff.changedPixels} pixels changed)`, route, evidence: path5.basename(currentPath) });
              }
            }
          }
          limitations = ["Dynamic animations frozen and sensitive input selectors masked; external dynamic content may still require maskSelectors."];
        } else if (engine === "network") {
          let offlineExceptions = 0;
          const onExc = () => {
            offlineExceptions++;
          };
          cdp.on("Runtime.exceptionThrown", onExc);
          await cdp.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
          const offlineProbe = await evalInPage(
            browser,
            `async () => {
              try {
                await fetch('/api/health');
                return { failedGracefully: false };
              } catch (_e) {
                return { failedGracefully: true };
              }
            }`
          );
          await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 5e4, uploadThroughput: 2e4 });
          const slowStart = Date.now();
          await evalInPage(browser, `() => fetch(window.location.pathname).then(()=>true).catch(()=>false)`);
          const slowMs = Date.now() - slowStart;
          await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
          if (!offlineProbe.failedGracefully) {
            findings.push({ id: findingId(engine, "offline-not-simulated", route, "fetch"), engine, severity: "warning", rule: "offline-not-simulated", message: "Offline fetch did not reject as expected", route });
          }
          if (offlineExceptions > 0) {
            findings.push({ id: findingId(engine, "offline-uncaught-exception", route, String(offlineExceptions)), engine, severity: "blocking", rule: "offline-uncaught-exception", message: `${offlineExceptions} uncaught exception(s) occurred during offline transition`, route });
          }
          metrics = { offlineRejectedCleanly: offlineProbe.failedGracefully, offlineExceptions, slowNetworkLatencyMs: slowMs };
          limitations = ["Tests browser-level offline transition and slow-network emulation; does not verify backend retry/idempotency logic without dedicated flows."];
          status = offlineExceptions > 0 ? "FAIL" : findings.length > 0 ? "WARN" : "PASS";
        } else if (engine === "data-integrity") {
          const check = await evalInPage(
            browser,
            `() => {
              const text = document.body ? document.body.innerText : '';
              const badTokens = [];
              for (const tok of ['NaN', 'Infinity', '[object Object]']) {
                if (text.includes(tok)) badTokens.push(tok);
              }
              const items = [...document.querySelectorAll('li, tbody tr')].map((el) => (el.innerText || '').trim()).filter(Boolean);
              const seen = new Set();
              let duplicateRows = 0;
              for (const it of items) {
                if (seen.has(it)) duplicateRows++;
                else seen.add(it);
              }
              return { badTokens, duplicateRows, initialTextLen: text.length };
            }`
          );
          for (const tok of check.badTokens) {
            findings.push({ id: findingId(engine, "corrupt-rendered-value", route, tok), engine, severity: "blocking", rule: "corrupt-rendered-value", message: `Rendered invalid value token "${tok}" in visible page text`, route });
          }
          if (check.duplicateRows > 0) {
            findings.push({ id: findingId(engine, "duplicate-list-items", route, String(check.duplicateRows)), engine, severity: "warning", rule: "duplicate-list-items", message: `Detected ${check.duplicateRows} duplicate list/table row(s)`, route });
          }
          metrics = { badTokenCount: check.badTokens.length, duplicateRows: check.duplicateRows, initialTextLen: check.initialTextLen };
          limitations = ["Does not perform direct database queries; UI/API contract assertions should use assertApi in flows."];
          status = check.badTokens.length > 0 ? "FAIL" : check.duplicateRows > 0 ? "WARN" : "PASS";
        } else if (engine === "localization") {
          const loc = await evalInPage(
            browser,
            `() => {
              const text = document.body ? document.body.innerText : '';
              const missingKeys = [];
              const re = /\\{\\{\\s*[a-zA-Z0-9_.-]+\\s*\\}\\}|\\bi18n\\.[a-zA-Z0-9_.-]+|MISSING_TRANSLATION/g;
              let m;
              while ((m = re.exec(text)) && missingKeys.length < 10) missingKeys.push(m[0]);
              return {
                dir: document.documentElement.getAttribute('dir') || 'ltr',
                lang: document.documentElement.getAttribute('lang') || '',
                missingKeys,
                overflowUnderLocale: document.documentElement.scrollWidth > window.innerWidth + 1,
              };
            }`
          );
          for (const mk of loc.missingKeys) {
            findings.push({ id: findingId(engine, "missing-translation", route, mk), engine, severity: "blocking", rule: "missing-translation", message: `Unresolved translation placeholder detected: ${mk}`, route });
          }
          if (loc.overflowUnderLocale) {
            findings.push({ id: findingId(engine, "locale-overflow", route, opts.locale ?? "default"), engine, severity: "warning", rule: "locale-overflow", message: `Horizontal overflow detected under locale "${opts.locale ?? "default"}"`, route });
          }
          metrics = { lang: loc.lang, dir: loc.dir, missingKeyCount: loc.missingKeys.length, locale: opts.locale ?? "default", timezone: opts.timezone ?? "system" };
          limitations = ["Automated placeholder and layout checks cannot judge translation grammar or cultural appropriateness."];
          status = loc.missingKeys.length > 0 ? "FAIL" : loc.overflowUnderLocale ? "WARN" : "PASS";
        }
        const result = {
          engine,
          status,
          route,
          durationMs: Date.now() - t0,
          findings,
          metrics,
          limitations
        };
        if (coverageMatrix) result.coverageMatrix = coverageMatrix;
        if (breakpoints) result.breakpoints = breakpoints;
        results.push(result);
      }
    } finally {
      await browser?.close();
    }
  }
  return results;
}

// src/intelligence.ts
import { execFileSync as execFileSync2 } from "node:child_process";
import fs6 from "node:fs";
import path6 from "node:path";
var IGNORED_DIRS = /* @__PURE__ */ new Set(["node_modules", "dist", ".git", ".angular", "bin", "obj", "coverage", ".rishvi-qa", "qa-report"]);
function walkFiles(root, exts, out = []) {
  if (!fs6.existsSync(root)) return out;
  for (const entry of fs6.readdirSync(root, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path6.join(root, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.has(path6.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}
function getGitChangedFiles(repoPath, diffRef) {
  try {
    const args = diffRef ? ["diff", "--name-only", diffRef] : ["status", "--porcelain"];
    const raw = execFileSync2("git", ["-C", repoPath, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5e3
    });
    if (diffRef) {
      return raw.split("\n").map((l) => l.trim()).filter(Boolean);
    }
    return raw.split("\n").map((l) => l.slice(3).trim()).filter(Boolean);
  } catch {
    return [];
  }
}
function extractFieldsFromSource(content) {
  const fields = [];
  const seen = /* @__PURE__ */ new Set();
  const tagRe = /<(input|select|textarea)\b([^>]*)>/gi;
  let m;
  while (m = tagRe.exec(content)) {
    const tag = (m[1] ?? "input").toLowerCase();
    const attrs = m[2] ?? "";
    const type = /\btype\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1]?.toLowerCase() ?? (tag === "input" ? "text" : tag);
    if (type === "hidden" || type === "submit" || type === "button") continue;
    const testId = /\bdata-testid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const id = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const name = /\bname\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const selector = testId ? `[data-testid=${testId}]` : id ? `#${id}` : name ? `${tag}[name="${name}"]` : "";
    if (!selector || seen.has(selector)) continue;
    seen.add(selector);
    const field = {
      name: testId ?? id ?? name ?? type,
      selector,
      type,
      required: /\brequired\b/i.test(attrs) || /Validators\.required/i.test(content),
      email: type === "email" || /email/i.test(name ?? "") || /email/i.test(id ?? "")
    };
    const minLen = /\bminlength\s*=\s*["']?(\d+)/i.exec(attrs)?.[1];
    const maxLen = /\bmaxlength\s*=\s*["']?(\d+)/i.exec(attrs)?.[1];
    if (minLen) field.minLength = Number(minLen);
    if (maxLen) field.maxLength = Number(maxLen);
    fields.push(field);
  }
  return fields;
}
function extractApiCalls(content) {
  const calls = [];
  const seen = /* @__PURE__ */ new Set();
  const re = /http\s*\.\s*(get|post|put|patch|delete)\s*(?:<[\s\S]{0,200}?>)?\s*\(\s*[`'"]([^`'"]+)[`'"]/gi;
  let m;
  while (m = re.exec(content)) {
    const method = (m[1] ?? "GET").toUpperCase();
    const rawUrl = (m[2] ?? "").split("?")[0].replace(/\$\{[^}]+\}/g, ":param");
    if (!rawUrl) continue;
    const key = `${method} ${rawUrl}`;
    if (seen.has(key)) continue;
    seen.add(key);
    calls.push({ method, url: rawUrl });
  }
  return calls;
}
function extractTestIds(content) {
  const ids = /* @__PURE__ */ new Set();
  const re = /\bdata-testid\s*=\s*["']([^"']+)["']/gi;
  let m;
  while (m = re.exec(content)) {
    if (m[1]) ids.add(m[1]);
  }
  return [...ids];
}
function extractComponentSnippet(allSource, componentName) {
  const classRe = new RegExp(`export\\s+class\\s+${componentName}\\b`);
  for (const [file, content] of allSource) {
    if (!classRe.test(content)) continue;
    const idx = content.search(classRe);
    const before = content.slice(0, idx);
    const decIdx = before.lastIndexOf("@Component(");
    const start = decIdx >= 0 ? decIdx : Math.max(0, idx - 1500);
    const nextDec = content.indexOf("@Component(", idx + 1);
    const end = nextDec >= 0 ? nextDec : content.length;
    let combined = content.slice(start, end);
    const tplMatch = /\btemplateUrl\s*:\s*['"]([^'"]+)['"]/.exec(combined);
    if (tplMatch?.[1]) {
      const tplPath = path6.resolve(path6.dirname(file), tplMatch[1]);
      if (fs6.existsSync(tplPath)) {
        combined += "\n" + fs6.readFileSync(tplPath, "utf8");
      }
    }
    return { file, content: combined };
  }
  return void 0;
}
function discoverDotnetEndpoints(repoPath, csFiles) {
  const endpoints = [];
  const seen = /* @__PURE__ */ new Set();
  for (const file of csFiles) {
    const content = fs6.readFileSync(file, "utf8");
    const rel = path6.relative(repoPath, file);
    const ctrlRoute = /\[Route\(\s*"([^"]+)"\s*\)\]/i.exec(content)?.[1] ?? "";
    const ctrlAuth = /\[Authorize\b/i.test(content);
    const attrRe = /\[Http(Get|Post|Put|Patch|Delete)(?:\(\s*"([^"]*)"\s*\))?\]/gi;
    let m;
    while (m = attrRe.exec(content)) {
      const method = (m[1] ?? "GET").toUpperCase();
      const sub = m[2] ?? "";
      const combined = `/${[ctrlRoute, sub].filter(Boolean).join("/")}`.replace(/\/+/g, "/").replace(/\[controller\]/gi, path6.basename(file, ".cs").replace(/Controller$/i, "").toLowerCase());
      const key = `${method} ${combined}`;
      if (seen.has(key)) continue;
      seen.add(key);
      endpoints.push({ method, path: combined, sourceFile: rel, requiresAuth: ctrlAuth, framework: "dotnet" });
    }
    const minRe = /\.Map(Get|Post|Put|Patch|Delete)\(\s*"([^"]+)"/gi;
    while (m = minRe.exec(content)) {
      const method = (m[1] ?? "GET").toUpperCase();
      const routePath = m[2] ?? "/";
      const key = `${method} ${routePath}`;
      if (seen.has(key)) continue;
      seen.add(key);
      endpoints.push({ method, path: routePath, sourceFile: rel, requiresAuth: /\.RequireAuthorization\(/i.test(content), framework: "dotnet" });
    }
  }
  return endpoints;
}
function discoverNodeApiEndpoints(repoPath, tsJsFiles) {
  const endpoints = [];
  const seen = /* @__PURE__ */ new Set();
  for (const file of tsJsFiles) {
    const content = fs6.readFileSync(file, "utf8");
    const rel = path6.relative(repoPath, file);
    const re = /pathname\s*===\s*['"](\/api\/[^'"]+)['"](?:[^;\n]{0,80}method\s*===\s*['"]([A-Z]+)['"])?/g;
    let m;
    while (m = re.exec(content)) {
      const p = m[1] ?? "";
      const method = (m[2] ?? "GET").toUpperCase();
      const key = `${method} ${p}`;
      if (seen.has(key)) continue;
      seen.add(key);
      endpoints.push({ method, path: p, sourceFile: rel, requiresAuth: /auth|session|token/i.test(p), framework: "node" });
    }
  }
  return endpoints;
}
function discoverRepository(repoPath, options = {}) {
  const absRepo = path6.resolve(repoPath);
  const changedFiles = options.changedFiles ?? getGitChangedFiles(absRepo, options.diffRef);
  const changedSet = new Set(changedFiles.map((f) => path6.normalize(f)));
  const tsFiles = walkFiles(absRepo, /* @__PURE__ */ new Set([".ts", ".js", ".mjs"]));
  const csFiles = walkFiles(absRepo, /* @__PURE__ */ new Set([".cs"]));
  const tsContents = /* @__PURE__ */ new Map();
  for (const file of tsFiles) {
    try {
      tsContents.set(file, fs6.readFileSync(file, "utf8"));
    } catch {
    }
  }
  const routes = [];
  const seenRoutes = /* @__PURE__ */ new Set();
  const routeEntryRe = /\{\s*path\s*:\s*['"]([^'"]*)['"]([^}]+)\}/g;
  for (const [file, content] of tsContents) {
    if (!/\bRoutes\b|provideRouter|RouterModule/.test(content)) continue;
    const relRouteFile = path6.relative(absRepo, file);
    let m;
    while (m = routeEntryRe.exec(content)) {
      const rawPath = m[1] ?? "";
      const body = m[2] ?? "";
      if (rawPath === "**" || /redirectTo\s*:/.test(body)) continue;
      const routePath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
      if (seenRoutes.has(routePath)) continue;
      seenRoutes.add(routePath);
      const component = /\bcomponent\s*:\s*([A-Za-z0-9_]+)/.exec(body)?.[1];
      const hasAuthGuard = /canActivate\s*:/i.test(body) || /auth|account|admin|settings|dashboard/i.test(routePath);
      const compInfo = component ? extractComponentSnippet(tsContents, component) : void 0;
      const relCompFile = compInfo ? path6.relative(absRepo, compInfo.file) : void 0;
      const hitFiles = [relRouteFile, ...relCompFile ? [relCompFile] : []].filter(
        (f) => changedSet.has(path6.normalize(f))
      );
      const route = {
        path: routePath,
        sourceFile: relRouteFile,
        hasAuthGuard,
        apiCalls: compInfo ? extractApiCalls(compInfo.content) : [],
        fields: compInfo ? extractFieldsFromSource(compInfo.content) : [],
        testIds: compInfo ? extractTestIds(compInfo.content) : [],
        changed: hitFiles.length > 0,
        changedFiles: [...new Set(hitFiles)]
      };
      if (component) route.component = component;
      routes.push(route);
    }
  }
  const endpoints = [
    ...discoverDotnetEndpoints(absRepo, csFiles),
    ...discoverNodeApiEndpoints(absRepo, tsFiles)
  ];
  const inv = {
    schemaVersion: "1.0",
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    repoPath: absRepo,
    changedFiles,
    routes,
    endpoints,
    limitations: [
      "Static analysis identifies likely routes, forms, and API calls; it does not prove runtime behavior.",
      "Dynamic lazy-loaded routes with computed expressions may require runtime discovery."
    ]
  };
  if (options.diffRef) inv.diffRef = options.diffRef;
  return inv;
}

// src/learning.ts
import crypto2 from "node:crypto";
import fs7 from "node:fs";
import path7 from "node:path";
function computeChecksum(data) {
  return crypto2.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}
var LearningStore = class {
  data;
  filePath;
  integrityValid = true;
  constructor(cwd = process.cwd(), filePath) {
    this.filePath = filePath ?? path7.join(cwd, ".rishvi-qa", "history.json");
    this.data = this.load();
  }
  empty() {
    return { version: 2, updatedAt: (/* @__PURE__ */ new Date()).toISOString(), flows: {}, defects: {}, runs: [], auditTrail: [] };
  }
  load() {
    if (!fs7.existsSync(this.filePath)) return this.empty();
    try {
      const parsed = JSON.parse(fs7.readFileSync(this.filePath, "utf8"));
      if ((parsed.version === 1 || parsed.version === 2) && parsed.flows && parsed.defects && Array.isArray(parsed.runs)) {
        const normalized = {
          version: 2,
          updatedAt: parsed.updatedAt ?? (/* @__PURE__ */ new Date()).toISOString(),
          flows: parsed.flows,
          defects: parsed.defects,
          runs: parsed.runs.map((r) => ({ ...r, id: r.id ?? crypto2.randomUUID() })),
          auditTrail: Array.isArray(parsed.auditTrail) ? parsed.auditTrail : []
        };
        if (parsed.version === 2 && parsed.checksum) {
          const { checksum, ...body } = { ...normalized, checksum: parsed.checksum };
          void checksum;
          this.integrityValid = computeChecksum(body) === parsed.checksum;
        }
        return normalized;
      }
    } catch {
      this.integrityValid = false;
    }
    return this.empty();
  }
  getPreviousFingerprints() {
    const prev = this.data.runs[this.data.runs.length - 1];
    return new Set(prev?.defectFingerprints ?? []);
  }
  getRouteRiskBoost(routePath) {
    let boost = 0;
    const reasons = [];
    const matchingDefects = Object.values(this.data.defects).filter((d) => d.route === routePath);
    if (matchingDefects.length > 0) {
      boost += 30;
      reasons.push(`historical defect recurrence on ${routePath} (${matchingDefects.length} fingerprint(s), +30)`);
    }
    const flakyFlows = Object.entries(this.data.flows).filter(
      ([name, s]) => name.includes(routePath) && s.flakies > 0
    );
    if (flakyFlows.length > 0) {
      boost += 15;
      reasons.push(`historical flaky behavior on ${routePath} (+15)`);
    }
    return { boost, reasons };
  }
  computeDelta(report, defects) {
    const prev = this.data.runs[this.data.runs.length - 1];
    const recommendations = [];
    for (const [name, st] of Object.entries(this.data.flows)) {
      if (st.flakies >= 2) {
        recommendations.push(`Stabilize flaky flow "${name}" (${st.flakies}/${st.runs} flaky runs).`);
      }
    }
    for (const d of defects) {
      if (d.category === "a11y" || d.category === "security" || d.category === "visual") {
        recommendations.push(`Add dedicated regression assertion for ${d.category} issue on ${d.route}: ${d.title}`);
      }
    }
    if (!prev) {
      return {
        newlyFailingFlows: [],
        newlyPassingFlows: [],
        recurringDefects: [],
        newDefects: defects.map((d) => d.fingerprint),
        resolvedDefects: [],
        recommendedScenarios: [...new Set(recommendations)].slice(0, 10)
      };
    }
    const newlyFailingFlows = [];
    const newlyPassingFlows = [];
    for (const f of report.flows) {
      const key = `${f.name}::${f.viewport}`;
      const oldStatus = prev.flowStatuses[key];
      if (!oldStatus) continue;
      if (oldStatus === "PASS" && f.status !== "PASS") newlyFailingFlows.push(key);
      if (oldStatus !== "PASS" && f.status === "PASS") newlyPassingFlows.push(key);
    }
    const prevSet = new Set(prev.defectFingerprints);
    const curSet = new Set(defects.map((d) => d.fingerprint));
    return {
      comparedToTimestamp: prev.timestamp,
      newlyFailingFlows,
      newlyPassingFlows,
      recurringDefects: [...curSet].filter((fp) => prevSet.has(fp)),
      newDefects: [...curSet].filter((fp) => !prevSet.has(fp)),
      resolvedDefects: [...prevSet].filter((fp) => !curSet.has(fp)),
      recommendedScenarios: [...new Set(recommendations)].slice(0, 10)
    };
  }
  persist() {
    const { checksum: _old, ...body } = this.data;
    void _old;
    const payload = { ...body, checksum: computeChecksum(body) };
    const dir = path7.dirname(this.filePath);
    fs7.mkdirSync(dir, { recursive: true, mode: 448 });
    restrictPermissions(dir, true);
    const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs7.writeFileSync(tmp, JSON.stringify(payload, null, 2) + "\n", { encoding: "utf8", mode: 384 });
    restrictPermissions(tmp, false);
    fs7.renameSync(tmp, this.filePath);
    restrictPermissions(this.filePath, false);
    this.data = payload;
  }
  recordRun(report, defects) {
    const now = report.timestamp;
    const runId = crypto2.randomUUID();
    const flowStatuses = {};
    for (const f of report.flows) {
      const key = `${f.name}::${f.viewport}`;
      flowStatuses[key] = f.status;
      const cur = this.data.flows[key] ?? {
        runs: 0,
        passes: 0,
        failures: 0,
        flakies: 0,
        lastStatus: f.status,
        lastSeenAt: now
      };
      cur.runs += 1;
      if (f.status === "PASS") cur.passes += 1;
      else if (f.status === "FLAKY") cur.flakies += 1;
      else cur.failures += 1;
      cur.lastStatus = f.status;
      cur.lastSeenAt = now;
      this.data.flows[key] = cur;
    }
    for (const d of defects) {
      const existing = this.data.defects[d.fingerprint];
      if (existing) {
        existing.lastSeenAt = now;
        existing.totalOccurrences += d.occurrenceCount;
      } else {
        this.data.defects[d.fingerprint] = {
          fingerprint: d.fingerprint,
          title: d.title,
          route: d.route,
          firstSeenAt: now,
          lastSeenAt: now,
          totalOccurrences: d.occurrenceCount
        };
      }
    }
    const snap = {
      id: runId,
      timestamp: now,
      verdict: report.verdict,
      passed: report.summary.passed,
      failed: report.summary.failed,
      flaky: report.summary.flaky,
      defectFingerprints: defects.map((d) => d.fingerprint),
      flowStatuses
    };
    this.data.runs.push(snap);
    if (this.data.runs.length > 50) this.data.runs = this.data.runs.slice(-50);
    this.data.auditTrail.push({
      timestamp: now,
      action: "RECORD_RUN",
      runId,
      detail: `verdict=${report.verdict}, flows=${report.summary.totalRuns}, defects=${defects.length}`
    });
    if (this.data.auditTrail.length > 100) this.data.auditTrail = this.data.auditTrail.slice(-100);
    this.data.updatedAt = now;
    this.persist();
    return snap;
  }
  /**
   * Reversible update: removes the most recently appended run snapshot with an audit entry.
   */
  rollbackLastRun() {
    const removed = this.data.runs.pop();
    if (!removed) return null;
    this.data.auditTrail.push({
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      action: "ROLLBACK_LAST_RUN",
      runId: removed.id,
      detail: `rolled back run from ${removed.timestamp} (${removed.verdict})`
    });
    this.data.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.persist();
    return removed;
  }
  getData() {
    return this.data;
  }
};

// src/orchestrator.ts
import { execFileSync as execFileSync3 } from "node:child_process";
import fs11 from "node:fs";
import path11 from "node:path";

// src/browser-adapters.ts
var ChromiumCdpAdapter = class {
  constructor(name = "chromium") {
    this.name = name;
  }
  getCapabilities() {
    return {
      nativeExecution: true,
      protocol: "cdp",
      supportsNetworkInterception: true,
      supportsEmulation: true,
      supportsScreenshots: true,
      notes: "Native execution over raw Chrome DevTools Protocol WebSocket."
    };
  }
  isAvailable() {
    try {
      findBrowserBinary(this.preferredPath());
      return true;
    } catch {
      return false;
    }
  }
  preferredPath() {
    if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
    if (this.name === "chrome") return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    if (this.name === "brave") return "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
    if (this.name === "edge") return "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge";
    return void 0;
  }
  async launch(opts) {
    const preferred = opts.chromePath ?? this.preferredPath();
    return launchBrowser({ ...opts, ...preferred ? { chromePath: preferred } : {} });
  }
};
var FirefoxBiDiAdapter = class {
  name = "firefox";
  endpoint;
  constructor(endpoint = process.env.FIREFOX_BIDI_URL) {
    this.endpoint = endpoint;
  }
  getCapabilities() {
    return {
      nativeExecution: false,
      protocol: "webdriver-bidi",
      supportsNetworkInterception: true,
      supportsEmulation: false,
      supportsScreenshots: true,
      notes: this.endpoint ? `Configured for external WebDriver BiDi endpoint: ${this.endpoint}` : "UNSUPPORTED locally: set FIREFOX_BIDI_URL to connect an independent Firefox BiDi endpoint."
    };
  }
  isAvailable() {
    return Boolean(this.endpoint);
  }
  async launch(_opts) {
    throw new Error(
      "Firefox BiDi adapter requires an external WebDriver BiDi endpoint (set FIREFOX_BIDI_URL). Chromium-only runs never claim Firefox coverage."
    );
  }
};
var SafariWebDriverAdapter = class {
  name = "safari";
  endpoint;
  constructor(endpoint = process.env.SAFARI_WEBDRIVER_URL) {
    this.endpoint = endpoint;
  }
  getCapabilities() {
    return {
      nativeExecution: false,
      protocol: "webdriver-classic",
      supportsNetworkInterception: false,
      supportsEmulation: false,
      supportsScreenshots: true,
      notes: this.endpoint ? `Configured for external safaridriver endpoint: ${this.endpoint}` : "UNSUPPORTED locally: set SAFARI_WEBDRIVER_URL to connect safaridriver."
    };
  }
  isAvailable() {
    return Boolean(this.endpoint);
  }
  async launch(_opts) {
    throw new Error(
      "Safari WebDriver adapter requires an enabled safaridriver endpoint (set SAFARI_WEBDRIVER_URL). Chromium-only runs never claim Safari coverage."
    );
  }
};
function createBrowserAdapter(name) {
  switch (name) {
    case "firefox":
      return new FirefoxBiDiAdapter();
    case "safari":
      return new SafariWebDriverAdapter();
    case "chrome":
    case "brave":
    case "edge":
    case "chromium":
    default:
      return new ChromiumCdpAdapter(name);
  }
}

// src/defects.ts
import crypto3 from "node:crypto";
function makeFingerprint(category, route, signature) {
  const normalized = signature.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, "<ts>").replace(/:\d+\//g, ":<port>/").trim().toLowerCase();
  return crypto3.createHash("sha256").update(`${category}|${route}|${normalized}`).digest("hex").slice(0, 16);
}
function inferRoute(flowName, failedStep, steps) {
  for (const s of [...steps, failedStep ?? "", flowName]) {
    const m = /goto\s+(\/[^\s"]*)/.exec(s) ?? /(\/[a-zA-Z0-9_/?=&-]+)/.exec(s);
    if (m?.[1]) return m[1].split("?")[0] ?? "/";
  }
  return "/";
}
function extractAndVerifyDefects(flows, engineResults = [], previousFingerprints = /* @__PURE__ */ new Set()) {
  const map = /* @__PURE__ */ new Map();
  const upsert = (record) => {
    const regressionStatus = previousFingerprints.size === 0 ? "UNKNOWN" : previousFingerprints.has(record.fingerprint) ? "RECURRING" : "NEW";
    const existing = map.get(record.fingerprint);
    if (existing) {
      existing.occurrenceCount += 1;
      for (const f of record.evidenceFiles) {
        if (!existing.evidenceFiles.includes(f)) existing.evidenceFiles.push(f);
      }
      for (const rce of record.rootCauseEvidence) {
        if (!existing.rootCauseEvidence.includes(rce)) existing.rootCauseEvidence.push(rce);
      }
      if (record.verificationStatus === "VERIFIED") existing.verificationStatus = "VERIFIED";
      if (record.confidence > existing.confidence) existing.confidence = record.confidence;
      return;
    }
    map.set(record.fingerprint, { ...record, regressionStatus, occurrenceCount: 1 });
  };
  for (const flow of flows) {
    const firstAttempt = flow.attempts[0];
    const stepActions = firstAttempt ? firstAttempt.steps.map((s) => s.action) : [];
    const route = inferRoute(flow.name, flow.failedStep, stepActions);
    const evidenceFiles = flow.artifacts.map((a) => a.file);
    const rootCauseEvidence = [];
    for (const iss of flow.issues) {
      if (iss.severity === "blocking" || iss.type === "network" || iss.type === "exception") {
        rootCauseEvidence.push(`${iss.type}: ${iss.detail.slice(0, 160)}`);
      }
    }
    if (flow.status === "FAIL" || flow.status === "FLAKY" || flow.status === "BLOCKED" || flow.status === "ERROR") {
      const category = flow.status === "BLOCKED" ? "policy" : "functional";
      const verificationStatus = flow.status === "BLOCKED" ? "BLOCKED" : flow.status === "FLAKY" ? "UNCONFIRMED" : flow.status === "ERROR" ? "INCONCLUSIVE" : "VERIFIED";
      const confidence = verificationStatus === "VERIFIED" ? flow.attempts.length >= 2 && flow.attempts.every((a) => a.status === "FAIL") ? 0.98 : 0.85 : verificationStatus === "UNCONFIRMED" ? 0.45 : 0.25;
      const lifecycle = flow.attempts.length >= 2 ? ["SUSPECTED", "EVIDENCE_COLLECTED", "REPRODUCTION_ATTEMPTED", verificationStatus] : ["SUSPECTED", "EVIDENCE_COLLECTED", verificationStatus];
      const sig = `${flow.name}|${flow.failedStep ?? ""}`;
      upsert({
        fingerprint: makeFingerprint(category, route, sig),
        title: `${flow.status}: ${flow.name}`,
        category,
        severity: flow.critical ? "critical" : "medium",
        confidence,
        verificationStatus,
        lifecycle,
        route,
        viewport: flow.viewport,
        expected: `Step "${flow.failedStep ?? flow.name}" succeeds`,
        actual: flow.error ?? flow.status,
        rootCauseEvidence,
        reproductionSteps: stepActions,
        evidenceFiles,
        ...flow.failureTextExcerpt ? { textExcerpt: flow.failureTextExcerpt } : {}
      });
    }
    for (const issue of flow.issues) {
      if (issue.type === "exception") {
        upsert({
          fingerprint: makeFingerprint("runtime-exception", route, issue.detail.split("\n")[0] ?? issue.detail),
          title: `Uncaught runtime exception on ${route}`,
          category: "runtime-exception",
          severity: "critical",
          confidence: 0.99,
          verificationStatus: "VERIFIED",
          lifecycle: ["SUSPECTED", "EVIDENCE_COLLECTED", "VERIFIED"],
          route,
          viewport: flow.viewport,
          expected: "Zero uncaught runtime exceptions",
          actual: issue.detail,
          rootCauseEvidence: [issue.detail.slice(0, 200)],
          reproductionSteps: stepActions,
          evidenceFiles
        });
      } else if (issue.type === "http5xx") {
        let ep = route;
        if (issue.url) {
          try {
            ep = new URL(issue.url).pathname;
          } catch {
            ep = route;
          }
        }
        upsert({
          fingerprint: makeFingerprint("api-5xx", ep, `${issue.method ?? "GET"} ${issue.status ?? 500}`),
          title: `Backend HTTP ${issue.status ?? 500} on ${issue.method ?? "GET"} ${ep}`,
          category: "api-5xx",
          severity: "critical",
          confidence: 0.99,
          verificationStatus: "VERIFIED",
          lifecycle: ["SUSPECTED", "EVIDENCE_COLLECTED", "VERIFIED"],
          route: ep,
          viewport: flow.viewport,
          expected: "Backend responds without 5xx error",
          actual: issue.detail,
          rootCauseEvidence: [issue.detail],
          reproductionSteps: stepActions,
          evidenceFiles
        });
      }
    }
  }
  for (const er of engineResults) {
    for (const f of er.findings) {
      if (f.severity !== "blocking") continue;
      upsert({
        fingerprint: makeFingerprint(er.engine, er.route, `${f.rule}:${f.message}`),
        title: `[${er.engine}] ${f.rule}: ${f.message}`,
        category: er.engine,
        severity: er.engine === "security" ? "high" : "medium",
        confidence: 0.92,
        verificationStatus: "VERIFIED",
        lifecycle: ["SUSPECTED", "EVIDENCE_COLLECTED", "VERIFIED"],
        route: er.route,
        expected: `Engine "${er.engine}" rule "${f.rule}" passes`,
        actual: f.message,
        rootCauseEvidence: [`${er.engine}:${f.rule}`],
        reproductionSteps: [`Navigate to ${er.route}`, `Run ${er.engine} engine`],
        evidenceFiles: f.evidence ? [f.evidence] : []
      });
    }
  }
  return [...map.values()];
}
function defectsToCsv(defects) {
  const esc2 = (v) => `"${v.replaceAll('"', '""').replace(/\r?\n/g, " ")}"`;
  const header = ["fingerprint", "verificationStatus", "regressionStatus", "category", "severity", "confidence", "route", "title", "actual", "occurrenceCount"].join(",");
  const rows = defects.map(
    (d) => [d.fingerprint, d.verificationStatus, d.regressionStatus, d.category, d.severity, String(d.confidence), d.route, d.title, d.actual, String(d.occurrenceCount)].map(esc2).join(",")
  );
  return [header, ...rows].join("\n") + "\n";
}

// src/html-report.ts
function esc(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function badgeColor(status) {
  if (status === "PASS" || status === "VERIFIED") return "#1e7e34";
  if (status === "WARN" || status === "PARTIAL" || status === "UNCONFIRMED") return "#b7791f";
  if (status === "FAIL" || status === "ERROR") return "#c53030";
  return "#4a5568";
}
function renderHtmlReport(report, extras = {}) {
  const engines = extras.engines ?? [];
  const defects = extras.defects ?? [];
  const delta = extras.delta;
  const kg = extras.knowledgeGraph;
  const gaps = extras.traceabilityGaps ?? [];
  const meta = extras.projectMeta ?? {};
  const unsupported = extras.unsupported ?? [
    "Firefox / Safari native execution (external BiDi/WebDriver endpoint required)",
    "Real physical mobile/tablet hardware verification",
    "Distributed load/stress testing (k6/Locust/JMeter adapters provided)",
    "Manual WCAG 2.2 AA review and screen-reader audits",
    "Active penetration testing / OWASP ZAP exploitation"
  ];
  const matrixCells = engines.flatMap((e) => e.coverageMatrix ?? []);
  const matrixRows = matrixCells.map(
    (c) => `<tr>
        <td><code>${esc(c.route)}</code></td>
        <td>${esc(c.viewport)} (${c.width}\xD7${c.height})</td>
        <td><span class="badge" style="background:${badgeColor(c.status)}">${esc(c.status)}</span></td>
        <td>${esc(c.issues.join("; ") || "\u2014")}</td>
      </tr>`
  ).join("\n");
  const engineCards = engines.map((e) => {
    const bp = e.breakpoints?.length ? `<div class="muted">Breakpoints: ${e.breakpoints.map((b) => `${b.fromWidth}\u2192${b.toWidth}px (${esc(b.changes.join(", "))})`).join(" \xB7 ")}</div>` : "";
    return `<div class="card">
        <div class="row"><strong>${esc(e.engine.toUpperCase())}</strong> \xB7 <span>${esc(e.route)}</span>
          <span class="badge" style="background:${badgeColor(e.status)}">${esc(e.status)}</span>
        </div>
        <div class="muted">${e.findings.length} finding(s) \xB7 ${e.durationMs}ms \xB7 Metrics: ${esc(JSON.stringify(e.metrics))}</div>
        ${bp}
        ${e.findings.length > 0 ? `<ul>${e.findings.slice(0, 12).map((f) => `<li><b>${esc(f.rule)}</b> (${esc(f.severity)}): ${esc(f.message)}</li>`).join("")}</ul>` : '<div class="muted">No issues reported.</div>'}
      </div>`;
  }).join("\n");
  const defectRows = defects.map(
    (d) => `<tr>
        <td><code>${esc(d.fingerprint)}</code></td>
        <td><span class="badge" style="background:${badgeColor(d.verificationStatus)}">${esc(d.verificationStatus)}</span></td>
        <td>${esc(d.regressionStatus)}</td>
        <td>${esc(d.category)}</td>
        <td>${esc(d.severity)}</td>
        <td>${Math.round(d.confidence * 100)}%</td>
        <td>${esc(d.route)}</td>
        <td>${esc(d.title)}<br/><span class="muted">${esc(d.actual.slice(0, 220))}</span></td>
        <td>${d.occurrenceCount}</td>
      </tr>`
  ).join("\n");
  const flowRows = report.flows.map((f) => {
    const shots = f.artifacts.map((a) => `<a href="${esc(a.file)}" target="_blank">${esc(a.kind === "failure-screenshot" ? "failure" : `a${a.attempt}`)}</a>`).join(" ");
    return `<tr>
        <td><span class="badge" style="background:${badgeColor(f.status)}">${esc(f.status)}</span></td>
        <td>${esc(f.name)}</td>
        <td>${esc(f.viewport)}</td>
        <td>${f.critical ? "critical" : "non-critical"}</td>
        <td>${esc(f.error ?? "\u2014")}</td>
        <td>${shots || "\u2014"}</td>
      </tr>`;
  }).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Rishvi AI QA Report \u2014 ${esc(report.verdict)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; background: #f4f6f9; color: #1a202c; }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 24px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; background: #102a43; color: #fff; padding: 18px 24px; border-radius: 10px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; color: #fff; font-size: 12px; font-weight: 600; }
    .verdict { font-size: 18px; padding: 6px 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 18px 0; }
    .stat { background: #fff; border: 1px solid #d9e2ec; border-radius: 8px; padding: 14px; }
    .stat .num { font-size: 24px; font-weight: 700; }
    .muted { color: #627d98; font-size: 13px; }
    section { background: #fff; border: 1px solid #d9e2ec; border-radius: 10px; padding: 18px; margin-bottom: 16px; overflow-x: auto; }
    h2 { margin-top: 0; font-size: 17px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 10px; }
    .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    code { background: #edf2f7; padding: 1px 4px; border-radius: 4px; font-size: 12px; }
    ul { margin: 8px 0 0; padding-left: 20px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <div style="font-size:20px;font-weight:700">Rishvi AI QA Report</div>
        <div style="opacity:.85;font-size:13px">${esc(report.baseUrl)} \xB7 ${esc(report.timestamp)} \xB7 ${report.durationMs}ms</div>
      </div>
      <span class="badge verdict" style="background:${badgeColor(report.verdict)}">${esc(report.verdict)} (exit ${report.exitCode})</span>
    </header>

    <div class="grid">
      <div class="stat"><div class="num">${report.summary.passed}/${report.summary.totalRuns}</div><div class="muted">Flows Passed</div></div>
      <div class="stat"><div class="num">${report.summary.failed}</div><div class="muted">Failed</div></div>
      <div class="stat"><div class="num">${report.summary.flaky}</div><div class="muted">Flaky</div></div>
      <div class="stat"><div class="num">${defects.length}</div><div class="muted">Unique Defects</div></div>
      <div class="stat"><div class="num">${engines.length}</div><div class="muted">Engine Checks</div></div>
      <div class="stat"><div class="num">${kg ? kg.discoveredRoutes.length : "\u2014"}</div><div class="muted">Routes Discovered</div></div>
    </div>

    <section>
      <h2>Run Context &amp; Environment</h2>
      <div class="muted">
        Mode: <code>${esc(meta.mode ?? "guided")}</code> \xB7
        Browser: <code>${esc(meta.browser ?? report.browser ?? "chromium")}</code> \xB7
        Role: <code>${esc(meta.role ?? "anonymous")}</code> \xB7
        Locale: <code>${esc(meta.locale ?? "default")}</code> \xB7
        Timezone: <code>${esc(meta.timezone ?? "system")}</code> \xB7
        Commit: <code>${esc(meta.commit ?? "unknown")}</code> \xB7
        Branch: <code>${esc(meta.branch ?? "unknown")}</code> \xB7
        Correlation ID: <code>${esc(meta.correlationId ?? "n/a")}</code>
      </div>
    </section>

    ${kg ? `<section>
      <h2>Discovered Application Routes &amp; Workflows</h2>
      <div class="muted">Steps: ${kg.stats.stepsExecuted}/${kg.stats.maxSteps} \xB7 Max depth: ${kg.stats.maxDepth} \xB7 Skipped destructive: ${kg.stats.skippedDestructiveCount} \xB7 APIs observed: ${kg.observedApis.length}</div>
      <p><b>Routes:</b> ${kg.discoveredRoutes.map((r) => `<code>${esc(r)}</code>`).join(" ") || "none"}</p>
      <p><b>Workflows:</b> ${kg.workflows.length > 0 ? esc(kg.workflows.map((w) => w.name).join("; ")) : "none"}</p>
    </section>` : ""}

    ${delta ? `<section>
      <h2>Historical Comparison &amp; Recommended Next Actions</h2>
      <div class="muted">Compared to: ${esc(delta.comparedToTimestamp ?? "first recorded run")}</div>
      <ul>
        <li>Newly failing flows: ${delta.newlyFailingFlows.length > 0 ? esc(delta.newlyFailingFlows.join(", ")) : "none"}</li>
        <li>Newly passing flows: ${delta.newlyPassingFlows.length > 0 ? esc(delta.newlyPassingFlows.join(", ")) : "none"}</li>
        <li>Recurring defects: ${delta.recurringDefects.length} \xB7 New: ${delta.newDefects.length} \xB7 Resolved: ${delta.resolvedDefects.length}</li>
        ${delta.recommendedScenarios.map((r) => `<li><b>Recommended:</b> ${esc(r)}</li>`).join("")}
      </ul>
    </section>` : ""}

    <section>
      <h2>Functional Flows</h2>
      <table>
        <thead><tr><th>Status</th><th>Flow</th><th>Viewport</th><th>Priority</th><th>Error</th><th>Screenshots</th></tr></thead>
        <tbody>${flowRows || '<tr><td colspan="6" class="muted">No functional flows executed.</td></tr>'}</tbody>
      </table>
    </section>

    ${defects.length > 0 ? `<section>
      <h2>Verified &amp; Deduplicated Defects</h2>
      <table>
        <thead><tr><th>Fingerprint</th><th>Verification</th><th>Regression</th><th>Category</th><th>Severity</th><th>Confidence</th><th>Route</th><th>Details</th><th>Count</th></tr></thead>
        <tbody>${defectRows}</tbody>
      </table>
    </section>` : ""}

    ${engines.length > 0 ? `<section><h2>Specialized QA Engines</h2>${engineCards}</section>` : ""}

    ${matrixRows ? `<section>
      <h2>Route \xD7 Viewport Coverage Matrix</h2>
      <table>
        <thead><tr><th>Route</th><th>Viewport</th><th>Status</th><th>Issues</th></tr></thead>
        <tbody>${matrixRows}</tbody>
      </table>
    </section>` : ""}

    ${gaps.length > 0 ? `<section><h2>Requirement Traceability Gaps</h2><ul>${gaps.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></section>` : ""}

    <section>
      <h2>Unsupported Capabilities &amp; Limitations</h2>
      <ul>
        ${unsupported.map((u) => `<li>${esc(u)}</li>`).join("")}
        ${report.notTested.map((n) => `<li>${esc(n)}</li>`).join("")}
      </ul>
    </section>
  </div>
</body>
</html>
`;
}

// src/logger.ts
import crypto4 from "node:crypto";
import fs8 from "node:fs";
import path8 from "node:path";
var StructuredLogger = class {
  correlationId;
  entries = [];
  auditPath;
  constructor(options = {}) {
    this.correlationId = options.correlationId ?? crypto4.randomUUID();
    this.redactor = options.redactor;
    this.auditPath = options.auditPath;
  }
  redactor;
  log(level, event, data) {
    const safeData = data && this.redactor ? this.redactor.redactJson(data) : data;
    const entry = {
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      level,
      correlationId: this.correlationId,
      event: this.redactor ? this.redactor.redactText(event) : event,
      ...safeData ? { data: safeData } : {}
    };
    this.entries.push(entry);
    if (this.entries.length > 1e3) this.entries.shift();
    return entry;
  }
  audit(event, data) {
    const entry = this.log("info", event, data);
    if (this.auditPath) {
      try {
        const dir = path8.dirname(this.auditPath);
        fs8.mkdirSync(dir, { recursive: true, mode: 448 });
        restrictPermissions(dir, true);
        fs8.appendFileSync(this.auditPath, JSON.stringify(entry) + "\n", { encoding: "utf8", mode: 384 });
        restrictPermissions(this.auditPath, false);
      } catch {
      }
    }
    return entry;
  }
  getEntries() {
    return [...this.entries];
  }
};

// src/planner.ts
function serializeStep(step) {
  switch (step.kind) {
    case "goto":
      return { goto: step.target };
    case "click":
      return { click: step.selector };
    case "fill":
      return { fill: [step.selector, step.value] };
    case "select":
      return { select: [step.selector, step.by === "label" ? { label: step.value } : step.value] };
    case "check":
      return { check: step.selector };
    case "uncheck":
      return { uncheck: step.selector };
    case "hover":
      return { hover: step.selector };
    case "scroll":
      return { scroll: step.selector ? step.selector : { x: step.x ?? 0, y: step.y ?? 0 } };
    case "upload":
      return { upload: [step.selector, step.filePath] };
    case "goBack":
      return { goBack: true };
    case "reload":
      return { reload: true };
    case "press":
      return { press: step.key };
    case "expectText":
      return { expectText: step.text };
    case "expectNotText":
      return { expectNotText: step.text };
    case "expectUrl":
      return { expectUrl: step.expected };
    case "expectVisible":
      return { expectVisible: step.selector };
    case "expectHidden":
      return { expectHidden: step.selector };
    case "expectDisabled":
      return { expectDisabled: step.selector };
    case "expectValue":
      return { expectValue: [step.selector, step.value] };
    case "expectCount":
      return { expectCount: [step.selector, step.count] };
    case "assertApi":
      return {
        assertApi: {
          method: step.method,
          url: step.url,
          status: step.status,
          ...step.bodyContains ? { bodyContains: step.bodyContains } : {}
        }
      };
  }
}
function serializeSpec(spec) {
  return {
    baseUrl: spec.baseUrl,
    flows: spec.flows.map((f) => ({
      name: f.name,
      critical: f.critical,
      expectedResponses: f.expectedResponses,
      steps: f.steps.map(serializeStep)
    }))
  };
}
function scoreRoute(route, learning) {
  let score = 10;
  const reasons = ["base discovery coverage (+10)"];
  if (route.changed) {
    score += 40;
    reasons.push(`changed in git diff: ${route.changedFiles.join(", ")} (+40)`);
  }
  if (route.hasAuthGuard) {
    score += 20;
    reasons.push("auth/protected route signal (+20)");
  }
  if (route.apiCalls.some((c) => ["POST", "PUT", "PATCH", "DELETE"].includes(c.method))) {
    score += 15;
    reasons.push("performs state-mutating API calls (+15)");
  }
  if (route.fields.length > 0) {
    score += 10;
    reasons.push(`contains ${route.fields.length} interactive form field(s) (+10)`);
  }
  if (/payment|checkout|order|billing|login|register|admin/i.test(route.path)) {
    score += 20;
    reasons.push("critical business journey keyword (+20)");
  }
  if (learning) {
    const routeBoost = learning.getRouteRiskBoost(route.path);
    if (routeBoost.boost > 0) {
      score += routeBoost.boost;
      reasons.push(...routeBoost.reasons);
    }
  }
  return { score, reasons };
}
function buildTestPlan(inventory, opts) {
  const maxFlows = opts.maxFlows ?? 25;
  const allowFilter = opts.includeRoutes ? new Set(opts.includeRoutes) : void 0;
  const entries = [];
  const gaps = [];
  const ranked = inventory.routes.filter((r) => !allowFilter || allowFilter.has(r.path)).map((route) => ({ route, ...scoreRoute(route, opts.learning) })).sort((a, b) => b.score - a.score || a.route.path.localeCompare(b.route.path));
  for (const { route, score, reasons } of ranked) {
    if (entries.length >= maxFlows) break;
    const smokeSteps = [{ kind: "goto", target: route.path }];
    if (route.testIds[0]) {
      smokeSteps.push({ kind: "expectVisible", selector: `[data-testid=${route.testIds[0]}]` });
    } else {
      smokeSteps.push({ kind: "expectUrl", expected: route.path });
    }
    entries.push({
      flow: {
        name: `Smoke: ${route.path}`,
        critical: true,
        expectedResponses: [],
        steps: smokeSteps
      },
      route: route.path,
      riskScore: score,
      rationale: reasons,
      category: "smoke"
    });
    const requiredOrEmail = route.fields.filter((f) => f.required || f.email);
    if (requiredOrEmail.length > 0 && entries.length < maxFlows) {
      const valSteps = [{ kind: "goto", target: route.path }];
      for (const f of requiredOrEmail) {
        if (f.email) {
          valSteps.push({ kind: "fill", selector: f.selector, value: "not-an-email" });
        } else if (f.type === "text") {
          valSteps.push({ kind: "fill", selector: f.selector, value: "QA Check" });
        }
      }
      valSteps.push({ kind: "expectUrl", expected: route.path });
      entries.push({
        flow: {
          name: `Validation draft: ${route.path}`,
          critical: false,
          expectedResponses: [],
          steps: valSteps
        },
        route: route.path,
        riskScore: Math.max(5, score - 5),
        rationale: [...reasons, "generated from static required/email field hints \u2014 review expected error message before CI gating"],
        category: "validation"
      });
      gaps.push(`Route ${route.path}: confirm expected validation error text & submit selector in generated validation draft.`);
    }
    if (route.hasAuthGuard && route.path !== "/login") {
      gaps.push(`Route ${route.path}: configure a saved session ("session": "<role>") and unauthenticated redirect assertion.`);
    }
  }
  const calledPaths = new Set(inventory.routes.flatMap((r) => r.apiCalls.map((a) => a.url)));
  for (const ep of inventory.endpoints) {
    if (!calledPaths.has(ep.path)) {
      gaps.push(`Endpoint ${ep.method} ${ep.path} (${ep.sourceFile}) has no statically matched frontend route call.`);
    }
  }
  if (entries.length === 0) {
    entries.push({
      flow: {
        name: "Smoke: /",
        critical: true,
        expectedResponses: [],
        steps: [{ kind: "goto", target: "/" }, { kind: "expectUrl", expected: "/" }]
      },
      route: "/",
      riskScore: 10,
      rationale: ["fallback smoke flow (no routes discovered statically)"],
      category: "smoke"
    });
  }
  const spec = {
    baseUrl: opts.baseUrl,
    flows: entries.map((e) => e.flow)
  };
  return {
    schemaVersion: "1.0",
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    baseUrl: opts.baseUrl,
    spec,
    jsonSpec: serializeSpec(spec),
    entries,
    traceabilityGaps: gaps
  };
}

// src/report.ts
import fs9 from "node:fs";
import path9 from "node:path";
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
  fs9.mkdirSync(path9.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs9.writeFileSync(tmp, content, "utf8");
  fs9.renameSync(tmp, filePath);
}
function writeReportFiles(outDir, report) {
  fs9.mkdirSync(outDir, { recursive: true });
  const jsonPath = path9.join(outDir, "report.json");
  const mdPath = path9.join(outDir, "report.md");
  writeAtomic(jsonPath, JSON.stringify(report, null, 2) + "\n");
  writeAtomic(mdPath, renderMarkdown(report));
  return { jsonPath, mdPath };
}

// src/runner.ts
import fs10 from "node:fs";
import path10 from "node:path";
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
function slug2(value) {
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
  const allowedRoot = fs10.existsSync(opts.uploadDir ?? path10.join(cwd, "qa")) ? fs10.realpathSync(opts.uploadDir ?? path10.join(cwd, "qa")) : path10.resolve(opts.uploadDir ?? path10.join(cwd, "qa"));
  const candidate = path10.isAbsolute(rawFilePath) ? path10.resolve(rawFilePath) : path10.resolve(cwd, rawFilePath);
  if (!fs10.existsSync(candidate) || !fs10.statSync(candidate).isFile()) {
    throw new StepFailureError(`upload file not found: ${rawFilePath}`);
  }
  const realCandidate = fs10.realpathSync(candidate);
  const rel = path10.relative(allowedRoot, realCandidate);
  if (rel.startsWith("..") || path10.isAbsolute(rel)) {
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
  const evalJs2 = async (browser, fnSource, ...args) => {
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
        ...opts.headed ? { headed: true } : {},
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
            const res = await evalJs2(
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
          () => evalJs2(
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
              await evalJs2(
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
              await evalJs2(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  el.blur();
                }`,
                step.selector
              );
              const actual = await evalJs2(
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
              const selectResult = await evalJs2(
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
              const isChecked = await evalJs2(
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
              const actualChecked = await evalJs2(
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
                const found = await evalJs2(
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
                await evalJs2(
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
              const isFileInput = await evalJs2(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  return Boolean(el instanceof HTMLInputElement && el.type === 'file');
                }`,
                step.selector
              );
              if (!isFileInput) throw new StepFailureError(`element is not <input type="file">: ${step.selector}`);
              await cdp.send("DOM.setFileInputFiles", { nodeId: qRes.nodeId, files: [resolvedFile] });
              const count = await evalJs2(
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
                () => evalJs2(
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
                () => evalJs2(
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
                  const href = await evalJs2(browser, `() => window.location.href`);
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
                () => evalJs2(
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
                () => evalJs2(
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
                  const actual = await evalJs2(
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
                  const n = await evalJs2(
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
          const durationMs = Date.now() - stepStart;
          steps.push({
            index: si,
            action: stepLabel,
            status: "PASS",
            durationMs
          });
          if (opts.verbose) {
            process.stdout.write(`  [${flow.name} \xB7 ${vp}] ${si + 1}/${flow.steps.length} ${redactor.redactText(stepLabel)} \u2192 PASS (${durationMs}ms)
`);
          }
          if (opts.slowMoMs && opts.slowMoMs > 0) {
            await sleep2(opts.slowMoMs);
          }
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
          const durationMs = Date.now() - stepStart;
          steps.push({
            index: si,
            action: stepLabel,
            status,
            durationMs,
            error: errorMsg
          });
          if (opts.verbose) {
            process.stdout.write(`  [${flow.name} \xB7 ${vp}] ${si + 1}/${flow.steps.length} ${redactor.redactText(stepLabel)} \u2192 ${status}: ${errorMsg}
`);
          }
          if ((status === "FAIL" || status === "BLOCKED") && !browser.cdp.isClosed()) {
            try {
              const excerpt = await evalJs2(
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
                fs10.mkdirSync(opts.outDir, { recursive: true });
                failureScreenshotFile = `${flowId}-${vp}-attempt${attemptNum}-failure.png`;
                fs10.writeFileSync(path10.join(opts.outDir, failureScreenshotFile), fShot.data, "base64");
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
        const currentUrl = await evalJs2(browser, `() => window.location.href`).catch(() => "");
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
            const storage = await evalJs2(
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
          const uiWarnings = await evalJs2(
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
              fs10.mkdirSync(opts.outDir, { recursive: true });
              screenshotFile = `${flowId}-${vp}-attempt${attemptNum}.png`;
              fs10.writeFileSync(path10.join(opts.outDir, screenshotFile), shot.data, "base64");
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
      const flowId = `f${String(fi + 1).padStart(2, "0")}-${slug2(flow.name)}`;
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

// src/orchestrator.ts
function writeAtomic2(filePath, content) {
  fs11.mkdirSync(path11.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs11.writeFileSync(tmp, content, "utf8");
  fs11.renameSync(tmp, filePath);
}
function readGitMeta(dir) {
  try {
    const commit = execFileSync3("git", ["-C", dir, "rev-parse", "--short", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const branch = execFileSync3("git", ["-C", dir, "rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return { commit, branch };
  } catch {
    return {};
  }
}
async function runPlatformPipeline(input) {
  const cwd = input.cwd ?? process.cwd();
  const mode = input.mode ?? (input.flowsPath ? "guided" : "autonomous");
  const learning = new LearningStore(cwd);
  const redactor = new Redactor();
  const logger = new StructuredLogger({ redactor, auditPath: path11.join(cwd, ".rishvi-qa", "audit.jsonl") });
  const browserName = input.browserName ?? "chromium";
  const adapter = createBrowserAdapter(browserName);
  const format = input.reportFormat ?? "all";
  const gitMeta = readGitMeta(input.repoPath ?? cwd);
  logger.audit("pipeline.start", { mode, browser: browserName, baseUrl: input.baseUrl ?? "from-flows", role: input.role ?? "anonymous" });
  let inventory;
  if (input.repoPath) {
    inventory = discoverRepository(input.repoPath, { ...input.diffRef ? { diffRef: input.diffRef } : {} });
    writeAtomic2(path11.join(input.outDir, "inventory.json"), JSON.stringify(inventory, null, 2) + "\n");
  }
  let knowledgeGraph;
  if ((mode === "autonomous" || mode === "combined") && input.baseUrl && adapter.getCapabilities().nativeExecution) {
    knowledgeGraph = await exploreApplication({
      baseUrl: input.baseUrl,
      mode,
      ...inventory ? { inventory } : {},
      allowHosts: input.allowHosts,
      ...input.role ? { role: input.role } : {},
      ...input.session ? { session: input.session } : {},
      maxDepth: input.maxDepth ?? 2,
      maxSteps: input.maxSteps ?? 20,
      timeoutMs: Math.max(2e4, input.settleTimeoutMs * 4),
      settleTimeoutMs: input.settleTimeoutMs,
      ...input.chromePath ? { chromePath: input.chromePath } : {},
      noSandbox: input.noSandbox,
      ...input.headed ? { headed: true } : {},
      redactor,
      outDir: input.outDir,
      cwd,
      ...input.signal ? { signal: input.signal } : {}
    });
  }
  let spec;
  let plan;
  if (input.flowsPath) {
    spec = loadSpecFile(path11.resolve(input.flowsPath));
  } else if (input.baseUrl) {
    const mergedInv = inventory ?? {
      schemaVersion: "1.0",
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      repoPath: cwd,
      changedFiles: [],
      routes: (knowledgeGraph?.discoveredRoutes ?? ["/"]).map((p) => ({
        path: p,
        sourceFile: "runtime-discovery",
        hasAuthGuard: /account|admin|auth/i.test(p),
        apiCalls: [],
        fields: [],
        testIds: [],
        changed: false,
        changedFiles: []
      })),
      endpoints: [],
      limitations: []
    };
    plan = buildTestPlan(mergedInv, { baseUrl: input.baseUrl, learning, ...input.routes ? { includeRoutes: input.routes } : {} });
    spec = plan.spec;
    writeAtomic2(path11.join(input.outDir, "plan.json"), JSON.stringify(plan, null, 2) + "\n");
  } else {
    throw new Error("provide either --flows <flows.json> or --url <baseUrl>");
  }
  for (const flow of spec.flows) {
    for (const step of flow.steps) {
      if ((step.kind === "fill" || step.kind === "expectValue") && step.envName) {
        redactor.registerSecret(process.env[step.envName]);
      }
    }
  }
  const cliOpts = {
    specPath: input.flowsPath ? path11.resolve(input.flowsPath) : path11.join(input.outDir, "plan.json"),
    outDir: input.outDir,
    allowHosts: input.allowHosts,
    viewports: input.viewports,
    stepTimeoutMs: input.stepTimeoutMs,
    commandTimeoutMs: input.commandTimeoutMs,
    settleTimeoutMs: input.settleTimeoutMs,
    retries: input.retries,
    noSandbox: input.noSandbox
  };
  if (input.uploadDir) cliOpts.uploadDir = input.uploadDir;
  if (input.session) cliOpts.session = input.session;
  if (input.chromePath) cliOpts.chromePath = input.chromePath;
  if (input.headed) cliOpts.headed = true;
  if (input.slowMoMs && input.slowMoMs > 0) cliOpts.slowMoMs = input.slowMoMs;
  if (input.verbose || input.headed) cliOpts.verbose = true;
  const report = await runSpec(spec, cliOpts, { cwd, ...input.signal ? { signal: input.signal } : {} });
  let engineResults = [];
  if (input.engines.length > 0 && report.verdict !== "BLOCKED" && report.verdict !== "ERROR") {
    const routes = input.routes?.length ? input.routes : knowledgeGraph?.discoveredRoutes?.length ? knowledgeGraph.discoveredRoutes.slice(0, 5) : inventory?.routes?.length ? [...new Set(inventory.routes.slice(0, 5).map((r) => r.path))] : ["/"];
    engineResults = await runSpecializedEngines({
      baseUrl: spec.baseUrl,
      routes,
      engines: input.engines,
      allowHosts: input.allowHosts,
      outDir: input.outDir,
      ...input.approveBaselines !== void 0 ? { approveBaselines: input.approveBaselines } : {},
      ...input.responsiveFullMatrix !== void 0 ? { responsiveFullMatrix: input.responsiveFullMatrix } : {},
      ...input.visualDiffThresholdPct !== void 0 ? { visualDiffThresholdPct: input.visualDiffThresholdPct } : {},
      ...input.perfBudget ? { perfBudget: input.perfBudget } : {},
      ...input.locale ? { locale: input.locale } : {},
      ...input.timezone ? { timezone: input.timezone } : {},
      ...input.chromePath ? { chromePath: input.chromePath } : {},
      noSandbox: input.noSandbox,
      ...input.headed ? { headed: true } : {},
      settleTimeoutMs: input.settleTimeoutMs,
      redactor,
      cwd
    });
    writeAtomic2(path11.join(input.outDir, "engines.json"), JSON.stringify(redactor.redactJson(engineResults), null, 2) + "\n");
  }
  const prevFps = learning.getPreviousFingerprints();
  const defects = redactor.redactJson(extractAndVerifyDefects(report.flows, engineResults, prevFps));
  const defectsPath = path11.join(input.outDir, "defects.json");
  writeAtomic2(defectsPath, JSON.stringify(defects, null, 2) + "\n");
  writeAtomic2(path11.join(input.outDir, "defects.csv"), redactor.redactText(defectsToCsv(defects)));
  const delta = learning.computeDelta(report, defects);
  if (input.learn) learning.recordRun(report, defects);
  const { jsonPath, mdPath } = writeReportFiles(input.outDir, report);
  const htmlPath = path11.join(input.outDir, "report.html");
  if (format === "all" || format === "html") {
    const html = renderHtmlReport(report, {
      projectMeta: {
        ...gitMeta,
        mode,
        browser: browserName,
        role: input.role ?? "anonymous",
        locale: input.locale ?? "default",
        timezone: input.timezone ?? "system",
        correlationId: logger.correlationId
      },
      engines: engineResults,
      defects,
      delta,
      ...knowledgeGraph ? { knowledgeGraph } : {},
      ...plan ? { traceabilityGaps: plan.traceabilityGaps } : {}
    });
    writeAtomic2(htmlPath, redactor.redactText(html));
  }
  logger.audit("pipeline.complete", { verdict: report.verdict, exitCode: report.exitCode, defects: defects.length, engines: engineResults.length });
  const out = {
    report,
    engineResults,
    defects,
    delta,
    paths: { jsonPath, mdPath, htmlPath, defectsPath }
  };
  if (inventory) out.inventory = inventory;
  if (knowledgeGraph) out.knowledgeGraph = knowledgeGraph;
  if (plan) out.plan = plan;
  return out;
}

// src/cli.ts
var BROWSERS = /* @__PURE__ */ new Set(["chromium", "chrome", "brave", "edge", "firefox", "safari"]);
var MODES = /* @__PURE__ */ new Set(["autonomous", "guided", "combined"]);
var REPORT_FORMATS = /* @__PURE__ */ new Set(["all", "html", "json", "md"]);
function parseSubcommandFlags(args) {
  const flags = /* @__PURE__ */ new Map();
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (!t.startsWith("--")) continue;
    const next = args[i + 1];
    if (next === void 0 || next.startsWith("--")) {
      flags.set(t, [...flags.get(t) ?? [], "true"]);
    } else {
      flags.set(t, [...flags.get(t) ?? [], next]);
      i++;
    }
  }
  return flags;
}
function parseIntFlag(name, raw, fallback, min) {
  if (raw === void 0 || raw === "") return fallback;
  if (!/^\d+$/.test(raw)) throw new ConfigError(`${name} requires a non-negative integer (got "${raw}")`);
  const n = Number(raw);
  if (n < min) throw new ConfigError(`${name} must be >= ${min} (got ${n})`);
  return n;
}
function parseFloatFlag(name, raw, fallback) {
  if (raw === void 0 || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new ConfigError(`${name} requires a non-negative number (got "${raw}")`);
  return n;
}
function parseEngineList(raw) {
  if (!raw) return ALL_SPECIALIST_ENGINES;
  const list = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  for (const e of list) {
    if (!ALL_SPECIALIST_ENGINES.includes(e)) {
      throw new ConfigError(`unknown engine "${e}" (supported: ${ALL_SPECIALIST_ENGINES.join(", ")})`);
    }
  }
  return list;
}
function parseBrowser(raw) {
  const val = (raw ?? "chromium").toLowerCase();
  if (!BROWSERS.has(val)) throw new ConfigError(`unknown --browser "${val}" (supported: ${[...BROWSERS].join(", ")})`);
  return val;
}
async function main() {
  const controller = new AbortController();
  const onSignal = (sig) => {
    process.stderr.write(`BLOCKED: received ${sig}, cancelling run and cleaning up...
`);
    controller.abort();
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  const argv = process.argv.slice(2);
  const sub = argv[0];
  try {
    if (sub === "discover") {
      const f = parseSubcommandFlags(argv.slice(1));
      const repo = f.get("--repo")?.[0] ?? process.cwd();
      const diffRef = f.get("--diff")?.[0];
      const outPath = f.get("--out")?.[0];
      const inv = discoverRepository(repo, diffRef ? { diffRef } : {});
      const json = JSON.stringify(inv, null, 2) + "\n";
      if (outPath) {
        fs12.mkdirSync(path12.dirname(path12.resolve(outPath)), { recursive: true });
        fs12.writeFileSync(path12.resolve(outPath), json, "utf8");
        process.stdout.write(`Discovered ${inv.routes.length} route(s), ${inv.endpoints.length} endpoint(s) \u2192 ${outPath}
`);
      } else {
        process.stdout.write(json);
      }
      return;
    }
    if (sub === "plan") {
      const f = parseSubcommandFlags(argv.slice(1));
      const repo = f.get("--repo")?.[0] ?? process.cwd();
      const baseUrl = f.get("--url")?.[0];
      if (!baseUrl) throw new ConfigError("plan requires --url <baseUrl>");
      const diffRef = f.get("--diff")?.[0];
      const outPath = path12.resolve(f.get("--out")?.[0] ?? "qa/flows.json");
      const routesRaw = f.get("--routes")?.[0];
      const includeRoutes = routesRaw ? routesRaw.split(",").map((s) => s.trim()).filter(Boolean) : void 0;
      const inv = discoverRepository(repo, diffRef ? { diffRef } : {});
      const learning = new LearningStore(process.cwd());
      const plan = buildTestPlan(inv, { baseUrl, learning, ...includeRoutes ? { includeRoutes } : {} });
      fs12.mkdirSync(path12.dirname(outPath), { recursive: true });
      fs12.writeFileSync(outPath, JSON.stringify(plan.jsonSpec, null, 2) + "\n", "utf8");
      fs12.writeFileSync(outPath.replace(/\.json$/i, ".plan.json"), JSON.stringify(plan, null, 2) + "\n", "utf8");
      process.stdout.write(`Planned ${plan.entries.length} flow(s) (${plan.traceabilityGaps.length} gap(s)) \u2192 ${outPath}
`);
      return;
    }
    if (sub === "explore") {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get("--url")?.[0];
      if (!baseUrl) throw new ConfigError("explore requires --url <baseUrl>");
      const outDir = path12.resolve(f.get("--out")?.[0] ?? "qa-report");
      const kg = await exploreApplication({
        baseUrl,
        mode: f.get("--mode")?.[0] ?? "autonomous",
        allowHosts: f.get("--allow") ?? [],
        ...f.get("--role")?.[0] ? { role: f.get("--role")[0] } : {},
        ...f.get("--session")?.[0] ? { session: f.get("--session")[0] } : {},
        maxDepth: parseIntFlag("--max-depth", f.get("--max-depth")?.[0], 2, 0),
        maxSteps: parseIntFlag("--max-steps", f.get("--max-steps")?.[0], 25, 1),
        settleTimeoutMs: parseIntFlag("--settle-timeout", f.get("--settle-timeout")?.[0], 5e3, 100),
        chromePath: f.get("--chrome")?.[0] ?? process.env.CHROME_PATH ?? "",
        noSandbox: f.has("--no-sandbox") || Boolean(process.env.QA_NO_SANDBOX),
        headed: f.has("--headed") || Boolean(process.env.QA_HEADED),
        outDir,
        signal: controller.signal
      });
      process.stdout.write(
        `Explored ${kg.discoveredRoutes.length} route(s), ${kg.discoveredForms.length} form(s), ${kg.observedApis.length} API(s), ${kg.issues.length} issue(s) \u2192 ${path12.join(outDir, "knowledge-graph.json")}
`
      );
      process.exitCode = kg.issues.some((i) => i.severity === "blocking") ? 1 : 0;
      return;
    }
    if (sub === "engines") {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get("--url")?.[0];
      if (!baseUrl) throw new ConfigError("engines requires --url <baseUrl>");
      const routes = (f.get("--routes")?.[0] ?? "/").split(",").map((s) => s.trim()).filter(Boolean);
      const engines = parseEngineList(f.get("--engines")?.[0]);
      const outDir = path12.resolve(f.get("--out")?.[0] ?? "qa-report");
      const maxLoadMs = parseFloatFlag("--max-load-ms", f.get("--max-load-ms")?.[0], void 0);
      const maxTtfbMs = parseFloatFlag("--max-ttfb-ms", f.get("--max-ttfb-ms")?.[0], void 0);
      const maxApiLatencyMs = parseFloatFlag("--max-api-latency-ms", f.get("--max-api-latency-ms")?.[0], void 0);
      const visualThreshold = parseFloatFlag("--visual-threshold", f.get("--visual-threshold")?.[0], void 0);
      const perfBudget = {
        ...maxLoadMs !== void 0 ? { maxLoadMs } : {},
        ...maxTtfbMs !== void 0 ? { maxTtfbMs } : {},
        ...maxApiLatencyMs !== void 0 ? { maxApiLatencyMs } : {},
        blocking: f.has("--fail-on-perf-budget")
      };
      const chromePath = f.get("--chrome")?.[0] ?? process.env.CHROME_PATH;
      const results = await runSpecializedEngines({
        baseUrl,
        routes,
        engines,
        allowHosts: f.get("--allow") ?? [],
        outDir,
        approveBaselines: f.has("--approve-baselines"),
        responsiveFullMatrix: f.has("--full-responsive"),
        ...visualThreshold !== void 0 ? { visualDiffThresholdPct: visualThreshold } : {},
        perfBudget,
        ...f.get("--locale")?.[0] ? { locale: f.get("--locale")[0] } : {},
        ...f.get("--timezone")?.[0] ? { timezone: f.get("--timezone")[0] } : {},
        ...chromePath ? { chromePath } : {},
        noSandbox: f.has("--no-sandbox") || Boolean(process.env.QA_NO_SANDBOX),
        headed: f.has("--headed") || Boolean(process.env.QA_HEADED)
      });
      fs12.mkdirSync(outDir, { recursive: true });
      fs12.writeFileSync(path12.join(outDir, "engines.json"), JSON.stringify(results, null, 2) + "\n", "utf8");
      for (const r of results) {
        process.stdout.write(`${r.status} ${r.engine} ${r.route} (${r.findings.length} finding(s))
`);
      }
      process.exitCode = results.some((r) => r.status === "FAIL" || r.status === "ERROR") ? 1 : 0;
      return;
    }
    if (sub === "run") {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get("--url")?.[0];
      const repoPath = f.get("--repo")?.[0];
      const flowsPath = f.get("--flows")?.[0];
      const diffRef = f.get("--diff")?.[0];
      const outDir = path12.resolve(f.get("--out")?.[0] ?? "qa-report");
      const modeRaw = f.get("--mode")?.[0];
      if (modeRaw && !MODES.has(modeRaw)) {
        throw new ConfigError(`invalid --mode "${modeRaw}" (expected autonomous, guided, or combined)`);
      }
      const formatRaw = f.get("--report-format")?.[0] ?? "all";
      if (!REPORT_FORMATS.has(formatRaw)) {
        throw new ConfigError(`invalid --report-format "${formatRaw}" (expected all, html, json, or md)`);
      }
      const browserName = parseBrowser(f.get("--browser")?.[0]);
      const engines = f.has("--engines") ? parseEngineList(f.get("--engines")?.[0]) : [];
      const routesRaw = f.get("--routes")?.[0];
      const routes = routesRaw ? routesRaw.split(",").map((s) => s.trim()).filter(Boolean) : void 0;
      const vpRaw = f.get("--viewport")?.[0] ?? "both";
      if (!["desktop", "mobile", "both"].includes(vpRaw)) {
        throw new ConfigError(`invalid --viewport "${vpRaw}" (expected desktop, mobile, or both)`);
      }
      const viewports = vpRaw === "desktop" ? ["desktop"] : vpRaw === "mobile" ? ["mobile"] : ["desktop", "mobile"];
      const retries = parseIntFlag("--retries", f.get("--retries")?.[0], 1, 0);
      const stepTimeoutMs = parseIntFlag("--timeout", f.get("--timeout")?.[0], 8e3, 100);
      const settleTimeoutMs = parseIntFlag("--settle-timeout", f.get("--settle-timeout")?.[0], 1e4, 100);
      const maxSteps = parseIntFlag("--max-steps", f.get("--max-steps")?.[0], 20, 1);
      const maxDepth = parseIntFlag("--max-depth", f.get("--max-depth")?.[0], 2, 0);
      const slowMoMs = parseIntFlag("--slow-mo", f.get("--slow-mo")?.[0] ?? process.env.QA_SLOW_MO, 0, 0);
      const maxLoadMs = parseFloatFlag("--max-load-ms", f.get("--max-load-ms")?.[0], void 0);
      const maxTtfbMs = parseFloatFlag("--max-ttfb-ms", f.get("--max-ttfb-ms")?.[0], void 0);
      const maxApiLatencyMs = parseFloatFlag("--max-api-latency-ms", f.get("--max-api-latency-ms")?.[0], void 0);
      const visualThreshold = parseFloatFlag("--visual-threshold", f.get("--visual-threshold")?.[0], void 0);
      const headed = f.has("--headed") || Boolean(process.env.QA_HEADED);
      const verbose = f.has("--verbose") || Boolean(process.env.QA_VERBOSE) || headed;
      const chromePath = f.get("--chrome")?.[0] ?? process.env.CHROME_PATH;
      const uploadDir = f.get("--upload-dir")?.[0];
      const session = f.get("--session")?.[0];
      const role = f.get("--role")?.[0];
      const locale = f.get("--locale")?.[0];
      const timezone = f.get("--timezone")?.[0];
      const out = await runPlatformPipeline({
        ...baseUrl ? { baseUrl } : {},
        ...repoPath ? { repoPath } : {},
        ...diffRef ? { diffRef } : {},
        ...flowsPath ? { flowsPath } : {},
        ...modeRaw ? { mode: modeRaw } : {},
        ...routes ? { routes } : {},
        outDir,
        allowHosts: f.get("--allow") ?? [],
        ...uploadDir ? { uploadDir: path12.resolve(uploadDir) } : {},
        ...session ? { session } : {},
        ...role ? { role } : {},
        ...locale ? { locale } : {},
        ...timezone ? { timezone } : {},
        browserName,
        engines,
        approveBaselines: f.has("--approve-baselines"),
        responsiveFullMatrix: f.has("--full-responsive"),
        ...visualThreshold !== void 0 ? { visualDiffThresholdPct: visualThreshold } : {},
        perfBudget: {
          ...maxLoadMs !== void 0 ? { maxLoadMs } : {},
          ...maxTtfbMs !== void 0 ? { maxTtfbMs } : {},
          ...maxApiLatencyMs !== void 0 ? { maxApiLatencyMs } : {},
          blocking: f.has("--fail-on-perf-budget")
        },
        maxSteps,
        maxDepth,
        learn: f.has("--learn"),
        reportFormat: formatRaw,
        viewports,
        stepTimeoutMs,
        commandTimeoutMs: Math.max(15e3, stepTimeoutMs + 2e3),
        settleTimeoutMs,
        retries,
        ...chromePath ? { chromePath } : {},
        noSandbox: f.has("--no-sandbox") || Boolean(process.env.QA_NO_SANDBOX),
        headed,
        slowMoMs,
        verbose,
        signal: controller.signal
      });
      for (const fl of out.report.flows) {
        process.stdout.write(`${fl.status} ${fl.viewport} ${fl.name}
`);
      }
      process.stdout.write(
        `Verdict: ${out.report.verdict} (${out.defects.length} defect(s), ${out.engineResults.length} engine check(s)) \u2192 ${out.paths.htmlPath}
`
      );
      process.exitCode = out.report.exitCode;
      return;
    }
    const opts = parseCliArgs(argv);
    const spec = loadSpecFile(opts.specPath);
    const report = await runSpec(spec, opts, { signal: controller.signal });
    const { mdPath, jsonPath } = writeReportFiles(opts.outDir, report);
    for (const f of report.flows) {
      process.stdout.write(`${f.status} ${f.viewport} ${f.name}
`);
    }
    if (report.reason) process.stderr.write(`${report.verdict}: ${report.reason}
`);
    process.stdout.write(`Verdict: ${report.verdict} \u2192 ${mdPath} (${jsonPath})
`);
    process.exitCode = report.exitCode;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`ERROR: ${msg}
`);
    process.exitCode = 3;
  } finally {
    process.removeListener("SIGINT", onSignal);
    process.removeListener("SIGTERM", onSignal);
  }
}
void main();
