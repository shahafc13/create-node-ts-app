import {
  mkdir,
  readFile,
  readdir,
  lstat,
  rmdir,
  unlink,
  open,
} from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const templates = {
  node: {
    description: 'A Node.js app with validated environment settings.',
    entry: 'src/index.ts',
    example: 'npm run dev',
    guide:
      'Define configuration in `src/env.ts`. The starter test exercises its defaults.',
  },
  'node-fastify': {
    description:
      'A Fastify HTTP API with a health route and an injection test.',
    entry: 'src/app.ts',
    example: 'curl http://127.0.0.1:3000/health',
    guide:
      'Register routes in `src/app.ts`. Keep the listener in `src/index.ts` so route tests can call `app.inject()`. Set HOST and PORT to configure the listener.',
  },
  'node-cli': {
    description:
      'A command-line program with argument parsing and a subprocess test.',
    entry: 'src/index.ts',
    example: 'npm start -- --name Ada',
    guide:
      'Define flags in `src/index.ts`. Write command results to stdout and errors to stderr. Exercise the compiled entry point in subprocess tests.',
  },
} as const;

export type Template = keyof typeof templates;
export type Runner = 'node' | 'jest';
export interface Options {
  template: Template;
  runner: Runner;
  hooks: boolean;
}

export class CliError extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

const templateRoot = fileURLToPath(
  new URL('../src/templates/', import.meta.url)
);

async function collect(
  directory: string,
  prefix = ''
): Promise<Map<string, string>> {
  const contents = new Map<string, string>();
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    const source = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      for (const [name, value] of await collect(source, relative + '/'))
        contents.set(name, value);
    } else {
      contents.set(relative, await readFile(source, 'utf8'));
    }
  }
  return contents;
}

interface Manifest {
  name: string;
  scripts: Record<string, string>;
  devDependencies: Record<string, string>;
  dependencies?: Record<string, string>;
  bin?: Record<string, string>;
}

function configureManifest(
  base: Manifest,
  overlay: Partial<Manifest>,
  name: string,
  options: Options
): Manifest {
  const manifest = { ...base, ...overlay, name };
  if (options.template === 'node-cli')
    manifest.bin = { [name]: 'dist/index.js' };
  if (options.runner === 'jest') {
    manifest.devDependencies.jest = '^30.1.1';
    manifest.devDependencies['@jest/globals'] = '^30.1.1';
    manifest.scripts.test =
      'node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand';
  }
  if (options.hooks) {
    manifest.devDependencies.husky = '^9.1.7';
    manifest.devDependencies['lint-staged'] = '^16.1.5';
    manifest.scripts.prepare = 'husky';
  }
  return manifest;
}

/** Renders all output before creating a destination. Preview and creation share these bytes. */
export async function render(
  name: string,
  options: Options
): Promise<Map<string, string>> {
  const common = await collect(path.join(templateRoot, 'shared'));
  const specific = await collect(path.join(templateRoot, options.template));
  const metadata = templates[options.template];
  const manifest = configureManifest(
    JSON.parse(common.get('package.json')!),
    JSON.parse(specific.get('package.json')!),
    name,
    options
  );
  const files = new Map([...common, ...specific]);
  files.set('package.json', JSON.stringify(manifest, null, 2) + '\n');
  files.set('.gitignore', files.get('gitignore.template')!);
  files.delete('gitignore.template');
  for (const [key, value] of specific) {
    if (key.endsWith('.mjs.template')) {
      files.delete(key);
      files.set(
        key.slice(0, -'.template'.length),
        value.replace(
          '__TEST_RUNNER__',
          options.runner === 'node' ? 'node:test' : '@jest/globals'
        )
      );
    }
  }
  if (options.hooks) {
    files.set('.husky/pre-commit', 'npx --no-install lint-staged\nnpm test\n');
  } else {
    files.delete('lint-staged.config.js');
  }
  const install = options.hooks ? 'git init\nnpm install' : 'npm install';
  files.set(
    'README.md',
    `# ${name}

${metadata.description} Requires Node.js 22.13+ (22.x) or 24+.

\`\`\`sh
${install}
npm run check
npm start
\`\`\`

${options.template === 'node-fastify' ? 'With the server running, use a second terminal for the example.' : 'Try the compiled application.'}

\`\`\`sh
${metadata.example}
\`\`\`

Commit the generated package-lock.json. Subsequent clean installs can use \`npm ci\`.
`
  );
  files.set(
    'AGENTS.md',
    `# Working in ${name}

- Start in \`${metadata.entry}\`. ${metadata.guide}
- Use Node.js 22.13+ (22.x) or 24+ and npm. Run \`npm install\` on the first checkout, then \`npm ci\` once a lockfile exists.
- Use explicit .js extensions for relative imports in TypeScript. Build output goes in \`dist/\`.
- Add behavior tests in \`test/*.test.mjs\` using ${options.runner === 'jest' ? 'Jest' : 'Node’s built-in test runner'}. The tests import compiled code.
- Run \`npm run check\` before handoff. It lints, compiles TypeScript, and runs the tests.
`
  );
  return files;
}

function isFsError(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

function existsError(target: string): CliError {
  return new CliError(
    'DESTINATION_EXISTS',
    `Destination already exists: ${target}. Choose a new directory.`
  );
}

const lockName = '.create-node-ts-app.lock';

async function checkEmptyCheckout(
  target: string,
  locked = false
): Promise<void> {
  const entries = await readdir(target);
  if (entries.some(name => name !== '.git' && !(locked && name === lockName))) {
    throw new CliError(
      'DESTINATION_EXISTS',
      'To scaffold in the current directory, it must be empty or contain only .git.'
    );
  }
}

export async function validateTarget(
  target: string,
  inPlace: boolean
): Promise<void> {
  if (inPlace) return checkEmptyCheckout(target);
  try {
    await lstat(target);
  } catch (error) {
    if (isFsError(error, 'ENOENT')) return;
    throw error;
  }
  throw existsError(target);
}

/** Claims a fresh directory or locks an empty checkout, then writes each file exclusively. */
export async function writeProject(
  target: string,
  files: Map<string, string>,
  inPlace: boolean
): Promise<void> {
  if (!inPlace) {
    try {
      await mkdir(target);
    } catch (error) {
      if (isFsError(error, 'EEXIST')) throw existsError(target);
      throw error;
    }
  }
  const lockPath = path.join(target, lockName);
  let lock;
  try {
    lock = await open(lockPath, 'wx');
  } catch (error) {
    if (!inPlace) await rmdir(target).catch(() => {});
    if (isFsError(error, 'EEXIST')) throw existsError(target);
    throw error;
  }
  const directories = new Set([target]);
  const written: string[] = [];
  let complete = false;
  try {
    await checkEmptyCheckout(target, true);
    for (const [relative, contents] of files) {
      const filename = path.join(target, relative);
      let parent = target;
      for (const part of relative.split('/').slice(0, -1)) {
        parent = path.join(parent, part);
        if (!directories.has(parent)) {
          await mkdir(parent);
          directories.add(parent);
        }
      }
      const handle = await open(
        filename,
        'wx',
        relative === '.husky/pre-commit' ? 0o755 : 0o666
      );
      written.push(filename);
      try {
        await handle.writeFile(contents);
      } finally {
        await handle.close();
      }
    }
    complete = true;
  } finally {
    if (!complete) {
      for (const filename of written.reverse())
        await unlink(filename).catch(() => {});
      directories.delete(target);
      for (const dir of [...directories].reverse())
        await rmdir(dir).catch(() => {});
    }
    await lock.close();
    await unlink(lockPath);
    if (!complete && !inPlace) await rmdir(target).catch(() => {});
  }
}
