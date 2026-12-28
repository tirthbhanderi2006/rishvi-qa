import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CdpClient, CdpError } from './cdp.js';

export class BrowserLaunchError extends CdpError {
  constructor(message: string) {
    super(message, 'BROWSER_LAUNCH');
    this.name = 'BrowserLaunchError';
  }
}

export interface BrowserHandle {
  cdp: CdpClient;
  product: string;
  userDataDir: string;
  pid: number | undefined;
  didExitUnexpectedly: () => boolean;
  getExitReason: () => string | undefined;
  close: () => Promise<void>;
}

const CANDIDATE_BINARIES = [
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/brave-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/microsoft-edge',
  '/usr/bin/microsoft-edge-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

export function findBrowserBinary(explicitPath?: string): string {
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
  throw new BrowserLaunchError('no Chromium-based browser found (Brave/Chrome/Edge/Chromium); set CHROME_PATH or --chrome');
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function killProcessTree(proc: ChildProcess, signal: NodeJS.Signals): void {
  const pid = proc.pid;
  if (!pid) return;
  try {
    if (process.platform !== 'win32') {
      process.kill(-pid, signal);
    } else {
      proc.kill(signal);
    }
  } catch {
    try {
      proc.kill(signal);
    } catch {
      /* already gone */
    }
  }
}

async function cleanupProcessAndDir(proc: ChildProcess | undefined, dir: string): Promise<void> {
  if (proc && proc.exitCode === null && proc.signalCode === null) {
    const exited = new Promise<void>((resolve) => proc.once('exit', () => resolve()));
    killProcessTree(proc, 'SIGTERM');
    const race = await Promise.race([
      exited.then(() => 'exited'),
      sleep(2500).then(() => 'timeout'),
    ]);
    if (race === 'timeout' && proc.exitCode === null && proc.signalCode === null) {
      killProcessTree(proc, 'SIGKILL');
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

export interface LaunchOptions {
  width: number;
  height: number;
  chromePath?: string;
  noSandbox?: boolean;
  headed?: boolean;
  commandTimeoutMs?: number;
  launchTimeoutMs?: number;
  signal?: AbortSignal;
}

export async function launchBrowser(opts: LaunchOptions): Promise<BrowserHandle> {
  const binary = findBrowserBinary(opts.chromePath);
  const launchTimeoutMs = opts.launchTimeoutMs ?? 12000;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rishvi-qa-'));
  let proc: ChildProcess | undefined;
  let cdp: CdpClient | undefined;
  let closedByUs = false;
  let exitReason: string | undefined;
  let stderrBuf = '';

  const fullCleanup = async () => {
    closedByUs = true;
    cdp?.close();
    await cleanupProcessAndDir(proc, userDataDir);
  };

  try {
    if (opts.signal?.aborted) {
      throw new BrowserLaunchError('cancelled before browser launch');
    }

    const flags = [
      ...(opts.headed ? [`--window-size=${opts.width},${opts.height}`] : ['--headless=new']),
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-default-apps',
      '--disable-extensions',
      '--disable-popup-blocking',
      '--disable-sync',
      '--disable-dev-shm-usage',
      '--mute-audio',
      '--no-pings',
    ];
    if (opts.noSandbox) flags.push('--no-sandbox');

    proc = spawn(binary, [...flags, 'about:blank'], {
      stdio: ['ignore', 'ignore', 'pipe'],
      detached: process.platform !== 'win32',
    });

    proc.stderr?.on('data', (chunk: Buffer) => {
      if (stderrBuf.length < 4000) {
        stderrBuf += chunk.toString('utf8');
      }
    });

    let earlyExit: { code: number | null; signal: NodeJS.Signals | null } | undefined;
    let spawnError: Error | undefined;
    proc.once('error', (err) => {
      spawnError = err;
      exitReason = `browser failed to spawn: ${err.message}`;
      if (!closedByUs) cdp?.forceClose(exitReason);
    });
    proc.once('exit', (code, signal) => {
      earlyExit = { code, signal };
      exitReason = `browser exited (code=${code}, signal=${signal})`;
      if (!closedByUs) cdp?.forceClose(exitReason);
    });

    // Wait for DevToolsActivePort OR early exit OR timeout OR abort
    const portFile = path.join(userDataDir, 'DevToolsActivePort');
    const deadline = Date.now() + launchTimeoutMs;
    let port: string | undefined;

    while (Date.now() < deadline) {
      if (opts.signal?.aborted) {
        throw new BrowserLaunchError('cancelled during browser launch');
      }
      if (spawnError) {
        throw new BrowserLaunchError(`failed to launch browser "${binary}": ${spawnError.message}`);
      }
      if (earlyExit) {
        const extra = stderrBuf.trim() ? ` — ${stderrBuf.trim().slice(0, 300)}` : '';
        throw new BrowserLaunchError(
          `browser exited before DevTools port was ready (code=${earlyExit.code}, signal=${earlyExit.signal})${extra}`,
        );
      }
      if (fs.existsSync(portFile)) {
        const content = fs.readFileSync(portFile, 'utf8').trim();
        const firstLine = content.split('\n')[0]?.trim();
        if (firstLine && /^\d+$/.test(firstLine)) {
          port = firstLine;
          break;
        }
      }
      await sleep(75);
    }

    if (!port) {
      const extra = stderrBuf.trim() ? ` — ${stderrBuf.trim().slice(0, 300)}` : '';
      throw new BrowserLaunchError(`timed out after ${launchTimeoutMs}ms waiting for browser DevTools port${extra}`);
    }

    // Fetch /json/version and /json/list
    const versionRes = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(5000) });
    const versionInfo = (await versionRes.json()) as { Browser?: string };
    const product = versionInfo.Browser ?? path.basename(binary);

    let wsUrl: string | undefined;
    const listDeadline = Date.now() + 5000;
    while (Date.now() < listDeadline) {
      const targets = (await (
        await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })
      ).json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page?.webSocketDebuggerUrl) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
      await sleep(50);
    }
    if (!wsUrl) {
      throw new BrowserLaunchError('no debuggable page target exposed by browser');
    }

    cdp = await CdpClient.connect(wsUrl, opts.commandTimeoutMs ?? 15000);
    for (const domain of ['Page', 'Runtime', 'Network']) {
      await cdp.send(`${domain}.enable`);
    }
    // Discover newly opened tabs/popups so policy guard can close disallowed targets
    await cdp.send('Target.setDiscoverTargets', { discover: true }).catch(() => {});
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: opts.width,
      height: opts.height,
      deviceScaleFactor: 1,
      mobile: opts.width < 500,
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
      },
    };
  } catch (err) {
    await fullCleanup();
    throw err;
  }
}
