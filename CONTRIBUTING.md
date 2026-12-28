# Contributing to modern-monaco

Welcome, and thank you for taking time in contributing to modern-monaco.

## Development Setup

You will need [Bun](https://bun.sh/)(1.3+) installed on your machine.

```
git clone https://github.com/esm-dev/modern-monaco.git
cd modern-monaco
bun install
bun dev
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

## Releasing

List each change under `## Unreleased` in `CHANGELOG.md`. Then, on an up-to-date `main`, run:

```
bun release 0.5.1
```

This sets the version in `package.json` and `CHANGELOG.md`, shows you the change, and asks before pushing it to `main` with a `v0.5.1` tag. The [release workflow](.github/workflows/release.yml) then builds the package, publishes it to npm and creates the GitHub release.
