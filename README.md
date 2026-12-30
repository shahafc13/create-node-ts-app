# What time is it in Jerusalem?

A working Fastify API generated with [create-node-ts-app](https://github.com/shahafc13/create-node-ts-app). One route turns a UTC instant into a local clock reading. Change the time zone, edit the route, or run its tests.

[Open the editable demo in StackBlitz](https://stackblitz.com/github/shahafc13/create-node-ts-app/tree/demo-fastify?file=src%2Fapp.ts)

| Request | Response |
| --- | --- |
| `GET /time?zone=Asia/Jerusalem` | The current UTC instant and the local time in Jerusalem |
| `GET /time?zone=Europe/London` | The same format for London, accounting for daylight saving time |
| `GET /time` | UTC by default |
| `GET /time?zone=Mars/Olympus` | HTTP 400 with an example of a valid zone |
| `GET /health` | `{"status":"ok"}` |

## Reproduce locally

```sh
git clone --branch demo-fastify --single-branch https://github.com/shahafc13/create-node-ts-app.git timezone-api
cd timezone-api
npm ci
npm run check
npm start
```

Visit http://localhost:3000/. The runnable routes are in `src/app.ts`. The tests pin the clock and compare two cities at the same instant. To extend the example, ask your coding agent to add a second zone parameter and test a request across a daylight-saving transition.

The starter supplies the listener, health check, compiler, linter, and project instructions. The time route and its tests are the example application.
