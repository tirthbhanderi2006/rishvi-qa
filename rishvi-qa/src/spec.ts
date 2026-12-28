import fs from 'node:fs';
import path from 'node:path';

export class ConfigError extends Error {
  readonly code = 'ERROR' as const;
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export interface ExpectedResponseRule {
  method: string;
  url: string;
  status: number;
}

export type FlowStep =
  | { kind: 'goto'; target: string }
  | { kind: 'click'; selector: string }
  | { kind: 'fill'; selector: string; value: string; envName?: string }
  | { kind: 'select'; selector: string; by: 'value' | 'label'; value: string }
  | { kind: 'check'; selector: string }
  | { kind: 'uncheck'; selector: string }
  | { kind: 'hover'; selector: string }
  | { kind: 'scroll'; selector?: string; x?: number; y?: number }
  | { kind: 'upload'; selector: string; filePath: string }
  | { kind: 'goBack' }
  | { kind: 'reload' }
  | { kind: 'press'; key: 'Enter' | 'Tab' | 'Escape' | 'Backspace' | 'ArrowDown' | 'ArrowUp' | 'Space' }
  | { kind: 'expectText'; text: string }
  | { kind: 'expectNotText'; text: string }
  | { kind: 'expectUrl'; expected: string }
  | { kind: 'expectVisible'; selector: string }
  | { kind: 'expectHidden'; selector: string }
  | { kind: 'expectDisabled'; selector: string }
  | { kind: 'expectValue'; selector: string; value: string; envName?: string }
  | { kind: 'expectCount'; selector: string; count: number }
  | { kind: 'assertApi'; method: string; url: string; status: number; bodyContains?: string };

export interface FlowSpec {
  name: string;
  critical: boolean;
  session?: string;
  saveSession?: string;
  expectedResponses: ExpectedResponseRule[];
  steps: FlowStep[];
}

export interface QaSpec {
  baseUrl: string;
  session?: string;
  flows: FlowSpec[];
}

export type ViewportName = 'desktop' | 'mobile';

export interface CliOptions {
  specPath: string;
  outDir: string;
  allowHosts: string[];
  uploadDir?: string;
  session?: string;
  viewports: ViewportName[];
  stepTimeoutMs: number;
  commandTimeoutMs: number;
  settleTimeoutMs: number;
  retries: number;
  chromePath?: string;
  noSandbox: boolean;
  headed?: boolean;
  slowMoMs?: number;
  verbose?: boolean;
}

const SUPPORTED_KEYS = new Set(['Enter', 'Tab', 'Escape', 'Backspace', 'ArrowDown', 'ArrowUp', 'Space']);
const SUPPORTED_STEP_NAMES = new Set([
  'goto',
  'click',
  'fill',
  'select',
  'check',
  'uncheck',
  'hover',
  'scroll',
  'upload',
  'goBack',
  'reload',
  'press',
  'expectText',
  'expectNotText',
  'expectUrl',
  'expectVisible',
  'expectHidden',
  'expectDisabled',
  'expectValue',
  'expectCount',
  'assertApi',
]);
const HTTP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);

function parsePositiveInt(flag: string, raw: string | undefined): number {
  if (raw === undefined || !/^\d+$/.test(raw)) {
    throw new ConfigError(`${flag} requires a positive integer value`);
  }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw new ConfigError(`${flag} must be greater than 0`);
  }
  return n;
}

export function parseCliArgs(argv: string[]): CliOptions {
  let specPath: string | undefined;
  let outDir = 'qa-report';
  const allowHosts: string[] = [];
  let uploadDir: string | undefined;
  let session: string | undefined;
  let viewports: ViewportName[] = ['desktop', 'mobile'];
  let stepTimeoutMs = 8000;
  let commandTimeoutMs = 15000;
  let settleTimeoutMs = 10000;
  let retries = 1;
  let chromePath = process.env.CHROME_PATH;
  let noSandbox = Boolean(process.env.QA_NO_SANDBOX);
  let headed = Boolean(process.env.QA_HEADED);
  let slowMoMs = process.env.QA_SLOW_MO ? Number(process.env.QA_SLOW_MO) : 0;
  let verbose = Boolean(process.env.QA_VERBOSE);

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (token === '--help' || token === '-h') {
      throw new ConfigError(
        'Usage: qa.mjs <flows.json> [--out <dir>] [--allow <host>] [--upload-dir <dir>] [--session <name>] [--viewport desktop|mobile|both] [--timeout <ms>] [--settle-timeout <ms>] [--retries <n>] [--chrome <path>] [--headed] [--slow-mo <ms>] [--verbose] [--no-sandbox]',
      );
    }
    if (token.startsWith('--')) {
      const next = argv[i + 1];
      const needValue = () => {
        if (next === undefined || next.startsWith('--')) {
          throw new ConfigError(`missing value for flag ${token}`);
        }
        i++;
        return next;
      };
      switch (token) {
        case '--out':
          outDir = needValue();
          break;
        case '--allow': {
          const val = needValue().trim();
          if (!val) throw new ConfigError('--allow requires a non-empty host');
          allowHosts.push(val);
          break;
        }
        case '--upload-dir':
          uploadDir = path.resolve(needValue());
          break;
        case '--session':
          session = validateSessionName(needValue());
          break;
        case '--viewport': {
          const vp = needValue();
          if (vp === 'desktop' || vp === 'mobile') viewports = [vp];
          else if (vp === 'both') viewports = ['desktop', 'mobile'];
          else throw new ConfigError(`invalid --viewport value: ${vp} (expected desktop, mobile, or both)`);
          break;
        }
        case '--timeout':
          stepTimeoutMs = parsePositiveInt('--timeout', needValue());
          commandTimeoutMs = Math.max(commandTimeoutMs, stepTimeoutMs + 2000);
          break;
        case '--command-timeout':
          commandTimeoutMs = parsePositiveInt('--command-timeout', needValue());
          break;
        case '--settle-timeout':
          settleTimeoutMs = parsePositiveInt('--settle-timeout', needValue());
          break;
        case '--retries': {
          const raw = needValue();
          if (!/^\d+$/.test(raw)) throw new ConfigError('--retries requires a non-negative integer');
          retries = Number(raw);
          break;
        }
        case '--chrome':
          chromePath = needValue();
          break;
        case '--no-sandbox':
          noSandbox = true;
          break;
        case '--headed':
          headed = true;
          break;
        case '--verbose':
          verbose = true;
          break;
        case '--slow-mo': {
          const raw = needValue();
          if (!/^\d+$/.test(raw)) throw new ConfigError('--slow-mo requires a non-negative integer');
          slowMoMs = Number(raw);
          break;
        }
        default:
          throw new ConfigError(`unknown flag: ${token}`);
      }
    } else if (specPath === undefined) {
      specPath = token;
    } else {
      throw new ConfigError(`unexpected extra positional argument: ${token}`);
    }
  }

  if (!specPath) {
    throw new ConfigError('missing flows spec path (Usage: qa.mjs <flows.json> [options])');
  }

  const opts: CliOptions = {
    specPath: path.resolve(specPath),
    outDir: path.resolve(outDir),
    allowHosts,
    viewports,
    stepTimeoutMs,
    commandTimeoutMs,
    settleTimeoutMs,
    retries,
    noSandbox,
  };
  if (uploadDir !== undefined) opts.uploadDir = uploadDir;
  if (session !== undefined) opts.session = session;
  if (chromePath !== undefined && chromePath !== '') opts.chromePath = chromePath;
  if (headed) opts.headed = true;
  if (Number.isFinite(slowMoMs) && slowMoMs > 0) opts.slowMoMs = slowMoMs;
  if (verbose || headed) opts.verbose = true;
  return opts;
}

export function validateSessionName(name: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(name)) {
    throw new ConfigError(`invalid session name "${name}" (use letters, numbers, ".", "_", "-")`);
  }
  return name;
}

function asNonEmptyString(val: unknown, label: string): string {
  if (typeof val !== 'string' || !val.trim()) {
    throw new ConfigError(`${label} must be a non-empty string`);
  }
  return val;
}

function validateStep(raw: unknown, flowLabel: string, index: number): FlowStep {
  const ctx = `${flowLabel} step #${index + 1}`;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ConfigError(`${ctx} must be an object`);
  }
  const keys = Object.keys(raw as Record<string, unknown>);
  if (keys.length !== 1) {
    throw new ConfigError(`${ctx} must have exactly one action key, got: ${keys.join(', ') || '(none)'}`);
  }
  const key = keys[0]!;
  if (!SUPPORTED_STEP_NAMES.has(key)) {
    throw new ConfigError(`${ctx}: unknown step "${key}"`);
  }
  const val = (raw as Record<string, unknown>)[key];

  switch (key) {
    case 'goto':
      return { kind: 'goto', target: asNonEmptyString(val, `${ctx}.goto`) };
    case 'click':
      return { kind: 'click', selector: asNonEmptyString(val, `${ctx}.click`) };
    case 'check':
      return { kind: 'check', selector: asNonEmptyString(val, `${ctx}.check`) };
    case 'uncheck':
      return { kind: 'uncheck', selector: asNonEmptyString(val, `${ctx}.uncheck`) };
    case 'hover':
      return { kind: 'hover', selector: asNonEmptyString(val, `${ctx}.hover`) };
    case 'scroll': {
      if (typeof val === 'string') {
        return { kind: 'scroll', selector: asNonEmptyString(val, `${ctx}.scroll`) };
      }
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const obj = val as Record<string, unknown>;
        const x = obj.x === undefined ? 0 : obj.x;
        const y = obj.y === undefined ? 0 : obj.y;
        if (typeof x !== 'number' || !Number.isFinite(x) || typeof y !== 'number' || !Number.isFinite(y)) {
          throw new ConfigError(`${ctx}.scroll x and y must be finite numbers`);
        }
        return { kind: 'scroll', x, y };
      }
      throw new ConfigError(`${ctx}.scroll must be a selector string or { x?, y? }`);
    }
    case 'upload': {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.upload must be a [selector, filePath] tuple`);
      }
      return {
        kind: 'upload',
        selector: asNonEmptyString(val[0], `${ctx}.upload[0]`),
        filePath: asNonEmptyString(val[1], `${ctx}.upload[1]`),
      };
    }
    case 'goBack':
      if (val !== true) throw new ConfigError(`${ctx}.goBack must be true`);
      return { kind: 'goBack' };
    case 'reload':
      if (val !== true) throw new ConfigError(`${ctx}.reload must be true`);
      return { kind: 'reload' };
    case 'expectText':
      return { kind: 'expectText', text: asNonEmptyString(val, `${ctx}.expectText`) };
    case 'expectNotText':
      return { kind: 'expectNotText', text: asNonEmptyString(val, `${ctx}.expectNotText`) };
    case 'expectUrl':
      return { kind: 'expectUrl', expected: asNonEmptyString(val, `${ctx}.expectUrl`) };
    case 'expectVisible':
      return { kind: 'expectVisible', selector: asNonEmptyString(val, `${ctx}.expectVisible`) };
    case 'expectHidden':
      return { kind: 'expectHidden', selector: asNonEmptyString(val, `${ctx}.expectHidden`) };
    case 'expectDisabled':
      return { kind: 'expectDisabled', selector: asNonEmptyString(val, `${ctx}.expectDisabled`) };
    case 'expectValue': {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.expectValue must be a [selector, expected] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.expectValue[0]`);
      const rawValue = val[1];
      if (typeof rawValue !== 'string') {
        throw new ConfigError(`${ctx}.expectValue[1] must be a string`);
      }
      if (rawValue.startsWith('$ENV:')) {
        const envName = rawValue.slice(5);
        if (!envName || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(envName)) {
          throw new ConfigError(`${ctx}.expectValue[1]: invalid env variable reference "${rawValue}"`);
        }
        return { kind: 'expectValue', selector, value: rawValue, envName };
      }
      return { kind: 'expectValue', selector, value: rawValue };
    }
    case 'expectCount': {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.expectCount must be a [selector, count] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.expectCount[0]`);
      const count = val[1];
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
        throw new ConfigError(`${ctx}.expectCount[1] must be a non-negative integer`);
      }
      return { kind: 'expectCount', selector, count };
    }
    case 'assertApi': {
      if (!val || typeof val !== 'object' || Array.isArray(val)) {
        throw new ConfigError(`${ctx}.assertApi must be an object`);
      }
      const obj = val as Record<string, unknown>;
      const method = asNonEmptyString(obj.method, `${ctx}.assertApi.method`).toUpperCase();
      if (!HTTP_METHODS.has(method)) {
        throw new ConfigError(`${ctx}.assertApi.method: unsupported HTTP method "${method}"`);
      }
      const url = asNonEmptyString(obj.url, `${ctx}.assertApi.url`);
      const status = obj.status;
      if (typeof status !== 'number' || !Number.isInteger(status) || status < 100 || status > 599) {
        throw new ConfigError(`${ctx}.assertApi.status must be a valid HTTP status integer (100-599)`);
      }
      const out: FlowStep = { kind: 'assertApi', method, url, status };
      if (obj.bodyContains !== undefined) {
        out.bodyContains = asNonEmptyString(obj.bodyContains, `${ctx}.assertApi.bodyContains`);
      }
      return out;
    }
    case 'press': {
      const k = asNonEmptyString(val, `${ctx}.press`);
      if (!SUPPORTED_KEYS.has(k)) {
        throw new ConfigError(`${ctx}.press: unsupported key "${k}"`);
      }
      return { kind: 'press', key: k as FlowStep extends { kind: 'press'; key: infer K } ? K : never };
    }
    case 'fill': {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.fill must be a [selector, value] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.fill[0]`);
      const rawValue = val[1];
      if (typeof rawValue !== 'string') {
        throw new ConfigError(`${ctx}.fill[1] must be a string (got ${rawValue === null ? 'null' : typeof rawValue})`);
      }
      if (rawValue.startsWith('$ENV:')) {
        const envName = rawValue.slice(5);
        if (!envName || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(envName)) {
          throw new ConfigError(`${ctx}.fill[1]: invalid env variable reference "${rawValue}"`);
        }
        return { kind: 'fill', selector, value: rawValue, envName };
      }
      return { kind: 'fill', selector, value: rawValue };
    }
    case 'select': {
      if (!Array.isArray(val) || val.length !== 2) {
        throw new ConfigError(`${ctx}.select must be a [selector, value | { label }] tuple`);
      }
      const selector = asNonEmptyString(val[0], `${ctx}.select[0]`);
      const target = val[1];
      if (typeof target === 'string') {
        return { kind: 'select', selector, by: 'value', value: target };
      }
      if (target && typeof target === 'object' && !Array.isArray(target)) {
        const obj = target as Record<string, unknown>;
        const okKeys = Object.keys(obj);
        if (okKeys.length === 1 && okKeys[0] === 'label' && typeof obj.label === 'string') {
          return { kind: 'select', selector, by: 'label', value: obj.label };
        }
      }
      throw new ConfigError(`${ctx}.select[1] must be a string value or { "label": "..." }`);
    }
    default:
      throw new ConfigError(`${ctx}: unsupported step "${key}"`);
  }
}

function validateExpectedResponse(raw: unknown, flowLabel: string, index: number): ExpectedResponseRule {
  const ctx = `${flowLabel} expectedResponses[${index}]`;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ConfigError(`${ctx} must be an object`);
  }
  const obj = raw as Record<string, unknown>;
  const method = asNonEmptyString(obj.method, `${ctx}.method`).toUpperCase();
  if (!HTTP_METHODS.has(method)) {
    throw new ConfigError(`${ctx}.method: unsupported HTTP method "${method}"`);
  }
  const url = asNonEmptyString(obj.url, `${ctx}.url`);
  const status = obj.status;
  if (typeof status !== 'number' || !Number.isInteger(status) || status < 400 || status > 499) {
    throw new ConfigError(`${ctx}.status must be an integer 4xx status (400-499); HTTP 5xx is never excludable`);
  }
  return { method, url, status };
}

export function validateSpec(raw: unknown): QaSpec {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ConfigError('spec must be a JSON object');
  }
  const obj = raw as Record<string, unknown>;
  const baseUrl = asNonEmptyString(obj.baseUrl, 'baseUrl');
  let parsedBase: URL;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    throw new ConfigError(`baseUrl is not a valid URL: ${baseUrl}`);
  }
  if (parsedBase.protocol !== 'http:' && parsedBase.protocol !== 'https:') {
    throw new ConfigError(`baseUrl must use http or https protocol: ${baseUrl}`);
  }

  let globalSession: string | undefined;
  if (obj.session !== undefined) {
    globalSession = validateSessionName(asNonEmptyString(obj.session, 'session'));
  }

  if (!Array.isArray(obj.flows) || obj.flows.length === 0) {
    throw new ConfigError('flows must be a non-empty array');
  }

  const flows: FlowSpec[] = obj.flows.map((rawFlow, fi) => {
    const label = `flows[${fi}]`;
    if (!rawFlow || typeof rawFlow !== 'object' || Array.isArray(rawFlow)) {
      throw new ConfigError(`${label} must be an object`);
    }
    const f = rawFlow as Record<string, unknown>;
    const name = asNonEmptyString(f.name, `${label}.name`);
    const flowLabel = `flow "${name}"`;

    if (f.critical !== undefined && typeof f.critical !== 'boolean') {
      throw new ConfigError(`${flowLabel}.critical must be a boolean`);
    }
    const critical = f.critical === undefined ? true : f.critical;

    let session: string | undefined;
    if (f.session !== undefined) {
      session = validateSessionName(asNonEmptyString(f.session, `${flowLabel}.session`));
    }
    let saveSession: string | undefined;
    if (f.saveSession !== undefined) {
      saveSession = validateSessionName(asNonEmptyString(f.saveSession, `${flowLabel}.saveSession`));
    }

    const expectedResponses: ExpectedResponseRule[] = [];
    if (f.expectedResponses !== undefined) {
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
    const hasExpect = steps.some((s) => s.kind.startsWith('expect') || s.kind === 'assertApi');
    if (!hasExpect) {
      throw new ConfigError(`${flowLabel} must contain at least one expect* or assertApi step`);
    }

    const flow: FlowSpec = { name, critical, expectedResponses, steps };
    if (session !== undefined) flow.session = session;
    if (saveSession !== undefined) flow.saveSession = saveSession;
    return flow;
  });

  const spec: QaSpec = { baseUrl, flows };
  if (globalSession !== undefined) spec.session = globalSession;
  return spec;
}

export function loadSpecFile(specPath: string): QaSpec {
  if (!fs.existsSync(specPath)) {
    throw new ConfigError(`spec file not found: ${specPath}`);
  }
  let text: string;
  try {
    text = fs.readFileSync(specPath, 'utf8');
  } catch (err) {
    throw new ConfigError(`cannot read spec file: ${err instanceof Error ? err.message : String(err)}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new ConfigError(`invalid JSON in ${specPath}: ${err instanceof Error ? err.message : String(err)}`);
  }
  return validateSpec(parsed);
}
