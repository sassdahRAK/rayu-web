/**
 * The studio deploy flow: generated site -> Netlify/Vercel, and the link back to it.
 *
 * NOT related to deploying Rayucode itself (that is Coolify, see public/docs/
 * deploy-coolify.md). This is the user-facing feature where a prompt produces a site
 * and the user publishes it.
 *
 * FOUR STACKED DEFECTS made this completely non-functional, each silent:
 *
 *   1. the request sent a `token` field the backend DTO does not declare, and the
 *      backend validates with `forbidNonWhitelisted: true` -> 400 before any upload;
 *   2. the response guard checked `data.site` / `data.deploy`, which is bolt.diy's own
 *      Remix shape — rayu-backend returns flat `{ siteId|projectId, deployId, url }` —
 *      so a successful deploy reported "Invalid deployment response";
 *   3. the link resolved the deployment by NAME, matching `bolt-diy-<chatId>`, which
 *      nothing produces (the backend names targets `rayu-studio-<timestamp>`);
 *   4. the Vercel status fallback passed a PROJECT id to an endpoint that takes a
 *      DEPLOY id (`/v13/deployments/{id}`), so it could only 404.
 */

import fs from 'node:fs';
import path from 'node:path';

// __dirname is studio/components/deploy, so the repo root is three levels up.
const ROOT = path.join(__dirname, '..', '..', '..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const netlifyDeploy = read('studio/components/deploy/NetlifyDeploy.client.tsx');
const vercelDeploy = read('studio/components/deploy/VercelDeploy.client.tsx');
const netlifyLink = read('studio/components/chat/NetlifyDeploymentLink.client.tsx');
const vercelLink = read('studio/components/chat/VercelDeploymentLink.client.tsx');

/** Strips comments so an assertion cannot be satisfied — or broken — by prose. */
function codeOnly(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/** The object literal passed to backendFetch, so assertions do not scan the whole file. */
function requestBody(src: string): string {
  const marker = 'body: JSON.stringify({';
  const start = src.indexOf(marker);
  expect(start).toBeGreaterThan(-1);

  // Start AFTER the marker, or `body` itself reads as one of the fields being sent.
  return src.slice(start + marker.length, src.indexOf('});', start));
}

describe('the deploy request is accepted by the backend', () => {
  /*
   * `test.each`, not `it.each`: types/jest.d.ts declares BOTH `function it(...)` and
   * `const it: ItFunction`, and TypeScript resolves the function overload for property
   * access, hiding `.each`. `test` has only the const form, so it types correctly — the
   * two studio suites that use `it.each` get away with it via @ts-nocheck.
   */
  test.each([
    ['netlify', netlifyDeploy],
    ['vercel', vercelDeploy],
  ])('%s sends no token field', (_provider: string, src: string) => {
    /*
     * `forbidNonWhitelisted: true` in the backend's ValidationPipe rejects any property
     * the DTO does not declare. NetlifyDeployDto/VercelDeployDto have no `token`, so
     * including it 400s the request — and it was never needed: the backend authenticates
     * upstream with the user's own encrypted connection credential.
     */
    expect(requestBody(src)).not.toMatch(/\btoken\s*:/);
  });

  test.each([
    ['netlify', netlifyDeploy, 'siteId'],
    ['vercel', vercelDeploy, 'projectId'],
  ])('%s sends only fields the DTO declares', (_provider: string, src: string, targetField: string) => {
    const body = requestBody(src);
    const sent = [...body.matchAll(/^\s*(\w+)\s*:/gm)].map((m) => m[1]);

    // DeployFilesDto: files, sourceFiles, chatId. Plus the per-provider target id.
    const allowed = new Set([targetField, 'files', 'sourceFiles', 'chatId', 'siteName', 'framework']);

    expect(sent.length).toBeGreaterThan(0);

    for (const field of sent) {
      expect(allowed.has(field)).toBe(true);
    }
  });
});

describe('the deploy response is read with the field names the backend sends', () => {
  it('netlify reads siteId and deployId, not site and deploy', () => {
    expect(netlifyDeploy).toMatch(/!data\.siteId \|\| !data\.deployId/);

    // Comments still explain the old shape; the code must not use it.
    expect(codeOnly(netlifyDeploy)).not.toMatch(/data\.site\.id/);
    expect(codeOnly(netlifyDeploy)).not.toMatch(/!data\.site\b/);
  });

  it('vercel reads projectId and deployId, not project and deploy', () => {
    expect(vercelDeploy).toMatch(/!data\.projectId \|\| !data\.deployId/);
    expect(codeOnly(vercelDeploy)).not.toMatch(/data\.project\.id/);
    expect(codeOnly(vercelDeploy)).not.toMatch(/data\.deploy\.url/);
  });

  it('both persist the deploy id, which is what a status poll needs', () => {
    expect(netlifyDeploy).toMatch(/setLatestDeployId\('netlify', currentChatId, data\.deployId\)/);
    expect(vercelDeploy).toMatch(/setLatestDeployId\('vercel', currentChatId, data\.deployId\)/);
  });
});

describe('status is polled with a deploy id through the backend', () => {
  it('netlify polls the backend, not api.netlify.com with a browser token', () => {
    // The direct call both needed the token in the browser AND addressed the deploy via
    // `data.site.id` / `data.deploy.id`, fields that do not exist in the response.
    expect(netlifyDeploy).toMatch(/BACKEND\.deploymentStatus/);
    expect(netlifyDeploy).toMatch(/id: data\.deployId,\s*\n\s*provider: 'netlify'/);
    expect(netlifyDeploy).not.toContain('https://api.netlify.com');
  });

  it('vercel polls with the stored DEPLOY id, not the project id', () => {
    expect(vercelLink).toMatch(/getLatestDeployId\('vercel', currentChatId\)/);
    expect(vercelLink).toMatch(/id: deployId,\s*\n\s*provider: 'vercel'/);
  });

  it('vercel no longer calls api.vercel.com from the browser', () => {
    expect(vercelLink).not.toContain('https://api.vercel.com');
  });
});

describe('the deployment link resolves by id, never by name', () => {
  it('netlify matches the stored site id exactly', () => {
    expect(netlifyLink).toMatch(/site\.id === siteId/);
    expect(netlifyLink).toMatch(/getDeployTargetId\('netlify', currentChatId\)/);
  });

  it('no component matches a deployment by name substring', () => {
    // The original defect. Comments may still explain it; code must not do it.
    for (const src of [netlifyLink, vercelLink]) {
      expect(codeOnly(src)).not.toContain('bolt-diy');
      expect(codeOnly(src)).not.toMatch(/name\.includes\(/);
    }
  });

  it('vercel does not list every project on the account to find one', () => {
    // It fetched ALL projects and searched them; the id was in storage all along.
    expect(vercelLink).not.toMatch(/\/v9\/projects['"`]/);
  });

  it('falls back to the URL the deploy already reported', () => {
    /*
     * Both providers return a live URL at deploy time. Without this the link stayed
     * hidden until an async stats fetch landed, which is precisely the moment after a
     * deploy when the user looks for it.
     */
    expect(netlifyLink).toMatch(/getDeployUrl\('netlify', currentChatId\)/);
    expect(vercelLink).toMatch(/getDeployUrl\('vercel', currentChatId\)/);
  });
});

describe('deployTargets storage', () => {
  const store: Record<string, string> = {};

  beforeAll(() => {
    /*
     * `window` as well as `localStorage`: deployTargets guards every access with
     * `typeof window === 'undefined'` so it is safe during SSR, and this suite runs
     * under testEnvironment: node where that guard would otherwise make every call a
     * no-op.
     */
    Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
      },
      configurable: true,
    });
  });

  afterAll(() => {
    // Leaving a fake `window` behind would change how later suites behave.
    Reflect.deleteProperty(globalThis, 'window');
  });

  beforeEach(() => {
    for (const k of Object.keys(store)) {
      delete store[k];
    }
  });

  // Required lazily: the module reads localStorage, installed above.
  const targets = () => require('~/components/deploy/deployTargets');

  it('round-trips the target id per provider and chat', () => {
    const t = targets();
    t.setDeployTargetId('netlify', 'chat-1', 'site_abc');
    t.setDeployTargetId('vercel', 'chat-1', 'prj_xyz');

    expect(t.getDeployTargetId('netlify', 'chat-1')).toBe('site_abc');
    expect(t.getDeployTargetId('vercel', 'chat-1')).toBe('prj_xyz');

    // Providers and chats must not bleed into each other.
    expect(t.getDeployTargetId('netlify', 'chat-2')).toBeNull();
  });

  it('keeps the historical key names, so existing deployments are not orphaned', () => {
    /*
     * Users mid-session already have `netlify-site-<chatId>` / `vercel-project-<chatId>`.
     * Renaming these would lose the link between a chat and the site it deploys to,
     * causing the next deploy to create a duplicate site.
     */
    const t = targets();
    t.setDeployTargetId('netlify', 'c', 'site_1');
    t.setDeployTargetId('vercel', 'c', 'prj_1');

    expect(store['netlify-site-c']).toBe('site_1');
    expect(store['vercel-project-c']).toBe('prj_1');
  });

  it('stores the deploy id separately from the target id', () => {
    // Conflating them is defect #4: the status endpoint takes a deploy id.
    const t = targets();
    t.setDeployTargetId('vercel', 'c', 'prj_1');
    t.setLatestDeployId('vercel', 'c', 'dpl_1');

    expect(t.getDeployTargetId('vercel', 'c')).toBe('prj_1');
    expect(t.getLatestDeployId('vercel', 'c')).toBe('dpl_1');
  });

  it('round-trips the cached URL', () => {
    const t = targets();
    t.setDeployUrl('netlify', 'c', 'https://x.netlify.app');
    expect(t.getDeployUrl('netlify', 'c')).toBe('https://x.netlify.app');
  });

  it('returns null rather than throwing when storage is unavailable', () => {
    // Private-browsing modes throw on access; that must degrade to "no link", not crash
    // the chat header.
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: () => {
          throw new Error('denied');
        },
        setItem: () => {
          throw new Error('denied');
        },
      },
      configurable: true,
    });

    jest.resetModules();

    const t = require('~/components/deploy/deployTargets');
    expect(t.getDeployTargetId('netlify', 'c')).toBeNull();
    expect(() => t.setDeployTargetId('netlify', 'c', 'x')).not.toThrow();
  });
});

/**
 * Cross-repo contract check.
 *
 * The defect was a DRIFT between two repositories: the backend changed its response
 * shape and the studio kept reading the old one. Asserting the studio against the
 * backend's actual source is the only check that would have caught it.
 *
 * Skipped when rayu-backend is not checked out alongside, so CI on rayu-web alone still
 * passes — the value is in catching the drift locally, where both repos exist.
 */
const BACKEND_CONTROLLER = path.join(
  ROOT,
  '..',
  'rayucode',
  'rayu-backend',
  'src',
  'studio',
  'studio-deploy.controller.ts',
);

/*
 * Guarded with a plain `if` rather than `describe.skip`: the project's jest type shim
 * resolves `describe` to a bare function declaration, so the `.skip` property is not
 * visible to TypeScript and the build's type check fails on it.
 */
if (fs.existsSync(BACKEND_CONTROLLER)) {
  describe('the studio agrees with rayu-backend on the deploy contract', () => {
    const backend = fs.readFileSync(BACKEND_CONTROLLER, 'utf8');

    it('netlifyDeploy still returns siteId, deployId and url', () => {
      expect(backend).toMatch(
        /netlifyDeploy\([\s\S]*?Promise<\{ siteId: string; deployId: string; url: string \| null \}>/,
      );
    });

    it('vercelDeploy still returns projectId, deployId and url', () => {
      expect(backend).toMatch(
        /vercelDeploy\([\s\S]*?Promise<\{ projectId: string; deployId: string; url: string \| null \}>/,
      );
    });

    it('the status endpoint still takes a deploy id, not a project id', () => {
      // If this changes to accept a project id, the link components can be simplified.
      expect(backend).toMatch(/\/v13\/deployments\/\$\{id\}/);
      expect(backend).toMatch(/\/api\/v1\/deploys\/\$\{id\}/);
    });

    it('neither deploy DTO accepts a token, so the studio must not send one', () => {
      const dto = backend.slice(
        backend.indexOf('class NetlifyDeployDto'),
        backend.indexOf('class DeploymentStatusQueryDto'),
      );
      expect(dto).not.toMatch(/\btoken\??\s*:/);
    });

    it('the backend still rejects undeclared fields', () => {
      // This is what turns an extra property into a 400 rather than a silently ignored one.
      const main = fs.readFileSync(path.join(path.dirname(BACKEND_CONTROLLER), '..', 'main.ts'), 'utf8');
      expect(main).toMatch(/forbidNonWhitelisted:\s*true/);
    });
  });
}
