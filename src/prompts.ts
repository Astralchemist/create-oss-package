import * as p from '@clack/prompts';
import pc from 'picocolors';
import {
  ghCurrentUser,
  gitConfigValue,
  isGhRepoAvailable,
  isNpmNameAvailable,
  validateNpmName,
} from './util.js';
import type { TemplateName } from './templates.js';

export interface AnswerSet {
  packageName: string;
  repoName: string;
  description: string;
  authorName: string;
  authorEmail: string;
  ghUser: string;
  license: 'MIT' | 'Apache-2.0' | 'ISC';
  template: TemplateName;
  keywords: string[];
  shouldGitInit: boolean;
  shouldGhRepo: boolean;
  shouldInstall: boolean;
}

export interface FlagSet {
  name: string | undefined;
  description: string | undefined;
  author: string | undefined;
  ghUser: string | undefined;
  license: string | undefined;
  template: string | undefined;
  keywords: string | undefined;
  yes: boolean;
  noGit: boolean;
  ghRepo: boolean;
  noInstall: boolean;
}

function deriveRepoName(packageName: string): string {
  // For scoped packages (@user/name), the GitHub repo name is just the trailing part.
  const m = packageName.match(/^@[^/]+\/(.+)$/);
  return m && m[1] ? m[1] : packageName;
}

function parseKeywords(input: string): string[] {
  return input
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function askPackageName(initial: string, ghUser: string): Promise<string> {
  while (true) {
    const value = (await p.text({
      message: 'Package name (npm)',
      placeholder: 'my-awesome-thing or @scope/my-awesome-thing',
      initialValue: initial,
      validate: (v) => {
        if (!v) return 'Required';
        const check = validateNpmName(v);
        if (!check.ok) return check.reason;
        return undefined;
      },
    })) as string;

    if (p.isCancel(value)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }

    const available = await isNpmNameAvailable(value);
    if (available) {
      p.log.success(pc.green(`✓ "${value}" is available on npm`));
      return value;
    }

    p.log.warn(pc.yellow(`✗ "${value}" is already taken on npm`));

    const scoped = ghUser ? `@${ghUser.toLowerCase()}/${deriveRepoName(value)}` : null;

    const choice = (await p.select({
      message: 'What now?',
      options: [
        ...(scoped
          ? [{ value: 'scope', label: `Use scoped name: ${scoped}`, hint: 'recommended' }]
          : []),
        { value: 'rename', label: 'Pick a different name' },
        { value: 'force', label: 'Continue with this name anyway', hint: '(publish will fail)' },
      ],
      initialValue: scoped ? 'scope' : 'rename',
    })) as string;

    if (p.isCancel(choice)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }
    if (choice === 'force') return value;
    if (choice === 'scope' && scoped) return scoped;
    // else rename → loop
  }
}

export async function gatherAnswers(
  defaults: { cwdName: string; gitAuthor: string | null; gitEmail: string | null },
  flags: FlagSet,
): Promise<AnswerSet> {
  const yes = flags.yes;

  // Try to read sensible defaults
  const ghUser =
    flags.ghUser ??
    (await ghCurrentUser()) ??
    (await gitConfigValue('github.user')) ??
    '';

  const authorName = flags.author ?? defaults.gitAuthor ?? '';
  const authorEmail = defaults.gitEmail ?? '';

  let packageName: string;
  let description: string;
  let license: 'MIT' | 'Apache-2.0' | 'ISC';
  let template: TemplateName;
  let keywords: string[];
  let shouldGitInit: boolean;
  let shouldGhRepo: boolean;
  let shouldInstall: boolean;
  let finalGhUser: string;

  if (yes) {
    // Non-interactive: every required field must be provided as a flag or default
    packageName = flags.name ?? defaults.cwdName;
    const check = validateNpmName(packageName);
    if (!check.ok) {
      console.error(pc.red(`Invalid package name "${packageName}": ${check.reason}`));
      process.exit(1);
    }
    description = flags.description ?? '';
    license = (flags.license?.toUpperCase() as 'MIT' | 'APACHE-2.0' | 'ISC') === 'APACHE-2.0' ? 'Apache-2.0' : ((flags.license?.toUpperCase() as 'MIT' | 'ISC') ?? 'MIT');
    template = (flags.template as TemplateName) ?? 'library';
    keywords = flags.keywords ? parseKeywords(flags.keywords) : [];
    shouldGitInit = !flags.noGit;
    shouldGhRepo = flags.ghRepo;
    shouldInstall = !flags.noInstall;
    finalGhUser = ghUser;
  } else {
    p.intro(pc.bgCyan(pc.black(' create-oss-package ')));

    packageName = await askPackageName(flags.name ?? defaults.cwdName, ghUser);

    description =
      flags.description ??
      ((await p.text({
        message: 'One-line description',
        placeholder: 'What does this package do?',
        validate: (v) => (v && v.length > 0 ? undefined : 'Required'),
      })) as string);
    if (p.isCancel(description)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }

    finalGhUser = ghUser;
    if (!finalGhUser) {
      finalGhUser = (await p.text({
        message: 'GitHub username (for repo URL + scoped name)',
        placeholder: 'octocat',
        validate: (v) => (v && v.length > 0 ? undefined : 'Required'),
      })) as string;
      if (p.isCancel(finalGhUser)) {
        p.cancel('Cancelled.');
        process.exit(0);
      }
    }

    type LicenseId = 'MIT' | 'Apache-2.0' | 'ISC';
    const licenseOptions: Array<{ value: LicenseId; label: string; hint: string }> = [
      { value: 'MIT', label: 'MIT', hint: 'permissive — recommended for libraries' },
      { value: 'Apache-2.0', label: 'Apache-2.0', hint: 'permissive + patent grant' },
      { value: 'ISC', label: 'ISC', hint: 'simpler MIT-equivalent' },
    ];
    const licensePick = (await p.select({
      message: 'License',
      options: licenseOptions,
      initialValue: 'MIT' as LicenseId,
    })) as LicenseId;
    if (p.isCancel(licensePick)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }
    license = licensePick;

    const templateOptions: Array<{ value: TemplateName; label: string; hint: string }> = [
      { value: 'library', label: 'library', hint: 'pure TypeScript library (default)' },
      {
        value: 'web-fetch',
        label: 'web-fetch',
        hint: 'Web Fetch API native, includes deployable Next.js example',
      },
      {
        value: 'cli',
        label: 'cli',
        hint: 'executable command-line tool with bin entry + parseArgs',
      },
    ];
    const templatePick = (await p.select({
      message: 'Template',
      options: templateOptions,
      initialValue: 'library' as TemplateName,
    })) as TemplateName;
    if (p.isCancel(templatePick)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }
    template = templatePick;

    const keywordsInput = (await p.text({
      message: 'Keywords (comma-separated)',
      placeholder: 'video, hls, proxy',
      initialValue: flags.keywords ?? '',
    })) as string;
    if (p.isCancel(keywordsInput)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }
    keywords = parseKeywords(keywordsInput);

    const gitInitPick = (await p.confirm({
      message: 'Initialize git repository and make first commit?',
      initialValue: !flags.noGit,
    })) as boolean;
    if (p.isCancel(gitInitPick)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }
    shouldGitInit = gitInitPick;

    if (shouldGitInit) {
      const ghRepoPick = (await p.confirm({
        message: `Create public GitHub repo at ${finalGhUser}/${deriveRepoName(packageName)} and push?`,
        initialValue: flags.ghRepo,
      })) as boolean;
      if (p.isCancel(ghRepoPick)) {
        p.cancel('Cancelled.');
        process.exit(0);
      }
      shouldGhRepo = ghRepoPick;

      if (shouldGhRepo) {
        const repoName = deriveRepoName(packageName);
        const avail = await isGhRepoAvailable(finalGhUser, repoName);
        if (avail === false) {
          p.log.warn(pc.yellow(`✗ ${finalGhUser}/${repoName} already exists on GitHub.`));
          const skip = (await p.confirm({
            message: 'Skip the GitHub-repo step and continue locally?',
            initialValue: true,
          })) as boolean;
          if (p.isCancel(skip)) {
            p.cancel('Cancelled.');
            process.exit(0);
          }
          if (skip) shouldGhRepo = false;
        } else if (avail === null) {
          p.log.warn(pc.yellow('gh CLI not available or not authenticated. Will skip repo creation.'));
          shouldGhRepo = false;
        }
      }
    } else {
      shouldGhRepo = false;
    }

    const installPick = (await p.confirm({
      message: 'Run "npm install" after scaffolding?',
      initialValue: !flags.noInstall,
    })) as boolean;
    if (p.isCancel(installPick)) {
      p.cancel('Cancelled.');
      process.exit(0);
    }
    shouldInstall = installPick;
  }

  return {
    packageName,
    repoName: deriveRepoName(packageName),
    description,
    authorName,
    authorEmail,
    ghUser: finalGhUser,
    license,
    template,
    keywords,
    shouldGitInit,
    shouldGhRepo,
    shouldInstall,
  };
}
