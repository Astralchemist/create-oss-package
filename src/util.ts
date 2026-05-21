import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const RESERVED_PACKAGE_NAMES = new Set([
  'node_modules',
  'favicon.ico',
  '.',
  '..',
  '',
]);

const NPM_NAME_RULES = /^(?:@[a-z0-9][a-z0-9-_.]*\/)?[a-z0-9][a-z0-9-_.]*$/;

export interface NameValidation {
  ok: boolean;
  reason?: string;
}

export function validateNpmName(name: string): NameValidation {
  if (!name || name.length === 0) return { ok: false, reason: 'name is empty' };
  if (name.length > 214) return { ok: false, reason: 'name is longer than 214 characters' };
  if (RESERVED_PACKAGE_NAMES.has(name)) return { ok: false, reason: `${name} is reserved` };
  if (name.startsWith('.') || name.startsWith('_')) {
    return { ok: false, reason: 'name cannot start with "." or "_"' };
  }
  if (name !== name.toLowerCase()) {
    return { ok: false, reason: 'name must be all lowercase' };
  }
  if (!NPM_NAME_RULES.test(name)) {
    return { ok: false, reason: 'name contains characters not allowed by npm (use a-z, 0-9, -, _, .)' };
  }
  return { ok: true };
}

export async function isNpmNameAvailable(name: string): Promise<boolean> {
  try {
    const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    return response.status === 404;
  } catch {
    // If the registry is unreachable, treat as available — better to scaffold
    // and let `npm publish` fail loudly than to block on a network blip.
    return true;
  }
}

export async function isGhRepoAvailable(user: string, name: string): Promise<boolean | null> {
  try {
    const result = await exec('gh', ['api', `repos/${user}/${name}`, '--silent'], { quiet: true });
    return result.code !== 0; // non-zero from gh api means repo doesn't exist
  } catch {
    return null; // gh not installed or unauthenticated
  }
}

export interface ExecOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  quiet?: boolean;
  input?: string;
}

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
}

export function exec(cmd: string, args: string[], options: ExecOptions = {}): Promise<ExecResult> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: options.quiet ? ['pipe', 'pipe', 'pipe'] : ['pipe', 'inherit', 'inherit'],
    });

    let stdout = '';
    let stderr = '';

    if (options.quiet) {
      child.stdout?.on('data', (chunk) => {
        stdout += chunk.toString();
      });
      child.stderr?.on('data', (chunk) => {
        stderr += chunk.toString();
      });
    }

    if (options.input) {
      child.stdin?.write(options.input);
      child.stdin?.end();
    }

    child.on('close', (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });

    child.on('error', () => {
      resolve({ code: 127, stdout, stderr });
    });
  });
}

export async function writeFileEnsureDir(path: string, content: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content, 'utf-8');
}

export function targetDirExists(path: string): boolean {
  return existsSync(path);
}

export async function gitConfigValue(key: string): Promise<string | null> {
  const result = await exec('git', ['config', '--get', key], { quiet: true });
  if (result.code !== 0) return null;
  const trimmed = result.stdout.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function ghCurrentUser(): Promise<string | null> {
  const result = await exec('gh', ['api', 'user', '--jq', '.login'], { quiet: true });
  if (result.code !== 0) return null;
  const trimmed = result.stdout.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function hasCommand(cmd: string): Promise<boolean> {
  const result = await exec('which', [cmd], { quiet: true });
  return result.code === 0;
}

export function substituteVars(content: string, vars: Record<string, unknown>): string {
  return content.replace(/\{\{([A-Z_]+)\}\}/g, (match, key: string) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      const v = vars[key];
      return v == null ? '' : String(v);
    }
    return match;
  });
}

export function currentYear(): string {
  // OSSP_YEAR is a test-only escape hatch so snapshot tests stay deterministic
  // across calendar years. Not documented in --help on purpose.
  return process.env.OSSP_YEAR ?? String(new Date().getFullYear());
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
