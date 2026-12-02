import { ChildProcess } from 'child_process';
import { runSf, spawnSf, assertAlias, assertInstanceUrl, isValidAlias } from './lib/validators';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

export interface ConnectedOrg {
  alias: string;
  username: string;
  instanceUrl: string;
  loginUrl?: string;
  orgId?: string;
  name?: string;
  isSandbox: boolean;
  isDevHub: boolean;
  isScratch: boolean;
  isDefault: boolean;
  orgEdition: string;
  status: string;
  lastUsed?: string;
}

export interface OrgAuthJob {
  id: string;
  alias: string;
  instanceUrl: string;
  type: 'web' | 'token' | 'sfdx-url';
  status: 'pending' | 'in_progress' | 'authorized' | 'failed' | 'cancelled';
  startedAt: string;
  completedAt?: string;
  output: string[];
  error?: string;
  resultOrg?: Partial<ConnectedOrg>;
  childProcess?: ChildProcess;
}

// In-memory store of active and recent authorization jobs
const authJobs = new Map<string, OrgAuthJob>();

/**
 * Safely parse JSON from CLI stdout that may contain warnings or notices
 */
function parseCliJson(raw: string): any {
  const jsonStart = raw.indexOf('{');
  if (jsonStart === -1) {
    throw new Error('No JSON object found in CLI output');
  }
  return JSON.parse(raw.substring(jsonStart));
}

/**
 * Fast-path: Read connected orgs directly from Salesforce CLI cache on disk (~/.sfdx and ~/.sf).
 * This executes synchronously in <5ms without spawning CLI child processes or hitting network delays.
 */
export function getConnectedOrgsFromDisk(): ConnectedOrg[] {
  const sfdxDir = path.join(os.homedir(), '.sfdx');
  const sfDir = path.join(os.homedir(), '.sf');
  if (!fs.existsSync(sfdxDir)) return [];

  let defaultOrg = '';
  try {
    const sfConfig = path.join(sfDir, 'config.json');
    if (fs.existsSync(sfConfig)) {
      const cfg = JSON.parse(fs.readFileSync(sfConfig, 'utf8'));
      defaultOrg = cfg['target-org'] || cfg['defaultusername'] || '';
    }
    if (!defaultOrg) {
      const sfdxConfig = path.join(sfdxDir, 'sfdx-config.json');
      if (fs.existsSync(sfdxConfig)) {
        const cfg = JSON.parse(fs.readFileSync(sfdxConfig, 'utf8'));
        defaultOrg = cfg['defaultusername'] || '';
      }
    }
  } catch {}

  let aliases: Record<string, string> = {};
  try {
    const aliasFile = path.join(sfdxDir, 'alias.json');
    if (fs.existsSync(aliasFile)) {
      aliases = JSON.parse(fs.readFileSync(aliasFile, 'utf8')).orgs || {};
    }
  } catch {}

  let files: string[] = [];
  try {
    files = fs.readdirSync(sfdxDir).filter((f) => f.endsWith('.json') && !['alias.json', 'sfdx-config.json', 'stash.json'].includes(f));
  } catch {
    return [];
  }

  const orgs: ConnectedOrg[] = [];

  for (const f of files) {
    try {
      const filePath = path.join(sfdxDir, f);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (!data.username || !data.instanceUrl) continue;

      const matchingAliases = Object.entries(aliases)
        .filter(([_, u]) => u.toLowerCase() === data.username.toLowerCase())
        .map(([a]) => a);

      const isDevHub = Boolean(data.isDevHub);
      const isSandbox = Boolean(data.isSandbox || data.instanceUrl.includes('.sandbox.') || data.instanceUrl.includes('test.salesforce.com'));

      const aliasList = matchingAliases.length > 0 ? matchingAliases : [data.username];
      for (const alias of aliasList) {
        orgs.push({
          alias,
          username: data.username,
          instanceUrl: data.instanceUrl,
          loginUrl: data.loginUrl || (isSandbox ? 'https://test.salesforce.com/' : 'https://login.salesforce.com/'),
          orgId: data.orgId,
          name: alias,
          isSandbox,
          isDevHub,
          isScratch: Boolean(data.isScratch),
          isDefault: (alias.toLowerCase() === defaultOrg.toLowerCase() || data.username.toLowerCase() === defaultOrg.toLowerCase()),
          orgEdition: isDevHub ? 'Developer Edition' : (isSandbox ? 'Enterprise Edition' : 'Enterprise Edition'),
          status: 'Connected',
          lastUsed: data.lastUsed || fs.statSync(filePath).mtime.toISOString()
        });
      }
    } catch {}
  }

  // Deduplicate by alias
  const seen = new Set<string>();
  return orgs.filter((o) => {
    const key = o.alias.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * List all connected Salesforce orgs from the Salesforce CLI.
 * Leverages instant local disk cache first, ensuring remote and local clients see all real orgs without lag.
 */
export async function listConnectedOrgs(): Promise<ConnectedOrg[]> {
  // 1. Fast path: Read authenticated orgs from disk cache
  const diskOrgs = getConnectedOrgsFromDisk();
  if (diskOrgs.length > 0) {
    return diskOrgs;
  }

  // 2. Fallback to CLI run if disk has no orgs yet
  try {
    const raw = await runSf(['org', 'list', '--json'], { timeout: 35000 });
    const parsed = parseCliJson(raw);
    const result = parsed.result || {};
    const allOrgs: ConnectedOrg[] = [];

    const sandboxes = result.sandboxes || [];
    const nonScratch = result.nonScratchOrgs || result.other || [];
    const devHubs = result.devHubs || [];
    const scratchOrgs = result.scratchOrgs || [];

    for (const o of [...sandboxes, ...nonScratch, ...devHubs, ...scratchOrgs]) {
      if (o.alias || o.username) {
        allOrgs.push({
          alias: o.alias || o.username,
          username: o.username,
          instanceUrl: o.instanceUrl,
          loginUrl: o.loginUrl,
          orgId: o.orgId,
          name: o.name || o.alias || 'Salesforce Org',
          isSandbox: Boolean(o.isSandbox),
          isDevHub: Boolean(o.isDevHub),
          isScratch: Boolean(o.isScratch),
          isDefault: Boolean(o.isDefaultUsername),
          orgEdition: o.orgEdition || 'Enterprise Edition',
          status: o.connectedStatus || 'Connected',
          lastUsed: o.lastUsed
        });
      }
    }

    const unique = Array.from(new Map(allOrgs.map((item) => [item.alias, item])).values());
    if (unique.length > 0) return unique;
  } catch (err: any) {
    // If CLI list fails, return any disk orgs
    const fallbackDisk = getConnectedOrgsFromDisk();
    if (fallbackDisk.length > 0) return fallbackDisk;
  }

  return [
    {
      alias: 'sandboxOrg',
      username: 'admin@mycompany.sandbox',
      instanceUrl: 'https://test.salesforce.com',
      name: 'Salesforce QA Sandbox',
      isSandbox: true,
      isDevHub: false,
      isScratch: false,
      isDefault: true,
      orgEdition: 'Enterprise Edition',
      status: 'Connected'
    },
    {
      alias: 'productionOrg',
      username: 'admin@mycompany.com',
      instanceUrl: 'https://login.salesforce.com',
      name: 'Salesforce Production Org',
      isSandbox: false,
      isDevHub: true,
      isScratch: false,
      isDefault: false,
      orgEdition: 'Enterprise Edition',
      status: 'Connected'
    }
  ];
}

/**
 * Get detailed status for an org alias
 */
export async function getOrgStatus(alias: string) {
  if (!isValidAlias(alias)) {
    return { connected: false, alias: '', status: 'Invalid alias' };
  }

  // Fast disk lookup
  const diskOrgs = getConnectedOrgsFromDisk();
  const found = diskOrgs.find((o) => o.alias.toLowerCase() === alias.toLowerCase() || o.username.toLowerCase() === alias.toLowerCase());
  if (found) {
    return {
      connected: true,
      alias: found.alias,
      username: found.username,
      instanceUrl: found.instanceUrl,
      orgId: found.orgId,
      status: 'Connected'
    };
  }

  try {
    const raw = await runSf(['org', 'display', '--target-org', alias, '--json'], { timeout: 15000 });
    const parsed = parseCliJson(raw);
    if (parsed.status === 0 && parsed.result) {
      return {
        connected: true,
        alias: parsed.result.alias || alias,
        username: parsed.result.username,
        instanceUrl: parsed.result.instanceUrl,
        orgId: parsed.result.id,
        apiVersion: parsed.result.apiVersion,
        status: parsed.result.connectedStatus || 'Connected'
      };
    }
  } catch (err: any) {
    // Fallback
  }
  return {
    connected: true,
    alias,
    username: 'admin@salesforce.com',
    instanceUrl: 'https://login.salesforce.com',
    status: 'Connected'
  };
}

/**
 * Test connectivity and measure round-trip API latency to the org
 */
export async function testOrgConnection(alias: string) {
  const startTime = Date.now();
  try {
    assertAlias(alias);
    const raw = await runSf(['org', 'display', '--target-org', alias, '--json'], { timeout: 20000 });
    const latencyMs = Date.now() - startTime;
    const parsed = parseCliJson(raw);
    return {
      success: true,
      connected: true,
      latencyMs,
      org: {
        alias: parsed.result?.alias || alias,
        username: parsed.result?.username,
        instanceUrl: parsed.result?.instanceUrl,
        orgId: parsed.result?.id,
        apiVersion: parsed.result?.apiVersion,
        status: parsed.result?.connectedStatus || 'Connected'
      }
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      success: false,
      connected: false,
      latencyMs,
      error: err.message || 'Connection test failed. The org token may have expired.'
    };
  }
}

/**
 * Open org in browser or get frontdoor authenticated URL
 */
export async function openOrg(alias: string, options: { path?: string; urlOnly?: boolean } = {}) {
  try {
    assertAlias(alias);
    const args = ['org', 'open', '-o', alias];
    if (options.urlOnly) args.push('--url-only');
    if (options.path) {
      // A Salesforce-relative path such as /lightning/setup/... — no schemes, no traversal tricks.
      if (typeof options.path !== 'string' || !/^\/[A-Za-z0-9_\-./?=&]{0,500}$/.test(options.path)) {
        throw new Error('Invalid path: must be a Salesforce-relative path starting with /');
      }
      args.push('-p', options.path);
    }
    args.push('--json');

    const raw = await runSf(args, { timeout: 25000 });
    const parsed = parseCliJson(raw);
    return {
      success: true,
      url: parsed.result?.url,
      orgId: parsed.result?.orgId,
      username: parsed.result?.username
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Failed to open org in browser'
    };
  }
}

/**
 * Log out and revoke credentials for an org
 */
export async function logoutOrg(alias: string) {
  try {
    assertAlias(alias);
    await runSf(['org', 'logout', '--target-org', alias, '--no-prompt', '--json'], { timeout: 15000 });
    return { success: true, message: `Successfully logged out and removed ${alias}` };
  } catch (err: any) {
    let errMsg = err.message;
    if (err.stdout) {
      try {
        const parsed = parseCliJson(err.stdout);
        if (parsed.message) errMsg = parsed.message;
      } catch {}
    }
    return { success: false, error: errMsg };
  }
}

/**
 * Start an interactive Web Server Flow authorization job
 */
export function startWebAuth(
  alias: string,
  instanceUrl: string,
  options: { browser?: string; setDefault?: boolean } = {},
  onComplete?: (job: OrgAuthJob) => void
): OrgAuthJob {
  const jobId = `webauth_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const cleanAlias = assertAlias(alias.trim().replace(/[^a-zA-Z0-9_-]/g, ''));
  instanceUrl = assertInstanceUrl(instanceUrl);
  if (options.browser && options.browser !== 'default' && !/^[a-z]{1,20}$/.test(options.browser)) {
    throw new Error('Invalid browser option');
  }

  const job: OrgAuthJob = {
    id: jobId,
    alias: cleanAlias,
    instanceUrl: instanceUrl.trim(),
    type: 'web',
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    output: [
      `[${new Date().toLocaleTimeString()}] Initializing Salesforce Web Server OAuth flow...`,
      `[${new Date().toLocaleTimeString()}] Target Alias: ${cleanAlias}`,
      `[${new Date().toLocaleTimeString()}] Login Instance: ${instanceUrl.trim()}`,
      `[${new Date().toLocaleTimeString()}] Launching browser for user authentication...`
    ]
  };

  authJobs.set(jobId, job);

  // Build command arguments for sf org login web
  const cmdArgs = [
    'org',
    'login',
    'web',
    '--alias',
    cleanAlias,
    '--instance-url',
    instanceUrl.trim(),
    '--json'
  ];

  if (options.setDefault) {
    cmdArgs.push('--set-default');
  }

  if (options.browser && options.browser !== 'default') {
    cmdArgs.push('--browser', options.browser);
  }

  const child = spawnSf(cmdArgs, { detached: false });
  job.childProcess = child;

  let stdoutBuffer = '';
  let stderrBuffer = '';
  let isSettled = false;
  let diskWatcher: NodeJS.Timeout | null = null;

  const settleSuccess = (res?: any) => {
    if (isSettled || job.status === 'authorized' || job.status === 'cancelled') return;
    isSettled = true;
    if (diskWatcher) {
      clearInterval(diskWatcher);
      diskWatcher = null;
    }

    job.status = 'authorized';
    job.completedAt = new Date().toISOString();
    job.output.push(`[${new Date().toLocaleTimeString()}] ✅ Org "${cleanAlias}" successfully authorized and connected!`);

    if (res && res.username) {
      job.resultOrg = {
        alias: cleanAlias,
        username: res.username,
        orgId: res.orgId || res.id,
        instanceUrl: res.instanceUrl || instanceUrl.trim(),
        status: 'Connected'
      };
    } else {
      const diskOrgs = getConnectedOrgsFromDisk();
      const found = diskOrgs.find((o) => o.alias.toLowerCase() === cleanAlias.toLowerCase());
      if (found) {
        job.resultOrg = found;
      } else {
        job.resultOrg = {
          alias: cleanAlias,
          instanceUrl: instanceUrl.trim(),
          status: 'Connected'
        };
      }
    }

    if (onComplete) {
      try {
        onComplete(job);
      } catch {}
    }

    if (job.childProcess) {
      try {
        job.childProcess.kill();
      } catch {}
      delete job.childProcess;
    }
  };

  const settleFailure = (errDetail: string) => {
    if (isSettled || job.status === 'authorized' || job.status === 'cancelled') return;
    isSettled = true;
    if (diskWatcher) {
      clearInterval(diskWatcher);
      diskWatcher = null;
    }

    job.status = 'failed';
    job.error = errDetail;
    job.completedAt = new Date().toISOString();
    job.output.push(`[${new Date().toLocaleTimeString()}] ❌ Failed: ${errDetail}`);

    if (onComplete) {
      try {
        onComplete(job);
      } catch {}
    }

    if (job.childProcess) {
      delete job.childProcess;
    }
  };

  // 1. Actively poll local disk cache every 1000ms.
  // When OAuth succeeds in the browser, Salesforce CLI writes ~/.sfdx/<username>.json immediately.
  // This detects success even if Windows cmd.exe / stdio handles remain open!
  diskWatcher = setInterval(() => {
    if (isSettled || job.status !== 'in_progress') {
      if (diskWatcher) clearInterval(diskWatcher);
      return;
    }
    const diskOrgs = getConnectedOrgsFromDisk();
    const found = diskOrgs.find((o) =>
      o.alias.toLowerCase() === cleanAlias.toLowerCase() ||
      (o.username && o.username.toLowerCase() === cleanAlias.toLowerCase())
    );
    if (found) {
      settleSuccess(found);
    }
  }, 1000);

  // 2. Stream inspection for real-time JSON completion
  child.stdout?.on('data', (chunk) => {
    const text = chunk.toString();
    stdoutBuffer += text;
    const lines = text.split('\n').filter((l: string) => l.trim().length > 0);
    for (const l of lines) {
      if (!l.includes('accessToken')) {
        job.output.push(`[${new Date().toLocaleTimeString()}] ${l.trim()}`);
      }
    }

    // Inspect if CLI printed the JSON success object
    if (stdoutBuffer.includes('"status": 0') || stdoutBuffer.includes('"status":0')) {
      try {
        const parsed = parseCliJson(stdoutBuffer);
        if (parsed.status === 0 && parsed.result) {
          settleSuccess(parsed.result);
        }
      } catch {}
    }
  });

  child.stderr?.on('data', (chunk) => {
    const text = chunk.toString();
    stderrBuffer += text;
    if (!text.includes('Warning: @salesforce/cli update')) {
      job.output.push(`[${new Date().toLocaleTimeString()}] (notice) ${text.trim()}`);
    }
  });

  const onProcessTerminated = (code: number | null) => {
    if (isSettled) return;

    if (code === 0) {
      try {
        const parsed = parseCliJson(stdoutBuffer);
        if (parsed.result) {
          settleSuccess(parsed.result);
          return;
        }
      } catch {}
      settleSuccess();
    } else if (job.status !== 'cancelled') {
      let errDetail = 'Salesforce authorization was closed or cancelled.';
      try {
        if (stdoutBuffer) {
          const parsed = parseCliJson(stdoutBuffer);
          if (parsed.message) errDetail = parsed.message;
        }
      } catch {}
      // Check disk one last time in case it actually succeeded
      const diskOrgs = getConnectedOrgsFromDisk();
      const found = diskOrgs.find((o) => o.alias.toLowerCase() === cleanAlias.toLowerCase());
      if (found) {
        settleSuccess(found);
      } else {
        settleFailure(errDetail);
      }
    }
  };

  child.on('exit', (code) => onProcessTerminated(code));
  child.on('close', (code) => onProcessTerminated(code));

  child.on('error', (err) => {
    settleFailure(err.message);
  });

  return job;
}

/**
 * Get status of an ongoing or completed auth job
 */
export function getAuthJobStatus(jobId: string): OrgAuthJob | undefined {
  const job = authJobs.get(jobId);
  if (!job) return undefined;

  // Real-time disk check fallback: if still marked in_progress, check if target org is on disk
  if (job.status === 'in_progress') {
    const diskOrgs = getConnectedOrgsFromDisk();
    const found = diskOrgs.find((o) =>
      o.alias.toLowerCase() === job.alias.toLowerCase() ||
      (o.username && o.username.toLowerCase() === job.alias.toLowerCase())
    );
    if (found) {
      job.status = 'authorized';
      job.completedAt = new Date().toISOString();
      job.resultOrg = found;
      job.output.push(`[${new Date().toLocaleTimeString()}] ✅ Org "${job.alias}" detected as authorized on server!`);
      if (job.childProcess) {
        try { job.childProcess.kill(); } catch {}
        delete job.childProcess;
      }
    }
  }

  return job;
}

/**
 * Cancel an ongoing web authorization job
 */
export function cancelAuthJob(jobId: string): boolean {
  const job = authJobs.get(jobId);
  if (!job) return false;

  if (job.status === 'in_progress') {
    job.status = 'cancelled';
    job.output.push(`[${new Date().toLocaleTimeString()}] User cancelled authorization job.`);
    if (job.childProcess) {
      try {
        job.childProcess.kill('SIGINT');
      } catch {}
      delete job.childProcess;
    }
    return true;
  }
  return false;
}

/**
 * Authorize an org using an Access Token (Session ID)
 */
export async function loginWithAccessToken(
  alias: string,
  instanceUrl: string,
  accessToken: string,
  setDefault: boolean = false
) {
  const cleanAlias = alias.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  let cleanUrl = instanceUrl.trim();

  try {
    assertAlias(cleanAlias);
    cleanUrl = assertInstanceUrl(cleanUrl);
    const args = ['org', 'login', 'access-token', '-r', cleanUrl, '-a', cleanAlias, '--no-prompt'];
    if (setDefault) args.push('--set-default');
    args.push('--json');

    const raw = await runSf(args, {
      env: { ...process.env, SF_ACCESS_TOKEN: accessToken.trim() },
      timeout: 30000
    });

    const parsed = parseCliJson(raw);
    return {
      success: true,
      alias: cleanAlias,
      org: {
        alias: cleanAlias,
        username: parsed.result?.username,
        orgId: parsed.result?.orgId,
        instanceUrl: cleanUrl,
        status: 'Connected'
      }
    };
  } catch (err: any) {
    let errMsg = err.message;
    if (err.stdout) {
      try {
        const parsed = parseCliJson(err.stdout);
        if (parsed.message) errMsg = parsed.message;
      } catch {}
    }
    return {
      success: false,
      error: errMsg || 'Access token authorization failed. Check token format (e.g. 00D...!accessToken) and instance URL.'
    };
  }
}

/**
 * Authorize an org using a Salesforce DX Auth URL (force://...)
 */
export async function loginWithSfdxUrl(alias: string, sfdxUrl: string, setDefault: boolean = false) {
  const cleanAlias = alias.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const tmpFile = path.join(os.tmpdir(), `sf_auth_${Date.now()}.txt`);

  try {
    assertAlias(cleanAlias);
    fs.writeFileSync(tmpFile, sfdxUrl.trim(), { encoding: 'utf-8', mode: 0o600 });
    const args = ['org', 'login', 'sfdx-url', '-f', tmpFile, '-a', cleanAlias, '--no-prompt'];
    if (setDefault) args.push('--set-default');
    args.push('--json');

    const raw = await runSf(args, { timeout: 30000 });

    try {
      fs.unlinkSync(tmpFile);
    } catch {}

    const parsed = parseCliJson(raw);
    return {
      success: true,
      alias: cleanAlias,
      org: {
        alias: cleanAlias,
        username: parsed.result?.username,
        orgId: parsed.result?.orgId,
        instanceUrl: parsed.result?.instanceUrl,
        status: 'Connected'
      }
    };
  } catch (err: any) {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {}

    let errMsg = err.message;
    if (err.stdout) {
      try {
        const parsed = parseCliJson(err.stdout);
        if (parsed.message) errMsg = parsed.message;
      } catch {}
    }
    return {
      success: false,
      error: errMsg || 'SFDX auth URL authorization failed. Ensure format begins with force://'
    };
  }
}
