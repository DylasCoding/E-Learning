import test from 'node:test';
import assert from 'node:assert/strict';
import { apiClient, configureSessionTransport } from '../src/services/api/client.ts';

test('late 401 retries once for same user only', async (t) => {
  let user = 'first',
    token = 'old';
  configureSessionTransport(
    () => token,
    async () => {
      throw Error('unexpected second rotation');
    },
    () => user,
  );
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    calls++;
    if (options.headers.Authorization === 'Bearer old') {
      token = 'new';
      return Response.json({}, { status: 401 });
    }
    if (options.headers.Authorization === 'Bearer new') return Response.json({ ok: true });
    user = 'different';
    token = 'other';
    return Response.json({}, { status: 401 });
  });
  assert.deepEqual(await apiClient.post('/classes', {}), { ok: true });
  assert.equal(calls, 2);
  token = 'old-session';
  await assert.rejects(apiClient.post('/classes', {}), { status: 401 });
  assert.equal(calls, 3);
});
