---
title: "I shipped four MIT npm packages this week. By the fourth, the setup overhead was unbearable — so I made it one command."
published: false
description: "create-oss-package — npx scaffold for publishable TypeScript libraries with CI, badges, CONTRIBUTING, launch post template, and a clean first commit. No husky, no Storybook, no surprises."
tags: opensource, typescript, npm, javascript
cover_image: ""
---

Last weekend I extracted three pieces from a private project and published them on npm. The actual *interesting* work — writing the code, debugging the HLS rewriter, verifying provider URLs — took a Saturday afternoon. The boilerplate around it, repeated three times, took just as long:

- `package.json` with the right `exports` map and `prepublishOnly` script
- `tsconfig.json` with strict + `noUncheckedIndexedAccess`
- GitHub Actions CI on Node 18/20/22
- `README.md` with the right badges and install snippet
- `CONTRIBUTING.md`
- `LICENSE`
- An initial commit that doesn't say `Initial commit`

Three packages, three times the same ritual. By the third I was copy-pasting from the previous repo.

So I wrote a CLI:

```bash
npx create-oss-package
```

It does the whole ritual in one shot.

## What it generates

```
my-package/
├── .github/workflows/ci.yml        # Node 18/20/22, typecheck + build
├── src/index.ts
├── examples/                        # (web-fetch template only)
│   └── nextjs-app-router/
├── .gitignore
├── CONTRIBUTING.md
├── LICENSE
├── POST.md                          # dev.to launch post template
├── LAUNCH.md                        # Reddit/Discord/HN drafts + checklist
├── README.md
├── package.json
└── tsconfig.json
```

Plus `git init`, initial commit (no AI co-author trailer — I notice every tool slips one in), optionally `gh repo create --public --push`.

## What it doesn't do

This is the part I want to emphasize. Most scaffolders are too opinionated. Pick whichever bothered you most when you used `create-next-app` or `tsdx`:

- Husky pre-commit hooks
- `lint-staged`
- A test framework you didn't choose
- Storybook
- ESLint with 47 rules
- Prettier configuration
- Changesets / semantic-release
- A CI job that runs `eslint` and fails on warnings

`create-oss-package` has *none* of these. Test frameworks are religious. ESLint configs are religious. Husky is religious. If you want them, add them yourself — the scaffold doesn't fight you.

What it *does* enforce is the small set of things that are objectively correct regardless of taste:

- **ESM only.** Dual publish has too many footguns for a v0.1 to manage cleanly.
- **`tsc` for the build.** Bundlers are great for *applications*; for libraries you want declarations that exactly match the runtime output. Only `tsc` guarantees that.
- **`prepublishOnly: tsc`.** You cannot accidentally `npm publish` a stale `dist/`.
- **Files allowlist, not `.npmignore`.** Allowlists fail closed.
- **`engines: { node: ">=18" }`** so Web Fetch is the floor.

## Two templates in v0.1

- `library` — pure TypeScript library. The default.
- `web-fetch` — library + a stub built around `Request` / `Response` / `fetch`, plus a deployable `examples/nextjs-app-router/` app. Use this if you're building anything that runs in Next.js App Router *and* Cloudflare Workers *and* Bun.

## The npm-name flow

The single non-obvious feature: when you type a name at the prompt, the CLI hits the npm registry to check availability. If the name is taken (which is almost everything good), the prompt offers `@your-username/<name>` as a scoped alternative. One keystroke and you have an installable name in your own namespace.

This sounds trivial. Try setting it up in `inquirer` — it's a 30-line dance and almost nobody does it.

## Install

```bash
npx create-oss-package my-thing
```

Repo: https://github.com/Astralchemist/create-oss-package
npm: https://www.npmjs.com/package/create-oss-package

PRs welcome — especially a `cli` template and an `update-template` subcommand (would bring an existing repo up to the current scaffold without overwriting code).
