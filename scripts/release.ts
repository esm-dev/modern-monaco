// Release a version: `bun release 0.5.1`. Pushing its tag starts `.github/workflows/release.yml`, which publishes it.
const { $ } = Bun;
const version = process.argv[2] ?? "";
const tag = "v" + version;
const files = ["package.json", "CHANGELOG.md"];
const stop = (message: string): never => {
  console.error(message);
  process.exit(1);
};

if (!/^\d+\.\d+\.\d+$/.test(version)) stop("Usage: bun release <version>, such as 0.5.1");
await $`git fetch --quiet --tags origin main`;
if ((await $`git branch --show-current`.text()).trim() !== "main") stop("Switch to main first");
if (await $`git status --porcelain`.text()) stop("Commit or remove your changes first");
if (await $`git rev-parse HEAD`.text() !== await $`git rev-parse origin/main`.text()) stop("main differs from GitHub's: pull or push first");
if (await $`git tag --list ${tag}`.text()) stop(tag + " already exists");

const [pkg, changelog] = await Promise.all(files.map((file) => Bun.file(file).text()));
if (!changelog.includes("\n## Unreleased\n")) stop("CHANGELOG.md has no `## Unreleased` section");
await Bun.write("package.json", pkg.replace(/"version": ".*?"/, `"version": "${version}"`));
await Bun.write("CHANGELOG.md", changelog.replace("\n## Unreleased\n", `\n## ${tag}\n`));

await $`git --no-pager diff`;
if (!confirm(`Commit this to main, and release ${tag}?`)) {
  await $`git restore ${files}`;
  stop("Nothing released");
}
await $`git commit --quiet -m ${"Release " + tag} ${files}`;
await $`git tag ${tag}`;
await $`git push --atomic origin main ${tag}`;
console.log("Publishing: https://github.com/esm-dev/modern-monaco/actions");
