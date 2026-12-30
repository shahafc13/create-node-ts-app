# create-node-ts-app

Give a coding agent an empty directory and a passing first test. One command creates a strict TypeScript app, Fastify API, or CLI. The agent can preview the files, read the generated `AGENTS.md`, and run `npm run check` before it starts changing code.

[Open the editable Fastify demo](https://stackblitz.com/github/shahafc13/create-node-ts-app/tree/demo-fastify?file=src%2Fapp.ts) · [Read its source and tests](https://github.com/shahafc13/create-node-ts-app/tree/demo-fastify) · [Install the agent skill](#use-it-with-your-agent)

## Create your first API

With Git, npm, and Node.js 22.13+ (22.x) or 24+:

```sh
npx --yes github:shahafc13/create-node-ts-app#52d74a5f7c54ba77250c77e547ea348088871161 inventory-api -t node-fastify
cd inventory-api
npm install
npm run check
npm start
```

Open `http://localhost:3000/health` to get `{"status":"ok"}`. The command pins the GitHub revision with unattended generation. The npm package `@shahafc13/create-node-ts-app@1.1.1` provides the earlier interactive wizard.

![A recorded Fastify scaffold previews 13 files, creates the API, passes its route test, and returns a healthy HTTP response. Output is abridged.](docs/starter-demo.gif)

## Use it with your agent

Install the project skill in the workspace where you use your coding agent:

```sh
npx skills add shahafc13/create-node-ts-app --skill start-node-project
```

Try this as a first task:

> Create a Fastify TypeScript API in a new directory called timezone-api. Add GET /time?zone=Europe/London, use UTC when the zone is omitted, and return HTTP 400 for an unknown zone. Write a test with a fixed clock, then run the project's checks.

[Explore a working answer](https://github.com/shahafc13/create-node-ts-app/tree/demo-fastify) or try a different zone in the browser demo.

## Pick a starting point

| Template | Start here | First passing test |
| --- | --- | --- |
| `node` (default) | Edit the entry point in `src/index.ts` and validated configuration in `src/env.ts`. | Parses service defaults and overrides. |
| `node-fastify` | Register routes in `src/app.ts`. Set `HOST` and `PORT` to configure the listener. | Calls `GET /health` using Fastify injection. |
| `node-cli` | Add flags in `src/index.ts`. Run `npm start -- --name Ada`. | Spawns the compiled CLI and asserts its output. |

Each starter includes strict TypeScript, ESM, ESLint, Prettier, a Dockerfile, and project-specific `AGENTS.md`. New projects use Node's test runner by default. Pass `--test-runner jest` to use Jest or `--hooks` to include Husky and lint-staged. Generation writes files only. The printed next steps cover installing dependencies and running the project.

## Agent workflow

Run these from the generator checkout (or invoke the installed `create-node-ts-app` binary):

```sh
node bin/create-node-ts-app.js --list --json
node bin/create-node-ts-app.js inventory-api -t node-fastify --dry-run --json
node bin/create-node-ts-app.js inventory-api -t node-fastify --json
```

The directory argument disables prompts. Its parent must exist and its final component becomes the package name. Use `.` to scaffold inside the current directory when it is empty or contains only `.git`. Other existing destinations return an error. Use a fresh path for the three-command example above.

| Command result | Fields for an agent |
| --- | --- |
| Discovery | `templates[].id`, `templates[].entry`, `defaults`, `testRunners` |
| Preview or creation | `status` (`planned` or `created`), absolute `directory`, `name`, `template`, `runner`, `hooks`, sorted relative `files`, and `nextSteps` scoped to that directory |
| Failure | Nonzero exit code, `status: "error"`, and `error.code` (`INVALID_ARGUMENT`, `DESTINATION_EXISTS`, or `CREATE_FAILED`) with a message |

With `--json`, stdout contains one JSON object with `schemaVersion: 1`. An agent can inspect the exit code, parse stdout, and change directories only after receiving `created`. Pin a generator version in repeatable workflows and commit the generated project's lockfile after its first install.



## Work on the generator

```sh
npm ci
npm run lint
npm test
npm run test:starter -- node-fastify jest --hooks
```

The last command packs the generator, installs it in a temporary directory, creates an API, installs its dependencies, runs its checks, starts its compiled server, and requests the health route. CI also exercises the base app and CLI. Shared scaffold files live in `src/templates/shared`. Each starter overlays its own source, manifest, and test.

[MIT License](LICENSE)
