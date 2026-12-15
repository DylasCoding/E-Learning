// Publish a route inventory without a running server or any provider calls.
process.env.NODE_ENV = 'test';
const { createApp } = require('../dist/main');
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');

async function snapshot() {
  const app = await createApp();
  try {
    await app.listen(0, '127.0.0.1');
    const response = await fetch((await app.getUrl()) + '/docs-json');
    if (!response.ok) throw Error('Swagger generation failed');
    const spec = await response.json();
    spec.info.description =
      'See API_CONTRACT.md for strict JSON input fields, response envelopes and state transitions.';
    for (const [path, methods] of Object.entries(spec.paths)) {
      const auth =
        path.startsWith('/v1/auth/') && !['/v1/auth/me', '/v1/auth/change-password'].includes(path);
      for (const [method, op] of Object.entries(methods)) {
        op.operationId =
          method + '_' + path.replaceAll(/[{}]/g, '').split('/').slice(1).join('_').replaceAll('-', '_');
        op.security = auth || path.startsWith('/health/') ? [] : [{ bearer: [] }];
        op.parameters = [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
          in: 'path',
          name,
          required: true,
          schema: { type: 'string' },
        }));
        if (path.endsWith('/raw'))
          op.parameters.push({
            in: 'query',
            name: 'ticket',
            required: true,
            schema: { type: 'string' },
          });
        if (path.endsWith('/bytes'))
          op.requestBody = {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: { file: { type: 'string', format: 'binary' } },
                },
              },
            },
          };
        else if (['post', 'patch'].includes(method))
          op.requestBody = { content: { 'application/json': { schema: { type: 'object' } } } };
        for (const r of Object.values(op.responses))
          r.description =
            path.endsWith('/raw') || path.includes('/export/')
              ? 'File bytes'
              : 'Successful JSON response';
        op.responses.default = { description: 'Error with success=false, code and message' };
      }
    }
    writeFileSync(resolve(__dirname, '../../docs/openapi.json'), JSON.stringify(spec, null, 2) + '\n');
    console.log(Object.keys(spec.paths).length, 'paths');
  } finally {
    await app.close();
  }
}
snapshot().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
