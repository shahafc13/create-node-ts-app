import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const cli = fileURLToPath(
  new URL('../bin/create-node-ts-app.js', import.meta.url)
);

async function sandbox(t) {
  const cwd = await mkdtemp(path.join(tmpdir(), 'node-ts-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  return cwd;
}

async function invoke(cwd, ...args) {
  try {
    const { stdout, stderr } = await exec(
      process.execPath,
      [cli, ...args, '--json'],
      { cwd, timeout: 10000 }
    );
    assert.equal(stderr, '');
    return { code: 0, ...JSON.parse(stdout) };
  } catch (error) {
    if (typeof error.code !== 'number') throw error;
    assert.equal(error.stderr, '');
    return { code: error.code, ...JSON.parse(error.stdout) };
  }
}

test('catalog exposes agent defaults and installed version', async t => {
  const cwd = await sandbox(t);
  const catalog = await invoke(cwd, '--list');
  assert.equal(catalog.schemaVersion, 1);
  assert.deepEqual(catalog.defaults, {
    template: 'node',
    runner: 'node',
    hooks: false,
  });
  assert.deepEqual(catalog.templates.map(entry => entry.id).sort(), [
    'node',
    'node-cli',
    'node-fastify',
  ]);
  assert.match((await invoke(cwd, '--version')).version, /^\d+\.\d+\.\d+/);
});

for (const template of ['node', 'node-fastify', 'node-cli']) {
  for (const runner of ['node', 'jest']) {
    test(`${template} with ${runner}: preview matches files and options`, async t => {
      const cwd = await sandbox(t);
      const args = ['demo', '-t', template, '--test-runner', runner];
      if (runner === 'jest') args.push('--hooks');
      const plan = await invoke(cwd, ...args, '--dry-run');
      assert.equal(plan.status, 'planned');
      assert.deepEqual(await readdir(cwd), []);
      const created = await invoke(cwd, ...args);
      assert.equal(created.status, 'created');
      assert.deepEqual(created.files, plan.files);
      const root = path.join(cwd, 'demo');
      const actual = await readdir(root, {
        recursive: true,
        withFileTypes: true,
      });
      const files = actual
        .filter(entry => entry.isFile())
        .map(entry =>
          path
            .relative(root, path.join(entry.parentPath, entry.name))
            .split(path.sep)
            .join('/')
        )
        .sort();
      assert.deepEqual(files, plan.files);
      for (const required of [
        'AGENTS.md',
        'README.md',
        '.gitignore',
        '.editorconfig',
        'src/index.ts',
      ])
        assert.ok(files.includes(required), required);
      const manifest = JSON.parse(
        await readFile(path.join(root, 'package.json'), 'utf8')
      );
      assert.equal(manifest.name, 'demo');
      assert.equal(Boolean(manifest.devDependencies.jest), runner === 'jest');
      assert.equal(Boolean(manifest.devDependencies.husky), created.hooks);
      assert.equal(
        existsSync(path.join(root, '.husky/pre-commit')),
        created.hooks
      );
      assert.equal(Boolean(manifest.scripts.prepare), created.hooks);
      const selectedTest = files.find(file => file.endsWith('.test.mjs'));
      const source = await readFile(path.join(root, selectedTest), 'utf8');
      assert.ok(
        source.includes(runner === 'node' ? 'node:test' : '@jest/globals')
      );
    });
  }
}

test('invalid calls exit nonzero with one error object and no writes', async t => {
  const cwd = await sandbox(t);
  for (const args of [
    [],
    ['Bad Name'],
    ['demo', '-t', 'constructor'],
    ['demo', '--test-runner', 'other'],
    ['demo', '--unknown'],
    ['missing/demo'],
    ['a', 'b'],
  ]) {
    const result = await invoke(cwd, ...args);
    assert.equal(result.code, 1);
    assert.equal(result.error.code, 'INVALID_ARGUMENT');
  }
  assert.deepEqual(await readdir(cwd), []);
});

test('existing files and concurrent scaffolds are handled without overwrite', async t => {
  const cwd = await sandbox(t);
  await writeFile(path.join(cwd, 'existing'), 'sentinel');
  assert.equal(
    (await invoke(cwd, 'existing')).error.code,
    'DESTINATION_EXISTS'
  );
  assert.equal(await readFile(path.join(cwd, 'existing'), 'utf8'), 'sentinel');
  const results = await Promise.all([invoke(cwd, 'app'), invoke(cwd, 'app')]);
  assert.deepEqual(results.map(result => result.code).sort(), [0, 1]);
  assert.equal(
    results.find(result => result.code).error.code,
    'DESTINATION_EXISTS'
  );
  assert.equal(
    (await invoke(cwd, 'app', '--dry-run')).error.code,
    'DESTINATION_EXISTS'
  );
});

test('scaffolding into a fresh checkout preserves Git metadata and refuses populated directories', async t => {
  const cwd = path.join(await sandbox(t), 'fresh-repo');
  await mkdir(cwd);
  await mkdir(path.join(cwd, '.git'));
  await writeFile(path.join(cwd, '.git', 'HEAD'), 'ref: refs/heads/main\n');
  assert.equal((await invoke(cwd, '.', '--dry-run')).status, 'planned');
  assert.deepEqual(await readdir(cwd), ['.git']);
  assert.equal((await invoke(cwd, '.')).status, 'created');
  assert.equal(
    await readFile(path.join(cwd, '.git', 'HEAD'), 'utf8'),
    'ref: refs/heads/main\n'
  );
  assert.equal((await invoke(cwd, '.')).error.code, 'DESTINATION_EXISTS');
});
