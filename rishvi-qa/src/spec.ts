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
  | { kind: 'press'; key: 'Enter' | 'Tab' | 'Escape' | 'Backspace' | 'ArrowDown' | 'ArrowUp' | 'Space' }
  | { kind: 'expectText'; text: string }
  | { kind: 'expectUrl'; expected: string }
  | { kind: 'expectVisible'; selector: string };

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
  session?: string;
  viewports: ViewportName[];
  stepTimeoutMs: number;
  commandTimeoutMs: number;
  settleTimeoutMs: number;
  retries: number;
  chromePath?: string;
  noSandbox: boolean;
}

const SUPPORTED_KEYS = new Set(['Enter', 'Tab', 'Escape', 'Backspace', 'ArrowDown', 'ArrowUp', 'Space']);
const SUPPORTED_STEP_NAMES = new Set(['goto', 'click', 'fill', 'select', 'press', 'expectText', 'expectUrl', 'expectVisible']);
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
  let session: string | undefined;
  let viewports: ViewportName[] = ['desktop', 'mobile'];
  let stepTimeoutMs = 8000;
  let commandTimeoutMs = 15000;
  let settleTimeoutMs = 10000;
  let retries = 1;
  let chromePath = process.env.CHROME_PATH;
  let noSandbox = Boolean(process.env.QA_NO_SANDBOX);

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (token === '--help' || token === '-h') {
      throw new ConfigError(
        'Usage: qa.mjs <flows.json> [--out <dir>] [--allow <host>] [--session <name>] [--viewport desktop|mobile|both] [--timeout <ms>] [--settle-timeout <ms>] [--retries <n>] [--chrome <path>]',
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
  if (session !== undefined) opts.session = session;
  if (chromePath !== undefined && chromePath !== '') opts.chromePath = chromePath;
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
    case 'expectText':
      return { kind: 'expectText', text: asNonEmptyString(val, `${ctx}.expectText`) };
    case 'expectUrl':
      return { kind: 'expectUrl', expected: asNonEmptyString(val, `${ctx}.expectUrl`) };
    case 'expectVisible':
      return { kind: 'expectVisible', selector: asNonEmptyString(val, `${ctx}.expectVisible`) };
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
    const hasExpect = steps.some((s) => s.kind.startsWith('expect'));
    if (!hasExpect) {
      throw new ConfigError(`${flowLabel} must contain at least one expect* step`);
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
