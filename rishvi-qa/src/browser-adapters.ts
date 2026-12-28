import { launchBrowser, findBrowserBinary, type BrowserHandle, type LaunchOptions } from './browser.js';

export type BrowserEngineName = 'chromium' | 'chrome' | 'brave' | 'edge' | 'firefox' | 'safari';

export interface BrowserCapabilities {
  nativeExecution: boolean;
  protocol: 'cdp' | 'webdriver-bidi' | 'webdriver-classic';
  supportsNetworkInterception: boolean;
  supportsEmulation: boolean;
  supportsScreenshots: boolean;
  notes: string;
}

export interface BrowserAdapter {
  readonly name: BrowserEngineName;
  getCapabilities(): BrowserCapabilities;
  isAvailable(): boolean;
  launch(opts: LaunchOptions): Promise<BrowserHandle>;
}

/**
 * Native Chromium-family adapter (Chrome, Brave, Edge, Chromium) over raw CDP WebSocket.
 */
export class ChromiumCdpAdapter implements BrowserAdapter {
  constructor(readonly name: 'chromium' | 'chrome' | 'brave' | 'edge' = 'chromium') {}

  getCapabilities(): BrowserCapabilities {
    return {
      nativeExecution: true,
      protocol: 'cdp',
      supportsNetworkInterception: true,
      supportsEmulation: true,
      supportsScreenshots: true,
      notes: 'Native execution over raw Chrome DevTools Protocol WebSocket.',
    };
  }

  isAvailable(): boolean {
    try {
      findBrowserBinary(this.preferredPath());
      return true;
    } catch {
      return false;
    }
  }

  private preferredPath(): string | undefined {
    if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
    if (this.name === 'chrome') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    if (this.name === 'brave') return '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
    if (this.name === 'edge') return '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
    return undefined;
  }

  async launch(opts: LaunchOptions): Promise<BrowserHandle> {
    const preferred = opts.chromePath ?? this.preferredPath();
    return launchBrowser({ ...opts, ...(preferred ? { chromePath: preferred } : {}) });
  }
}

/**
 * Independent WebDriver BiDi adapter interface for Firefox.
 * Uses native WebDriver BiDi protocol only.
 * Requires an external Firefox BiDi endpoint (`FIREFOX_BIDI_URL`).
 */
export class FirefoxBiDiAdapter implements BrowserAdapter {
  readonly name = 'firefox' as const;
  private readonly endpoint: string | undefined;

  constructor(endpoint = process.env.FIREFOX_BIDI_URL) {
    this.endpoint = endpoint;
  }

  getCapabilities(): BrowserCapabilities {
    return {
      nativeExecution: false,
      protocol: 'webdriver-bidi',
      supportsNetworkInterception: true,
      supportsEmulation: false,
      supportsScreenshots: true,
      notes: this.endpoint
        ? `Configured for external WebDriver BiDi endpoint: ${this.endpoint}`
        : 'UNSUPPORTED locally: set FIREFOX_BIDI_URL to connect an independent Firefox BiDi endpoint.',
    };
  }

  isAvailable(): boolean {
    return Boolean(this.endpoint);
  }

  async launch(_opts: LaunchOptions): Promise<BrowserHandle> {
    throw new Error(
      'Firefox BiDi adapter requires an external WebDriver BiDi endpoint (set FIREFOX_BIDI_URL). Chromium-only runs never claim Firefox coverage.',
    );
  }
}

/**
 * Independent W3C WebDriver Classic adapter interface for Safari (`safaridriver`).
 * Uses native W3C WebDriver protocol only.
 */
export class SafariWebDriverAdapter implements BrowserAdapter {
  readonly name = 'safari' as const;
  private readonly endpoint: string | undefined;

  constructor(endpoint = process.env.SAFARI_WEBDRIVER_URL) {
    this.endpoint = endpoint;
  }

  getCapabilities(): BrowserCapabilities {
    return {
      nativeExecution: false,
      protocol: 'webdriver-classic',
      supportsNetworkInterception: false,
      supportsEmulation: false,
      supportsScreenshots: true,
      notes: this.endpoint
        ? `Configured for external safaridriver endpoint: ${this.endpoint}`
        : 'UNSUPPORTED locally: set SAFARI_WEBDRIVER_URL to connect safaridriver.',
    };
  }

  isAvailable(): boolean {
    return Boolean(this.endpoint);
  }

  async launch(_opts: LaunchOptions): Promise<BrowserHandle> {
    throw new Error(
      'Safari WebDriver adapter requires an enabled safaridriver endpoint (set SAFARI_WEBDRIVER_URL). Chromium-only runs never claim Safari coverage.',
    );
  }
}

export function createBrowserAdapter(name: BrowserEngineName): BrowserAdapter {
  switch (name) {
    case 'firefox':
      return new FirefoxBiDiAdapter();
    case 'safari':
      return new SafariWebDriverAdapter();
    case 'chrome':
    case 'brave':
    case 'edge':
    case 'chromium':
    default:
      return new ChromiumCdpAdapter(name);
  }
}

/**
 * Optional real-device / cloud-device adapter interface.
 */
export interface DeviceCloudSession {
  provider: string;
  device: string;
  osVersion: string;
  endpointUrl: string;
}

export interface DeviceCloudAdapter {
  readonly provider: string;
  isConfigured(): boolean;
  describe(): string;
}

export class GenericDeviceCloudAdapter implements DeviceCloudAdapter {
  constructor(readonly provider: string, private readonly envVarName: string) {}
  isConfigured(): boolean {
    return Boolean(process.env[this.envVarName]);
  }
  describe(): string {
    return this.isConfigured()
      ? `${this.provider} configured via ${this.envVarName}`
      : `${this.provider} unavailable (set ${this.envVarName} to enable real-device runs)`;
  }
}

/**
 * Optional load-testing adapter descriptors (k6, Locust, JMeter).
 * Never substitutes browser timings for distributed load testing.
 */
export interface LoadTestPlan {
  tool: 'k6' | 'locust' | 'jmeter';
  command: string[];
  targetUrl: string;
  virtualUsers: number;
  durationSec: number;
  note: string;
}

export function buildLoadTestPlan(
  tool: 'k6' | 'locust' | 'jmeter',
  targetUrl: string,
  virtualUsers = 20,
  durationSec = 60,
): LoadTestPlan {
  switch (tool) {
    case 'k6':
      return {
        tool,
        command: ['k6', 'run', '--vus', String(virtualUsers), '--duration', `${durationSec}s`, 'load/script.js'],
        targetUrl,
        virtualUsers,
        durationSec,
        note: 'Non-production authorized environments only.',
      };
    case 'locust':
      return {
        tool,
        command: ['locust', '-f', 'load/locustfile.py', '--headless', '-u', String(virtualUsers), '-t', `${durationSec}s`, '--host', targetUrl],
        targetUrl,
        virtualUsers,
        durationSec,
        note: 'Non-production authorized environments only.',
      };
    case 'jmeter':
      return {
        tool,
        command: ['jmeter', '-n', '-t', 'load/testplan.jmx', `-Jtarget=${targetUrl}`, `-Jusers=${virtualUsers}`, `-Jduration=${durationSec}`],
        targetUrl,
        virtualUsers,
        durationSec,
        note: 'Non-production authorized environments only.',
      };
  }
}
