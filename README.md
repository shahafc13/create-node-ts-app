# create-node-ts-app

Start a TypeScript app, HTTP API, or CLI with a command an agent can run unattended. Preview every file before writing, generate the project, then run one check that lints, compiles, and exercises real application behavior.

## Try a Fastify API

From a checkout of this version, with Node.js 22.13+ (22.x) or 24+ and npm installed:

```sh
npm ci
node bin/create-node-ts-app.js inventory-api --template node-fastify
cd inventory-api
npm install
npm run check
npm start
```

Open a second terminal and check the running service:

```sh
curl http://127.0.0.1:3000/health
# {"status":"ok"}
```

The published package is `@shahafc13/create-node-ts-app`. Run `npx @shahafc13/create-node-ts-app` for the interactive wizard. The flags below require a release that includes this workflow. Use the checkout command above to try them before publication.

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

Agents that load repository skills can use the included [start-node-project skill](skills/start-node-project/SKILL.md).

## Work on the generator

```sh
npm ci
npm run lint
npm test
npm run test:starter -- node-fastify jest --hooks
```

The last command packs the generator, installs it in a temporary directory, creates an API, installs its dependencies, runs its checks, starts its compiled server, and requests the health route. CI also exercises the base app and CLI. Shared scaffold files live in `src/templates/shared`. Each starter overlays its own source, manifest, and test.

[MIT License](LICENSE)
