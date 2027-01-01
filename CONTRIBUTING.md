# Contributing to Oakwood Chronicles

Contributions to gameplay, accessibility, bug fixes and documentation are welcome.

## Getting started

Use Node.js 22 (22.13 or later), as specified in `.nvmrc` and `package.json`.

```sh
git clone https://github.com/williamcameron/vue-rpg.git
cd vue-rpg
npm ci
npm run serve
```

## Making a change

1. Check existing [issues](https://github.com/williamcameron/vue-rpg/issues) and [pull requests](https://github.com/williamcameron/vue-rpg/pulls) to avoid duplicate work.
2. Create a focused branch from the latest `master` (fork first if you do not have write access).
3. Follow [AGENTS.md](AGENTS.md): reuse existing code, keep changes small and avoid unnecessary dependencies or refactoring.
4. Preserve accessibility, existing save compatibility and gameplay progression. Add focused regression tests for changed behaviour and update [CHANGELOG.md](CHANGELOG.md) for player-facing changes.
5. Use clear commit messages, such as `fix: explain counterattack expiry`.

## Before opening a pull request

```sh
npm run lint
npm test
npm run build
```

For visual changes, check desktop and mobile layouts and keyboard/touch controls. Include screenshots when available. Documentation-only changes need link and content review rather than new runtime tests.

Open a PR against `master`, link the relevant issue (for example, `Closes #123`), explain the change and report actual validation results, including any checks not run. Do not merge until relevant checks and required reviews pass.

See [GAME_DESIGN.md](GAME_DESIGN.md) for gameplay context and [ROADMAP.md](ROADMAP.md) for planned work.
