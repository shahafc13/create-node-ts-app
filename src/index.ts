import { basename, resolve, dirname } from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import {
  CliError,
  render,
  templates,
  validateTarget,
  writeProject,
  type Options,
  type Template,
} from './scaffold.js';

const defaults: Options = { template: 'node', runner: 'node', hooks: false };
const flags = {
  template: { type: 'string', short: 't' },
  'test-runner': { type: 'string' },
  hooks: { type: 'boolean' },
  json: { type: 'boolean' },
  'dry-run': { type: 'boolean' },
  list: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
} as const;

const help = `Usage: create-node-ts-app <directory> [options]
       create-node-ts-app --list [--json]
       create-node-ts-app                 Open the interactive wizard

  -t, --template <id>       node (default), node-fastify, node-cli
      --test-runner <id>    node (default) or jest
      --hooks               Add Husky and lint-staged
      --dry-run             Preview the file list without writing
      --json                Emit one JSON object for automation
      --list                Describe available templates and defaults
  -h, --help                Show usage
  -v, --version             Show the installed version

Use a new directory under an existing parent, or . in an empty Git checkout.
`;

const argv = process.argv.slice(2);
const json = argv.includes('--json');
function output(data: Record<string, unknown>, human: string): void {
  process.stdout.write(
    json ? JSON.stringify({ schemaVersion: 1, ...data }) + '\n' : human + '\n'
  );
}

async function wizard(): Promise<
  { directory: string; options: Options } | undefined
> {
  const { intro, text, isCancel, select, confirm, outro } = await import(
    '@clack/prompts'
  );
  intro('Create a Node.js + TypeScript project');
  const directory = await text({
    message: 'Project directory?',
    placeholder: 'my-app',
    validate: value => (!value.trim() ? 'Enter a directory name.' : undefined),
  });
  if (isCancel(directory)) return;
  const template = await select({
    message: 'Choose a template',
    options: Object.entries(templates).map(([value, entry]) => ({
      value: value as Template,
      label: value,
      hint: entry.description,
    })),
  });
  if (isCancel(template)) return;
  const jest = await confirm({
    message: 'Use Jest instead of node:test?',
    initialValue: true,
  });
  if (isCancel(jest)) return;
  const hooks = await confirm({
    message: 'Add Husky and lint-staged?',
    initialValue: true,
  });
  if (isCancel(hooks)) return;
  outro('Configuration selected.');
  return {
    directory,
    options: { template, runner: jest ? 'jest' : 'node', hooks },
  };
}

function invalid(message: string): never {
  throw new CliError('INVALID_ARGUMENT', message);
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv,
    options: flags,
    allowPositionals: true,
  });
  if (values.help) return output({ help }, help.trimEnd());
  if (values.version) {
    const { version } = JSON.parse(
      await readFile(new URL('../package.json', import.meta.url), 'utf8')
    );
    return output({ version }, version);
  }
  if (values.list) {
    if (
      positionals.length ||
      values.template ||
      values['test-runner'] ||
      values.hooks ||
      values['dry-run']
    )
      invalid('--list accepts only --json.');
    const catalog = Object.entries(templates).map(([id, entry]) => ({
      id,
      description: entry.description,
      entry: entry.entry,
    }));
    return output(
      { templates: catalog, defaults, testRunners: ['node', 'jest'] },
      catalog.map(item => item.id + '  ' + item.description).join('\n')
    );
  }
  let [directory] = positionals;
  let options = { ...defaults };
  if (!argv.length && process.stdin.isTTY && process.stdout.isTTY) {
    const result = await wizard();
    if (!result) {
      process.exitCode = 130;
      return;
    }
    directory = result.directory;
    options = result.options;
  } else {
    if (positionals.length !== 1 || !directory)
      invalid('Supply one new project directory. See --help.');
    const template = values.template ?? defaults.template;
    const runner = values['test-runner'] ?? defaults.runner;
    if (!Object.hasOwn(templates, template))
      invalid('Unknown template. Use --list for valid IDs.');
    if (runner !== 'node' && runner !== 'jest')
      invalid('--test-runner must be node or jest.');
    options = {
      template: template as Template,
      runner,
      hooks: values.hooks ?? false,
    };
  }
  const target = resolve(directory);
  const name = basename(target);
  if (
    !/^[a-z0-9][a-z0-9_-]*$/.test(name) ||
    name.length > 214 ||
    ['node_modules', 'favicon.ico'].includes(name)
  )
    invalid(
      'Use a lowercase package name with letters, numbers, hyphens, or underscores.'
    );
  const inPlace = directory === '.';
  await validateTarget(target, inPlace);
  const parent = await stat(dirname(target)).catch(() => undefined);
  if (!parent?.isDirectory()) invalid('The parent directory must exist.');
  const files = await render(name, options);
  const dryRun = values['dry-run'] ?? false;
  if (!dryRun) await writeProject(target, files, inPlace);
  const nextSteps = [
    ...(options.hooks ? ['git init'] : []),
    'npm install',
    'npm run check',
    'npm start',
  ];
  const paths = [...files.keys()].sort();
  const status = dryRun ? 'planned' : 'created';
  output(
    { status, directory: target, name, ...options, files: paths, nextSteps },
    dryRun
      ? paths.join('\n')
      : `Created ${name} (${options.template}).\nInside ${target}, run:\n${nextSteps.join('\n')}`
  );
}

main().catch((error: Error & { code?: string }) => {
  const code =
    error instanceof CliError
      ? error.code
      : error.code?.startsWith('ERR_PARSE_ARGS')
        ? 'INVALID_ARGUMENT'
        : 'CREATE_FAILED';
  if (json)
    output({ status: 'error', error: { code, message: error.message } }, '');
  else process.stderr.write(error.message + '\n');
  process.exitCode = 1;
});
