---
name: start-node-project
description: Scaffold a new Node.js TypeScript app, Fastify HTTP API, or command-line tool with create-node-ts-app. Use when starting a new project or an empty Git checkout.
---

Use npm and Node.js 22.13+ (22.x) or 24+. From the intended parent directory, discover the templates in the published release.

```sh
npx --yes @shahafc13/create-node-ts-app@2.0.0 --list --json
```

In the steps below, `create-node-ts-app` stands for `npx --yes @shahafc13/create-node-ts-app@2.0.0`. Follow the user's package installation and network permissions.

1. Run `create-node-ts-app --list --json`. Choose `node-fastify` for HTTP routes, `node-cli` for a command-line program, and `node` for other apps. Use the installed version's catalog to confirm the ID.
2. Run `create-node-ts-app <directory> --template <id> --dry-run --json` and inspect the files. Use `.` when the current directory is empty or contains only Git metadata. Add `--test-runner jest` or `--hooks` when the project calls for them.
3. Repeat the command without `--dry-run`. Require a zero exit code and `status: "created"`. On `DESTINATION_EXISTS`, inspect the existing project before choosing a destination.
4. Work in the returned `directory`. Read its `AGENTS.md`, install dependencies, and run `npm run check`. Implement the requested behavior alongside a test, then rerun the check. Commit the generated project's package-lock.json when committing the project.
