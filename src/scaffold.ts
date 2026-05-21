import * as p from '@clack/prompts';
import pc from 'picocolors';
import { join } from 'node:path';
import { renderTemplate, type TemplateVars } from './templates.js';
import { currentYear, exec, substituteVars, targetDirExists, writeFileEnsureDir } from './util.js';
import type { AnswerSet } from './prompts.js';

export async function scaffold(targetDir: string, answers: AnswerSet, interactive: boolean): Promise<void> {
  if (targetDirExists(targetDir)) {
    if (interactive) p.cancel(`Refusing to scaffold: ${targetDir} already exists.`);
    else console.error(pc.red(`Refusing to scaffold: ${targetDir} already exists.`));
    process.exit(1);
  }

  const vars: TemplateVars = {
    PACKAGE_NAME: answers.packageName,
    REPO_NAME: answers.repoName,
    DESCRIPTION: answers.description.replace(/"/g, '\\"'),
    AUTHOR_NAME: answers.authorName || answers.ghUser || 'unknown',
    AUTHOR_EMAIL: answers.authorEmail || 'noreply@example.com',
    GH_USER: answers.ghUser || 'your-github-username',
    LICENSE: answers.license,
    YEAR: currentYear(),
    KEYWORDS_JSON: JSON.stringify(answers.keywords),
  };

  const files = renderTemplate(answers.template, vars);
  const spin = interactive ? p.spinner() : null;
  spin?.start('Writing files');

  const varsRecord = vars as unknown as Record<string, unknown>;
  for (const file of files) {
    const resolved = substituteVars(file.content, varsRecord);
    await writeFileEnsureDir(join(targetDir, file.path), resolved);
  }

  spin?.stop(`Wrote ${files.length} files`);

  if (answers.shouldInstall) {
    spin?.start('Running npm install');
    const installRes = await exec('npm', ['install', '--no-fund', '--no-audit'], { cwd: targetDir, quiet: true });
    if (installRes.code !== 0) {
      spin?.stop(pc.yellow('npm install failed — continuing anyway'));
      if (!interactive) console.error(installRes.stderr);
    } else {
      spin?.stop('Installed dependencies');
    }
  }

  if (answers.shouldGitInit) {
    spin?.start('Initializing git');
    const initRes = await exec('git', ['init', '-q', '-b', 'main'], { cwd: targetDir, quiet: true });
    if (initRes.code !== 0) {
      spin?.stop(pc.yellow('git init failed — skipping commit'));
    } else {
      await exec('git', ['add', '-A'], { cwd: targetDir, quiet: true });
      const commitRes = await exec(
        'git',
        ['commit', '-q', '-m', `Initial commit: ${answers.packageName}`],
        { cwd: targetDir, quiet: true },
      );
      if (commitRes.code !== 0) {
        spin?.stop(pc.yellow('git commit failed'));
      } else {
        spin?.stop('Initial commit made');
      }
    }
  }

  if (answers.shouldGhRepo) {
    spin?.start(`Creating GitHub repo ${answers.ghUser}/${answers.repoName}`);
    const ghRes = await exec(
      'gh',
      [
        'repo',
        'create',
        `${answers.ghUser}/${answers.repoName}`,
        '--public',
        '--source=.',
        '--push',
        '--description',
        answers.description.slice(0, 350),
      ],
      { cwd: targetDir, quiet: true },
    );
    if (ghRes.code !== 0) {
      spin?.stop(pc.yellow('gh repo create failed — skipping'));
      if (!interactive) console.error(ghRes.stderr);
    } else {
      spin?.stop(`Pushed to https://github.com/${answers.ghUser}/${answers.repoName}`);
    }
  }

  if (interactive) {
    p.note(
      [
        `📦  ${pc.cyan(answers.packageName)}`,
        `📁  ${pc.dim(targetDir)}`,
        '',
        'Next steps:',
        `   cd ${answers.repoName}`,
        ...(!answers.shouldInstall ? ['   npm install'] : []),
        '   npm run typecheck',
        '   npm run build',
        '',
        'When you\'re ready to publish:',
        '   npm login          # if not already',
        '   npm publish --access public',
        '',
        'Then check LAUNCH.md for the announce checklist.',
      ].join('\n'),
      'Done',
    );
    p.outro(pc.green('Happy shipping.'));
  } else {
    console.log(pc.green(`✓ Scaffolded ${answers.packageName} at ${targetDir}`));
  }
}
