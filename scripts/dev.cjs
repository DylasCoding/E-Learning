// Runs the API (build + start) and the Expo dev server together: `npm run dev`.
// Extra arguments go to Expo, e.g. `npm run dev -- --web` or `npm run dev -- --android`.
// Ctrl+C stops both.
const { spawn, execSync } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const root = path.resolve(process.cwd());
const backend = path.join(root, 'backend');
const API_PORT = 3049;
const children = [];
let stopping = false;

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || !child.pid) continue;
    try {
      if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
      else process.kill(-child.pid, 'SIGTERM');
    } catch {}
  }
  process.exit(code);
}
process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));

function run(cmd, args, opts = {}) {
  return spawn(cmd, args, { shell: true, detached: process.platform !== 'win32', ...opts });
}

function prefixed(child, label) {
  const write = (stream) => (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) if (line) stream.write(`\x1b[36m[api]\x1b[0m ${line}\n`);
  };
  child.stdout.on('data', write(process.stdout));
  child.stderr.on('data', write(process.stderr));
}

const portBusy = (port) => new Promise((resolve) => {
  const socket = net.connect(port, '127.0.0.1');
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});

async function startApi() {
  if (await portBusy(API_PORT)) {
    console.log(`\x1b[33m[api]\x1b[0m Port ${API_PORT} is already in use, reusing the API that is running there.`);
    return;
  }
  console.log('\x1b[36m[api]\x1b[0m Building backend...');
  const build = run('npm', ['run', 'build'], { cwd: backend, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(build);
  prefixed(build, 'api');
  const ok = await new Promise((resolve) => build.on('exit', (c) => resolve(c === 0)));
  if (!ok) {
    console.error('\x1b[31m[api]\x1b[0m Build failed, stopping.');
    stopAll(1);
  }
  const api = run('npm', ['start'], { cwd: backend, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(api);
  prefixed(api, 'api');
  api.on('exit', (c) => {
    if (!stopping) console.error(`\x1b[31m[api]\x1b[0m API exited with code ${c}.`);
  });
  for (let i = 0; i < 30 && !(await portBusy(API_PORT)); i++) await new Promise((r) => setTimeout(r, 500));
  console.log(`\x1b[36m[api]\x1b[0m Ready at http://localhost:${API_PORT}/v1 (docs: http://localhost:${API_PORT}/docs)`);
}

(async () => {
  await startApi();
  const expo = run('npx', ['expo', 'start', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
  children.push(expo);
  expo.on('exit', (c) => stopAll(c ?? 0));
})();
