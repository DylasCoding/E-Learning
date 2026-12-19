// Optional local protocol checks. Containers have no host mounts or provider credentials.
const { execFileSync } = require('node:child_process');
const { randomUUID, randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { setTimeout: pause } = require('node:timers/promises');
const assert = require('node:assert/strict');
const { S3Client, CreateBucketCommand } = require('@aws-sdk/client-s3');
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const containers = [];
function start(image, ports) {
  const container = docker(
    'run',
    '--rm',
    '-d',
    ...ports.flatMap((port) => ['-p', '127.0.0.1::' + port]),
    image,
  );
  containers.push(container);
  return ports.map((port) => docker('port', container, String(port)));
}
async function ready(base) {
  for (let i = 0; i < 30; i++) {
    try {
      const response = await fetch(base, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {}
    await pause(500);
  }
  throw Error('Loopback provider not ready');
}
async function check() {
  const test = require('dotenv').config({ path: '.env.test', quiet: true }).parsed;
  const connection = new URL(test.DATABASE_URL);
  assert.equal(connection.pathname, '/nethoc_test');
  assert.ok(['127.0.0.1', 'localhost'].includes(connection.hostname));
  connection.searchParams.set('schema', 'qa_' + randomBytes(6).toString('hex'));
  Object.assign(process.env, test, {
    NODE_ENV: 'test',
    DATABASE_URL: connection.href,
    SEED_PASSWORD: randomUUID(),
    JWT_SECRET: randomUUID(),
  });
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    stdio: 'inherit',
  });
  execFileSync(process.execPath, ['dist/seed.js']);
  const [smtp, mail] = start(
    'axllent/mailpit@sha256:1f1a10999bb1ff72519f4d2693b1e08d878dd90f3beeb6abb5ecf1889f960721',
    [1025, 8025],
  );
  const [s3] = start(
    'motoserver/moto@sha256:9d6a02f85c40484818cece7a5f54cb27ca4a5eabcfe395c8da1462dcd4997219',
    [5000],
  );
  const origin = 'https://web.test.invalid';
  Object.assign(process.env, {
    WEB_ORIGIN: origin,
    NODE_ENV: 'production',
    SMTP_URL: 'smtp://' + smtp,
    MAIL_FROM: 'sender@test.invalid',
    EXPO_PUSH_ACCESS_TOKEN: '',
    S3_ENDPOINT: 'http://' + s3,
    S3_BUCKET: 'nethoc-qa',
    AWS_ACCESS_KEY_ID: 'local',
    AWS_SECRET_ACCESS_KEY: randomUUID(),
    AWS_REGION: 'us-east-1',
  });
  const mailbox = 'http://' + mail + '/api/v1/messages';
  console.log('Waiting for local providers');
  await Promise.all([ready(mailbox), ready(process.env.S3_ENDPOINT)]);
  console.log('Creating isolated bucket');
  const client = new S3Client({ endpoint: process.env.S3_ENDPOINT, forcePathStyle: true });
  await client.send(new CreateBucketCommand({ Bucket: process.env.S3_BUCKET }));
  client.destroy();
  const app = await require('../dist/main').createApp();
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    const post = async (path, body, token, web = false) => {
      const multipart = body instanceof FormData;
      const res = await fetch(base + '/v1/' + path, {
        method: 'POST',
        headers: {
          ...(multipart ? {} : { 'Content-Type': 'application/json' }),
          ...(web ? { origin } : {}),
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: multipart ? body : JSON.stringify(body),
      });
      assert.equal(res.status, 201, path);
      if (web) assert.match(res.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Strict/i);
      return (await res.json()).data;
    };
    const password = process.env.SEED_PASSWORD;
    const email = randomUUID() + '@test.invalid';
    await post('auth/register', { email, password, fullName: 'QA Student' });
    const list = await (await fetch(mailbox)).json();
    assert.equal(list.messages.length, 1);
    const message = await (
      await fetch('http://' + mail + '/api/v1/message/' + list.messages[0].ID)
    ).json();
    const link = new URL(message.Text.trim());
    assert.equal(link.origin, origin);
    await post('auth/verify-email', { token: link.searchParams.get('token') });
    await post('auth/login', { email, password }, null, true);
    assert.equal((await fetch(base + '/docs-json')).status, 404);
    const x = (await post('auth/login', { email: 'x@test.invalid', password })).tokens.accessToken;
    const c = await post('classes', { name: 'Storage', subject: 'QA', semester: '1' }, x);
    const l = await post(
      'classes/' + c.id + '/lessons',
      { title: 'Media', chapter: 'One', content: 'QA', order: 1, kind: 'reading' },
      x,
    );
    const a = await post('files', { kind: 'lesson', resourceId: l.id, requestId: randomUUID() }, x);
    const bytes = readFileSync('../assets/images/favicon.png');
    const data = new FormData();
    data.append('file', new Blob([bytes], { type: 'image/png' }), 'a.png');
    const path = 'files/' + a.id;
    await post(path + '/bytes', data, x);
    const ticket = await post(path + '/ticket', {}, x);
    const headers = { Authorization: 'Bearer ' + x };
    const raw = await fetch(base + '/v1' + ticket.path, { headers });
    assert.equal(raw.status, 200);
    assert.deepEqual(Buffer.from(await raw.arrayBuffer()), bytes);
    assert.equal((await fetch(base + '/v1/' + path, { method: 'DELETE', headers })).status, 200);
    console.log('SMTP redemption, secure cookie, disabled Swagger and S3 protocol checks passed');
  } finally {
    await app.close();
  }
}
function cleanup() {
  for (const id of containers.splice(0)) {
    try {
      docker('stop', '-t', '2', id);
    } catch {
      process.exitCode = 1;
      console.error('Check temporary provider container', id);
    }
  }
}
process.on('exit', cleanup);
const deadline = setTimeout(() => {
  console.error('Provider check timed out');
  process.exit(1);
}, 120000);
process.exitCode = 1;
check()
  .then(() => {
    process.exitCode = 0;
  })
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    clearTimeout(deadline);
    cleanup();
  });
