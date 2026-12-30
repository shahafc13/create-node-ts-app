import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildApp } from '../dist/app.js';

test('the same instant has different clock times in London and Jerusalem', async t => {
  const app = buildApp(() => new Date('2026-07-01T12:00:00Z'));
  t.after(() => app.close());
  for (const [zone, time] of [['Europe/London', '13:00:00'], ['Asia/Jerusalem', '15:00:00'], ['UTC', '12:00:00']]) {
    const response = await app.inject({ method: 'GET', url: '/time', query: { zone } });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().utc, '2026-07-01T12:00:00.000Z');
    assert.ok(response.json().local.includes(time));
  }
});

test('unknown and repeated zones return a client error', async t => {
  const app = buildApp();
  t.after(() => app.close());
  for (const url of ['/time?zone=Mars/Olympus', '/time?zone=UTC&zone=Japan']) {
    const response = await app.inject({ url });
    assert.equal(response.statusCode, 400);
    assert.ok(response.json().error);
  }
});
