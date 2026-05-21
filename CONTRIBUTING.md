# Contributing

Thanks for considering a contribution.

## Quick setup

```bash
git clone https://github.com/Astralchemist/create-oss-package.git
cd create-oss-package
npm install
npm run typecheck
npm run build
```

To test the CLI against a throwaway scaffold:

```bash
cd /tmp && rm -rf test-scaffold
node /path/to/create-oss-package/dist/index.js test-scaffold \
  --description "test" --gh-user testuser --no-install --no-git --yes
cd test-scaffold && npm install && npm run typecheck && npm run build
```

## Good first contributions

- **A third template.** `cli` (with a `bin` entry + commander/citty setup) is the most-requested missing template. `react-component` (TSX + vitest) is the second.
- **`update-template` subcommand.** Walk an existing repo and diff it against the latest template; offer to apply non-destructive updates (CI yaml refresh, badge URL refresh, new CONTRIBUTING sections).
- **More license bodies.** Currently MIT, Apache-2.0, ISC. AGPL-3.0, BSD-2/3-Clause, MPL-2.0, and PolyForm Noncommercial would all be welcome.
- **Snapshot tests.** Take the output of `create-oss-package smoke-test --yes` and snapshot it; CI runs the snapshot test on every push so we never silently regress the generated tree.

## What probably won't be merged

- Adding a default test framework. Test-framework choice is religious; we don't make it for you.
- Adding husky / lint-staged. Same reason.
- Adding Changesets / semantic-release. v0.2 candidate; v0.1 stays minimal.
- A non-ESM dual-publish template.
- Telemetry. Ever.

## PR checklist

- [ ] `npm run typecheck` passes
- [ ] `npm run build` passes
- [ ] Smoke test (above) succeeds for both `library` and `web-fetch` templates
- [ ] If you added a new flag, it's documented in the README's flag table
- [ ] If you added a new template, it has a smoke test
- [ ] Commit messages are imperative, descriptive, and under 72 chars on the subject line

## Security disclosures

For security issues, please open a private security advisory on GitHub rather than a public issue.
