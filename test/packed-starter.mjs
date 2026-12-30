// Exercises the npm artifact from outside the generator checkout.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';

const [template = 'node', runner = 'node', ...flags] = process.argv.slice(2);
const folder = mkdtempSync(path.join(tmpdir(), 'packed-starter-'));
const app = path.join(folder, 'sample');
const npmCli = process.env.npm_execpath;
assert.ok(npmCli, 'Run via npm run test:starter');

function run(args, cwd, capture = false) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, args.join(' '));
  return result.stdout;
}

async function verifyHttp() {
  const server = spawn(process.execPath, ['dist/index.js'], {
    cwd: app,
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const exited = once(server, 'exit');
  const timeout = new AbortController();
  const lines = createInterface({ input: server.stdout });
  try {
    const inspect = async () => {
      for await (const line of lines) {
        const msg = JSON.parse(line).msg;
        if (!msg?.startsWith('Server listening at ')) continue;
        const response = await fetch(
          new URL('/health', msg.slice('Server listening at '.length))
        );
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { status: 'ok' });
        return;
      }
      assert.fail('Server exited before announcing its address');
    };
    await Promise.race([
      inspect(),
      delay(10000, undefined, { signal: timeout.signal }).then(() =>
        assert.fail('Server startup timed out')
      ),
    ]);
  } finally {
    timeout.abort();
    lines.close();
    server.kill();
    await exited;
  }
}

try {
  const [{ filename }] = JSON.parse(
    run(
      [npmCli, 'pack', '--json', '--pack-destination', folder],
      process.cwd(),
      true
    )
  );
  run(
    [npmCli, 'install', '--no-audit', '--no-fund', path.join(folder, filename)],
    folder
  );
  const result = JSON.parse(
    run(
      [
        npmCli,
        'exec',
        '--offline',
        '--',
        'create-node-ts-app',
        'sample',
        '--template',
        template,
        '--test-runner',
        runner,
        '--json',
        ...flags,
      ],
      folder,
      true
    )
  );
  assert.equal(result.status, 'created');
  if (result.hooks) {
    assert.equal(spawnSync('git', ['init', '-q'], { cwd: app }).status, 0);
  }
  run([npmCli, 'install', '--no-audit', '--no-fund'], app);
  run([npmCli, 'run', 'check'], app);
  if (template === 'node-fastify') await verifyHttp();
  else run([npmCli, 'start'], app);
} finally {
  rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
}
