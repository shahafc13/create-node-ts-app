---
name: start-node-project
description: Scaffold a new Node.js TypeScript app, Fastify HTTP API, or command-line tool with create-node-ts-app. Use when starting a new project or an empty Git checkout.
---

For the commands below, use a local agent-capable `create-node-ts-app` binary, or substitute this pinned invocation wherever the binary appears. It works from the intended parent directory with Git, npm, and Node.js 22.13+ (22.x) or 24+:

```sh
npx --yes github:shahafc13/create-node-ts-app#52d74a5f7c54ba77250c77e547ea348088871161 --list --json
```

For generation, replace `--list --json` with the directory and flags. Follow the user's package installation and network permissions. The registry version 1.1.1 opens an interactive wizard.

1. Run `create-node-ts-app --list --json`. Choose `node-fastify` for HTTP routes, `node-cli` for a command-line program, and `node` for other apps. Use the installed version's catalog to confirm the ID.
2. Run `create-node-ts-app <directory> --template <id> --dry-run --json` and inspect the files. Use `.` when the current directory is empty or contains only Git metadata. Add `--test-runner jest` or `--hooks` when the project calls for them.
3. Repeat the command without `--dry-run`. Require a zero exit code and `status: "created"`. On `DESTINATION_EXISTS`, inspect the existing project before choosing a destination.
4. Work in the returned `directory`. Read its `AGENTS.md`, install dependencies, and run `npm run check`. Implement the requested behavior alongside a test, then rerun the check. Commit the generated project's package-lock.json when committing the project.
