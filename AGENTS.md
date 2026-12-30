# Working in timezone-api

- Start in `src/app.ts`. Register routes in `src/app.ts`. Keep the listener in `src/index.ts` so route tests can call `app.inject()`. Set HOST and PORT to configure the listener.
- Use Node.js 22.13+ (22.x) or 24+ and npm. Run `npm install` on the first checkout, then `npm ci` once a lockfile exists.
- Use explicit .js extensions for relative imports in TypeScript. Build output goes in `dist/`.
- Add behavior tests in `test/*.test.mjs` using Node’s built-in test runner. The tests import compiled code.
- Run `npm run check` before handoff. It lints, compiles TypeScript, and runs the tests.
