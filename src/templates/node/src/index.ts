import { env } from './env.js';

process.stdout.write(`${env.SERVICE_NAME} v${env.SERVICE_VERSION}\n`);
