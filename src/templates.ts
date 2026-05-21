export type TemplateName = 'library' | 'web-fetch' | 'cli';

export interface TemplateFile {
  path: string;
  content: string;
}

export interface TemplateVars {
  PACKAGE_NAME: string;
  REPO_NAME: string;
  DESCRIPTION: string;
  AUTHOR_NAME: string;
  AUTHOR_EMAIL: string;
  GH_USER: string;
  LICENSE: string;
  YEAR: string;
  KEYWORDS_JSON: string;
}

const GITIGNORE = `node_modules
dist
*.log
.DS_Store
.env
.env.local
.vscode
.idea
coverage
`;

const MIT_LICENSE = `MIT License

Copyright (c) {{YEAR}} {{AUTHOR_NAME}}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

const APACHE_LICENSE = `                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

Copyright {{YEAR}} {{AUTHOR_NAME}}

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
`;

const ISC_LICENSE = `ISC License

Copyright (c) {{YEAR}} {{AUTHOR_NAME}}

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
`;

function pickLicenseBody(license: string): string {
  switch (license.toLowerCase()) {
    case 'apache-2.0':
    case 'apache':
      return APACHE_LICENSE;
    case 'isc':
      return ISC_LICENSE;
    case 'mit':
    default:
      return MIT_LICENSE;
  }
}

const TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM"],
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["dist", "node_modules", "examples"]
}
`;

const CI_YAML = `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18.x, 20.x, 22.x]
    steps:
      - uses: actions/checkout@v4

      - name: Use Node.js \${{ matrix.node-version }}
        uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node-version }}
          cache: npm

      - run: npm ci
      - run: npm run typecheck
      - run: npm run build
`;

const CONTRIBUTING = `# Contributing

Thanks for considering a contribution.

## Quick setup

\`\`\`bash
git clone https://github.com/{{GH_USER}}/{{REPO_NAME}}.git
cd {{REPO_NAME}}
npm install
npm run typecheck
npm run build
\`\`\`

## PR checklist

- [ ] \`npm run typecheck\` passes
- [ ] \`npm run build\` passes
- [ ] Any new public API is documented in the README
- [ ] Commit messages are imperative, descriptive, and under 72 chars on the subject line

## Security disclosures

For security issues, please open a private security advisory on GitHub rather than a public issue.
`;

const POST = `---
title: "{{PACKAGE_NAME}} — initial release"
published: false
description: "{{DESCRIPTION}}"
tags: opensource, typescript, npm
cover_image: ""
---

> First-draft launch post. Edit before publishing.

I just released \`{{PACKAGE_NAME}}\` on npm and GitHub. Quick rundown:

**What it does:** {{DESCRIPTION}}

**Why it exists:** *(replace this with the one or two reasons you built it)*

## Install

\`\`\`bash
npm install {{PACKAGE_NAME}}
\`\`\`

## Use

*(show the smallest useful example)*

## Repo

https://github.com/{{GH_USER}}/{{REPO_NAME}}

PRs welcome.
`;

const LAUNCH = `# Launch checklist for {{PACKAGE_NAME}}

A short list of things to do (in order) once you're ready to ship.

## Before publish

- [ ] \`npm run typecheck\` passes
- [ ] \`npm run build\` passes
- [ ] README \`Use\` section has a working example
- [ ] LICENSE is correct
- [ ] CI is green on \`main\`

## Publish

- [ ] \`npm whoami\` succeeds (run \`npm login\` if not)
- [ ] \`npm publish --access public\`
- [ ] Verify on npmjs.com: \`npm view {{PACKAGE_NAME}} version\`

## Announce

- [ ] Fill in and publish \`POST.md\` on dev.to (or your blog)
- [ ] Reddit / Discord / Slack: pick the most relevant 1-2 communities
- [ ] HN \`Show HN\` (optional — wait until v0.1.x has a bug-fix release for credibility)
- [ ] Reply to every comment in the first 24h

## Drafts

### Reddit

**Title:** \`I built {{PACKAGE_NAME}} — {{DESCRIPTION}}\`

**Body:**

*(replace this with a 2-3 paragraph version of the dev.to post — links to repo + post)*

### Discord / Slack one-liner

> Just shipped \`{{PACKAGE_NAME}}\`: {{DESCRIPTION}}. MIT, zero deps. Would love feedback. github.com/{{GH_USER}}/{{REPO_NAME}}
`;

function libraryPackageJson(template: TemplateName): string {
  if (template === 'cli') {
    return `{
  "name": "{{PACKAGE_NAME}}",
  "version": "0.1.0",
  "description": "{{DESCRIPTION}}",
  "keywords": {{KEYWORDS_JSON}},
  "license": "{{LICENSE}}",
  "author": "{{AUTHOR_NAME}} <{{AUTHOR_EMAIL}}>",
  "type": "module",
  "bin": {
    "{{PACKAGE_NAME}}": "./dist/index.js"
  },
  "files": [
    "dist",
    "src",
    "README.md",
    "LICENSE"
  ],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "prepublishOnly": "npm run build"
  },
  "devDependencies": {
    "@types/node": "^20.19.41",
    "typescript": "^5.4.0"
  },
  "engines": {
    "node": ">=18.3"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/{{GH_USER}}/{{REPO_NAME}}.git"
  }
}
`;
  }

  return `{
  "name": "{{PACKAGE_NAME}}",
  "version": "0.1.0",
  "description": "{{DESCRIPTION}}",
  "keywords": {{KEYWORDS_JSON}},
  "license": "{{LICENSE}}",
  "author": "{{AUTHOR_NAME}} <{{AUTHOR_EMAIL}}>",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "sideEffects": false,
  "files": [
    "dist",
    "src",
    "README.md",
    "LICENSE"
  ],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "prepublishOnly": "npm run build"
  },
  "devDependencies": {
    "@types/node": "^20.19.41",
    "typescript": "^5.4.0"
  },
  "engines": {
    "node": ">=18"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/{{GH_USER}}/{{REPO_NAME}}.git"
  }
}
`;
}

const LIBRARY_SRC_INDEX = `// {{PACKAGE_NAME}} — replace this with your library's main exports.
//
// Tip: keep this file as the public API surface only. Put implementation in
// sibling files and re-export it here, so consumers always import from
// "{{PACKAGE_NAME}}" and never from a deep path.

export function hello(name: string): string {
  return \`Hello, \${name}!\`;
}
`;

const LIBRARY_README = `# {{PACKAGE_NAME}}

[![CI](https://github.com/{{GH_USER}}/{{REPO_NAME}}/actions/workflows/ci.yml/badge.svg)](https://github.com/{{GH_USER}}/{{REPO_NAME}}/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/{{PACKAGE_NAME}}.svg)](https://www.npmjs.com/package/{{PACKAGE_NAME}})
[![npm downloads](https://img.shields.io/npm/dm/{{PACKAGE_NAME}}.svg)](https://www.npmjs.com/package/{{PACKAGE_NAME}})
[![License: {{LICENSE}}](https://img.shields.io/badge/License-{{LICENSE}}-yellow.svg)](./LICENSE)
[![Bundle size](https://img.shields.io/bundlephobia/minzip/{{PACKAGE_NAME}})](https://bundlephobia.com/package/{{PACKAGE_NAME}})

{{DESCRIPTION}}

## Install

\`\`\`bash
npm install {{PACKAGE_NAME}}
\`\`\`

## Use

\`\`\`ts
import { hello } from '{{PACKAGE_NAME}}';

console.log(hello('world'));
\`\`\`

## API

*(document your exports here)*

## License

{{LICENSE}}
`;

const WEBFETCH_SRC_INDEX = `// {{PACKAGE_NAME}} — Web Fetch API native library.
//
// Build handlers and helpers that operate on the standard \`Request\` /
// \`Response\` / \`fetch\` API so they run unchanged in Next.js App Router,
// Cloudflare Workers, Bun, Deno, and plain Node.js 18+.

export interface HandlerOptions {
  /**
   * Override the global \`fetch\` (e.g. for testing or custom HTTPS agents).
   */
  fetchImpl?: typeof fetch;
}

export interface Handler {
  GET: (request: Request) => Promise<Response>;
}

/**
 * Example: a tiny passthrough handler. Replace this with your real logic.
 */
export function createHandler(options: HandlerOptions = {}): Handler {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    GET: async (request) => {
      const url = new URL(request.url).searchParams.get('url');
      if (!url) return new Response('Missing url parameter', { status: 400 });
      const upstream = await fetchImpl(url);
      return new Response(upstream.body, { status: upstream.status, headers: upstream.headers });
    },
  };
}
`;

const WEBFETCH_README = `# {{PACKAGE_NAME}}

[![CI](https://github.com/{{GH_USER}}/{{REPO_NAME}}/actions/workflows/ci.yml/badge.svg)](https://github.com/{{GH_USER}}/{{REPO_NAME}}/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/{{PACKAGE_NAME}}.svg)](https://www.npmjs.com/package/{{PACKAGE_NAME}})
[![npm downloads](https://img.shields.io/npm/dm/{{PACKAGE_NAME}}.svg)](https://www.npmjs.com/package/{{PACKAGE_NAME}})
[![License: {{LICENSE}}](https://img.shields.io/badge/License-{{LICENSE}}-yellow.svg)](./LICENSE)
[![Bundle size](https://img.shields.io/bundlephobia/minzip/{{PACKAGE_NAME}})](https://bundlephobia.com/package/{{PACKAGE_NAME}})

{{DESCRIPTION}}

Built on the Web Fetch API — works unchanged in Next.js App Router, Cloudflare Workers, Bun, Deno, and Node 18+.

## Install

\`\`\`bash
npm install {{PACKAGE_NAME}}
\`\`\`

## Use with Next.js App Router

\`\`\`ts
// app/api/example/route.ts
import { createHandler } from '{{PACKAGE_NAME}}';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const { GET } = createHandler();
\`\`\`

## Use with Cloudflare Workers

\`\`\`ts
import { createHandler } from '{{PACKAGE_NAME}}';

const handler = createHandler();

export default {
  async fetch(request: Request): Promise<Response> {
    return handler.GET(request);
  },
};
\`\`\`

## License

{{LICENSE}}
`;

const WEBFETCH_EXAMPLE_PACKAGE_JSON = `{
  "name": "{{PACKAGE_NAME}}-example",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "{{PACKAGE_NAME}}": "^0.1.0",
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "typescript": "^5.4.0"
  }
}
`;

const WEBFETCH_EXAMPLE_TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }]
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
`;

const WEBFETCH_EXAMPLE_NEXT_CONFIG = `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = nextConfig;
`;

const WEBFETCH_EXAMPLE_LAYOUT = `export const metadata = {
  title: '{{PACKAGE_NAME}} example',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;

const WEBFETCH_EXAMPLE_PAGE = `export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: '40px auto', padding: '0 20px', fontFamily: 'system-ui' }}>
      <h1>{{PACKAGE_NAME}} demo</h1>
      <p>
        Replace this page with a real demo of your library. The route handler
        at <code>app/api/example/route.ts</code> already imports
        <code> {{PACKAGE_NAME}}</code>.
      </p>
    </main>
  );
}
`;

const WEBFETCH_EXAMPLE_ROUTE = `import { createHandler } from '{{PACKAGE_NAME}}';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const { GET } = createHandler();
`;

const WEBFETCH_EXAMPLE_NEXT_ENV = `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`;

const CLI_SRC_INDEX = `#!/usr/bin/env node
import { parseArgs } from 'node:util';

const VERSION = '0.1.0';

const HELP = \`{{PACKAGE_NAME}} v\${VERSION}

{{DESCRIPTION}}

Usage:
  {{PACKAGE_NAME}} [name] [options]

Options:
  -n, --name <value>   Name to greet
  -v, --version        Print version
  -h, --help           Show this help
\`;

async function main(): Promise<void> {
  const parsed = parseArgs({
    allowPositionals: true,
    strict: true,
    options: {
      name: { type: 'string', short: 'n' },
      version: { type: 'boolean', short: 'v', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (parsed.values.help) {
    console.log(HELP);
    return;
  }
  if (parsed.values.version) {
    console.log(VERSION);
    return;
  }

  const name = (parsed.values.name as string | undefined) ?? parsed.positionals[0] ?? 'world';
  console.log(\`Hello, \${name}!\`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'unknown error';
  console.error(\`{{PACKAGE_NAME}}: \${message}\`);
  process.exit(1);
});
`;

const CLI_README = `# {{PACKAGE_NAME}}

[![CI](https://github.com/{{GH_USER}}/{{REPO_NAME}}/actions/workflows/ci.yml/badge.svg)](https://github.com/{{GH_USER}}/{{REPO_NAME}}/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/{{PACKAGE_NAME}}.svg)](https://www.npmjs.com/package/{{PACKAGE_NAME}})
[![npm downloads](https://img.shields.io/npm/dm/{{PACKAGE_NAME}}.svg)](https://www.npmjs.com/package/{{PACKAGE_NAME}})
[![License: {{LICENSE}}](https://img.shields.io/badge/License-{{LICENSE}}-yellow.svg)](./LICENSE)

{{DESCRIPTION}}

## Install

\`\`\`bash
npm install -g {{PACKAGE_NAME}}
# or
npx {{PACKAGE_NAME}}
\`\`\`

## Use

\`\`\`bash
{{PACKAGE_NAME}} world
# → Hello, world!

{{PACKAGE_NAME}} --help
\`\`\`

## Develop

\`\`\`bash
git clone https://github.com/{{GH_USER}}/{{REPO_NAME}}.git
cd {{REPO_NAME}}
npm install
npm run build

# Run without installing globally
node dist/index.js --help

# Or link it so the bin name resolves system-wide
npm link
{{PACKAGE_NAME}} --help
\`\`\`

## License

{{LICENSE}}
`;

const WEBFETCH_EXAMPLE_README = `# {{PACKAGE_NAME}} example

Minimal Next.js App Router app demoing the library.

\`\`\`bash
npm install
npm run dev
# → http://localhost:3000
\`\`\`
`;

export function renderTemplate(template: TemplateName, vars: TemplateVars): TemplateFile[] {
  const files: TemplateFile[] = [
    { path: '.gitignore', content: GITIGNORE },
    { path: 'LICENSE', content: pickLicenseBody(vars.LICENSE) },
    { path: 'tsconfig.json', content: TSCONFIG },
    { path: '.github/workflows/ci.yml', content: CI_YAML },
    { path: 'CONTRIBUTING.md', content: CONTRIBUTING },
    { path: 'POST.md', content: POST },
    { path: 'LAUNCH.md', content: LAUNCH },
    { path: 'package.json', content: libraryPackageJson(template) },
  ];

  if (template === 'library') {
    files.push(
      { path: 'src/index.ts', content: LIBRARY_SRC_INDEX },
      { path: 'README.md', content: LIBRARY_README },
    );
  } else if (template === 'cli') {
    files.push(
      { path: 'src/index.ts', content: CLI_SRC_INDEX },
      { path: 'README.md', content: CLI_README },
    );
  } else {
    files.push(
      { path: 'src/index.ts', content: WEBFETCH_SRC_INDEX },
      { path: 'README.md', content: WEBFETCH_README },
      { path: 'examples/nextjs-app-router/package.json', content: WEBFETCH_EXAMPLE_PACKAGE_JSON },
      { path: 'examples/nextjs-app-router/tsconfig.json', content: WEBFETCH_EXAMPLE_TSCONFIG },
      { path: 'examples/nextjs-app-router/next.config.js', content: WEBFETCH_EXAMPLE_NEXT_CONFIG },
      { path: 'examples/nextjs-app-router/next-env.d.ts', content: WEBFETCH_EXAMPLE_NEXT_ENV },
      { path: 'examples/nextjs-app-router/README.md', content: WEBFETCH_EXAMPLE_README },
      { path: 'examples/nextjs-app-router/app/layout.tsx', content: WEBFETCH_EXAMPLE_LAYOUT },
      { path: 'examples/nextjs-app-router/app/page.tsx', content: WEBFETCH_EXAMPLE_PAGE },
      { path: 'examples/nextjs-app-router/app/api/example/route.ts', content: WEBFETCH_EXAMPLE_ROUTE },
    );
  }

  return files;
}
