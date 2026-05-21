# create-oss-package

[![CI](https://github.com/Astralchemist/create-oss-package/actions/workflows/ci.yml/badge.svg)](https://github.com/Astralchemist/create-oss-package/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/create-oss-package.svg)](https://www.npmjs.com/package/create-oss-package)
[![npm downloads](https://img.shields.io/npm/dm/create-oss-package.svg)](https://www.npmjs.com/package/create-oss-package)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

Scaffold a publishable TypeScript npm library — with CI, README badges, CONTRIBUTING, launch-post template, and a clean first git commit — in **one command**.

```bash
npx create-oss-package
```

## Why this exists

Every time you ship a new MIT-licensed npm package, you do the same 2-3 hours of setup: `package.json` with proper ESM exports, `tsconfig.json`, GitHub Actions CI on Node 18/20/22, README badges, CONTRIBUTING, a launch-post template, the first git commit. This automates all of it.

The output is *exactly* the layout you'd put together by hand if you knew what you were doing — no surprise tooling, no opinionated test framework you have to remove, no Husky pre-commit hooks you didn't ask for.

## What you get

```
my-package/
├── .github/workflows/ci.yml        # Node 18/20/22, typecheck + build
├── src/index.ts                     # placeholder export with TODO
├── examples/                        # (web-fetch template only)
│   └── nextjs-app-router/
├── .gitignore
├── CONTRIBUTING.md                  # PR checklist + security disclosure note
├── LICENSE                          # MIT (default), Apache-2.0, or ISC
├── POST.md                          # dev.to launch-post template (frontmatter ready)
├── LAUNCH.md                        # Reddit / Discord / Slack drafts + checklist
├── README.md                        # CI / npm / license / bundle-size badges
├── package.json                     # ESM, exports map, prepublishOnly, files allowlist
└── tsconfig.json                    # strict, noUncheckedIndexedAccess, ES2022
```

Plus: `git init`, initial commit, optional `gh repo create --public --push`.

## Use

### Interactive (recommended)

```bash
npx create-oss-package
```

You'll be prompted for:

- **Package name** — checked live against npm's registry. If taken, the prompt offers `@your-username/<name>` as a scoped alternative.
- **One-line description**
- **GitHub username** — auto-detected from `gh api user` or `git config github.user`
- **License** — MIT (default) / Apache-2.0 / ISC
- **Template** — `library` (default) / `web-fetch`
- **Keywords**
- Whether to initialize git, create a GitHub repo, and run `npm install`

### Scripted

```bash
npx create-oss-package my-thing \
  --description "Description of my thing" \
  --gh-user astralchemist \
  --template web-fetch \
  --license MIT \
  --keywords "video, hls, proxy" \
  --gh-repo \
  --yes
```

## Flags

| Flag | Default | Purpose |
|---|---|---|
| `--description <text>` | *required* | One-line package description |
| `--author <name>` | `git config user.name` | Author name in `package.json` |
| `--gh-user <user>` | `gh api user` | GitHub username |
| `--license <id>` | `MIT` | `MIT`, `Apache-2.0`, or `ISC` |
| `--template <name>` | `library` | `library` or `web-fetch` |
| `--keywords <a,b,c>` | empty | Comma-separated keywords |
| `--gh-repo` | off | Create public GitHub repo + push (requires `gh` CLI) |
| `--no-git` | git on | Skip git init + initial commit |
| `--no-install` | install on | Skip `npm install` |
| `-y, --yes` | off | Accept all defaults (non-interactive) |
| `-v, --version` | | Print version |
| `-h, --help` | | Show help |

## Templates

### `library` (default)

A pure TypeScript library:

- `tsc` build (no bundler — keeps the package zero-dep and source-maps clean)
- ESM-only with a proper `exports` map
- `sideEffects: false` for bundler tree-shaking
- Strict TypeScript (`noUncheckedIndexedAccess` on by default)
- Files allowlist (`dist`, `src`, `README.md`, `LICENSE`)
- `prepublishOnly: tsc` — you cannot accidentally publish a stale build

### `web-fetch`

Everything `library` ships, plus:

- Stub uses the Web Fetch API (`Request` / `Response` / `fetch`) so the package runs unchanged in Next.js App Router, Cloudflare Workers, Bun, Deno, and Node 18+
- A complete deployable `examples/nextjs-app-router/` demo
- README documents all four target runtimes

Use this if you're shipping a server-side helper (proxy, middleware, route handler) — basically anything where you want one API that runs in every modern JS environment.

### `cli`

A working executable command-line tool:

- `package.json` `bin` entry mapping the package name to the compiled entry
- `src/index.ts` already has a `#!/usr/bin/env node` shebang and a working `node:util.parseArgs` flag handler (`-n/--name`, `-v/--version`, `-h/--help`)
- After `npm run build`, `node dist/index.js <name>` prints `Hello, <name>!`
- After `npm link`, your bin name resolves system-wide for development
- After `npm publish`, users `npm install -g <package-name>` or run it via `npx`

Use this if you're shipping a CLI tool — anything with a `bin` entry.

## Opinions baked in

- **ESM-only.** Dual publish has too many footguns for one tool to manage. If you absolutely need CJS in 2026, fork.
- **`tsc` for builds.** Not Bun, not esbuild, not tsup. `tsc` is the only TypeScript compiler that guarantees declarations match the runtime output, and a library's job is to ship clean `.d.ts` files. Use `tsup` in your *applications*, not your libraries.
- **`prepublishOnly` runs the build.** No way to ship a stale `dist/`.
- **`files: [...]` allowlist, not `.npmignore`.** Allowlists fail closed.
- **`engines: { node: ">=18" }`.** Web Fetch is the floor.
- **CI matrix runs against 18/20/22.** Drop the oldest when its EOL date passes.
- **No husky, no Storybook, no Changesets.** Religious choices live in v0.2.

## Next steps after scaffolding

The CLI prints these at the end, but here's the cheat sheet:

```bash
cd <package-name>
npm run typecheck && npm run build      # confirm clean
npm login                                # if not already
npm publish --access public              # ship
```

Then open `LAUNCH.md` for the announce checklist (Reddit / Discord / dev.to / HN drafts).

## Tests

Snapshot tests run against the generated tree for each template. Every PR is verified to produce byte-for-byte identical output.

```bash
npm test                    # run snapshots
npm run test:update         # accept current output as the new baseline
```

`OSSP_YEAR`, `OSSP_AUTHOR_NAME`, and `OSSP_AUTHOR_EMAIL` env vars exist as test-only escape hatches — they override the values used in `LICENSE` and `package.json` so the snapshots stay deterministic across calendar years and CI runners. They're undocumented in `--help` on purpose; you should never need them in real use.

## License

MIT
