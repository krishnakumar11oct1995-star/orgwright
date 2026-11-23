import path from 'path';
import { spawn, type ChildProcess, type SpawnOptions } from 'child_process';

/**
 * Shared input validation and safe Salesforce CLI invocation for the Studio server.
 * Anything that comes from an HTTP request must pass through these checks before it
 * reaches a child process or a file path.
 */

const ALIAS_RE = /^[A-Za-z0-9_.@-]{1,80}$/;
const LOG_ID_RE = /^[a-zA-Z0-9]{15,18}$/;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function isValidAlias(value: unknown): value is string {
  return typeof value === 'string' && ALIAS_RE.test(value);
}

export function assertAlias(value: unknown, field = 'alias'): string {
  if (!isValidAlias(value)) {
    throw new ValidationError(`Invalid ${field}: must match ${ALIAS_RE}`);
  }
  return value;
}

export function assertLogId(value: unknown): string {
  if (typeof value !== 'string' || !LOG_ID_RE.test(value)) {
    throw new ValidationError('Invalid Salesforce log ID');
  }
  return value;
}

/** SObject API name, e.g. Account or My_Object__c. */
export function assertSObjectName(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(value)) {
    throw new ValidationError('Invalid SObject API name');
  }
  return value;
}

/** Instance URL must parse and use https. Returns the normalized origin-style URL. */
export function assertInstanceUrl(value: unknown): string {
  if (typeof value !== 'string') throw new ValidationError('Invalid instance URL');
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    throw new ValidationError('Invalid instance URL');
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
    throw new ValidationError('Instance URL must be an https URL');
  }
  // Only the origin is meaningful for sf; dropping path/query removes any odd characters.
  return parsed.origin;
}

/** Resolve `<baseDir>/<fileName>` and guarantee the result stays inside baseDir. */
export function safeJoin(baseDir: string, fileName: string): string {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, fileName);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new ValidationError('Resolved path escapes the base directory');
  }
  return resolved;
}

const isWindows = process.platform === 'win32';

/**
 * On Windows the Salesforce CLI is `sf.cmd`. Node (>= 18.20.2 / 20.12.2, CVE-2024-27980)
 * refuses to spawn .cmd/.bat files without a shell, so there it has to go through cmd.exe.
 * To keep that safe every argument is double-quoted, and any argument containing a character
 * that cmd.exe still interprets inside double quotes (", %, !, CR/LF, NUL) is rejected.
 * Inside double quotes cmd treats & | < > ^ ( ) as literals. On other platforms the CLI is
 * executed directly with an argument array and no shell.
 */
function quoteForCmd(arg: string): string {
  if (/["%!\r\n\0]/.test(arg)) {
    throw new ValidationError(`Argument contains characters that are not allowed: ${JSON.stringify(arg)}`);
  }
  // A trailing backslash would escape the closing quote for the target program's argv parser.
  const escaped = arg.replace(/(\\+)$/, '$1$1');
  return `"${escaped}"`;
}

/** Windows only: the full cmd.exe command line, every argument quoted and checked. */
function windowsSfCommandLine(args: string[]): string {
  return ['sf.cmd', ...args.map(quoteForCmd)].join(' ');
}

export interface RunSfOptions {
  timeout?: number;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  maxBuffer?: number;
}

/** Kill a child and (on Windows) its whole process tree, so sf's node child doesn't linger. */
function killTree(child: ChildProcess): void {
  if (!child.pid) return;
  if (isWindows) {
    try {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => {});
    } catch {
      /* ignore */
    }
  } else {
    try {
      child.kill('SIGKILL');
    } catch {
      /* ignore */
    }
  }
}

const inFlight = new Map<string, Promise<string>>();

/**
 * Asynchronously run `sf <args>` without blocking the event loop. Resolves with stdout.
 * On non-zero exit / timeout rejects with an Error carrying `stdout`, `stderr`, `status`,
 * `killed` (same shape callers used with execSync). Identical concurrent calls (same args,
 * no custom env/cwd) share one child process.
 */
export function runSf(args: string[], options: RunSfOptions = {}): Promise<string> {
  const dedupable = !options.env && !options.cwd;
  const key = dedupable ? JSON.stringify(args) : '';
  if (dedupable) {
    const pending = inFlight.get(key);
    if (pending) return pending;
  }
  const p = runSfOnce(args, options);
  if (dedupable) {
    inFlight.set(key, p);
    const clear = () => {
      if (inFlight.get(key) === p) inFlight.delete(key);
    };
    p.then(clear, clear);
  }
  return p;
}

function runSfOnce(args: string[], options: RunSfOptions): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const maxBuffer = options.maxBuffer ?? 20 * 1024 * 1024;
    let child: ChildProcess;
    try {
      const spawnOpts: SpawnOptions = {
        windowsHide: true,
        env: options.env,
        cwd: options.cwd,
        stdio: ['ignore', 'pipe', 'pipe']
      };
      child = isWindows
        ? spawn(windowsSfCommandLine(args), { ...spawnOpts, shell: true })
        : spawn('sf', args, { ...spawnOpts, shell: false });
    } catch (e) {
      reject(e);
      return;
    }

    const out: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let size = 0;
    let killed = false;
    let reason = '';
    let settled = false;

    const onData = (bucket: Buffer[]) => (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBuffer) {
        if (!killed) {
          killed = true;
          reason = 'maxBuffer exceeded';
          killTree(child);
        }
        return;
      }
      bucket.push(chunk);
    };
    child.stdout?.on('data', onData(out));
    child.stderr?.on('data', onData(errChunks));

    const timer = options.timeout
      ? setTimeout(() => {
          killed = true;
          reason = `timed out after ${options.timeout}ms`;
          killTree(child);
        }, options.timeout)
      : null;

    const finish = (code: number | null, signal: NodeJS.Signals | null, spawnErr?: Error) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      const stdout = Buffer.concat(out).toString('utf-8');
      const stderr = Buffer.concat(errChunks).toString('utf-8');
      if (!spawnErr && !killed && code === 0) {
        resolve(stdout);
        return;
      }
      const cmd = `sf ${args[0] ?? ''} ${args[1] ?? ''}`.trim();
      const msg = spawnErr
        ? `${cmd} failed: ${spawnErr.message}`
        : killed
          ? `${cmd} ${reason}`
          : `Command failed (exit ${code}): ${cmd}${stderr ? `\n${stderr}` : ''}`;
      const err: any = new Error(msg);
      err.stdout = stdout;
      err.stderr = stderr;
      err.status = code;
      err.signal = signal;
      err.killed = killed;
      if (killed && reason.startsWith('timed out')) err.code = 'ETIMEDOUT';
      reject(err);
    };
    child.on('error', (e) => finish(null, null, e));
    child.on('close', (code, signal) => finish(code, signal));
  });
}

/** Spawn `sf <args>` (async, streaming) with the same rules. */
export function spawnSf(args: string[], options: SpawnOptions = {}): ChildProcess {
  if (!isWindows) return spawn('sf', args, { windowsHide: true, ...options, shell: false });
  return spawn(windowsSfCommandLine(args), { windowsHide: true, ...options, shell: true });
}
