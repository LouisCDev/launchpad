import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, shutdown } from '../app/server.mjs';

async function start(options) {
  const app = createApp(options);
  await new Promise((r) => app.server.listen(0, r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}

test('health, readiness and version', async (t) => {
  const { app, base } = await start({ env: 'staging', version: 'abc123', instance: 'task-1' });
  t.after(() => app.server.close());
  assert.equal((await fetch(`${base}/health`)).status, 200);
  assert.equal((await fetch(`${base}/ready`)).status, 200);
  assert.deepEqual(await (await fetch(`${base}/version?x=1`)).json(), { env: 'staging', version: 'abc123', instance: 'task-1' });
});

test('unknown paths and methods are refused', async (t) => {
  const { app, base } = await start();
  t.after(() => app.server.close());
  assert.equal((await fetch(`${base}/admin`)).status, 404);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
});

test('values are escaped', async (t) => {
  const { app, base } = await start({ version: '<script>' });
  t.after(() => app.server.close());
  assert.ok(!(await (await fetch(base)).text()).includes('<script>'));
});

test('shutdown reports not ready before closing', async () => {
  const { app, base } = await start();
  const done = shutdown(app, 100);
  assert.equal((await fetch(`${base}/ready`, { headers: { connection: 'close' } })).status, 503);
  await done;
  await assert.rejects(fetch(`${base}/health`));
});
