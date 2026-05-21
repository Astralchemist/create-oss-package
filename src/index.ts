import { parseArgs } from 'node:util';
import { basename, resolve } from 'node:path';
import pc from 'picocolors';
import * as p from '@clack/prompts';
import { gatherAnswers, type FlagSet } from './prompts.js';
import { scaffold } from './scaffold.js';
import { gitConfigValue } from './util.js';

const PKG_VERSION = '0.2.0';

const HELP = `${pc.bold('create-oss-package')} ${pc.dim('v' + PKG_VERSION)}

Scaffold a publishable TypeScript npm library with CI, README badges,
CONTRIBUTING, launch-post template, and a clean first git commit.

${pc.bold('Usage')}
  npx create-oss-package [name] [options]

${pc.bold('Options')}
  --description <text>     One-line package description
  --author <name>          Author name (default: git config user.name)
  --gh-user <user>         GitHub username (default: gh api user)
  --license <id>           MIT | Apache-2.0 | ISC (default: MIT)
  --template <name>        library | web-fetch (default: library)
  --keywords <a,b,c>       Comma-separated keywords
  --gh-repo                Create public GitHub repo + push (requires gh CLI)
  --no-git                 Skip git init + initial commit
  --no-install             Skip npm install
  -y, --yes                Accept all defaults (non-interactive)
  -v, --version            Print version and exit
  -h, --help               Show this help

${pc.bold('Examples')}
  npx create-oss-package
  npx create-oss-package my-thing
  npx create-oss-package my-thing --template web-fetch --gh-repo
  npx create-oss-package my-thing \\
    --description "..." --gh-user astralchemist \\
    --template library --license MIT --yes
`;

async function main(): Promise<void> {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      strict: true,
      options: {
        description: { type: 'string' },
        author: { type: 'string' },
        'gh-user': { type: 'string' },
        license: { type: 'string' },
        template: { type: 'string' },
        keywords: { type: 'string' },
        'gh-repo': { type: 'boolean', default: false },
        'no-git': { type: 'boolean', default: false },
        'no-install': { type: 'boolean', default: false },
        yes: { type: 'boolean', short: 'y', default: false },
        version: { type: 'boolean', short: 'v', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    console.error(pc.red(`Bad arguments: ${message}`));
    console.error(HELP);
    process.exit(2);
  }

  if (parsed.values.help) {
    console.log(HELP);
    return;
  }
  if (parsed.values.version) {
    console.log(PKG_VERSION);
    return;
  }

  const positionalName = parsed.positionals[0];
  const flags: FlagSet = {
    name: positionalName,
    description: parsed.values.description as string | undefined,
    author: parsed.values.author as string | undefined,
    ghUser: parsed.values['gh-user'] as string | undefined,
    license: parsed.values.license as string | undefined,
    template: parsed.values.template as string | undefined,
    keywords: parsed.values.keywords as string | undefined,
    yes: parsed.values.yes as boolean,
    noGit: parsed.values['no-git'] as boolean,
    ghRepo: parsed.values['gh-repo'] as boolean,
    noInstall: parsed.values['no-install'] as boolean,
  };

  const cwdName = positionalName ?? basename(process.cwd());

  // OSSP_AUTHOR_NAME / OSSP_AUTHOR_EMAIL are test-only escape hatches so
  // snapshot tests stay stable across machines. Not in --help on purpose.
  const gitAuthor = process.env.OSSP_AUTHOR_NAME ?? (await gitConfigValue('user.name'));
  const gitEmail = process.env.OSSP_AUTHOR_EMAIL ?? (await gitConfigValue('user.email'));

  const answers = await gatherAnswers(
    { cwdName, gitAuthor, gitEmail },
    flags,
  );

  // If user gave a positional name, scaffold INTO ./<name>.
  // If they didn't, treat the (already-prompted) name as the directory too.
  const targetDir = resolve(process.cwd(), answers.repoName);
  await scaffold(targetDir, answers, !flags.yes);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'unknown error';
  if (typeof p !== 'undefined') {
    p.cancel(`Fatal: ${message}`);
  } else {
    console.error(pc.red(`Fatal: ${message}`));
  }
  process.exit(1);
});
