# Agent instructions for Vue-RPG

These rules apply throughout this repository. They adapt the [Ponytail principles](https://ponytail.dev/) ([upstream project](https://github.com/DietrichGebert/ponytail)) to Vue-RPG. Use the official skill when available; otherwise follow these rules directly. Do not install tooling solely to enable the skill.

## Choose the simplest sufficient solution

Read the relevant code and trace its real execution before editing. Consider these options in order and stop when one satisfies the requirements:

1. Establish whether any change is needed.
2. Reuse a suitable implementation already in the repository.
3. Prefer standard-library functionality.
4. Prefer built-in browser, framework or platform features.
5. Reuse a dependency already installed.
6. Prefer a small direct expression over a new abstraction.
7. Implement only the missing behaviour, with focused tests where warranted.

Do not add speculative features, wrappers, dependencies, configuration or abstractions. Avoid unrelated refactoring and premature optimisation. Simplicity must not weaken correctness, security, accessibility, input validation or error handling.

## Repository workflow

- Inspect the latest default branch, relevant issues, open pull requests and recent changes before starting.
- Normally work on the lowest-numbered incomplete roadmap issue until verified merged and complete. Prefer meaningful player-facing improvements within scope; address necessary prerequisites. If a focused attempt cannot make safe progress because of a failure, dependency or blocker, document the evidence and next action on the issue or PR, flag it in the run report, and move to the lowest suitable independent player-facing issue in the same run. Keep stalled issues open and reassess them when conditions change; tag the owner only for genuine intervention. Each run should deliver a substantive commit or PR update when safe work exists, not an empty heartbeat commit.
- Keep each contribution focused and independently reviewable. Follow existing conventions and avoid unrelated formatting changes.
- Use a dedicated branch and one PR per autonomous execution. Skip if no worthwhile change exists or three automation-authored PRs are already open.
- Review and merge safe PRs when all relevant and required checks pass on the exact head and protections and approvals are satisfied. Never bypass protections. Revisit pending CI; tag @williamcameron only for genuine human intervention. Maintain CHANGELOG.md and create actionable roadmap issues for worthwhile new ideas after duplicate checks. Move to the next issue on the next run.
- Never commit credentials or bypass security controls. Keep dependency changes compatible and keep the lockfile aligned with the manifest when changing dependencies.

## Validation and review

Use the Node version specified in `.nvmrc` and the installation procedure documented in the README. Run the existing checks where possible:

```sh
npm run lint
npm test
npm run build
```

Use focused unit tests for changed logic, edge cases, parsers, loops and security-sensitive behaviour. Do not invent tests for trivial documentation changes. Reuse existing test infrastructure; do not introduce Playwright, Chromium or browser-based test suites. Minimise GitHub Actions usage without weakening necessary checks.

Review the complete affected execution path, not merely the diff. Check for regressions, security issues, accessibility, realistic performance, missing tests and unnecessary complexity. Fix findings within scope; report unrelated findings separately.

## Pull request description

Explain the problem, the chosen solution, what was reused, and why any new code was necessary. Record actual validation results, omitted checks, risks and blockers. Include genuine screenshots for visual changes when available. Never claim a check passed without evidence.

The goal is a better repository, not a larger diff or a higher PR count.
