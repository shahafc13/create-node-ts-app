#!/usr/bin/env node
import { parseArgs } from 'node:util';

try {
  const { values } = parseArgs({
    options: {
      name: { type: 'string', default: 'world' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  process.stdout.write(
    values.help ? 'Usage: --name <name>\n' : `Hello, ${values.name}!\n`
  );
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
}
