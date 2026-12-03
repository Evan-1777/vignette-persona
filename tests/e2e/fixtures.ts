import { execSync } from 'node:child_process';
import http from 'node:http';
import { chromium, expect, test as base, type Browser, type BrowserContext, type Page } from '@playwright/test';

interface CdpVersionResponse {
  webSocketDebuggerUrl?: string;
}

function getWslGatewayIp(): string | null {
  try {
    const out = execSync("ip route show default | awk '{print $3}'", {
      encoding: 'utf-8',
      timeout: 2000,
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

function fetchCdpVersion(baseUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = new URL('/json/version', baseUrl);
    const req = http.get(
      {
        hostname: url.hostname,
        port: url.port || 9222,
        path: url.pathname,
        timeout: 3000,
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} from ${url.href}`));
          return;
        }
        let body = '';
        res.setEncoding('utf-8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body) as CdpVersionResponse;
            if (!parsed.webSocketDebuggerUrl) {
              reject(new Error(`Missing webSocketDebuggerUrl from ${url.href}`));
              return;
            }
            // Keep host consistent with the reachable HTTP endpoint
            const wsUrl = new URL(parsed.webSocketDebuggerUrl);
            wsUrl.hostname = url.hostname;
            wsUrl.port = url.port || '9222';
            resolve(wsUrl.href);
          } catch (error) {
            reject(error);
          }
        });
      },
    );
    req.on('timeout', () => {
      req.destroy(new Error(`Timeout connecting to ${url.href}`));
    });
    req.on('error', reject);
  });
}

async function resolveCdpEndpoint(): Promise<string> {
  const candidates: string[] = [];
  if (process.env.CDP_URL) {
    candidates.push(process.env.CDP_URL);
  } else {
    candidates.push('http://127.0.0.1:9222');
    const gw = getWslGatewayIp();
    if (gw && gw !== '127.0.0.1') {
      candidates.push(`http://${gw}:9222`);
    }
  }

  const errors: string[] = [];
  for (const candidate of candidates) {
    try {
      return await fetchCdpVersion(candidate);
    } catch (error) {
      errors.push(`${candidate} -> ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  throw new Error(
    `Unable to connect to Windows 9222 CDP browser. Tried:\n${errors.join('\n')}\nEnsure Windows Chrome is listening on port 9222 or set CDP_URL.`,
  );
}

type WorkerFixtures = {
  cdpBrowser: Browser;
};

type TestFixtures = {
  appContext: BrowserContext;
  appPage: Page;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  cdpBrowser: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const wsEndpoint = await resolveCdpEndpoint();
      const browser = await chromium.connectOverCDP(wsEndpoint);
      try {
        await use(browser);
      } finally {
        await browser.close();
      }
    },
    { scope: 'worker' },
  ],

  appContext: async ({ cdpBrowser }, use) => {
    const context = await cdpBrowser.newContext({
      viewport: { width: 1280, height: 800 },
      colorScheme: 'light',
    });
    try {
      await use(context);
    } finally {
      await context.close();
    }
  },

  appPage: async ({ appContext }, use) => {
    const page = await appContext.newPage();
    const errors: string[] = [];

    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await use(page);

    expect(errors, `Unexpected runtime console/page errors:\n${errors.join('\n')}`).toEqual([]);
  },
});

export { expect };
